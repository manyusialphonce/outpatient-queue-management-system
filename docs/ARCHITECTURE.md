# OQMS Architecture

OQMS v1.0.0 is a modular monolith: React/Vite client, versioned Express API, Prisma data layer and PostgreSQL source of truth.

## Modules
Identity and access; patient registry; appointments and visits; queue operations; department and room operations; optional triage; notifications and public display; reporting and audit.

## Workflow
Registration → appointment arrival confirmation or walk-in → patient visit → optional approved triage → ticket allocation → waiting → called → in progress → completed or transferred.

Queue numbers must be allocated inside a PostgreSQL transaction with a row lock and unique (sessionId, sequence) constraint. A transfer must preserve the source ticket and create a linked destination ticket in an open session.

## Privacy and time
Store timestamps as UTC and display using Africa/Dar_es_Salaam. Public screens may show ticket identifiers and room/counter only, never patient names, phone numbers or clinical notes.

## Constraints
- Enforce role and department scope on the server.
- Super Admin platform access does not grant routine patient-record access.
- Triage is disabled by default until an approved hospital protocol is supplied.
- Socket subscriptions must be authenticated and department-scoped before production.
- The product is not an EMR and must minimize patient data.
