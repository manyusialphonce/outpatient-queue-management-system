import "dotenv/config";
import { prisma } from "../src/db.js";
const permissions=[
 ["PLATFORM_USERS_MANAGE","Create and manage platform-level user accounts"],
 ["PATIENTS_READ","Search and view patient registry records"],
 ["PATIENTS_WRITE","Register patient records"],
 ["PATIENT_DUPLICATES_FLAG","Flag possible duplicate patient records for review"],
 ["PATIENT_DUPLICATES_REVIEW","Review and safely merge duplicate patient records"],
 ["APPOINTMENTS_READ","Read outpatient appointments"],
 ["APPOINTMENTS_WRITE","Create, check in and update appointments"],
 ["QUEUE_SESSIONS_READ","Read queue sessions"],
 ["QUEUE_SESSIONS_MANAGE","Create, pause, resume and close queue sessions"],
 ["QUEUE_TICKETS_READ","Read queue ticket state"],
 ["QUEUE_TICKETS_ISSUE","Issue queue tickets for eligible visits"],
 ["QUEUE_TICKETS_ACT","Call and update assigned queue tickets"],
 ["QUEUE_TICKETS_TRANSFER","Transfer in-progress tickets across assigned departments"],
 ["TRIAGE_ASSESS","Record protocol-governed triage assessments"],
 ["REPORTS_READ","Read operational reports"],
 ["REPORTS_EXPORT","Export operational reports"],
 ["ADMIN_DEPARTMENTS","Manage departments and consultation rooms"],
 ["ADMIN_STAFF","Manage staff accounts and shifts"],
 ["ADMIN_DISPLAY","Manage public queue display devices"],
 ["ADMIN_ANNOUNCEMENTS","Publish bilingual queue announcements"],
 ["AUDIT_READ","Read permitted audit events"],
 ["NOTIFICATIONS_READ","Read and update own notifications"]
];
const grants={
 SUPER_ADMIN:["PLATFORM_USERS_MANAGE","AUDIT_READ","NOTIFICATIONS_READ"],
 HOSPITAL_ADMIN:permissions.map(x=>x[0]).filter(x=>x!=="PLATFORM_USERS_MANAGE"&&x!=="TRIAGE_ASSESS"),
 RECEPTIONIST:["PATIENTS_READ","PATIENTS_WRITE","PATIENT_DUPLICATES_FLAG","APPOINTMENTS_READ","APPOINTMENTS_WRITE","QUEUE_SESSIONS_READ","QUEUE_TICKETS_READ","QUEUE_TICKETS_ISSUE","NOTIFICATIONS_READ"],
 DOCTOR:["QUEUE_SESSIONS_READ","QUEUE_TICKETS_READ","QUEUE_TICKETS_ACT","QUEUE_TICKETS_TRANSFER","NOTIFICATIONS_READ"],
 TRIAGE_NURSE:["TRIAGE_ASSESS","NOTIFICATIONS_READ"]
};
try{
 const ids={};
 for(const [code,description] of permissions){
  const p=await prisma.permission.upsert({where:{code},update:{description},create:{code,description}});
  ids[code]=p.id;
 }
 for(const [role,codes] of Object.entries(grants)){
  for(const code of codes){
   await prisma.rolePermission.upsert({where:{role_permissionId:{role,permissionId:ids[code]}},update:{},create:{role,permissionId:ids[code]}});
  }
 }
 console.log("OQMS role permissions seeded.");
}finally{await prisma.$disconnect();}
