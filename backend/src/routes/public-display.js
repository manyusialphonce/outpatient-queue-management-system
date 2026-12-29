import { Router } from "express";
import { createHash, timingSafeEqual } from "node:crypto";
import { prisma } from "../db.js";
const router=Router();
router.get("/:deviceId",async(req,res,next)=>{
 try{
  const header=req.get("authorization")||"";
  const token=header.startsWith("Bearer ")?header.slice(7):"";
  if(token.length<40||token.length>256)return res.status(401).json({error:"INVALID_DISPLAY_DEVICE"});
  const tokenHash=createHash("sha256").update(token).digest("hex");
  const device=await prisma.publicDisplayDevice.findUnique({where:{id:req.params.deviceId},include:{department:{select:{id:true,name:true}}}});
  if(!device?.active||!timingSafeEqual(Buffer.from(device.tokenHash),Buffer.from(tokenHash)))return res.status(401).json({error:"INVALID_DISPLAY_DEVICE"});
  await prisma.publicDisplayDevice.update({where:{id:device.id},data:{lastSeenAt:new Date()}});
  const session=await prisma.queueSession.findFirst({where:{departmentId:device.departmentId,status:{in:["OPEN","PAUSED"]}},orderBy:{sessionDate:"desc"},include:{room:{select:{name:true}}}});
  if(!session)return res.json({data:{department:device.department.name,room:null,serving:[],next:[],announcements:[]}});
  const now=new Date();
  const [serving,next,announcements]=await Promise.all([
   prisma.queueTicket.findMany({where:{sessionId:session.id,status:{in:["CALLED","IN_PROGRESS"]}},orderBy:{calledAt:"desc"},take:3,select:{sequence:true,status:true}}),
   prisma.queueTicket.findMany({where:{sessionId:session.id,status:"WAITING"},orderBy:[{priority:"desc"},{sequence:"asc"}],take:5,select:{sequence:true,status:true}}),
   prisma.announcement.findMany({where:{active:true,AND:[{OR:[{departmentId:null},{departmentId:device.departmentId}]},{startsAt:{lte:now}},{OR:[{endsAt:null},{endsAt:{gt:now}}]}]},take:5,select:{messageEn:true,messageSw:true}})
  ]);
  res.set("Cache-Control","no-store");
  res.json({data:{department:device.department.name,room:session.room?.name??null,sessionStatus:session.status,serving,next,announcements}});
 }catch(error){next(error);}
});
export default router;
