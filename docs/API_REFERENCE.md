# API Reference (implemented routes only)

Base path: /api/v1. JSON responses use a data envelope for successful resource responses and an error code for failures.

## Health
- GET /health — service and database connectivity probe.

## Authentication
- POST /auth/login — validates credentials and establishes a server-managed session.
- GET /auth/me — returns the authenticated user's safe profile.
- POST /auth/logout — destroys the current session.

## Patients
- POST /patients — receptionist or hospital admin registers a patient.
- GET /patients?q=... — receptionist or hospital admin searches patient number, name or phone. Search requires at least two characters and returns at most 20 records.

## Queue
- POST /queue/tickets — receptionist or hospital admin issues a ticket. Body: { "sessionId": "...", "visitId": "..." }.
- GET /queue/sessions/:sessionId/tickets — receptionist, assigned doctor or hospital admin reads ticket state and sequence only.
- PATCH /queue/tickets/:ticketId/status — doctor or hospital admin requests a validated transition. Body: { "status": "CALLED", "reason": "optional" }.

## Error codes
- AUTHENTICATION_REQUIRED — no authenticated session.
- FORBIDDEN — role or department scope is insufficient.
- VALIDATION_ERROR — request body did not pass schema validation.
- INVALID_CREDENTIALS — login failed.
- QUEUE_SESSION_NOT_OPEN — queue session cannot issue tickets.
- INVALID_QUEUE_TRANSITION — requested state change is not allowed.
- INTERNAL_SERVER_ERROR — unexpected server failure.

Appointment, triage, transfer, public display, reports and full administration APIs are not implemented yet.
