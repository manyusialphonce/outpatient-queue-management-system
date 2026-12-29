import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { allowRoles, requireAuth, requirePermission } from "../middleware/auth.js";
const router = Router();
router.use(requireAuth, allowRoles("RECEPTIONIST", "HOSPITAL_ADMIN"));
const patientInput = z.object({
  patientNo: z.string().trim().min(2).max(32),
  fullName: z.string().trim().min(2).max(160),
  dateOfBirth: z.preprocess(value => value === "" ? undefined : value, z.coerce.date().optional()),
  sex: z.enum(["FEMALE", "MALE", "OTHER", "UNSPECIFIED"]).optional(),
  phone: z.preprocess(value => value === "" ? undefined : value, z.string().trim().max(32).optional())
});
router.post("/", requirePermission("PATIENTS_WRITE"), async (req, res, next) => {
  try {
    const input = patientInput.parse(req.body);
    const duplicateMatch = input.dateOfBirth ? { fullName: { equals: input.fullName, mode: "insensitive" }, dateOfBirth: input.dateOfBirth } : input.phone ? { fullName: { equals: input.fullName, mode: "insensitive" }, phone: input.phone } : null;
    const possibleDuplicates = duplicateMatch ? await prisma.patient.findMany({ where: { active: true, mergedIntoId: null, ...duplicateMatch }, take: 5, select: { id: true, patientNo: true, fullName: true, dateOfBirth: true, phone: true } }) : [];
    if (possibleDuplicates.length) return res.status(409).json({ error: "POSSIBLE_DUPLICATE_PATIENT", candidates: possibleDuplicates });
    const patient = await prisma.patient.create({ data: input, select: { id: true, patientNo: true, fullName: true, dateOfBirth: true, sex: true, phone: true, createdAt: true } });
    await prisma.auditLog.create({ data: { actorId: req.session.user.id, action: "PATIENT_REGISTERED", entityType: "Patient", entityId: patient.id } });
    res.status(201).json({ data: patient });
  } catch (error) { next(error); }
});
router.get("/", requirePermission("PATIENTS_READ"), async (req, res, next) => {
  try {
    const query = z.string().trim().max(100).optional().parse(req.query.q);
    if (!query || query.length < 2) return res.status(400).json({ error: "SEARCH_QUERY_TOO_SHORT" });
    const patients = await prisma.patient.findMany({
      where: { active: true, mergedIntoId: null, OR: [{ patientNo: { contains: query, mode: "insensitive" } }, { fullName: { contains: query, mode: "insensitive" } }, { phone: { contains: query } }] },
      take: 20, orderBy: { fullName: "asc" },
      select: { id: true, patientNo: true, fullName: true, dateOfBirth: true, sex: true, phone: true }
    });
    res.json({ data: patients });
  } catch (error) { next(error); }
});

router.post("/:id/duplicate-flags", requirePermission("PATIENT_DUPLICATES_FLAG"), async (req,res,next)=>{try{
 const input=z.object({candidatePatientId:z.string().min(1),reason:z.string().trim().min(3).max(500)}).parse(req.body);
 if(input.candidatePatientId===req.params.id)return res.status(400).json({error:"DUPLICATE_PATIENT_IDS_MUST_DIFFER"});
 const [source,candidate]=await Promise.all([
  prisma.patient.findFirst({where:{id:req.params.id,active:true,mergedIntoId:null},select:{id:true}}),
  prisma.patient.findFirst({where:{id:input.candidatePatientId,active:true,mergedIntoId:null},select:{id:true}})
 ]);
 if(!source||!candidate)return res.status(404).json({error:"ACTIVE_PATIENT_NOT_FOUND"});
 const flag=await prisma.patientDuplicateFlag.create({data:{sourcePatientId:source.id,candidatePatientId:candidate.id,reason:input.reason,reportedById:req.session.user.id}});
 await prisma.auditLog.create({data:{actorId:req.session.user.id,action:"PATIENT_DUPLICATE_FLAGGED",entityType:"PatientDuplicateFlag",entityId:flag.id}});
 res.status(201).json({data:flag});
 }catch(error){next(error);}});
export default router;
