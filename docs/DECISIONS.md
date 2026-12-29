# Product Decisions

1. v1.0.0 targets one hospital; preserve extensibility without implementing multi-tenancy.
2. Triage remains disabled by default until an approved hospital protocol is supplied.
3. Audio announcements are excluded from v1.0.0.
4. Printing uses browser print and dedicated print CSS.
5. PostgreSQL is the source of truth for queue numbers and state.
6. Public display is a restricted device identity, not a human role.
7. OQMS is not an EMR.
8. Ubuntu on-premise is a primary target; cloud deployment remains supported.
9. Store timestamps in UTC and present them in Africa/Dar_es_Salaam.
