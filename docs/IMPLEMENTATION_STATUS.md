# Implementation Status — OQMS v1.0.0

**Release state: IN DEVELOPMENT — NOT YET APPROVED FOR CLINICAL PRODUCTION.**

## Implemented foundation

| Capability | Status | Evidence |
|---|---|---|
| React/Vite application | PARTIAL | Authenticated role-based app, responsive layout and separate workspace navigation |
| Six workspace experiences | PARTIAL | Super Admin, Hospital Admin, Receptionist, Doctor, Triage Nurse and Public Display entry experiences; some admin functions still need richer UI |
| PostgreSQL / Prisma model | PARTIAL | Relational schema covers users, departments, patients, appointments, visits, queue, triage, staff shifts, notifications, public devices, announcements and audit |
| Initial migration | PARTIAL | Versioned PostgreSQL migration; CI validates schema, deploys migration and seeds role permissions against temporary PostgreSQL |
| Authentication | PARTIAL | Argon2id, session ID rotation, PostgreSQL session store, login throttling, logout and active-account verification |
| Permission catalogue | PARTIAL | Database-backed Permission/RolePermission models, role grant seed script and route-level permission middleware; full object-level authorisation tests remain |
| RBAC / department scope | PARTIAL | Server permission gates, doctor department checks and public device scope; full object-level IDOR audit remains |
| Patient registration/search | PARTIAL | Receptionist/admin endpoints and UI; duplicate review/merge and E2E tests remain |
| Appointment workflow | PARTIAL | Create/list, locked arrival confirmation, linked visit, cancellation/no-show endpoint and UI |
| Walk-in workflow | PARTIAL | Department-bound walk-in visit and queue ticket issue UI |
| Queue allocation | PARTIAL | Tanzania-day unique department/room session key, PostgreSQL row lock, serializable transaction, unique session/sequence and duplicate active ticket check |
| Queue state machine | PARTIAL | Validated transitions, row locks, required reasons and audit history |
| Queue transfer | PARTIAL | Linked source/destination ticket transaction and department-scope checks; UI confirmation prompt needs refinement |
| Department / room / staff administration | PARTIAL | Department, room, staff account, activation, shift and display-device API foundations |
| Triage | PARTIAL | Protocol-gated assessment API, exact approved protocol-version enforcement and nurse workspace; disabled by default pending hospital approval |
| Public display | PARTIAL | One-time device token, hash-at-rest, bearer API, privacy-safe bilingual TV display and scoped Socket.IO events |
| Reports | PARTIAL | Database aggregates and audited CSV export; PDF and richer analytics remain |
| Real-time updates | PARTIAL | Authenticated department-scoped Socket.IO and frontend refresh events; reconnect/load testing remains |
| Audit | PARTIAL | Key patient, appointment, queue, user, department, device and login events; coverage review remains |
| Deployment | PARTIAL | Dockerfiles, Compose stack, Nginx reverse proxy, initial migration and encrypted backup/restore scripts; environment-specific rehearsal required |
| Automated quality | PARTIAL | CI validates Prisma, generates client, deploys migration, runs unit tests and builds frontend; API integration and Playwright suites remain |

## Verification evidence

The GitHub Actions run for commit `dbeb5da1e7b69668f4f9c0c13731b6b29189d63a` passed:
- Prisma schema validation.
- Prisma client generation.
- Initial migration deployment against a temporary PostgreSQL 17 service.
- Existing backend unit tests.
- Frontend production build.

The newer commits must also pass their own CI runs. A prior CI failure was traced to malformed enum line breaks in the schema and was corrected; do not hide failed historical runs.

## Outstanding release blockers

1. Complete permission catalogue and route/object-level RBAC/IDOR audit.
2. CSRF security review and automated tests; current origin/Sec-Fetch-Site guard is a baseline, not a substitute for a complete security assessment.
3. API integration tests for authentication, appointment races, queue concurrency, transfer and admin permissions.
4. Playwright tests for all six workspaces and critical journeys.
5. Password reset, session revocation on account changes, and secure account recovery.
6. Complete staff shift, announcements, notifications and role/permission administration interfaces.
7. Backup/restore drill, monitoring, alerting, incident response and retention runbooks in the target environment.
8. Hospital-approved triage protocol, clinical governance and staff training before enabling triage.
9. Tanzania data-protection review and hospital/controller approval before loading real patient data.
10. Deployment and user acceptance testing in a representative hospital environment.

Do not label OQMS production-ready or load real patient data until these blockers are closed and formally accepted.
