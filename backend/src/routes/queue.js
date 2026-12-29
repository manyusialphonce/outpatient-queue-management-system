import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { allowRoles, requireAuth, requirePermission } from "../middleware/auth.js";
import { changeTicketStatus, issueTicket, transferTicket } from "../services/queue.js";
import { tanzaniaDayKey } from "../utils/time.js";

const router = Router();
router.use(requireAuth);

router.post("/sessions", allowRoles("HOSPITAL_ADMIN"), requirePermission("QUEUE_SESSIONS_MANAGE"), async (req, res, next) => {
  try {
    const input = z.object({ departmentId: z.string().min(1), roomId: z.preprocess(value => value === "" ? undefined : value, z.string().min(1).optional()) }).parse(req.body);
    const department = await prisma.department.findFirst({ where: { id: input.departmentId, active: true } });
    if (!department) return res.status(404).json({ error: "ACTIVE_DEPARTMENT_NOT_FOUND" });
    if (input.roomId) {
      const room = await prisma.consultationRoom.findFirst({ where: { id: input.roomId, departmentId: input.departmentId, active: true } });
      if (!room) return res.status(404).json({ error: "ACTIVE_ROOM_NOT_FOUND_IN_DEPARTMENT" });
    }
    const dayKey = tanzaniaDayKey();
    const sessionKey = input.departmentId + ":" + (input.roomId || "MAIN") + ":" + dayKey;
    const session = await prisma.queueSession.create({ data: { ...input, roomId: input.roomId || undefined, sessionKey } });
    await prisma.auditLog.create({ data: { actorId: req.session.user.id, action: "QUEUE_SESSION_CREATED", entityType: "QueueSession", entityId: session.id } });
    res.status(201).json({ data: session });
  } catch (error) { next(error); }
});

router.get("/sessions", allowRoles("RECEPTIONIST", "DOCTOR", "HOSPITAL_ADMIN"), requirePermission("QUEUE_SESSIONS_READ"), async (req, res, next) => {
  try {
    const departmentId = z.string().min(1).optional().parse(req.query.departmentId);
    const user = req.session.user;
    if (user.role === "DOCTOR") {
      if (!departmentId) return res.status(400).json({ error: "DEPARTMENT_ID_REQUIRED" });
      const assignment = await prisma.doctorAssignment.findFirst({ where: { userId: user.id, departmentId, active: true } });
      if (!assignment) return res.status(403).json({ error: "DEPARTMENT_SCOPE_REQUIRED" });
    }
    const sessions = await prisma.queueSession.findMany({
      where: { ...(departmentId ? { departmentId } : {}), status: { in: ["OPEN", "PAUSED"] } },
      orderBy: { sessionDate: "desc" }, take: 50,
      select: { id: true, departmentId: true, roomId: true, sessionDate: true, status: true, lastNumber: true }
    });
    res.json({ data: sessions });
  } catch (error) { next(error); }
});

