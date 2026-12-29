import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { allowRoles, requireAuth, requirePermission } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth, allowRoles("RECEPTIONIST", "HOSPITAL_ADMIN"));

router.post("/", requirePermission("APPOINTMENTS_WRITE"), async (req, res, next) => {
  try {
    const input = z.object({
      patientId: z.string().min(1),
      departmentId: z.string().min(1),
      scheduledAt: z.coerce.date()
    }).parse(req.body);
    const [patient, department] = await Promise.all([
      prisma.patient.findUnique({ where: { id: input.patientId }, select: { id: true } }),
      prisma.department.findFirst({ where: { id: input.departmentId, active: true }, select: { id: true } })
    ]);
    if (!patient) return res.status(404).json({ error: "PATIENT_NOT_FOUND" });
    if (!department) return res.status(404).json({ error: "ACTIVE_DEPARTMENT_NOT_FOUND" });
    const appointment = await prisma.appointment.create({ data: input });
    await prisma.auditLog.create({ data: { actorId: req.session.user.id, action: "APPOINTMENT_CREATED", entityType: "Appointment", entityId: appointment.id } });
    res.status(201).json({ data: appointment });
  } catch (error) { next(error); }
});

router.get("/", requirePermission("APPOINTMENTS_READ"), async (req, res, next) => {
  try {
    const departmentId = z.string().min(1).optional().parse(req.query.departmentId);
    const where = { ...(departmentId ? { departmentId } : {}), status: { in: ["SCHEDULED", "ARRIVED"] } };
    const appointments = await prisma.appointment.findMany({
      where, orderBy: { scheduledAt: "asc" }, take: 100,
      select: { id: true, patientId: true, departmentId: true, scheduledAt: true, status: true, patient: { select: { patientNo: true, fullName: true } } }
    });
    res.json({ data: appointments });
  } catch (error) { next(error); }
});

router.post("/:appointmentId/check-in", requirePermission("APPOINTMENTS_WRITE"), async (req, res, next) => {
  try {
    const visit = await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "Appointment" WHERE id = ${req.params.appointmentId} FOR UPDATE`;
      const appointment = await tx.appointment.findUnique({ where: { id: req.params.appointmentId } });
      if (!appointment) throw Object.assign(new Error("APPOINTMENT_NOT_FOUND"), { status: 404 });
      if (appointment.status !== "SCHEDULED") throw Object.assign(new Error("APPOINTMENT_NOT_CHECK_IN_ELIGIBLE"), { status: 409 });
      const updated = await tx.appointment.update({
        where: { id: appointment.id }, data: { status: "ARRIVED" }
      });
      const createdVisit = await tx.patientVisit.create({
        data: { patientId: appointment.patientId, departmentId: appointment.departmentId, appointmentId: appointment.id }
      });
      await tx.auditLog.create({
        data: { actorId: req.session.user.id, action: "APPOINTMENT_CHECKED_IN", entityType: "Appointment", entityId: appointment.id }
      });
      return { appointment: updated, visit: createdVisit };
    });
    res.status(201).json({ data: visit });
  } catch (error) { next(error); }
});

router.post("/walk-in/visits", requirePermission("APPOINTMENTS_WRITE"), async (req, res, next) => {
  try {
    const input = z.object({ patientId: z.string().min(1), departmentId: z.string().min(1), reason: z.string().trim().max(500).optional() }).parse(req.body);
    const patient = await prisma.patient.findUnique({ where: { id: input.patientId }, select: { id: true } });
    if (!patient) return res.status(404).json({ error: "PATIENT_NOT_FOUND" });
    const department = await prisma.department.findFirst({ where: { id: input.departmentId, active: true }, select: { id: true } });
    if (!department) return res.status(404).json({ error: "ACTIVE_DEPARTMENT_NOT_FOUND" });
    const visit = await prisma.patientVisit.create({ data: input });
    await prisma.auditLog.create({ data: { actorId: req.session.user.id, action: "WALK_IN_VISIT_CREATED", entityType: "PatientVisit", entityId: visit.id } });
    res.status(201).json({ data: visit });
  } catch (error) { next(error); }
});

router.patch("/:appointmentId/status",requirePermission("APPOINTMENTS_WRITE"),async(req,res,next)=>{
 try{
  const {status,reason}=z.object({status:z.enum(["CANCELLED","NO_SHOW"]),reason:z.string().trim().min(3).max(500)}).parse(req.body);
  const data=await prisma.$transaction(async tx=>{
   await tx.$queryRaw`SELECT id FROM "Appointment" WHERE id = ${req.params.appointmentId} FOR UPDATE`;
   const current=await tx.appointment.findUnique({where:{id:req.params.appointmentId}});
   if(!current)throw Object.assign(new Error("APPOINTMENT_NOT_FOUND"),{status:404});
   if(current.status!=="SCHEDULED")throw Object.assign(new Error("APPOINTMENT_STATUS_NOT_ELIGIBLE"),{status:409});
   const updated=await tx.appointment.update({where:{id:current.id},data:{status}});
   await tx.auditLog.create({data:{actorId:req.session.user.id,action:"APPOINTMENT_"+status,entityType:"Appointment",entityId:current.id,metadata:{reason}}});
   return updated;
  });
  res.json({data});
 }catch(error){next(error);}
});
export default router;
