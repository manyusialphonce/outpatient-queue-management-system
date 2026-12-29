# Security and Privacy Baseline

## Required controls
- Hash passwords with a modern password hashing algorithm (Argon2id preferred).
- Use server-managed sessions with HttpOnly, Secure (production), SameSite cookies, bounded lifetime and revocation.
- Add CSRF protection for cookie-authenticated state-changing requests before production.
- Apply rate limits to authentication and sensitive endpoints.
- Validate all request input at the API boundary.
- Enforce role and department scope on the server; never trust client-provided roles.
- Use Helmet, strict CORS allowlists and TLS in production.
- Prevent IDOR by checking ownership/assignment scope on every object access.
- Keep audit events for privileged operations and queue state transitions.
- Redact credentials and patient data from logs.
- Encrypt backups and restrict access to backup storage.
- Keep secrets in environment/secret management, not Git.

## Privacy
Public queue screens may show ticket numbers and room/counter labels only. They must not show patient names, telephone numbers, dates of birth, diagnoses or other identifying details.

The Tanzania Personal Data Protection Act, 2022 is an initial legal reference. The hospital/controller must confirm lawful basis, notices, retention schedule, processor agreements, cross-border transfer controls and applicable regulatory requirements with qualified counsel and the relevant authority before production.

## Production gate
The current repository is a development foundation. Do not deploy it with real patient data until authentication, CSRF, session persistence, complete RBAC/IDOR tests, backups, monitoring, incident response and privacy review are completed.
