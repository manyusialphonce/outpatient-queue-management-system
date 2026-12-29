# API Reference (implemented routes only)

Base path: /api/v1. JSON responses use a data envelope for successful resource responses and an error code for failures.

## Health
- GET /health — service and database connectivity probe.

## Authentication
- POST /auth/login — validates credentials and establishes a server-managed session.
- GET /auth/me — returns the authenticated user's safe profile.
- POST /auth/logout — destroys the current session.

## Patients and appointments
- POST /patients — receptionist or hospital admin registers a patient.
- GET /patients?q=... — receptionist or hospital admin searches patient number, name or phone.
- POST /appointments — creates an appointment for an existing patient and active department.
- GET /appointments?departmentId=... — lists scheduled or arrived appointments.
- POST /appointments/:appointmentId/check-in — atomically marks a scheduled appointment arrived and creates a visit.
- POST /appointments/walk-in/visits — creates a walk-in visit for an existing patient.

## Queue
- POST /queue/sessions — hospital admin creates a queue session for an active department and optional room.
- GET /queue/sessions?departmentId=... — lists open or paused sessions; doctors must supply an assigned department.
- PATCH /queue/sessions/:sessionId — hospital admin opens, pauses or closes a session through valid transitions.
- POST /queue/tickets — receptionist or hospital admin issues a ticket.
- GET /queue/sessions/:sessionId/tickets — receptionist, assigned doctor or hospital admin reads ticket state and sequence only.
- PATCH /queue/tickets/:ticketId/status — doctor or hospital admin requests a validated transition.

## Error codes
AUTHENTICATION_REQUIRED, FORBIDDEN, VALIDATION_ERROR, INVALID_CREDENTIALS, PATIENT_NOT_FOUND, APPOINTMENT_NOT_FOUND, QUEUE_SESSION_NOT_OPEN, INVALID_QUEUE_TRANSITION and INTERNAL_SERVER_ERROR.

Triage, transfer, public display, reports, staff administration and full permission management are not implemented yet.
