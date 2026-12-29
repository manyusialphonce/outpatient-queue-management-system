import { Router } from "express";
import { z } from "zod";
import argon2 from "argon2";
import { randomBytes, createHash } from "node:crypto";
import { prisma } from "../db.js";
import { requireAuth, allowRoles, requirePermission, requireAnyPermission } from "../middleware/auth.js";
const router=Router();
router.use(requireAuth,allowRoles("HOSPITAL_ADMIN","SUPER_ADMIN"));
router.get("/departments",requirePermission("ADMIN_DEPARTMENTS"),async(_req,res,next)=>{try{const data=await prisma.department.findMany({orderBy:{name:"asc"},include:{_count:{select:{users:true,sessions:true,appointments:true,rooms:true}}}});res.json({data});}catch(e){next(e);}});
router.post("/departments",allowRoles("HOSPITAL_ADMIN"),requirePermission("ADMIN_DEPARTMENTS"),async(req,res,next)=>{try{const input=z.object({name:z.string().trim().min(2).max(100),code:z.preprocess(value=>value===""?undefined:value,z.string().trim().min(2).max(12).optional())}).parse(req.body);const data=await prisma.department.create({data:input});await prisma.auditLog.create({data:{actorId:req.session.user.id,action:"DEPARTMENT_CREATED",entityType:"Department",entityId:data.id}});res.status(201).json({data});}catch(e){next(e);}});
router.patch("/departments/:id",allowRoles("HOSPITAL_ADMIN"),requirePermission("ADMIN_DEPARTMENTS"),async(req,res,next)=>{try{const input=z.object({name:z.string().trim().min(2).max(100).optional(),active:z.boolean().optional()}).refine(x=>Object.keys(x).length>0).parse(req.body);const data=await prisma.department.update({where:{id:req.params.id},data:input});await prisma.auditLog.create({data:{actorId:req.session.user.id,action:"DEPARTMENT_UPDATED",entityType:"Department",entityId:data.id}});res.json({data});}catch(e){next(e);}});
router.post("/departments/:id/rooms",allowRoles("HOSPITAL_ADMIN"),requirePermission("ADMIN_DEPARTMENTS"),async(req,res,next)=>{try{const {name}=z.object({name:z.string().trim().min(2).max(80)}).parse(req.body);const department=await prisma.department.findFirst({where:{id:req.params.id,active:true}});if(!department)return res.status(404).json({error:"ACTIVE_DEPARTMENT_NOT_FOUND"});const data=await prisma.consultationRoom.create({data:{name,departmentId:req.params.id}});await prisma.auditLog.create({data:{actorId:req.session.user.id,action:"ROOM_CREATED",entityType:"ConsultationRoom",entityId:data.id}});res.status(201).json({data});}catch(e){next(e);}});
router.get("/users",requireAnyPermission("ADMIN_STAFF","PLATFORM_USERS_MANAGE"),async(req,res,next)=>{try{const where=req.session.user.role==="HOSPITAL_ADMIN"?{role:{not:"SUPER_ADMIN"}}:{};const data=await prisma.user.findMany({where,orderBy:{createdAt:"desc"},take:100,select:{id:true,email:true,fullName:true,role:true,active:true,departmentId:true,createdAt:true}});res.json({data});}catch(e){next(e);}});
router.post("/users",requireAnyPermission("ADMIN_STAFF","PLATFORM_USERS_MANAGE"),async(req,res,next)=>{try{const input=z.object({email:z.string().email().max(254).transform(v=>v.toLowerCase()),fullName:z.string().trim().min(2).max(120),password:z.string().min(14).max(256),role:z.enum(["RECEPTIONIST","DOCTOR","HOSPITAL_ADMIN","TRIAGE_NURSE"]),departmentId:z.string().min(1).optional()}).parse(req.body);if(req.session.user.role==="HOSPITAL_ADMIN"&&input.role==="HOSPITAL_ADMIN")return res.status(403).json({error:"SUPER_ADMIN_REQUIRED_FOR_ADMIN_ACCOUNT"});if(input.departmentId&&!await prisma.department.findFirst({where:{id:input.departmentId,active:true}}))return res.status(404).json({error:"DEPARTMENT_NOT_FOUND"});const passwordHash=await argon2.hash(input.password,{type:argon2.argon2id});const data=await prisma.$transaction(async tx=>{const created=await tx.user.create({data:{email:input.email,fullName:input.fullName,passwordHash,role:input.role,departmentId:input.departmentId},select:{id:true,email:true,fullName:true,role:true,active:true,departmentId:true}});if(input.role==="DOCTOR"&&input.departmentId)await tx.doctorAssignment.create({data:{userId:created.id,departmentId:input.departmentId}});await tx.auditLog.create({data:{actorId:req.session.user.id,action:"USER_CREATED",entityType:"User",entityId:created.id}});return created;});res.status(201).json({data});}catch(e){next(e);}});
router.patch("/users/:id/active",requireAnyPermission("ADMIN_STAFF","PLATFORM_USERS_MANAGE"),async(req,res,next)=>{try{if(req.params.id===req.session.user.id)return res.status(400).json({error:"CANNOT_DISABLE_CURRENT_ACCOUNT"});const {active}=z.object({active:z.boolean()}).parse(req.body);const target=await prisma.user.findUnique({where:{id:req.params.id}});if(!target)return res.status(404).json({error:"USER_NOT_FOUND"});if(req.session.user.role==="HOSPITAL_ADMIN"&&target.role==="SUPER_ADMIN")return res.status(403).json({error:"FORBIDDEN"});const data=await prisma.user.update({where:{id:target.id},data:{active},select:{id:true,email:true,fullName:true,role:true,active:true}});await prisma.$executeRawUnsafe("DELETE FROM \"oqms_sessions\" WHERE json_extract_path_text(sess, $1, $2) = $3","user","id",target.id);await prisma.auditLog.create({data:{actorId:req.session.user.id,action:active?"USER_ACTIVATED":"USER_DEACTIVATED",entityType:"User",entityId:data.id}});res.json({data});}catch(e){next(e);}});
router.post("/display-devices",allowRoles("HOSPITAL_ADMIN"),requirePermission("ADMIN_DISPLAY"),async(req,res,next)=>{try{const input=z.object({name:z.string().trim().min(2).max(80),departmentId:z.string().min(1)}).parse(req.body);const department=await prisma.department.findFirst({where:{id:input.departmentId,active:true}});if(!department)return res.status(404).json({error:"ACTIVE_DEPARTMENT_NOT_FOUND"});const token=randomBytes(32).toString("base64url");const tokenHash=createHash("sha256").update(token).digest("hex");const device=await prisma.publicDisplayDevice.create({data:{...input,tokenHash},select:{id:true,name:true,departmentId:true,active:true}});await prisma.auditLog.create({data:{actorId:req.session.user.id,action:"PUBLIC_DISPLAY_DEVICE_CREATED",entityType:"PublicDisplayDevice",entityId:device.id}});res.status(201).json({data:{device,token}});}catch(e){next(e);}});

