# Implementation Status — OQMS v1.0.0

**Release state: IN DEVELOPMENT — NOT APPROVED FOR CLINICAL PRODUCTION.**

| Capability | Current state | Completion evidence still required |
|---|---|---|
| React/Vite app foundation | PARTIAL | Complete role-specific screens, workflows and browser verification |
| Six workspace identities | PARTIAL | Unique information architecture, authorization, workflows and responsive tests |
| PostgreSQL data model | PARTIAL | Validate schema, migration, restore and integration tests |
| Authentication | PARTIAL | CSRF, session revocation, password reset and security tests |
| RBAC / IDOR prevention | PARTIAL | Full permission matrix, route-by-route object scope tests |
| Patient registration/search | PARTIAL | Duplicate resolution, privacy review, pagination and UI |
| Appointment arrival / walk-in | PARTIAL | Race-safe check-in, UI and API tests |
| Queue session lifecycle | PARTIAL | Atomic state changes, UI and integration tests |
| Queue allocation / transitions | PARTIAL | Retry policy, concurrency test against PostgreSQL and audit review |
| Ticket transfer | PARTIAL | Verify relationship migration, authorization and concurrent transfer tests |
| Triage | DATA MODEL ONLY | Approved hospital protocol, feature flag, nurse UI, API and audit |
| Public display | DATA MODEL ONLY | Device registration, token rotation, privacy-safe API, realtime UI |
| Reports / analytics | MISSING | Database-backed metrics, export authorization and tests |
| Realtime updates | MISSING | Authenticated Socket.IO, scoped rooms and reconnect recovery |
| Admin / staff / departments | MISSING | CRUD, permission checks, audit and validation |
| Deployment / operations | PARTIAL | App containers, migrations, backup restore, monitoring and runbooks |
| Automated quality gates | PARTIAL | CI green on latest commit, lint, API/integration and Playwright suites |

No item is marked DONE solely because a schema model or placeholder screen exists. See the CI workflow for automated checks. Production readiness requires a hospital-approved privacy, clinical safety and operational review.
