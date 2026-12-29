import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import argon2 from "argon2";
import request from "supertest";
import { app } from "../src/app.js";
import { prisma } from "../src/db.js";

test("duplicate patient review merges records without losing visit or appointment history",async()=>{
 const suffix=randomUUID(),password="OQMS-Duplicate-Test-Password!";
 let department,receptionist,admin,source,candidate,visit,appointment,flag;
 try{
  department=await prisma.department.create({data:{name:"Duplicate Test Department "+suffix}});
  const passwordHash=await argon2.hash(password);
  receptionist=await prisma.user.create({data:{email:"dup-rec-"+suffix+"@example.test",fullName:"Duplicate Test Receptionist",passwordHash,role:"RECEPTIONIST",active:true}});
  admin=await prisma.user.create({data:{email:"dup-admin-"+suffix+"@example.test",fullName:"Duplicate Test Admin",passwordHash,role:"HOSPITAL_ADMIN",active:true}});
  source=await prisma.patient.create({data:{patientNo:"DUPS-"+suffix.slice(0,8),fullName:"Canonical Test Patient",dateOfBirth:new Date("1990-01-01")}});
  candidate=await prisma.patient.create({data:{patientNo:"DUPC-"+suffix.slice(0,8),fullName:"Canonical Test Patient",dateOfBirth:new Date("1990-01-01")}});
  visit=await prisma.patientVisit.create({data:{patientId:candidate.id,departmentId:department.id}});
  appointment=await prisma.appointment.create({data:{patientId:candidate.id,departmentId:department.id,scheduledAt:new Date(Date.now()+86400000)}});
  const rec=request.agent(app);
  assert.equal((await rec.post("/api/v1/auth/login").send({email:receptionist.email,password})).status,200);
  const created=await rec.post("/api/v1/patients/"+source.id+"/duplicate-flags").send({candidatePatientId:candidate.id,reason:"Same full name and date of birth"});
  assert.equal(created.status,201);
  flag=created.body.data;
  const hospital=request.agent(app);
  assert.equal((await hospital.post("/api/v1/auth/login").send({email:admin.email,password})).status,200);
  const list=await hospital.get("/api/v1/admin/patient-duplicate-flags");
  assert.equal(list.status,200);
  assert.equal(list.body.data.length,1);
  const merged=await hospital.patch("/api/v1/admin/patient-duplicate-flags/"+flag.id).send({status:"MERGED"});
  assert.equal(merged.status,200);
  const [updatedPatient,updatedVisit,updatedAppointment]=await Promise.all([
   prisma.patient.findUnique({where:{id:candidate.id}}),
   prisma.patientVisit.findUnique({where:{id:visit.id}}),
   prisma.appointment.findUnique({where:{id:appointment.id}})
  ]);
  assert.equal(updatedPatient.active,false);
  assert.equal(updatedPatient.mergedIntoId,source.id);
  assert.equal(updatedVisit.patientId,source.id);
  assert.equal(updatedAppointment.patientId,source.id);
  await Promise.all([rec.post("/api/v1/auth/logout"),hospital.post("/api/v1/auth/logout")]);
 }finally{
  if(flag)await prisma.patientDuplicateFlag.deleteMany({where:{id:flag.id}});
  if(appointment)await prisma.appointment.deleteMany({where:{id:appointment.id}});
  if(visit)await prisma.patientVisit.deleteMany({where:{id:visit.id}});
  if(source||candidate)await prisma.patient.deleteMany({where:{id:{in:[source?.id,candidate?.id].filter(Boolean)}}});
  if(department)await prisma.department.delete({where:{id:department.id}});
  if(receptionist||admin)await prisma.user.deleteMany({where:{id:{in:[receptionist?.id,admin?.id].filter(Boolean)}}});
 }
});