router.get("/staff-shifts",allowRoles("HOSPITAL_ADMIN"),requirePermission("ADMIN_STAFF"),async(req,res,next)=>{try{const where=req.session.user.departmentId?{departmentId:req.session.user.departmentId}:{};const data=await prisma.staffShift.findMany({where,orderBy:{startsAt:"desc"},take:100,include:{user:{select:{fullName:true,role:true}},department:{select:{name:true}}}});res.json({data});}catch(e){next(e);}});
router.post("/staff-shifts",allowRoles("HOSPITAL_ADMIN"),requirePermission("ADMIN_STAFF"),async(req,res,next)=>{try{const input=z.object({userId:z.string().min(1),departmentId:z.string().min(1),startsAt:z.coerce.date(),endsAt:z.coerce.date()}).refine(x=>x.endsAt>x.startsAt).parse(req.body);const [user,department]=await Promise.all([prisma.user.findUnique({where:{id:input.userId}}),prisma.department.findFirst({where:{id:input.departmentId,active:true}})]);if(!user?.active||!department)return res.status(404).json({error:"ACTIVE_USER_OR_DEPARTMENT_NOT_FOUND"});if(req.session.user.departmentId&&req.session.user.departmentId!==input.departmentId)return res.status(403).json({error:"DEPARTMENT_SCOPE_REQUIRED"});const overlap=await prisma.staffShift.findFirst({where:{userId:input.userId,startsAt:{lt:input.endsAt},endsAt:{gt:input.startsAt}}});if(overlap)return res.status(409).json({error:"STAFF_SHIFT_OVERLAP"});const data=await prisma.$transaction(async tx=>{const shift=await tx.staffShift.create({data:input});await tx.auditLog.create({data:{actorId:req.session.user.id,action:"STAFF_SHIFT_CREATED",entityType:"StaffShift",entityId:shift.id}});return shift;});res.status(201).json({data});}catch(e){next(e);}});
router.get("/announcements",allowRoles("HOSPITAL_ADMIN"),requirePermission("ADMIN_ANNOUNCEMENTS"),async(_req,res,next)=>{try{const data=await prisma.announcement.findMany({orderBy:{startsAt:"desc"},take:100});res.json({data});}catch(e){next(e);}});
router.post("/announcements",allowRoles("HOSPITAL_ADMIN"),requirePermission("ADMIN_ANNOUNCEMENTS"),async(req,res,next)=>{try{const input=z.object({departmentId:z.preprocess(v=>v===""?undefined:v,z.string().min(1).optional()),messageEn:z.string().trim().min(2).max(500),messageSw:z.string().trim().min(2).max(500),startsAt:z.coerce.date().optional(),endsAt:z.coerce.date().optional()}).refine(x=>!x.endsAt||!x.startsAt||x.endsAt>x.startsAt).parse(req.body);if(input.departmentId&&!await prisma.department.findFirst({where:{id:input.departmentId,active:true}}))return res.status(404).json({error:"ACTIVE_DEPARTMENT_NOT_FOUND"});const data=await prisma.announcement.create({data:input});await prisma.auditLog.create({data:{actorId:req.session.user.id,action:"ANNOUNCEMENT_CREATED",entityType:"Announcement",entityId:data.id}});res.status(201).json({data});}catch(e){next(e);}});
router.get("/display-devices",allowRoles("HOSPITAL_ADMIN"),requirePermission("ADMIN_DISPLAY"),async(_req,res,next)=>{try{const data=await prisma.publicDisplayDevice.findMany({orderBy:{createdAt:"desc"},select:{id:true,name:true,departmentId:true,active:true,lastSeenAt:true,createdAt:true}});res.json({data});}catch(e){next(e);}});
router.patch("/display-devices/:id/active",allowRoles("HOSPITAL_ADMIN"),requirePermission("ADMIN_DISPLAY"),async(req,res,next)=>{try{const {active}=z.object({active:z.boolean()}).parse(req.body);const data=await prisma.publicDisplayDevice.update({where:{id:req.params.id},data:{active},select:{id:true,name:true,active:true}});await prisma.auditLog.create({data:{actorId:req.session.user.id,action:active?"DISPLAY_DEVICE_ACTIVATED":"DISPLAY_DEVICE_REVOKED",entityType:"PublicDisplayDevice",entityId:data.id}});res.json({data});}catch(e){next(e);}});

