# Implementation Status — OQMS v1.0.0

**Release state: IN DEVELOPMENT — NOT YET APPROVED FOR CLINICAL PRODUCTION.**

## Implemented foundation

| Capability | Status | Evidence / remaining work |
|---|---|---|
| React/Vite application | PARTIAL | Authenticated responsive app, six role-specific workspace navigation/content areas and English/Kiswahili navigation/major labels; complete translation and usability review remain |
| Six workspace experiences | PARTIAL | Super Admin, Hospital Admin, Receptionist, Doctor, Triage Nurse and Public Display; some admin functions need richer UI and acceptance testing |
| PostgreSQL / Prisma model | PARTIAL | Relational schema covers users, permissions, departments, patients, appointments, visits, queue, triage, staff shifts, notifications, public devices, announcements and audit |
| Initial migration | PARTIAL | Versioned PostgreSQL migration; CI validates schema, deploys migration and seeds permissions against PostgreSQL 17 |
| Authentication | PARTIAL | Argon2id, session ID rotation, PostgreSQL session store, login throttling, logout, active-account checks and session revocation on admin account/role changes; password recovery remains |
| Permission catalogue | PARTIAL | Database-backed Permission/RolePermission models, seed script and route-level permission middleware; Super Admin permission matrix UI is implemented; full grant-change acceptance tests remain |
| RBAC / department scope | PARTIAL | Server permission gates, doctor department checks, public device scope and Super Admin patient-data separation; full object-level IDOR audit remains |
| Patient registration/search | PARTIAL | Receptionist/admin endpoints, possible-duplicate detection, flagging and history-preserving admin merge UI; full IDOR and edge-case testing remains |
| Appointment workflow | PARTIAL | Create/list, locked arrival confirmation, linked visit, cancellation/no-show endpoint and UI; race-condition integration tests remain |
| Walk-in workflow | PARTIAL | Department-bound walk-in visit and queue ticket issue UI |
| Queue allocation | PARTIAL | Tanzania-day unique department/room session key, PostgreSQL row lock, serializable transaction with retry, unique session/sequence and duplicate active ticket check |
| Queue state machine | PARTIAL | Validated transitions, row locks, required reasons, audit history and call/recall/skip/hold/pause/resume/complete actions |
| Queue transfer | PARTIAL | Linked source/destination ticket transaction, destination doctor notification and department-scope checks; UI still uses a confirmation prompt rather than a session picker |
| Department / room / staff administration | PARTIAL | Department, room, staff account, role change, activation, shift scheduling and overlap prevention; full administration acceptance tests remain |
| Triage | PARTIAL | Protocol-gated assessment API with exact configured protocol-version enforcement; disabled by default pending hospital approval |
| Public display | PARTIAL | One-time device token, hash-at-rest, bearer API, privacy-safe bilingual TV display and scoped Socket.IO events |
| Reports | PARTIAL | Database aggregates, seven-day throughput chart, department comparison and audited CSV export; PDF and broader analytics remain |
| Real-time updates | PARTIAL | Authenticated, permission-checked department-scoped Socket.IO and frontend refresh events; reconnect/load testing remains |
| Audit | PARTIAL | Key patient, appointment, queue, user, department, device and login events; coverage review remains |
| Deployment | PARTIAL | Dockerfiles, Compose stack, Nginx reverse proxy, health checks, migration/permission seeding and encrypted backup/restore scripts; target-environment rehearsal remains |
| Automated quality | PARTIAL | CI runs Prisma validation/generation/migration, permission seeding, backend tests, frontend build, Compose validation and Docker image builds; Playwright/browser E2E suite remains |

## Verification

- Backend unit/API/permission/timezone/queue-concurrency/patient-duplicate-merge tests are in the CI suite (14 tests passed on the duplicate-merge commit).
- Frontend production build is checked in CI.
- Docker Compose configuration and backend/frontend image builds are checked in CI.
- Do not treat a queued or running workflow as passed. Check the latest run attached to the current main commit before release.
- Historical failed CI runs are retained; later successful runs do not erase that history.

## Outstanding release blockers

1. Additional duplicate-record edge-case tests, including repeated/reversed flags and merge conflicts.
2. Full object-level RBAC/IDOR audit across every resource and route.
3. Complete CSRF security review and automated abuse tests; the current origin/Sec-Fetch-Site guard is only a baseline.
4. Appointment race tests, queue transfer integration tests and broader admin/API integration coverage; current suite includes queue concurrency, permission boundaries and duplicate merge tests.
5. Playwright tests for all six workspaces and critical patient/queue journeys.
6. Password reset/account recovery.
7. Permission-grant change audit and acceptance tests, including prevention of Super Admin patient-data escalation.
8. PDF reporting and fuller analytics if required by the hospital.
9. Backup/restore drill, monitoring, alerting, incident response and retention runbooks in the target environment.
10. Hospital-approved triage protocol, clinical governance and staff training before enabling triage.
11. Tanzania data-protection review and hospital/controller approval before loading real patient data.
12. Deployment and user acceptance testing in a representative hospital environment.

Do not label OQMS production-ready or load real patient data until these blockers are closed and formally accepted.
