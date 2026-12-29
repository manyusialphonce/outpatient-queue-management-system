# OQMS v1.0.0 Acceptance Test Plan

These are required acceptance cases. A case is not marked passed until it is executed in CI or a controlled test environment and evidence is retained.

## Identity and access
1. Valid active user can log in and receives a rotated session.
2. Invalid credentials return a generic error; password is never logged.
3. Deactivated user is rejected on next protected request.
4. Deactivation and role/department changes revoke stored sessions.
5. Unauthenticated user cannot register/search patients, read queues or access admin routes.
6. Super Admin cannot use patient registry endpoints.
7. Hospital Admin cannot create another Hospital Admin.
8. Doctor cannot access an unassigned department or ticket.
9. Doctor transfer is rejected unless assigned to both source and destination departments.
10. Cross-origin state-changing request is rejected.

## Patient and appointment workflow
1. Receptionist registers patient with unique patient number.
2. Duplicate patient number is rejected without data loss.
3. Patient creation checks possible duplicates using name plus date of birth or phone.
4. Receptionist can flag a possible duplicate; Hospital Admin can dismiss or merge it.
5. A merge moves appointment and visit history to the canonical patient and marks the candidate inactive without deleting the historical record.
6. Appointment can only reference an existing patient and active department.
4. Appointment arrival is confirmed once; concurrent duplicate check-in does not create duplicate visit.
5. Walk-in visit requires existing patient and active department.
6. Visit is routed only to a queue session in the same department.

## Queue integrity
1. Concurrent ticket allocation never duplicates sequence within a session.
2. Duplicate active ticket for the same visit/session is rejected.
3. Invalid state transition is rejected.
4. No-show, skipped, cancelled and on-hold transitions require a reason.
5. Queue actions create status history and audit records.
6. Transfer requires in-progress source ticket, open destination session and reason.
7. Transfer preserves source and creates a linked destination ticket with a new destination sequence.
8. Closing a queue session prevents new ticket issue.

## Triage and public display
1. Triage endpoints reject access while feature flag is false.
2. When enabled, triage nurse can access only own department's pending visits.
3. Assessment requires the exact configured approved protocol version and nurse-selected priority; mismatched or unconfigured protocol versions are rejected.
4. Triage priority influences queue ordering without making a diagnosis.
5. Invalid/revoked display token is rejected.
6. Display API and Socket.IO never expose patient identifiers.
7. Display only receives events for its registered department.
8. English/Kiswahili announcements display correctly.

## Reporting and operations
1. Dashboard metrics are database-backed and scoped by role.
2. CSV export is audited and excludes patient identifiers.
3. Notifications can only be read/marked by their owner.
4. Encrypted backup is created and restored in an isolated environment.
5. Docker deployment starts behind a trusted TLS reverse proxy.
