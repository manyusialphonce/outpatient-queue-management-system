# Implementation Status — OQMS v1.0.0

**Status:** Development foundation in progress. Not production-ready.

| Area | Status | Evidence / remaining work |
|---|---|---|
| Repository and baseline documentation | PARTIAL | README, architecture, decisions, API and security docs committed |
| React/Vite application shell | PARTIAL | Six workspace entry points exist; distinct dashboard IA and operational flows remain |
| PostgreSQL/Prisma data model | NEEDS VERIFICATION | Initial schema committed; run Prisma validation and create reviewed migrations |
| Queue number allocation | PARTIAL | Transactional row lock and unique session/sequence constraint implemented; concurrency integration tests required |
| Queue state transitions | PARTIAL | Initial transition service and unit tests; role/action policy tests required |
| Authentication | PARTIAL | Argon2id login, logout/me routes, PostgreSQL session store and login rate limit; CSRF and end-to-end tests remain |
| Initial administrator provisioning | PARTIAL | Environment-driven one-time bootstrap script; operational runbook and tested deployment required |
| RBAC and department scope | PARTIAL | Basic role middleware and doctor department checks; permission model and full IDOR audit required |
| Patient registration/search | PARTIAL | Authenticated receptionist/admin API; duplicate review, pagination and UI remain |
| Appointment and walk-in check-in | PARTIAL | Appointment creation/list, atomic arrival confirmation and walk-in visit API added; workflow UI and tests remain |
| Queue session administration | PARTIAL | Admin create/list/pause/resume/close endpoints added; lifecycle and authorization tests remain |
| Queue transfer | MISSING | Must preserve source ticket and link destination ticket with reason and audit |
| Triage | MISSING | Feature flag planned; disabled by default |
| Public display | MISSING | Privacy-safe read-only device authentication and live display required |
| Reporting | MISSING | Implement database-backed metrics only |
| Real-time events | MISSING | Socket.IO auth, scoped rooms, reconnect and recovery required |
| Automated tests | PARTIAL | Queue transition unit tests committed; API, DB concurrency and browser tests required |
| Deployment | PARTIAL | Compose database service and environment examples committed; app containers, migrations, backups and runbooks required |

## Verification commands
From backend/:
- npm install
- npx prisma validate
- npx prisma generate
- npm test

From frontend/:
- npm install
- npm run build

These commands have not yet been executed in a provisioned environment. Do not interpret the existence of source files as successful build or runtime verification.
