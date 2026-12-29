# OQMS Architecture

## Architectural style
OQMS v1.0.0 uses a modular monolith. The React client communicates with a versioned Express REST API. PostgreSQL is authoritative and Prisma is the data-access layer. Real-time delivery is an enhancement; clients must recover state from REST.

## Logical modules
- Identity and access: users, sessions, roles, permission checks.
- Patient registry: minimal demographic identity and patient number.
- Appointments and visits: scheduled arrival confirmation and encounter creation.
- Queue operations: sessions, ticket numbering, transitions, transfer and history.
- Department operations: departments, rooms, staff assignment and shifts.
- Triage: optional module behind TRIAGE_ENABLED; disabled until the hospital approves a written protocol.
- Notifications and public display: privacy-safe events and read-only queue state.
- Reporting and audit: database-backed operational reports and immutable event history.

## Main workflow
1. Receptionist searches for an existing patient or registers a new patient.
2. Receptionist confirms appointment arrival or records an authorized walk-in.
3. A patient visit is created and associated with the selected department.
4. If approved triage is enabled, an authorized triage nurse assesses the patient.
5. Receptionist issues a queue ticket in an open department session.
6. PostgreSQL serializes number allocation for that session. The unique sessionId/sequence constraint is the final duplicate guard.
7. Assigned doctor performs permitted state transitions.
8. Transfers preserve the source ticket and create a linked destination ticket in an open session.
9. Reports are calculated from persisted records; public display exposes ticket identifiers and room/counter only.

## Data and time
Store timestamps as UTC instants. Render hospital-facing dates using Africa/Dar_es_Salaam. Keep patient data minimal and do not include names, phone numbers or clinical notes in public display payloads.

## Deployment boundary
The application can run on an Ubuntu on-premise host or a cloud VM. PostgreSQL must be backed up independently. Environment secrets are injected at deployment and never committed. Docker Compose is a supported deployment target; Windows setup is documented separately.

## Important constraints
- Do not trust role or department identifiers supplied by the browser without checking the authenticated server-side user.
- Super Admin platform privileges do not imply routine access to patient records.
- Queue operations must use a transaction and validate state transitions.
- Socket subscriptions must be authenticated and department-scoped before production enablement.
