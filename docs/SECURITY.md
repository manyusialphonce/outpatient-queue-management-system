# Security and Privacy Baseline

- Hash passwords with Argon2id.
- Use server-managed PostgreSQL sessions with HttpOnly, SameSite and production Secure cookies, bounded lifetime and revocation.
- Add CSRF protection for cookie-authenticated state-changing requests before production.
- Rate-limit authentication and sensitive endpoints.
- Validate all request input; enforce role and department scope server-side.
- Use Helmet, strict CORS allowlists and TLS in production.
- Prevent IDOR on every object access.
- Audit privileged operations and queue transitions.
- Redact credentials and patient data from logs.
- Encrypt backups and restrict backup access.
- Never commit secrets, patient records or database dumps.

Public queue screens must not show names, telephone numbers, dates of birth, diagnoses or other identifying details.

The Tanzania Personal Data Protection Act, 2022 is an initial legal reference. The hospital/controller must confirm lawful basis, notices, retention, processor agreements, cross-border transfer controls and regulatory requirements with qualified counsel and the relevant authority before production.

Do not deploy with real patient data until authentication, CSRF, full RBAC/IDOR tests, backups, monitoring, incident response and privacy review are completed.
