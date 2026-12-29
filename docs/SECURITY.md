# Security and Privacy Baseline

## Identity and sessions
- Passwords use Argon2id.
- Authentication uses server-managed PostgreSQL sessions, session ID rotation on login, HttpOnly/SameSite cookies, Secure cookies in production and bounded session lifetime.
- The API checks the current account's active status on protected requests.
- Protected requests re-read the current account, role and department from PostgreSQL; deactivated accounts are denied and role/department changes take effect from the next request.
- Login attempts are rate-limited; failed login attempts are audited without storing the submitted password or raw email.
- Bootstrap administrator creation is one-time and refuses to overwrite an existing account.

## Permission catalogue
- Permission and RolePermission records are stored separately from user roles.
- A deployment seed script creates the initial role-to-permission grants.
- Permission middleware checks grants in PostgreSQL in addition to role and department scope.
- User roles and departments are reloaded from the database on protected requests; deactivated accounts are denied.

## Request and access controls
- Express Helmet security headers and explicit CORS origin allowlist.
- Origin and Sec-Fetch-Site checks block cross-site state-changing requests as a baseline CSRF defence. This must still receive a dedicated security review and automated test coverage.
- Zod validates request payloads and query parameters.
- Role and department checks execute on the server; the client-supplied role is never trusted.
- Doctor queue reads and actions are scoped to assigned departments.
- Super Admin platform access does not grant routine patient-record access.
- Continue route-by-route IDOR testing before production.

## Queue integrity
- PostgreSQL row locks and a unique session/sequence constraint protect daily queue numbering.
- Ticket state transitions are validated, locked and audited.
- No-show, skipped, cancelled and on-hold transitions require reasons.
- Transfers preserve source ticket history and link a destination ticket.
- Visit department must match queue session department.

## Public display
- Device credentials are generated with cryptographic randomness.
- Only SHA-256 token hashes are stored in PostgreSQL; the secret is returned once.
- Public API and Socket.IO access require a valid device token and department scope.
- Public payloads contain ticket sequence/status, room and announcements only. No patient name, phone, date of birth, diagnosis or clinical note is returned.
- Staff realtime connections reload the active user from PostgreSQL and verify queue/triage permission before joining department rooms.
- Tokens are carried in the browser URL fragment and sent as bearer credentials; revoke lost or retired devices immediately.

## Data protection
- Store timestamps in UTC and display in Africa/Dar_es_Salaam.
- Minimise patient data and redact personal/clinical information from logs.
- Encrypt database backups and restrict operator access.
- Never commit secrets, patient records, database dumps or unencrypted backups.

The Tanzania Personal Data Protection Act, 2022 is an initial legal reference. The hospital/controller must confirm lawful basis, notices, retention, processor agreements, cross-border transfer controls, security safeguards and regulatory requirements with qualified counsel and the relevant authority before production.

Do not deploy with real patient data until authentication, CSRF, full RBAC/IDOR tests, backups, monitoring, incident response, privacy review and hospital acceptance are completed.