router.patch("/users/:id",requireAnyPermission("ADMIN_STAFF","PLATFORM_USERS_MANAGE"),async(req,res,next)=>{try{
 if(req.params.id===req.session.user.id)return res.status(400).json({error:"CANNOT_MODIFY_CURRENT_ACCOUNT"});
 const input=z.object({role:z.enum(["RECEPTIONIST","DOCTOR","HOSPITAL_ADMIN","TRIAGE_NURSE"]).optional(),departmentId:z.preprocess(v=>v===""?undefined:v,z.string().min(1).optional())}).refine(x=>Object.keys(x).length>0).parse(req.body);
 const target=await prisma.user.findUnique({where:{id:req.params.id}});
 if(!target)return res.status(404).json({error:"USER_NOT_FOUND"});
 if(req.session.user.role==="HOSPITAL_ADMIN"&&(target.role==="SUPER_ADMIN"||input.role==="HOSPITAL_ADMIN"))return res.status(403).json({error:"FORBIDDEN"});
 if(input.departmentId&&!await prisma.department.findFirst({where:{id:input.departmentId,active:true}}))return res.status(404).json({error:"DEPARTMENT_NOT_FOUND"});
 const data=await prisma.$transaction(async tx=>{
  const changed=await tx.user.update({where:{id:target.id},data:input,select:{id:true,email:true,fullName:true,role:true,active:true,departmentId:true}});
  await tx.doctorAssignment.deleteMany({where:{userId:changed.id}});
  if(changed.role==="DOCTOR"&&changed.departmentId)await tx.doctorAssignment.create({data:{userId:changed.id,departmentId:changed.departmentId}});
  await tx.$executeRawUnsafe("DELETE FROM \"oqms_sessions\" WHERE json_extract_path_text(sess, $1, $2) = $3","user","id",target.id);
  await tx.$executeRawUnsafe("DELETE FROM \"oqms_sessions\" WHERE json_extract_path_text(sess, $1, $2) = $3","user","id",target.id);
  await tx.auditLog.create({data:{actorId:req.session.user.id,action:"USER_ROLE_OR_DEPARTMENT_UPDATED",entityType:"User",entityId:changed.id}});
  return changed;
 });
 res.json({data});
 }catch(e){next(e);}});

