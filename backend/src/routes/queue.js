import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { allowRoles, requireAuth } from "../middleware/auth.js";
import { changeTicketStatus, issueTicket } from "../services/queue.js";

const router = Router();
router.use(requireAuth);

router.post("/tickets", allowRoles("RECEPTIONIST", "HOSPITAL_ADMIN"), async (req, res, next) => {
  try {
    const input = z.object({ sessionId: z.string().min(1), visitId: z.string().min(1) }).parse(req.body);
    const ticket = await issueTicket({ ...input, actorId: req.session.user.id });
    res.status(201).json({ data: ticket });
  } catch (error) { next(error); }
});

router.get("/sessions/:sessionId/tickets", allowRoles("RECEPTIONIST", "DOCTOR", "HOSPITAL_ADMIN"), async (req, res, next) => {
  try {
    const session = await prisma.queueSession.findUnique({ where: { id: req.params.sessionId } });
    if (!session) return res.status(404).json({ error: "SESSION_NOT_FOUND" });
    const role = req.session.user.role;
    if (role === "DOCTOR") {
      const assignment = await prisma.doctorAssignment.findFirst({ where: { userId: req.session.user.id, departmentId: session.departmentId, active: true } });
      if (!assignment) return res.status(403).json({ error: "DEPARTMENT_SCOPE_REQUIRED" });
    }
    const tickets = await prisma.queueTicket.findMany({
      where: { sessionId: session.id },
      orderBy: [{ priority: "desc" }, { sequence: "asc" }],
      select: { id: true, sequence: true, status: true, priority: true, calledAt: true, startedAt: true, completedAt: true }
    });
    res.json({ data: tickets });
  } catch (error) { next(error); }
});

router.patch("/tickets/:ticketId/status", allowRoles("DOCTOR", "HOSPITAL_ADMIN"), async (req, res, next) => {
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
export default router;
