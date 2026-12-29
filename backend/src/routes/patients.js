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
  phone: z.string().trim().max(32).optional()
});
router.post("/", requirePermission("PATIENTS_WRITE"), async (req, res, next) => {
  try {
    const input = patientInput.parse(req.body);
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
      where: { OR: [{ patientNo: { contains: query, mode: "insensitive" } }, { fullName: { contains: query, mode: "insensitive" } }, { phone: { contains: query } }] },
      take: 20, orderBy: { fullName: "asc" },
      select: { id: true, patientNo: true, fullName: true, dateOfBirth: true, sex: true, phone: true }
    });
    res.json({ data: patients });
  } catch (error) { next(error); }
});
export default router;