router.get("/patient-duplicate-flags",allowRoles("HOSPITAL_ADMIN"),requirePermission("PATIENT_DUPLICATES_REVIEW"),async(req,res,next)=>{try{
 const flags=await prisma.patientDuplicateFlag.findMany({where:{status:"OPEN"},include:{sourcePatient:{select:{id:true,patientNo:true,fullName:true,dateOfBirth:true,phone:true}},candidatePatient:{select:{id:true,patientNo:true,fullName:true,dateOfBirth:true,phone:true}},reporter:{select:{fullName:true,email:true}}},orderBy:{createdAt:"asc"},take:100});
 res.json({data:flags});
 }catch(e){next(e);}});
router.patch("/patient-duplicate-flags/:id",allowRoles("HOSPITAL_ADMIN"),requirePermission("PATIENT_DUPLICATES_REVIEW"),async(req,res,next)=>{try{
 const {status}=z.object({status:z.enum(["DISMISSED","MERGED"])}).parse(req.body);
 const flag=await prisma.patientDuplicateFlag.findUnique({where:{id:req.params.id},include:{sourcePatient:true,candidatePatient:true}});
 if(!flag)return res.status(404).json({error:"DUPLICATE_FLAG_NOT_FOUND"});
 if(flag.status!=="OPEN")return res.status(409).json({error:"DUPLICATE_FLAG_ALREADY_REVIEWED"});
 const result=await prisma.$transaction(async tx=>{
  if(status==="MERGED"){
   await tx.$queryRaw`SELECT id FROM "Patient" WHERE id IN (${flag.sourcePatientId},${flag.candidatePatientId}) ORDER BY id FOR UPDATE`;
   const [source,candidate]=await Promise.all([
    tx.patient.findUnique({where:{id:flag.sourcePatientId}}),
    tx.patient.findUnique({where:{id:flag.candidatePatientId}})
   ]);
   if(!source?.active||!candidate?.active||candidate.mergedIntoId)return null;
   await tx.patientVisit.updateMany({where:{patientId:candidate.id},data:{patientId:source.id}});
   await tx.appointment.updateMany({where:{patientId:candidate.id},data:{patientId:source.id}});
   await tx.patient.update({where:{id:candidate.id},data:{active:false,mergedIntoId:source.id}});
  }
  const updated=await tx.patientDuplicateFlag.update({where:{id:flag.id},data:{status,reviewedById:req.session.user.id}});
  await tx.auditLog.create({data:{actorId:req.session.user.id,action:status==="MERGED"?"PATIENT_RECORDS_MERGED":"PATIENT_DUPLICATE_FLAG_DISMISSED",entityType:"PatientDuplicateFlag",entityId:flag.id,metadata:{sourcePatientId:flag.sourcePatientId,candidatePatientId:flag.candidatePatientId}}});
  return updated;
 });
 if(!result)return res.status(409).json({error:"PATIENT_RECORD_NOT_ACTIVE_OR_ALREADY_MERGED"});
 res.json({data:result});
 }catch(e){next(e);}});