router.patch("/sessions/:sessionId", allowRoles("HOSPITAL_ADMIN"), requirePermission("QUEUE_SESSIONS_MANAGE"), async (req, res, next) => {
  try {
    const { status } = z.object({ status: z.enum(["OPEN", "PAUSED", "CLOSED"]) }).parse(req.body);
    const updated = await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "QueueSession" WHERE id = ${req.params.sessionId} FOR UPDATE`;
      const existing = await tx.queueSession.findUnique({ where: { id: req.params.sessionId } });
      if (!existing) throw Object.assign(new Error("SESSION_NOT_FOUND"), { status: 404 });
      const allowed = { OPEN: ["PAUSED", "CLOSED"], PAUSED: ["OPEN", "CLOSED"], CLOSED: [] };
      if (!allowed[existing.status].includes(status)) throw Object.assign(new Error("INVALID_SESSION_TRANSITION"), { status: 409 });
      const changed = await tx.queueSession.update({ where: { id: existing.id }, data: { status } });
      await tx.auditLog.create({ data: { actorId: req.session.user.id, action: "QUEUE_SESSION_STATUS_CHANGED", entityType: "QueueSession", entityId: changed.id, metadata: { from: existing.status, to: status } } });
      return changed;
    });
    res.json({ data: updated });
  } catch (error) { next(error); }
});

router.post("/tickets", allowRoles("RECEPTIONIST", "HOSPITAL_ADMIN"), requirePermission("QUEUE_TICKETS_ISSUE"), async (req, res, next) => {
  try {
    const input = z.object({ sessionId: z.string().min(1), visitId: z.string().min(1) }).parse(req.body);
    const ticket = await issueTicket({ ...input, actorId: req.session.user.id });
    res.status(201).json({ data: ticket });
  } catch (error) { next(error); }
});

router.get("/sessions/:sessionId/tickets", allowRoles("RECEPTIONIST", "DOCTOR", "HOSPITAL_ADMIN"), requirePermission("QUEUE_TICKETS_READ"), async (req, res, next) => {
  try {
    const session = await prisma.queueSession.findUnique({ where: { id: req.params.sessionId } });
    if (!session) return res.status(404).json({ error: "SESSION_NOT_FOUND" });
    if (req.session.user.role === "DOCTOR") {
      const assignment = await prisma.doctorAssignment.findFirst({ where: { userId: req.session.user.id, departmentId: session.departmentId, active: true } });
      if (!assignment) return res.status(403).json({ error: "DEPARTMENT_SCOPE_REQUIRED" });
    }
    const tickets = await prisma.queueTicket.findMany({
      where: { sessionId: session.id }, orderBy: [{ priority: "desc" }, { sequence: "asc" }],
      select: { id: true, sequence: true, status: true, priority: true, calledAt: true, startedAt: true, completedAt: true }
    });
    res.json({ data: tickets });
  } catch (error) { next(error); }
});

router.patch("/tickets/:ticketId/status", allowRoles("DOCTOR", "HOSPITAL_ADMIN"), requirePermission("QUEUE_TICKETS_ACT"), async (req, res, next) => {
  try {
    const input = z.object({
      status: z.enum(["CALLED", "IN_PROGRESS", "PAUSED", "COMPLETED", "NO_SHOW", "RECALLED", "SKIPPED", "WAITING", "CANCELLED", "ON_HOLD"]),
      reason: z.string().trim().max(500).optional()
    }).parse(req.body);
    const ticket = await prisma.queueTicket.findUnique({ where: { id: req.params.ticketId }, include: { session: true } });
    if (!ticket) return res.status(404).json({ error: "TICKET_NOT_FOUND" });
    if (req.session.user.role === "DOCTOR") {
      const assignment = await prisma.doctorAssignment.findFirst({ where: { userId: req.session.user.id, departmentId: ticket.session.departmentId, active: true } });
      if (!assignment) return res.status(403).json({ error: "DEPARTMENT_SCOPE_REQUIRED" });
    }
    const updated = await changeTicketStatus({ ticketId: ticket.id, nextStatus: input.status, actorId: req.session.user.id, reason: input.reason });
    res.json({ data: updated });
  } catch (error) { next(error); }
});

router.post("/tickets/:ticketId/transfer", allowRoles("DOCTOR", "HOSPITAL_ADMIN"), requirePermission("QUEUE_TICKETS_TRANSFER"), async (req, res, next) => {
  try {
    const input = z.object({ destinationSessionId: z.string().min(1), reason: z.string().trim().min(3).max(500) }).parse(req.body);
    const source = await prisma.queueTicket.findUnique({ where: { id: req.params.ticketId }, include: { session: true } });
    if (!source) return res.status(404).json({ error: "TICKET_NOT_FOUND" });
    if (req.session.user.role === "DOCTOR") {
      const ids = [source.session.departmentId];
      const destination = await prisma.queueSession.findUnique({ where: { id: input.destinationSessionId } });
      if (!destination) return res.status(404).json({ error: "DESTINATION_SESSION_NOT_FOUND" });
      ids.push(destination.departmentId);
      const assignments = await prisma.doctorAssignment.findMany({ where: { userId: req.session.user.id, departmentId: { in: ids }, active: true } });
      if (new Set(assignments.map(item => item.departmentId)).size !== ids.length) return res.status(403).json({ error: "DEPARTMENT_SCOPE_REQUIRED" });
    }
    const result = await transferTicket({ ticketId: source.id, ...input, actorId: req.session.user.id });
    res.status(201).json({ data: result });
  } catch (error) { next(error); }
});
export default router;
