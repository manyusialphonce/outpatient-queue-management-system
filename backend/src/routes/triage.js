import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { requireAuth, allowRoles } from "../middleware/auth.js";
const router=Router();
router.use(requireAuth,allowRoles("TRIAGE_NURSE"));
function enabled(req,res,next){if(process.env.TRIAGE_ENABLED!=="true")return res.status(403).json({error:"TRIAGE_FEATURE_DISABLED"});if(!req.session.user.departmentId)return res.status(403).json({error:"NURSE_DEPARTMENT_REQUIRED"});next();}
router.use(enabled);
router.get("/pending",async(req,res,next)=>{try{const data=await prisma.patientVisit.findMany({where:{triage:null,tickets:{none:{}},appointment:{departmentId:req.session.user.departmentId}},orderBy:{visitDate:"asc"},take:50,select:{id:true,visitDate:true,reason:true,patient:{select:{patientNo:true,fullName:true}}}});res.json({data});}catch(e){next(e);}});
router.post("/assessments",async(req,res,next)=>{try{const input=z.object({visitId:z.string().min(1),priority:z.enum(["ROUTINE","URGENT","VERY_URGENT","EMERGENCY"]),protocolVersion:z.string().trim().min(1).max(40),observations:z.string().trim().max(1000).optional()}).parse(req.body);const visit=await prisma.patientVisit.findUnique({where:{id:input.visitId},include:{appointment:true,triage:true,tickets:true}});if(!visit)return res.status(404).json({error:"VISIT_NOT_FOUND"});if(visit.triage||visit.tickets.length)return res.status(409).json({error:"VISIT_NOT_ELIGIBLE_FOR_TRIAGE"});if(visit.appointment&&visit.appointment.departmentId!==req.session.user.departmentId)return res.status(403).json({error:"DEPARTMENT_SCOPE_REQUIRED"});const data=await prisma.triageAssessment.create({data:{visitId:visit.id,departmentId:req.session.user.departmentId,nurseId:req.session.user.id,priority:input.priority,protocolVersion:input.protocolVersion,observations:input.observations}});await prisma.auditLog.create({data:{actorId:req.session.user.id,action:"TRIAGE_ASSESSMENT_RECORDED",entityType:"TriageAssessment",entityId:data.id,metadata:{priority:data.priority,protocolVersion:data.protocolVersion}}});res.status(201).json({data});}catch(e){next(e);}});
export default router;
