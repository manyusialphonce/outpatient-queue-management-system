import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { requireAuth, allowRoles, requirePermission } from "../middleware/auth.js";
import { tanzaniaDayRange } from "../utils/time.js";
const router=Router();
router.use(requireAuth,allowRoles("HOSPITAL_ADMIN","SUPER_ADMIN"),requirePermission("REPORTS_READ"));
function range(query){const parsed=z.object({from:z.coerce.date().optional(),to:z.coerce.date().optional(),departmentId:z.string().min(1).optional()}).parse(query);const from=parsed.from||tanzaniaDayRange().start;const to=parsed.to||new Date();if(to<=from)throw Object.assign(new Error("INVALID_DATE_RANGE"),{status:400});return{from,to,departmentId:parsed.departmentId};}
router.get("/summary",async(req,res,next)=>{try{const r=range(req.query);const scope=req.session.user.role==="HOSPITAL_ADMIN"&&req.session.user.departmentId?{departmentId:req.session.user.departmentId}:{};const departmentFilter=r.departmentId?{departmentId:r.departmentId}:scope;const sessionFilter={session:{...departmentFilter,sessionDate:{gte:r.from,lte:r.to}}};const [tickets,waiting,completed,noShow,transferred,appointments,visits]=await Promise.all([
prisma.queueTicket.count({where:sessionFilter}),prisma.queueTicket.count({where:{...sessionFilter,status:"WAITING"}}),prisma.queueTicket.count({where:{...sessionFilter,status:"COMPLETED"}}),prisma.queueTicket.count({where:{...sessionFilter,status:"NO_SHOW"}}),prisma.queueTicket.count({where:{...sessionFilter,status:"TRANSFERRED"}}),prisma.appointment.count({where:{...departmentFilter,scheduledAt:{gte:r.from,lte:r.to}}}),prisma.patientVisit.count({where:{visitDate:{gte:r.from,lte:r.to}}})
]);res.json({data:{from:r.from,to:r.to,metrics:{tickets,waiting,completed,noShow,transferred,appointments,visits}}});}catch(e){next(e);}});
router.get("/queue.csv",requirePermission("REPORTS_EXPORT"),async(req,res,next)=>{try{const r=range(req.query);const rows=await prisma.queueTicket.findMany({where:{session:{...(r.departmentId?{departmentId:r.departmentId}:{}),sessionDate:{gte:r.from,lte:r.to}}},orderBy:{createdAt:"asc"},take:10000,select:{sequence:true,status:true,priority:true,createdAt:true,calledAt:true,startedAt:true,completedAt:true,session:{select:{department:{select:{name:true}},sessionDate:true}}}});const cell=v=>'"'+String(v??"").replaceAll('"','""')+'"';const lines=["ticket,department,status,priority,created_at,called_at,started_at,completed_at",...rows.map(x=>[x.sequence,x.session.department.name,x.status,x.priority,x.createdAt?.toISOString(),x.calledAt?.toISOString(),x.startedAt?.toISOString(),x.completedAt?.toISOString()].map(cell).join(","))];res.setHeader("Content-Type","text/csv; charset=utf-8");res.setHeader("Content-Disposition",'attachment; filename="oqms-queue-report.csv"');res.send(lines.join("\n"));await prisma.auditLog.create({data:{actorId:req.session.user.id,action:"QUEUE_REPORT_EXPORTED",entityType:"QueueTicket",metadata:{from:r.from.toISOString(),to:r.to.toISOString(),rows:rows.length}}});}catch(e){next(e);}});

router.get("/trends",async(req,res,next)=>{try{
 const days=z.coerce.number().int().min(1).max(31).default(7).parse(req.query.days);
 const from=new Date(tanzaniaDayRange().start.getTime()-(days-1)*24*60*60*1000);
 const departmentId=z.string().min(1).optional().parse(req.query.departmentId);
 const rows=departmentId?await prisma.$queryRaw`SELECT to_char(date_trunc('day',q."createdAt"),'YYYY-MM-DD') AS day,COUNT(*)::int AS issued,COUNT(*) FILTER(WHERE q.status='COMPLETED')::int AS completed,COUNT(*) FILTER(WHERE q.status='NO_SHOW')::int AS no_show FROM "QueueTicket" q JOIN "QueueSession" s ON s.id=q."sessionId" WHERE q."createdAt">=${from} AND s."departmentId"=${departmentId} GROUP BY 1 ORDER BY 1`:await prisma.$queryRaw`SELECT to_char(date_trunc('day',q."createdAt"),'YYYY-MM-DD') AS day,COUNT(*)::int AS issued,COUNT(*) FILTER(WHERE q.status='COMPLETED')::int AS completed,COUNT(*) FILTER(WHERE q.status='NO_SHOW')::int AS no_show FROM "QueueTicket" q WHERE q."createdAt">=${from} GROUP BY 1 ORDER BY 1`;
 res.json({data:rows});
 }catch(e){next(e);}});
router.get("/departments",async(_req,res,next)=>{try{
 const rows=await prisma.$queryRaw`SELECT d.id,d.name,COUNT(q.id)::int AS tickets,COUNT(q.id) FILTER(WHERE q.status='COMPLETED')::int AS completed,COUNT(q.id) FILTER(WHERE q.status='WAITING')::int AS waiting FROM "Department" d LEFT JOIN "QueueSession" s ON s."departmentId"=d.id LEFT JOIN "QueueTicket" q ON q."sessionId"=s.id WHERE d.active=true GROUP BY d.id,d.name ORDER BY d.name`;
 res.json({data:rows});
 }catch(e){next(e);}});
export default router;
