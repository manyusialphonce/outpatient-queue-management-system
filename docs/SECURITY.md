# Security, Privacy and Clinical Safety

## Authentication
- Argon2id password hashes; never store plaintext passwords.
- Server-managed PostgreSQL sessions; rotate session ID after login.
- HttpOnly, SameSite cookies, Secure in production and bounded expiry.
- CSRF defence is required for all cookie-authenticated state-changing routes before production.
- Login throttling, account deactivation and session revocation are required.

## Authorization
- Enforce role, permission, department and resource scope on the server.
- Never accept a role or department scope from client-supplied fields.
- Doctors must be assigned to the ticket's department; cross-department transfer requires assignment to both departments or an authorized hospital administrator.
- Super Admin platform access does not imply routine access to patient records.
- Public display uses a separate high-entropy device token, stored only as a hash, and returns ticket codes/rooms only.

## Patient privacy
- Minimize collected patient information.
- Never expose names, telephone numbers, date of birth, diagnoses or clinical observations on public displays.
- Do not log patient data, credentials, cookies or tokens.
- Encrypt backups and restrict access.
- Retention, lawful basis, notices, processor contracts and cross-border transfers require hospital/controller review against Tanzania's Personal Data Protection Act, 2022 and applicable regulations.

## Clinical safety
- OQMS is a queue coordination tool, not an EMR or diagnostic system.
- Triage is disabled until an approved hospital protocol, training and escalation policy are supplied.
- The system must never autonomously diagnose or assign clinical priority.

## Release blockers
CSRF, full RBAC/IDOR audit, tested PostgreSQL migrations, backup restore, monitoring, incident response, clinical workflow sign-off and privacy/legal review must pass before production.
