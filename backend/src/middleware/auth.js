import { prisma } from "../db.js";
export async function requireAuth(req,res,next){
 try{
  const sessionUser=req.session?.user;
  if(!sessionUser)return res.status(401).json({error:"AUTHENTICATION_REQUIRED"});
  const user=await prisma.user.findUnique({where:{id:sessionUser.id},select:{id:true,email:true,fullName:true,role:true,active:true,departmentId:true}});
  if(!user?.active){
   await new Promise(resolve=>req.session.destroy(()=>resolve()));
   return res.status(403).json({error:"ACCOUNT_DISABLED"});
  }
  req.session.user=user;
  next();
 }catch(error){next(error);}
}
export function allowRoles(...roles){
 return(req,res,next)=>{
  if(!req.session?.user)return res.status(401).json({error:"AUTHENTICATION_REQUIRED"});
  if(!roles.includes(req.session.user.role))return res.status(403).json({error:"FORBIDDEN"});
  next();
 };
}
