# Implementation Status — OQMS v1.0.0

**Status:** Foundation in progress. This is not a production-ready release.

| Area | Status | Evidence / remaining work |
|---|---|---|
| Repository and baseline documentation | PARTIAL | README and initial architecture/security docs committed |
| React/Vite application shell | PARTIAL | Six workspace entry points exist; distinct dashboard IA and operational flows remain |
| PostgreSQL/Prisma data model | NEEDS VERIFICATION | Initial schema committed; run Prisma validation and create reviewed migrations |
| Queue number allocation | PARTIAL | Transactional row lock and unique session/sequence constraint implemented; concurrency integration tests required |
| Queue state transitions | PARTIAL | Initial transition service and unit tests; role/action policy tests required |
| Authentication | MISSING | Secure login, logout, session store and CSRF protection not yet completed |
| RBAC and department scope | PARTIAL | Basic role middleware and doctor department checks; permission model and full IDOR audit required |
| Patient registration | MISSING | Schema exists; API and UI not yet implemented |
| Appointment arrival | MISSING | Schema exists; API and UI not yet implemented |
| Queue transfer | MISSING | Must preserve source ticket and link destination ticket with reason and audit |
| Triage | MISSING | Feature flag planned; disabled by default |
| Public display | MISSING | Privacy-safe read-only device authentication and live display required |
| Reporting | MISSING | Implement database-backed metrics only |
| Real-time events | MISSING | Socket.IO auth, scoped rooms, reconnect and recovery required |
| Automated tests | PARTIAL | Queue transition unit tests committed; API, DB concurrency and browser tests required |
| Deployment | PARTIAL | Environment example committed; Compose, migrations, backups and runbooks required |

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
