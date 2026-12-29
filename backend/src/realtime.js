import { Server } from "socket.io";
import { createHash, timingSafeEqual } from "node:crypto";
import { prisma } from "./db.js";
let io;
export function attachRealtime(server,sessionMiddleware){
 io=new Server(server,{cors:{origin:(process.env.CORS_ORIGIN||"http://localhost:5173").split(",").map(x=>x.trim()),credentials:true}});
 io.engine.use(sessionMiddleware);
 io.use(async(socket,next)=>{
  try{
   const token=socket.handshake.auth?.displayToken;
   const deviceId=socket.handshake.auth?.displayDeviceId;
   if(token&&deviceId){
    const hash=createHash("sha256").update(String(token)).digest("hex");
    const device=await prisma.publicDisplayDevice.findUnique({where:{id:String(deviceId)}});
    if(!device?.active||!timingSafeEqual(Buffer.from(device.tokenHash),Buffer.from(hash)))return next(new Error("DISPLAY_DEVICE_UNAUTHORIZED"));
    socket.data.display=true;socket.data.departmentIds=[device.departmentId];return next();
   }
   const user=socket.request.session?.user;
   if(!user?.active)return next(new Error("AUTHENTICATION_REQUIRED"));
   const permissionCode=user.role==="TRIAGE_NURSE"?"TRIAGE_ASSESS":"QUEUE_TICKETS_READ";
   const grant=await prisma.rolePermission.findFirst({where:{role:user.role,permission:{code:permissionCode}},select:{id:true}});
   if(!grant)return next(new Error("PERMISSION_REQUIRED"));
   socket.data.user=user;
   if(user.role==="DOCTOR"){
    const assignments=await prisma.doctorAssignment.findMany({where:{userId:user.id,active:true},select:{departmentId:true}});
    socket.data.departmentIds=assignments.map(x=>x.departmentId);
   }else if(user.role==="HOSPITAL_ADMIN"||user.role==="RECEPTIONIST"){
    socket.data.departmentIds=user.departmentId?[user.departmentId]:(await prisma.department.findMany({where:{active:true},select:{id:true}})).map(x=>x.id);
   }else if(user.role==="TRIAGE_NURSE"&&process.env.TRIAGE_ENABLED==="true"){
    socket.data.departmentIds=user.departmentId?[user.departmentId]:[];
   }else socket.data.departmentIds=[];
   next();
  }catch(error){next(error);}
 });
 io.on("connection",socket=>{
  for(const id of socket.data.departmentIds||[])socket.join("oqms:department:"+id);
  socket.emit("oqms:connected",{display:Boolean(socket.data.display)});
 });
 return io;
}
export function publishQueueUpdate(departmentId,event,data){if(io&&departmentId)io.to("oqms:department:"+departmentId).emit(event,data);}
