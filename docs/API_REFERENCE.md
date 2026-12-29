# API Reference — OQMS v1.0.0

All endpoints are versioned under `/api/v1`. Protected routes require an authenticated server-side session. State-changing browser requests must originate from the configured trusted origin.

## Authentication
- POST /auth/login — verify credentials and create a rotated session.
- GET /auth/me — return current safe user profile.
- POST /auth/logout — destroy session.
- Session cookie: HttpOnly, SameSite=Lax, Secure in production.

## Patients and visits (RECEPTIONIST, HOSPITAL_ADMIN)
- POST /patients — register patient.
- GET /patients?q=... — search by patient number, name or phone (minimum 2 characters).
- POST /appointments — create appointment with patient, active department and scheduledAt.
- GET /appointments — list scheduled and arrived appointments.
- POST /appointments/:appointmentId/check-in — lock appointment, confirm arrival and create linked visit.
- POST /appointments/walk-in/visits — create visit with patientId, active departmentId and optional reason.

## Queue
- POST /queue/sessions — HOSPITAL_ADMIN creates session.
- GET /queue/sessions?departmentId=... — list open/paused sessions; doctors must be assigned to requested department.
- PATCH /queue/sessions/:sessionId — HOSPITAL_ADMIN pauses, resumes or closes session.
- POST /queue/tickets — receptionist/admin allocates next ticket; PostgreSQL row lock and unique session/sequence constraint protect numbering. Visit department must match session department. Duplicate active tickets for a visit/session are rejected.
- GET /queue/sessions/:sessionId/tickets — return queue identifiers, status and priority only.
- PATCH /queue/tickets/:ticketId/status — doctor/admin validates a state transition; reason is required for NO_SHOW, SKIPPED, CANCELLED and ON_HOLD.
- POST /queue/tickets/:ticketId/transfer — transfer in-progress ticket to open destination session with reason; source and destination ticket IDs are linked and audited.

## Administration
- GET /admin/departments — list departments and aggregate operational counts.
- POST /admin/departments — create department (HOSPITAL_ADMIN).
- PATCH /admin/departments/:id — update department (HOSPITAL_ADMIN).
- POST /admin/departments/:id/rooms — add consultation room (HOSPITAL_ADMIN).
- GET /admin/users — list staff accounts within permitted platform/hospital scope.
- POST /admin/users — create receptionist, doctor, hospital admin or triage nurse (role restrictions apply).
- PATCH /admin/users/:id/active — activate/deactivate account (cannot deactivate current account).
- POST /admin/display-devices — register public display device; secret token returned once.

## Dashboard, reporting and triage
- GET /dashboard/summary — role-scoped live aggregates.
- GET /dashboard/activity — hospital/platform audit events for admins.
- GET /reports/summary — date-filtered operational aggregates.
- GET /reports/queue.csv — audited CSV export without patient identifiers.
- GET /triage/pending — triage nurse pending visits (feature flag required).
- POST /triage/assessments — nurse records protocol version, selected priority and optional observations (feature flag required).

## Public display
- GET /public-display/:deviceId — requires `Authorization: Bearer <device-token>`; returns ticket sequence/status, room and announcements only. Never returns patient identifiers.
- Socket.IO rooms are department-scoped and require a valid staff session or display device token.

## Error responses
Common codes: AUTHENTICATION_REQUIRED, ACCOUNT_DISABLED, FORBIDDEN, VALIDATION_ERROR, INVALID_CREDENTIALS, RESOURCE_NOT_FOUND, DUPLICATE_RESOURCE, QUEUE_SESSION_NOT_OPEN, VISIT_DEPARTMENT_MISMATCH, VISIT_ALREADY_HAS_ACTIVE_TICKET, INVALID_QUEUE_TRANSITION, TRANSITION_REASON_REQUIRED, TRIAGE_FEATURE_DISABLED.
