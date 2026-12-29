# API Reference — OQMS v1.0.0

All endpoints use the `/api/v1` prefix. Protected routes require a server-managed authenticated session. State-changing browser requests must originate from the configured trusted origin.

## Authentication
- POST /auth/login — verify credentials and rotate session ID.
- GET /auth/me — current safe user profile.
- POST /auth/logout — destroy current session.

## Patient registry and visits (RECEPTIONIST, HOSPITAL_ADMIN)
- POST /patients — register patient.
- GET /patients?q=... — search active patient number, name or phone (minimum 2 characters).
- POST /patients/:id/duplicate-flags — receptionist or hospital admin flags a possible duplicate with a reason.
- POST /appointments — create appointment for patient and active department.
- GET /appointments — list scheduled and arrived appointments.
- POST /appointments/:appointmentId/check-in — lock appointment, confirm arrival and create department-bound visit.
- PATCH /appointments/:appointmentId/status — cancel or mark scheduled appointment no-show with reason.
- POST /appointments/walk-in/visits — create department-bound walk-in visit.

## Queue operations
- POST /queue/sessions — HOSPITAL_ADMIN creates one department/room session per Africa/Dar_es_Salaam calendar day (database-unique session key).
- GET /queue/sessions?departmentId=... — list open/paused sessions; doctors must be assigned to requested department.
- PATCH /queue/sessions/:sessionId — HOSPITAL_ADMIN pauses, resumes or closes session.
- POST /queue/tickets — allocate next ticket with PostgreSQL row lock, serializable transaction and unique session/sequence. Visit department must match session; duplicate active visit/session ticket is rejected.
- GET /queue/sessions/:sessionId/tickets — return queue identifier, status and priority only.
- PATCH /queue/tickets/:ticketId/status — validate ticket state transition; reason required for no-show, skipped, cancelled and on-hold.
- POST /queue/tickets/:ticketId/transfer — transfer in-progress ticket to open destination session; source and destination tickets are linked and audited.

## Hospital and platform administration
- GET /admin/departments — list departments and aggregate counts.
- POST /admin/departments — create department (HOSPITAL_ADMIN).
- PATCH /admin/departments/:id — update department (HOSPITAL_ADMIN).
- POST /admin/departments/:id/rooms — add consultation room.
- GET /admin/patient-duplicate-flags — hospital admin lists open duplicate flags.
- PATCH /admin/patient-duplicate-flags/:id — dismiss a flag or merge the candidate into the canonical patient, reassigning appointment and visit history.
- GET /admin/permissions — Super Admin lists permission catalogue and role grants.
- PATCH /admin/permissions/:code — Super Admin updates role grants, with protected platform/patient-data constraints and audit.
- GET /admin/users — list staff accounts in permitted scope.
- POST /admin/users — create staff account; SUPER_ADMIN can create HOSPITAL_ADMIN.
- PATCH /admin/users/:id — change role or department and reflect current database scope on the next protected request.
- PATCH /admin/users/:id/active — activate/deactivate account and revoke existing sessions.
- GET /admin/staff-shifts — list shifts.
- POST /admin/staff-shifts — create staff shift.
- GET /admin/announcements — list queue announcements.
- POST /admin/announcements — publish bilingual EN/SW announcement.
- GET /admin/display-devices — list public display devices without token secrets.
- POST /admin/display-devices — register device; token returned once.
- PATCH /admin/display-devices/:id/active — activate or revoke device.

## Dashboard, notifications, reporting and triage
- GET /dashboard/summary — role-scoped live aggregates.
- GET /dashboard/activity — hospital/platform audit events for admins.
- GET /notifications — current user's notifications.
- PATCH /notifications/:id/read — mark own notification read.
- POST /notifications/read-all — mark all own notifications read.
- GET /reports/summary — date-filtered operational aggregates.
- GET /reports/trends?days=7 — queue throughput by day.
- GET /reports/departments — department ticket counts.
- GET /reports/queue.csv — audited CSV export without patient identifiers.
- GET /triage/pending — triage nurse pending visits (feature flag required).
- POST /triage/assessments — nurse records protocol version and selected priority (feature flag and exact `TRIAGE_PROTOCOL_VERSION` configuration required).

## Public display and realtime
- GET /public-display/:deviceId — requires `Authorization: Bearer <device-token>`; returns ticket numbers/status, room and announcements only.
- Socket.IO connections require an authenticated staff session or registered display device token. Rooms are scoped to authorised departments.

## Common errors
AUTHENTICATION_REQUIRED, ACCOUNT_DISABLED, FORBIDDEN, VALIDATION_ERROR, INVALID_CREDENTIALS, RESOURCE_NOT_FOUND, DUPLICATE_RESOURCE, QUEUE_SESSION_NOT_OPEN, VISIT_DEPARTMENT_MISMATCH, VISIT_ALREADY_HAS_ACTIVE_TICKET, INVALID_QUEUE_TRANSITION, TRANSITION_REASON_REQUIRED, TRIAGE_FEATURE_DISABLED.
