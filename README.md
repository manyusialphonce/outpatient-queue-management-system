# Outpatient Queue Management System (OQMS)

**Version:** 1.0.0  
**Engineering standard:** MANYUSI ENGINEERING STANDARD (MES) v1.0.0  
**Product scope:** Single-hospital outpatient operations, with an extensible modular-monolith architecture.

OQMS coordinates outpatient arrival, registration, appointment confirmation, queue allocation, clinical queue handling, operational reporting, and public queue display. It is not an electronic medical record (EMR).

## Product principles
- PostgreSQL is the source of truth; queue numbers are allocated transactionally.
- Authorization is enforced by the API, not by client-side role labels.
- Patient data is minimized and excluded from public queue displays.
- Every consequential queue transition is validated and auditable.
- No fabricated metrics, placeholder actions presented as working, or secrets in source control.
- Triage is feature-flagged and disabled by default pending an approved hospital protocol.

## v1.0.0 roles
- RECEPTIONIST — patient registration, appointment arrival, check-in, ticket issue and permitted corrections.
- DOCTOR — assigned clinical queue actions only.
- HOSPITAL_ADMIN — hospital operations and controlled overrides.
- SUPER_ADMIN — platform administration; no automatic access to patient records.
- TRIAGE_NURSE — triage workflow only when the feature is explicitly enabled.
- PUBLIC_DISPLAY — restricted read-only device identity, not a human account role.

## Queue lifecycle
Registration → Check-in → (optional approved triage) → Queue allocation → Waiting → Called → In progress → Completed / Transferred.

Ticket states: WAITING, CALLED, IN_PROGRESS, PAUSED, COMPLETED, NO_SHOW, RECALLED, SKIPPED, CANCELLED, TRANSFERRED, ON_HOLD.

Queue sequence allocation must use PostgreSQL transaction/locking and a unique constraint on (sessionId, sequence). Transfers preserve the source ticket and create a linked destination ticket.

## Technology
- Frontend: React, Vite, JavaScript ES modules, Tailwind CSS, React Router, Lucide, Recharts.
- Backend: Node.js LTS, Express, JavaScript ES modules, Zod, Socket.IO.
- Data: PostgreSQL and Prisma migrations.
- Quality: Vitest, Supertest, Playwright, ESLint and Prettier.

## Repository layout
```
frontend/       React application and role-specific dashboards
backend/        Express API, Prisma schema, migrations and tests
docs/           architecture, API, security and operational documentation
infra/          deployment configuration
```

## Development
Copy `.env.example` to local `.env` files and provide environment-specific values. Never commit credentials, patient records, database dumps, session secrets, or real production data.

The project is being implemented in verified increments. See [Implementation status](docs/IMPLEMENTATION_STATUS.md) and [Architecture](docs/ARCHITECTURE.md).

## Local setup
Requirements: Node.js LTS, npm, PostgreSQL.

1. Install dependencies in `backend/` and `frontend/`.
2. Configure the backend environment from `.env.example`.
3. Run Prisma generation and migrations after configuring PostgreSQL.
4. Start the API and Vite development server.

Exact scripts and environment requirements will be documented alongside each implemented module.