router.get("/permissions",allowRoles("SUPER_ADMIN"),requirePermission("PLATFORM_USERS_MANAGE"),async(_req,res,next)=>{try{
 const permissions=await prisma.permission.findMany({include:{rolePermissions:{select:{role:true}}},orderBy:{code:"asc"}});
 res.json({data:permissions.map(permission=>({id:permission.id,code:permission.code,description:permission.description,roles:permission.rolePermissions.map(grant=>grant.role)}))});
 }catch(e){next(e);}});
router.patch("/permissions/:code",allowRoles("SUPER_ADMIN"),requirePermission("PLATFORM_USERS_MANAGE"),async(req,res,next)=>{try{
 const {roles}=z.object({roles:z.array(z.enum(["RECEPTIONIST","DOCTOR","HOSPITAL_ADMIN","SUPER_ADMIN","TRIAGE_NURSE"])).max(5)}).parse(req.body);
 const permission=await prisma.permission.findUnique({where:{code:req.params.code}});
 if(!permission)return res.status(404).json({error:"PERMISSION_NOT_FOUND"});
 const protectedForPlatform=["PLATFORM_USERS_MANAGE","AUDIT_READ","NOTIFICATIONS_READ"];
 if(protectedForPlatform.includes(permission.code)&&!roles.includes("SUPER_ADMIN"))return res.status(400).json({error:"PROTECTED_PLATFORM_PERMISSION"});
 if(permission.code==="PLATFORM_USERS_MANAGE"&&roles.some(role=>role!=="SUPER_ADMIN"))return res.status(400).json({error:"PLATFORM_USERS_MANAGE_SUPER_ADMIN_ONLY"});
 if(roles.includes("SUPER_ADMIN")&&!protectedForPlatform.includes(permission.code))return res.status(400).json({error:"SUPER_ADMIN_PATIENT_OR_HOSPITAL_SCOPE_PROHIBITED"});
 const result=await prisma.$transaction(async tx=>{
  if(roles.length)await tx.rolePermission.deleteMany({where:{permissionId:permission.id,role:{notIn:roles}}});
  else await tx.rolePermission.deleteMany({where:{permissionId:permission.id}});
  for(const role of roles)await tx.rolePermission.upsert({where:{role_permissionId:{role,permissionId:permission.id}},update:{},create:{role,permissionId:permission.id}});
  await tx.auditLog.create({data:{actorId:req.session.user.id,action:"ROLE_PERMISSION_UPDATED",entityType:"Permission",entityId:permission.id,metadata:{code:permission.code,roles}}});
  return tx.permission.findUnique({where:{id:permission.id},include:{rolePermissions:{select:{role:true}}}});
 });
 res.json({data:{id:result.id,code:result.code,description:result.description,roles:result.rolePermissions.map(grant=>grant.role)}});
 }catch(e){next(e);}});
export default router;
