# Product Decisions

1. v1.0.0 targets one hospital. Keep the schema extensible for future multi-hospital support without implementing multi-tenancy now.
2. Triage is included as a planned module behind a feature flag and remains disabled by default until an approved hospital protocol is supplied.
3. Audio announcements are excluded from v1.0.0.
4. Printing uses browser print with dedicated print CSS and standard office printers.
5. PostgreSQL is the source of truth for queue numbers and state.
6. The public queue display is a restricted device identity, not a human RBAC role.
7. The system is not an EMR and must not store unnecessary clinical records.
8. On-premise Ubuntu is a primary deployment target; cloud deployment must remain supported.
9. All dates are stored in UTC and presented in Africa/Dar_es_Salaam.
