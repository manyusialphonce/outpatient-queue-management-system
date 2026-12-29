# Outpatient Queue Management System (OQMS)

**Release target:** v1.0.0  
**Engineering standard:** MANYUSI ENGINEERING STANDARD (MES) v1.0.0  
**Product:** Single-hospital outpatient operations and queue coordination.

OQMS coordinates patient registration, appointment arrival, visits, outpatient queue allocation, consultation flow, triage when a hospital-approved protocol is enabled, operational reporting and privacy-safe public queue displays. OQMS is **not an electronic medical record (EMR)** and is not a diagnostic system.

The workspace navigation and key dashboard labels support English/Kiswahili switching. Public queue announcements support both languages.

## Role workspaces

- **SUPER_ADMIN:** platform governance, account access and audit activity; no automatic patient-record access.
- **HOSPITAL_ADMIN:** departments, rooms, staff, queue sessions, reports, public display devices and hospital audit.
- **RECEPTIONIST:** patient registration/search, appointment creation, arrival confirmation, walk-in visits and ticket issue.
- **DOCTOR:** assigned-department queue worklist, call/start/pause/complete/no-show and controlled transfer.
- **TRIAGE_NURSE:** protocol-governed assessment only when `TRIAGE_ENABLED=true`; disabled by default and requires the hospital-approved `TRIAGE_PROTOCOL_VERSION` when enabled.
- **PUBLIC DISPLAY:** device-token authenticated read-only TV view. Shows ticket numbers, room and announcements only, never patient names or contact details.

## Technology

React 19, Vite, Tailwind CSS 4, Node.js 22 LTS, Express 5, Zod, Argon2id, PostgreSQL 17, Prisma 6, database-backed Permission/RolePermission RBAC, Socket.IO, Recharts and the Node test runner.

## Repository structure

```
frontend/                         React application and role workspaces
backend/                          Express API, Prisma schema, migrations and tests
backend/prisma/migrations/        Versioned PostgreSQL migrations
docs/                             Architecture, API, security and release status
infra/                            Docker, Nginx reverse proxy, backup and restore
.github/workflows/                Continuous integration
```

## Docker deployment (Ubuntu / Linux)

1. Install Docker Engine and the Docker Compose plugin.
2. Copy `.env.example` to `.env` in the repository root.
3. Replace all placeholder passwords and secrets. Keep `TRIAGE_ENABLED=false`.
4. Start the stack:

```bash
docker compose --env-file .env -f infra/docker-compose.yml up -d --build
```

5. Provision the initial administrator once. Set bootstrap values in the protected deployment `.env`, then run:

```bash
docker compose --env-file .env -f infra/docker-compose.yml exec backend npm run admin:create
```

6. Remove the bootstrap password from `.env` after provisioning and restart the backend.
7. Check `http://localhost:8080/api/v1/health`.

TLS must be provided by a trusted HTTPS reverse proxy/load balancer for production. Do not expose plain HTTP directly to the public internet.

## Local development (Ubuntu / Windows)

Requirements: Node.js 22 LTS, npm and PostgreSQL 17.

1. Copy `backend/.env.example` to `backend/.env`.
2. Set `DATABASE_URL`, a unique `SESSION_SECRET` (32+ characters), and `CORS_ORIGIN=http://localhost:5173`.
3. Keep `TRIAGE_ENABLED=false` unless an approved hospital protocol exists.
4. Initialise and start the backend:

```bash
cd backend
npm install
npx prisma validate
npx prisma generate
npx prisma migrate deploy
npm run permissions:seed
npm run admin:create
npm run dev
```

Set `BOOTSTRAP_EMAIL`, `BOOTSTRAP_NAME` and a strong `BOOTSTRAP_PASSWORD` (14+ characters) before running `npm run admin:create`. The script refuses to overwrite an existing account. Remove the bootstrap password after provisioning.

5. In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal. Vite proxies `/api` and `/socket.io` to `http://localhost:4000`.

## Queue safety

- A unique department/room/Tanzania-day session key prevents duplicate daily sessions; PostgreSQL row locks and unique `(sessionId, sequence)` protect ticket numbering under concurrency.
- A visit must belong to the queue session's department.
- Duplicate active tickets for the same visit/session are rejected.
- Ticket transitions are validated and audited; reasons are required for no-show, skipped, cancelled and on-hold states.
- Transfers preserve the source ticket and create a linked destination ticket in an open session.
- Public display payloads exclude patient identifiers.

## CI

GitHub Actions validates Prisma, generates the client, deploys the initial migration to a temporary PostgreSQL 17 service, runs backend tests and builds the frontend.

See [Implementation status](docs/IMPLEMENTATION_STATUS.md), [Architecture](docs/ARCHITECTURE.md), [API reference](docs/API_REFERENCE.md), [Security](docs/SECURITY.md), [RBAC matrix](docs/RBAC_MATRIX.md), [Acceptance test plan](docs/ACCEPTANCE_TESTS.md) and [Operations](docs/OPERATIONS.md).

## Release warning

A green build is not proof of clinical production readiness. Complete the outstanding RBAC/IDOR and CSRF review, API and browser end-to-end tests, backup/restore drill, monitoring and incident-response runbooks, hospital protocol sign-off, privacy review and operational acceptance before using real patient data.
