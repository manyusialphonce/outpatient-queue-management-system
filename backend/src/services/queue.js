import { prisma } from "../db.js";

const transitions = {
  WAITING: ["CALLED", "CANCELLED", "ON_HOLD", "SKIPPED"],
  CALLED: ["IN_PROGRESS", "NO_SHOW", "RECALLED", "WAITING", "SKIPPED"],
  IN_PROGRESS: ["PAUSED", "COMPLETED", "TRANSFERRED"],
  PAUSED: ["IN_PROGRESS", "CANCELLED"],
  RECALLED: ["CALLED", "NO_SHOW", "WAITING"],
  ON_HOLD: ["WAITING", "CANCELLED"],
  NO_SHOW: [],
  SKIPPED: [],
  COMPLETED: [],
  CANCELLED: [],
  TRANSFERRED: []
};

export async function issueTicket({ sessionId, visitId, actorId }) {
  return prisma.$transaction(async tx => {
    const sessions = await tx.$queryRaw`SELECT id, status FROM "QueueSession" WHERE id = ${sessionId} FOR UPDATE`;
    const session = sessions[0];
    if (!session || session.status !== "OPEN") throw Object.assign(new Error("QUEUE_SESSION_NOT_OPEN"), { status: 409 });
    const visit = await tx.patientVisit.findUnique({ where: { id: visitId } });
    if (!visit) throw Object.assign(new Error("VISIT_NOT_FOUND"), { status: 404 });
    const updated = await tx.queueSession.update({ where: { id: sessionId }, data: { lastNumber: { increment: 1 } } });
    const ticket = await tx.queueTicket.create({
      data: { sessionId, visitId, sequence: updated.lastNumber }
    });
    await tx.queueStatusHistory.create({ data: { ticketId: ticket.id, toState: "WAITING", actorId } });
    await tx.auditLog.create({ data: { actorId, action: "QUEUE_TICKET_ISSUED", entityType: "QueueTicket", entityId: ticket.id } });
    return ticket;
  }, { isolationLevel: "Serializable" });
}

export async function changeTicketStatus({ ticketId, nextStatus, actorId, reason }) {
  return prisma.$transaction(async tx => {
    const ticket = await tx.queueTicket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw Object.assign(new Error("TICKET_NOT_FOUND"), { status: 404 });
    if (!transitions[ticket.status]?.includes(nextStatus)) {
      throw Object.assign(new Error("INVALID_QUEUE_TRANSITION"), { status: 409 });
    }
    const updated = await tx.queueTicket.update({
      where: { id: ticketId },
      data: {
        status: nextStatus,
        ...(nextStatus === "CALLED" ? { calledAt: new Date() } : {}),
        ...(nextStatus === "IN_PROGRESS" ? { startedAt: new Date() } : {}),
        ...(nextStatus === "COMPLETED" ? { completedAt: new Date() } : {})
      }
    });
    await tx.queueStatusHistory.create({ data: { ticketId, fromState: ticket.status, toState: nextStatus, reason, actorId } });
    await tx.auditLog.create({ data: { actorId, action: "QUEUE_STATUS_CHANGED", entityType: "QueueTicket", entityId: ticketId, metadata: { from: ticket.status, to: nextStatus, reason } } });
    return updated;
  });
}
