import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import argon2 from "argon2";
import request from "supertest";
import { app } from "../src/app.js";
import { prisma } from "../src/db.js";

test("seeded role permissions are enforced by the API",async()=>{
 const suffix=randomUUID();
 const password="OQMS-Test-Password-2026!";
 const passwordHash=await argon2.hash(password);
 const roles=["SUPER_ADMIN","HOSPITAL_ADMIN","RECEPTIONIST","DOCTOR","TRIAGE_NURSE"];
 const users=[];
 try{
  for(const role of roles){
   users.push(await prisma.user.create({data:{email:role.toLowerCase()+"-"+suffix+"@example.test",fullName:"OQMS "+role,passwordHash,role,active:true},select:{id:true,email:true,role:true}}));
  }
  const agents={};
  for(const user of users){
   const agent=request.agent(app);
   const login=await agent.post("/api/v1/auth/login").send({email:user.email,password});
   assert.equal(login.status,200,roleMessage(user.role,"login"));
   agents[user.role]=agent;
  }
  const receptionistPatients=await agents.RECEPTIONIST.get("/api/v1/patients?q=unmatched-test-patient");
  assert.equal(receptionistPatients.status,200,"receptionist should have PATIENTS_READ");
  assert.ok(Array.isArray(receptionistPatients.body.data));
  const hospitalPatients=await agents.HOSPITAL_ADMIN.get("/api/v1/patients?q=unmatched-test-patient");
  assert.equal(hospitalPatients.status,200,"Hospital Admin should have PATIENTS_READ");
  for(const role of ["SUPER_ADMIN","DOCTOR","TRIAGE_NURSE"]){
   const response=await agents[role].get("/api/v1/patients?q=unmatched-test-patient");
   assert.equal(response.status,403,role+" must not have PATIENTS_READ");
   assert.ok(["PERMISSION_REQUIRED","FORBIDDEN"].includes(response.body.error));
  }
  const superUsers=await agents.SUPER_ADMIN.get("/api/v1/admin/users");
  assert.equal(superUsers.status,200,"Super Admin should have PLATFORM_USERS_MANAGE");
  const permissionList=await agents.SUPER_ADMIN.get("/api/v1/admin/permissions");
  assert.equal(permissionList.status,200,"Super Admin can review the permission matrix");
  const unsafeGrant=await agents.SUPER_ADMIN.patch("/api/v1/admin/permissions/PATIENTS_READ").send({roles:["SUPER_ADMIN","RECEPTIONIST"]});
  assert.equal(unsafeGrant.status,400,"Super Admin must not grant itself patient-record access");
  const receptionistAdmin=await agents.RECEPTIONIST.get("/api/v1/admin/users");
  assert.equal(receptionistAdmin.status,403);
  const disabled=await agents.SUPER_ADMIN.patch("/api/v1/admin/users/"+users.find(user=>user.role==="RECEPTIONIST").id+"/active").send({active:false});
  assert.equal(disabled.status,200);
  const revoked=await agents.RECEPTIONIST.get("/api/v1/auth/me");
  assert.equal(revoked.status,401,"deactivation should revoke the stored session");
  const doctorUser=users.find(user=>user.role==="DOCTOR");
  const roleChanged=await agents.SUPER_ADMIN.patch("/api/v1/admin/users/"+doctorUser.id).send({role:"RECEPTIONIST"});
  assert.equal(roleChanged.status,200);
  const roleSessionRevoked=await agents.DOCTOR.get("/api/v1/auth/me");
  assert.equal(roleSessionRevoked.status,401,"role changes should revoke the stored session");
  await Promise.all(Object.values(agents).map(agent=>agent.post("/api/v1/auth/logout")));
 }finally{
  await prisma.user.deleteMany({where:{id:{in:users.map(user=>user.id)}}});
 }
});

function roleMessage(role,action){return role+" should be able to "+action;}
