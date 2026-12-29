import { Router } from "express";
import { prisma } from "../db.js";
import { requireAuth, requirePermission } from "../middleware/auth.js";
import { tanzaniaDayRange } from "../utils/time.js";
const router = Router();
router.use(requireAuth);
router.get("/summary", async (req,res,next) => {
 try {
  const user=req.session.user, {start,end}=tanzaniaDayRange();
  if(user.role==="SUPER_ADMIN"){
   const [users,activeUsers,departments,auditEventsToday,failedLoginsToday]=await Promise.all([prisma.user.count(),prisma.user.count({where:{active:true}}),prisma.department.count({where:{active:true}}),prisma.auditLog.count({where:{createdAt:{gte:start}}}),prisma.auditLog.count({where:{action:"LOGIN_FAILED",createdAt:{gte:start}}})]);
   return res.json({data:{role:user.role,scope:"PLATFORM",metrics:{users,activeUsers,departments,auditEventsToday,failedLoginsToday}}});
  }
  if(user.role==="HOSPITAL_ADMIN"){
   const [registeredPatients,visitsToday,appointmentsToday,waiting,activeSessions,departments,completedToday]=await Promise.all([
    prisma.patient.count({where:{active:true}}),prisma.patientVisit.count({where:{visitDate:{gte:start,lt:end}}}),prisma.appointment.count({where:{scheduledAt:{gte:start,lt:end}}}),
    prisma.queueTicket.count({where:{status:"WAITING",session:{sessionDate:{gte:start,lt:end}}}}),prisma.queueSession.count({where:{status:{in:["OPEN","PAUSED"]}}}),
    prisma.department.count({where:{active:true}}),prisma.queueTicket.count({where:{status:"COMPLETED",completedAt:{gte:start,lt:end}}})
   ]);
   return res.json({data:{role:user.role,scope:"HOSPITAL",metrics:{registeredPatients,visitsToday,appointmentsToday,waiting,activeSessions,departments,completedToday}}});
  }
  if(user.role==="RECEPTIONIST"){
   const [arrivalsToday,appointmentsDue,visitsToday,ticketsIssued,registeredPatients]=await Promise.all([
    prisma.appointment.count({where:{status:"ARRIVED",updatedAt:{gte:start,lt:end}}}),prisma.appointment.count({where:{status:"SCHEDULED",scheduledAt:{gte:start,lt:end}}}),
    prisma.patientVisit.count({where:{visitDate:{gte:start,lt:end}}}),prisma.queueTicket.count({where:{createdAt:{gte:start,lt:end}}}),prisma.patient.count()
   ]);
   return res.json({data:{role:user.role,scope:"FRONT_DESK",metrics:{arrivalsToday,appointmentsDue,visitsToday,ticketsIssued,registeredPatients}}});
  }
  if(user.role==="DOCTOR"){
   const assignments=await prisma.doctorAssignment.findMany({where:{userId:user.id,active:true},select:{departmentId:true}});
   const departmentIds=assignments.map(x=>x.departmentId), where={session:{departmentId:{in:departmentIds},status:{in:["OPEN","PAUSED"]}}};
   const [waiting,called,inProgress,completedToday]=await Promise.all([
    prisma.queueTicket.count({where:{...where,status:"WAITING"}}),prisma.queueTicket.count({where:{...where,status:"CALLED"}}),
    prisma.queueTicket.count({where:{...where,status:"IN_PROGRESS"}}),prisma.queueTicket.count({where:{...where,status:"COMPLETED",completedAt:{gte:start,lt:end}}})
   ]);
   return res.json({data:{role:user.role,scope:"ASSIGNED_DEPARTMENTS",departmentIds,metrics:{waiting,called,inProgress,completedToday}}});
  }
  if(user.role==="TRIAGE_NURSE"){
   if(process.env.TRIAGE_ENABLED!=="true")return res.status(403).json({error:"TRIAGE_FEATURE_DISABLED"});
   const [assessedToday,priorityReviews]=await Promise.all([
    prisma.triageAssessment.count({where:{nurseId:user.id,assessedAt:{gte:start,lt:end}}}),
    prisma.triageAssessment.count({where:{nurseId:user.id,priority:{in:["URGENT","VERY_URGENT","EMERGENCY"]},assessedAt:{gte:start,lt:end}}})
   ]);
   return res.json({data:{role:user.role,scope:"TRIAGE",metrics:{assessedToday,priorityReviews}}});
  }
  return res.status(403).json({error:"WORKSPACE_NOT_AVAILABLE"});
 }catch(error){next(error);}
});
router.get("/activity",requirePermission("AUDIT_READ"),async(req,res,next)=>{
 try{
  if(!["HOSPITAL_ADMIN","SUPER_ADMIN"].includes(req.session.user.role))return res.status(403).json({error:"FORBIDDEN"});
  const data=await prisma.auditLog.findMany({take:30,orderBy:{createdAt:"desc"},select:{id:true,action:true,entityType:true,createdAt:true,actor:{select:{fullName:true,role:true}}}});
  res.json({data});
 }catch(error){next(error);}
});
export default router;
