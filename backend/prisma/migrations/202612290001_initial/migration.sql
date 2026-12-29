CREATE TYPE "UserRole" AS ENUM ('RECEPTIONIST','DOCTOR','HOSPITAL_ADMIN','SUPER_ADMIN','TRIAGE_NURSE');
CREATE TYPE "TicketStatus" AS ENUM ('WAITING','CALLED','IN_PROGRESS','PAUSED','COMPLETED','NO_SHOW','RECALLED','SKIPPED','CANCELLED','TRANSFERRED','ON_HOLD');
CREATE TYPE "SessionStatus" AS ENUM ('OPEN','PAUSED','CLOSED');
CREATE TYPE "AppointmentStatus" AS ENUM ('SCHEDULED','ARRIVED','CANCELLED','COMPLETED','NO_SHOW');
CREATE TYPE "TriagePriority" AS ENUM ('ROUTINE','URGENT','VERY_URGENT','EMERGENCY');
CREATE TYPE "DuplicateFlagStatus" AS ENUM ('OPEN','DISMISSED','MERGED');

CREATE TABLE "Permission" (
 "id" TEXT NOT NULL, "code" TEXT NOT NULL, "description" TEXT NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "Permission_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Permission_code_key" ON "Permission"("code");
CREATE TABLE "RolePermission" (
 "id" TEXT NOT NULL, "role" "UserRole" NOT NULL, "permissionId" TEXT NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "RolePermission_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "RolePermission_role_permissionId_key" ON "RolePermission"("role","permissionId");
CREATE INDEX "RolePermission_role_idx" ON "RolePermission"("role");
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "Permission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "Department" (
 "id" TEXT NOT NULL, "name" TEXT NOT NULL, "code" TEXT, "active" BOOLEAN NOT NULL DEFAULT true,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "Department_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Department_name_key" ON "Department"("name");
CREATE UNIQUE INDEX "Department_code_key" ON "Department"("code");

CREATE TABLE "User" (
 "id" TEXT NOT NULL, "email" TEXT NOT NULL, "passwordHash" TEXT NOT NULL, "fullName" TEXT NOT NULL,
 "role" "UserRole" NOT NULL, "active" BOOLEAN NOT NULL DEFAULT true, "departmentId" TEXT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE INDEX "User_role_active_idx" ON "User"("role","active");
CREATE INDEX "User_departmentId_active_idx" ON "User"("departmentId","active");

CREATE TABLE "Patient" (
 "id" TEXT NOT NULL, "patientNo" TEXT NOT NULL, "fullName" TEXT NOT NULL, "dateOfBirth" TIMESTAMP(3),
 "sex" TEXT, "phone" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Patient_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Patient_patientNo_key" ON "Patient"("patientNo");
CREATE INDEX "Patient_fullName_idx" ON "Patient"("fullName");
CREATE INDEX "Patient_phone_idx" ON "Patient"("phone");

ALTER TABLE "Patient" ADD COLUMN "active" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Patient" ADD COLUMN "mergedIntoId" TEXT;
CREATE INDEX "Patient_mergedIntoId_idx" ON "Patient"("mergedIntoId");

CREATE TABLE "PatientDuplicateFlag" (
 "id" TEXT NOT NULL, "sourcePatientId" TEXT NOT NULL, "candidatePatientId" TEXT NOT NULL,
 "reason" TEXT NOT NULL, "status" "DuplicateFlagStatus" NOT NULL DEFAULT 'OPEN',
 "reportedById" TEXT NOT NULL, "reviewedById" TEXT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "PatientDuplicateFlag_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PatientDuplicateFlag_sourcePatientId_candidatePatientId_key" ON "PatientDuplicateFlag"("sourcePatientId","candidatePatientId");
CREATE INDEX "PatientDuplicateFlag_status_createdAt_idx" ON "PatientDuplicateFlag"("status","createdAt");
ALTER TABLE "Patient" ADD CONSTRAINT "Patient_mergedIntoId_fkey" FOREIGN KEY ("mergedIntoId") REFERENCES "Patient"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PatientDuplicateFlag" ADD CONSTRAINT "PatientDuplicateFlag_sourcePatientId_fkey" FOREIGN KEY ("sourcePatientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PatientDuplicateFlag" ADD CONSTRAINT "PatientDuplicateFlag_candidatePatientId_fkey" FOREIGN KEY ("candidatePatientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PatientDuplicateFlag" ADD CONSTRAINT "PatientDuplicateFlag_reportedById_fkey" FOREIGN KEY ("reportedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PatientDuplicateFlag" ADD CONSTRAINT "PatientDuplicateFlag_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;


CREATE TABLE "Appointment" (
 "id" TEXT NOT NULL, "patientId" TEXT NOT NULL, "departmentId" TEXT NOT NULL, "scheduledAt" TIMESTAMP(3) NOT NULL,
 "status" "AppointmentStatus" NOT NULL DEFAULT 'SCHEDULED',
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "Appointment_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Appointment_departmentId_scheduledAt_status_idx" ON "Appointment"("departmentId","scheduledAt","status");
CREATE INDEX "Appointment_patientId_scheduledAt_idx" ON "Appointment"("patientId","scheduledAt");

CREATE TABLE "PatientVisit" (
 "id" TEXT NOT NULL, "patientId" TEXT NOT NULL, "departmentId" TEXT NOT NULL, "appointmentId" TEXT, "visitDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "reason" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "PatientVisit_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PatientVisit_appointmentId_key" ON "PatientVisit"("appointmentId");
CREATE INDEX "PatientVisit_patientId_visitDate_idx" ON "PatientVisit"("patientId","visitDate");
CREATE INDEX "PatientVisit_departmentId_visitDate_idx" ON "PatientVisit"("departmentId","visitDate");

CREATE TABLE "ConsultationRoom" (
 "id" TEXT NOT NULL, "name" TEXT NOT NULL, "departmentId" TEXT NOT NULL, "active" BOOLEAN NOT NULL DEFAULT true,
 CONSTRAINT "ConsultationRoom_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ConsultationRoom_departmentId_name_key" ON "ConsultationRoom"("departmentId","name");

CREATE TABLE "QueueSession" (
 "id" TEXT NOT NULL, "departmentId" TEXT NOT NULL, "roomId" TEXT, "sessionKey" TEXT NOT NULL, "sessionDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "status" "SessionStatus" NOT NULL DEFAULT 'OPEN', "lastNumber" INTEGER NOT NULL DEFAULT 0,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "QueueSession_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "QueueSession_sessionKey_key" ON "QueueSession"("sessionKey");
CREATE INDEX "QueueSession_departmentId_sessionDate_status_idx" ON "QueueSession"("departmentId","sessionDate","status");

CREATE TABLE "QueueTicket" (
 "id" TEXT NOT NULL, "sessionId" TEXT NOT NULL, "visitId" TEXT NOT NULL, "sequence" INTEGER NOT NULL,
 "status" "TicketStatus" NOT NULL DEFAULT 'WAITING', "priority" INTEGER NOT NULL DEFAULT 0,
 "calledAt" TIMESTAMP(3), "startedAt" TIMESTAMP(3), "completedAt" TIMESTAMP(3),
 "transferFromId" TEXT, "transferReason" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "QueueTicket_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "QueueTicket_sessionId_sequence_key" ON "QueueTicket"("sessionId","sequence");
CREATE INDEX "QueueTicket_sessionId_status_priority_sequence_idx" ON "QueueTicket"("sessionId","status","priority","sequence");
CREATE INDEX "QueueTicket_visitId_idx" ON "QueueTicket"("visitId");

CREATE TABLE "QueueStatusHistory" (
 "id" TEXT NOT NULL, "ticketId" TEXT NOT NULL, "fromState" "TicketStatus", "toState" "TicketStatus" NOT NULL,
 "reason" TEXT, "actorId" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "QueueStatusHistory_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "QueueStatusHistory_ticketId_createdAt_idx" ON "QueueStatusHistory"("ticketId","createdAt");

CREATE TABLE "DoctorAssignment" (
 "id" TEXT NOT NULL, "userId" TEXT NOT NULL, "departmentId" TEXT NOT NULL, "active" BOOLEAN NOT NULL DEFAULT true,
 CONSTRAINT "DoctorAssignment_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "DoctorAssignment_userId_departmentId_key" ON "DoctorAssignment"("userId","departmentId");
CREATE INDEX "DoctorAssignment_departmentId_active_idx" ON "DoctorAssignment"("departmentId","active");

CREATE TABLE "TriageAssessment" (
 "id" TEXT NOT NULL, "visitId" TEXT NOT NULL, "departmentId" TEXT NOT NULL, "nurseId" TEXT NOT NULL,
 "priority" "TriagePriority" NOT NULL, "protocolVersion" TEXT NOT NULL, "observations" TEXT,
 "assessedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "TriageAssessment_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "TriageAssessment_visitId_key" ON "TriageAssessment"("visitId");
CREATE INDEX "TriageAssessment_departmentId_priority_assessedAt_idx" ON "TriageAssessment"("departmentId","priority","assessedAt");

CREATE TABLE "StaffShift" (
 "id" TEXT NOT NULL, "userId" TEXT NOT NULL, "departmentId" TEXT NOT NULL, "startsAt" TIMESTAMP(3) NOT NULL,
 "endsAt" TIMESTAMP(3) NOT NULL, "active" BOOLEAN NOT NULL DEFAULT true, CONSTRAINT "StaffShift_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "StaffShift_departmentId_startsAt_endsAt_idx" ON "StaffShift"("departmentId","startsAt","endsAt");

CREATE TABLE "Notification" (
 "id" TEXT NOT NULL, "userId" TEXT NOT NULL, "title" TEXT NOT NULL, "message" TEXT NOT NULL,
 "readAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Notification_userId_readAt_createdAt_idx" ON "Notification"("userId","readAt","createdAt");

CREATE TABLE "PublicDisplayDevice" (
 "id" TEXT NOT NULL, "name" TEXT NOT NULL, "tokenHash" TEXT NOT NULL, "departmentId" TEXT NOT NULL,
 "active" BOOLEAN NOT NULL DEFAULT true, "lastSeenAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "PublicDisplayDevice_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PublicDisplayDevice_tokenHash_key" ON "PublicDisplayDevice"("tokenHash");
CREATE INDEX "PublicDisplayDevice_departmentId_active_idx" ON "PublicDisplayDevice"("departmentId","active");

CREATE TABLE "Announcement" (
 "id" TEXT NOT NULL, "departmentId" TEXT, "messageEn" TEXT NOT NULL, "messageSw" TEXT NOT NULL,
 "startsAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "endsAt" TIMESTAMP(3), "active" BOOLEAN NOT NULL DEFAULT true,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "Announcement_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Announcement_active_startsAt_endsAt_idx" ON "Announcement"("active","startsAt","endsAt");

CREATE TABLE "AuditLog" (
 "id" TEXT NOT NULL, "actorId" TEXT, "action" TEXT NOT NULL, "entityType" TEXT NOT NULL, "entityId" TEXT,
 "metadata" JSONB, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AuditLog_entityType_entityId_createdAt_idx" ON "AuditLog"("entityType","entityId","createdAt");
CREATE INDEX "AuditLog_actorId_createdAt_idx" ON "AuditLog"("actorId","createdAt");

CREATE TABLE "SystemSetting" (
 "key" TEXT NOT NULL, "value" JSONB NOT NULL, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "SystemSetting_pkey" PRIMARY KEY ("key")
);

ALTER TABLE "User" ADD CONSTRAINT "User_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PatientVisit" ADD CONSTRAINT "PatientVisit_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PatientVisit" ADD CONSTRAINT "PatientVisit_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PatientVisit" ADD CONSTRAINT "PatientVisit_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "Appointment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ConsultationRoom" ADD CONSTRAINT "ConsultationRoom_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "QueueSession" ADD CONSTRAINT "QueueSession_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "QueueSession" ADD CONSTRAINT "QueueSession_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "ConsultationRoom"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "QueueTicket" ADD CONSTRAINT "QueueTicket_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "QueueSession"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "QueueTicket" ADD CONSTRAINT "QueueTicket_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "PatientVisit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "QueueTicket" ADD CONSTRAINT "QueueTicket_transferFromId_fkey" FOREIGN KEY ("transferFromId") REFERENCES "QueueTicket"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "QueueStatusHistory" ADD CONSTRAINT "QueueStatusHistory_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "QueueTicket"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DoctorAssignment" ADD CONSTRAINT "DoctorAssignment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DoctorAssignment" ADD CONSTRAINT "DoctorAssignment_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TriageAssessment" ADD CONSTRAINT "TriageAssessment_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "PatientVisit"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TriageAssessment" ADD CONSTRAINT "TriageAssessment_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TriageAssessment" ADD CONSTRAINT "TriageAssessment_nurseId_fkey" FOREIGN KEY ("nurseId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StaffShift" ADD CONSTRAINT "StaffShift_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StaffShift" ADD CONSTRAINT "StaffShift_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PublicDisplayDevice" ADD CONSTRAINT "PublicDisplayDevice_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Announcement" ADD CONSTRAINT "Announcement_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
