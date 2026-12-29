import { prisma } from "../db.js";
import { publishQueueUpdate } from "../realtime.js";
import { assertTransition, priorityFromTriage } from "./queue-policy.js";

async function serializable(work, attempts = 10) {
  for (let attempt = 0; ; attempt++) {
    try { return await prisma.$transaction(work, { isolationLevel: "Serializable" }); }
    catch (error) {
      const serializationFailure = error?.code === "P2034" || error?.meta?.code === "40001" || error?.message?.includes("could not serialize access");
      if (!serializationFailure || attempt >= attempts - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, 15 * (attempt + 1)));
    }
  }
}

export async function issueTicket({ sessionId, visitId, actorId }) {
  const result = await serializable(async tx => {
    const sessions = await tx.$queryRaw`SELECT id, status, "departmentId" FROM "QueueSession" WHERE id = ${sessionId} FOR UPDATE`;
    const session = sessions[0];
    if (!session || session.status !== "OPEN") throw Object.assign(new Error("QUEUE_SESSION_NOT_OPEN"), { status: 409 });
    const visit = await tx.patientVisit.findUnique({ where: { id: visitId }, include: { triage: true } });
    if (!visit) throw Object.assign(new Error("VISIT_NOT_FOUND"), { status: 404 });
    if (visit.departmentId !== session.departmentId) throw Object.assign(new Error("VISIT_DEPARTMENT_MISMATCH"), { status: 409 });
    const existingTicket = await tx.queueTicket.findFirst({ where: { sessionId, visitId, status: { notIn: ["CANCELLED", "TRANSFERRED"] } }, select: { id: true } });
    if (existingTicket) throw Object.assign(new Error("VISIT_ALREADY_HAS_ACTIVE_TICKET"), { status: 409 });
    const updated = await tx.queueSession.update({ where: { id: sessionId }, data: { lastNumber: { increment: 1 } } });
    const priority = visit.triage ? priorityFromTriage(visit.triage.priority) : 0;
    const ticket = await tx.queueTicket.create({ data: { sessionId, visitId, sequence: updated.lastNumber, priority } });
    await tx.queueStatusHistory.create({ data: { ticketId: ticket.id, toState: "WAITING", actorId } });
    await tx.auditLog.create({ data: { actorId, action: "QUEUE_TICKET_ISSUED", entityType: "QueueTicket", entityId: ticket.id } });
    const doctors = await tx.doctorAssignment.findMany({ where: { departmentId: session.departmentId, active: true }, select: { userId: true } });
    if (doctors.length) await tx.notification.createMany({ data: doctors.map(({ userId }) => ({ userId, title: "New outpatient queue ticket", message: "Ticket Q-" + String(ticket.sequence).padStart(3, "0") + " is waiting in your assigned department." })) });
    return { ticket, departmentId: session.departmentId };
  });
  publishQueueUpdate(result.departmentId,"queue:updated",{ticketId:result.ticket.id,status:result.ticket.status});
  return result.ticket;
}

export async function changeTicketStatus({ ticketId, nextStatus, actorId, reason }) {
  const result = await serializable(async tx => {
    await tx.$queryRaw`SELECT id FROM "QueueTicket" WHERE id = ${ticketId} FOR UPDATE`;
    const ticket = await tx.queueTicket.findUnique({ where: { id: ticketId }, include: { session: { select: { departmentId: true } } } });
    if (!ticket) throw Object.assign(new Error("TICKET_NOT_FOUND"), { status: 404 });
    assertTransition(ticket.status,nextStatus,reason);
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
    return { ticket: updated, departmentId: ticket.session.departmentId };
  });
  publishQueueUpdate(result.departmentId,"queue:updated",{ticketId:result.ticket.id,status:result.ticket.status});
  return result.ticket;
}

export async function transferTicket({ ticketId, destinationSessionId, reason, actorId }) {
  const result = await serializable(async tx => {
    await tx.$queryRaw`SELECT id FROM "QueueTicket" WHERE id = ${ticketId} FOR UPDATE`;
    const source = await tx.queueTicket.findUnique({ where: { id: ticketId }, include: { session: true } });
    if (!source) throw Object.assign(new Error("TICKET_NOT_FOUND"), { status: 404 });
    if (source.status !== "IN_PROGRESS") throw Object.assign(new Error("ONLY_IN_PROGRESS_TICKETS_CAN_BE_TRANSFERRED"), { status: 409 });
    if (source.sessionId === destinationSessionId) throw Object.assign(new Error("DESTINATION_SESSION_MUST_BE_DIFFERENT"), { status: 400 });
    const rows = await tx.$queryRaw`SELECT id, status, "departmentId" FROM "QueueSession" WHERE id = ${destinationSessionId} FOR UPDATE`;
    const destination = rows[0];
    if (!destination || destination.status !== "OPEN") throw Object.assign(new Error("DESTINATION_SESSION_NOT_OPEN"), { status: 409 });
    const existingDestinationTicket = await tx.queueTicket.findFirst({ where: { sessionId: destinationSessionId, visitId: source.visitId, status: { notIn: ["CANCELLED", "TRANSFERRED"] } }, select: { id: true } });
    if (existingDestinationTicket) throw Object.assign(new Error("VISIT_ALREADY_HAS_ACTIVE_TICKET_IN_DESTINATION"), { status: 409 });
    const updatedSource = await tx.queueTicket.update({ where: { id: source.id }, data: { status: "TRANSFERRED", transferReason: reason } });
    const session = await tx.queueSession.update({ where: { id: destinationSessionId }, data: { lastNumber: { increment: 1 } } });
    const target = await tx.queueTicket.create({
      data: { sessionId: destinationSessionId, visitId: source.visitId, sequence: session.lastNumber, transferFromId: source.id, transferReason: reason }
    });
    await tx.queueStatusHistory.createMany({ data: [
      { ticketId: source.id, fromState: "IN_PROGRESS", toState: "TRANSFERRED", reason, actorId },
      { ticketId: target.id, toState: "WAITING", reason: `Transferred from ticket ${source.id}`, actorId }
    ] });
    await tx.auditLog.create({ data: { actorId, action: "QUEUE_TICKET_TRANSFERRED", entityType: "QueueTicket", entityId: source.id, metadata: { destinationTicketId: target.id, destinationSessionId, reason } } });
    const doctors = await tx.doctorAssignment.findMany({ where: { departmentId: destination.departmentId, active: true }, select: { userId: true } });
    if (doctors.length) await tx.notification.createMany({ data: doctors.map(({ userId }) => ({ userId, title: "Transferred outpatient queue ticket", message: "Ticket Q-" + String(target.sequence).padStart(3, "0") + " was transferred to your department." })) });
    return { source: updatedSource, destination: target, sourceDepartmentId: source.session.departmentId, destinationDepartmentId: destination.departmentId };
  });
  publishQueueUpdate(result.sourceDepartmentId,"queue:updated",{ticketId:result.source.id,status:result.source.status});
  publishQueueUpdate(result.destinationDepartmentId,"queue:updated",{ticketId:result.destination.id,status:result.destination.status});
  return {source:result.source,destination:result.destination};
}
