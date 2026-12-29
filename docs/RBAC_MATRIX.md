# Role-Based Access Control Matrix

All permissions are enforced by the backend through the seeded Permission and RolePermission catalogue plus route-level role and department scope. UI navigation is presentation only and is never an authorization boundary.

| Capability | Super Admin | Hospital Admin | Receptionist | Doctor | Triage Nurse | Public Display |
|---|---:|---:|---:|---:|---:|---:|
| Platform user governance | Yes | No | No | No | No | No |
| Hospital staff accounts | Limited platform setup | Yes | No | No | No | No |
| Hospital departments and rooms | No | Yes | No | No | No | No |
| Patient register/search | No | Yes | Yes | No | Protocol-scoped assessment only | No |
| Flag possible duplicate | No | Yes | Yes | No | No | No |
| Review/merge duplicate patient records | No | Yes | No | No | No | No |
| Appointment create/list/check-in | No | Yes | Yes | No | No | No |
| Walk-in visit creation | No | Yes | Yes | No | No | No |
| Queue session create/pause/resume/close | No | Yes | Read | No | No | No |
| Queue ticket issue | No | Yes | Yes | No | No | No |
| Queue ticket state actions | No | Override/admin | No | Assigned department | No | No |
| Queue transfer | No | Yes | No | Assigned source and destination departments | No | No |
| Triage assessment | No | No | No | No | Approved department/protocol only | No |
| Reports and CSV export | Platform audit only | Yes | No | No | No | No |
| Staff shifts and announcements | No | Yes | No | No | No | Read announcements |
| Public display device management | No | Yes | No | No | No | No |
| Audit activity | Platform audit | Hospital audit | No | No | No | No |
| Notifications | Own | Own | Own | Own | Own | No |
| Public queue projection | No | No | No | No | No | Own registered department only |

## Enforcement rules

- SUPER_ADMIN cannot access patient registry or clinical queue records through the patient/queue APIs.
- HOSPITAL_ADMIN is the hospital operational administrator; actions are audited.
- RECEPTIONIST can create patient visits and issue tickets, but cannot change clinical queue status.
- DOCTOR must have an active DoctorAssignment for every department accessed. Transfers require active assignment to both source and destination departments.
- TRIAGE_NURSE requires `TRIAGE_ENABLED=true` and an assigned department. Priority is manually selected by the nurse under a named approved protocol; OQMS does not diagnose.
- Public display uses a cryptographically random device token. It can read only its registered department's privacy-safe queue projection.
- User role and department are loaded from the database for protected requests; client-supplied roles are ignored.
- User deactivation or role/department update revokes stored sessions.
