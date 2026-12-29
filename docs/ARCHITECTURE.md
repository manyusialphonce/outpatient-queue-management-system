# OQMS Architecture

OQMS v1.0.0 uses a modular-monolith architecture: React/Vite client, versioned Express API, Prisma data layer and PostgreSQL as the source of truth.

## Modules
Identity and access; patient registry; appointments and visits; department and room administration; queue operations; staff assignments and shifts; optional triage; notifications; public display and announcements; reporting; audit.

## Workspaces
- Super Admin: platform accounts and audit; no routine patient data.
- Hospital Admin: hospital operations, staff, departments, sessions, reports and display devices.
- Receptionist: registration, appointment arrival, walk-in and ticket issue.
- Doctor: assigned department queue only.
- Triage Nurse: protocol-gated assessments only.
- Public Display: restricted device-token identity and read-only queue projection.

## Workflow
Registration → appointment arrival confirmation or department-bound walk-in visit → optional approved triage → ticket allocation → waiting → called → in progress → completed or transferred.

A unique session key enforces one queue session per department/room per Africa/Dar_es_Salaam calendar day. Queue numbers are allocated inside a PostgreSQL transaction with a session row lock and unique (sessionId, sequence) constraint. A visit's department must match the queue session. An active duplicate ticket for the same visit/session is rejected. Transfers preserve the source ticket and create a linked destination ticket in an open session.

## Realtime
Socket.IO authenticates staff through the same server-managed session middleware. Doctors join assigned department rooms; hospital administrators and receptionists join permitted hospital departments. Public devices authenticate using their device token and join only their registered department room. Queue changes emit minimal ticket status events; clients refetch authorised data.

## Privacy and time
Store timestamps as UTC and display using Africa/Dar_es_Salaam. Public screens show ticket identifiers and room/counter only, never patient names, contact details or clinical notes.

## Constraints
- Enforce role and department scope on the server.
- Super Admin platform access does not grant routine patient-record access.
- Triage is disabled by default until an approved hospital protocol is supplied.
- Audio announcements are excluded from v1.0.0.
- OQMS is not an EMR or diagnostic system.
