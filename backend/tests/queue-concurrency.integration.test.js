import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { prisma } from "../src/db.js";
import { issueTicket } from "../src/services/queue.js";

test("concurrent ticket allocation is sequential and rejects duplicate active visit tickets",async()=>{
 const suffix=randomUUID();
 let department,user,session;
 const patients=[];
 const visits=[];
 try{
  department=await prisma.department.create({data:{name:"OQMS Queue Test "+suffix}});
  user=await prisma.user.create({data:{email:"queue-test-"+suffix+"@example.test",fullName:"Queue Test Actor",passwordHash:"test-only-hash",role:"HOSPITAL_ADMIN"}});
  session=await prisma.queueSession.create({data:{departmentId:department.id,sessionKey:"test:"+suffix}});
  for(let i=0;i<8;i++){
   const patient=await prisma.patient.create({data:{patientNo:"QT-"+suffix.slice(0,8)+"-"+i,fullName:"Queue Test Patient "+i}});
   patients.push(patient);
   const visit=await prisma.patientVisit.create({data:{patientId:patient.id,departmentId:department.id}});
   visits.push(visit);
  }
  const results=await Promise.allSettled(visits.map(visit=>issueTicket({sessionId:session.id,visitId:visit.id,actorId:user.id})));
  const rejected=results.filter(result=>result.status==="rejected");
  assert.equal(rejected.length,0,rejected.map(result=>result.reason?.message).join("; "));
  const allocated=results.map(result=>result.value);
  const sequences=allocated.map(ticket=>ticket.sequence).sort((a,b)=>a-b);
  assert.deepEqual(sequences,[1,2,3,4,5,6,7,8]);
  const duplicatePatient=await prisma.patient.create({data:{patientNo:"QTD-"+suffix.slice(0,8),fullName:"Duplicate Ticket Test"}});
  patients.push(duplicatePatient);
  const duplicateVisit=await prisma.patientVisit.create({data:{patientId:duplicatePatient.id,departmentId:department.id}});
  visits.push(duplicateVisit);
  await issueTicket({sessionId:session.id,visitId:duplicateVisit.id,actorId:user.id});
  await assert.rejects(()=>issueTicket({sessionId:session.id,visitId:duplicateVisit.id,actorId:user.id}),error=>error.message==="VISIT_ALREADY_HAS_ACTIVE_TICKET");
  const saved=await prisma.queueTicket.findMany({where:{sessionId:session.id},orderBy:{sequence:"asc"}});
  assert.equal(saved.length,9);
  assert.deepEqual(saved.map(ticket=>ticket.sequence),[1,2,3,4,5,6,7,8,9]);
 }finally{
  if(session)await prisma.queueTicket.deleteMany({where:{sessionId:session.id}});
  if(session)await prisma.queueSession.delete({where:{id:session.id}});
  if(visits.length)await prisma.patientVisit.deleteMany({where:{id:{in:visits.map(x=>x.id)}}});
  if(patients.length)await prisma.patient.deleteMany({where:{id:{in:patients.map(x=>x.id)}}});
  if(department)await prisma.department.delete({where:{id:department.id}});
  if(user)await prisma.user.delete({where:{id:user.id}});
 }
});
