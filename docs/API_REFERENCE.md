# API Reference (initial)

Base path: /api/v1. JSON responses use a data envelope for successful resource responses and an error code for failures.

## Health
- GET /health — service and database connectivity probe.

## Queue
- POST /queue/tickets — receptionist or hospital admin issues a ticket. Body: { "sessionId": "...", "visitId": "..." }.
- GET /queue/sessions/:sessionId/tickets — receptionist, assigned doctor or hospital admin reads the ticket list. Patient identifiers are not returned.
- PATCH /queue/tickets/:ticketId/status — doctor or hospital admin requests a validated transition. Body: { "status": "CALLED", "reason": "optional" }.

## Error codes
- AUTHENTICATION_REQUIRED — no authenticated session.
- FORBIDDEN — role or department scope is insufficient.
- VALIDATION_ERROR — request body did not pass schema validation.
- QUEUE_SESSION_NOT_OPEN — queue session cannot issue tickets.
- INVALID_QUEUE_TRANSITION — requested state change is not allowed.
- INTERNAL_SERVER_ERROR — unexpected server failure.

This reference documents only routes currently present in source. It is not a claim that the full product API is implemented.
