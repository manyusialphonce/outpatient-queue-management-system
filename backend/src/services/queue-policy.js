export const transitions=Object.freeze({
 WAITING:["CALLED","CANCELLED","ON_HOLD","SKIPPED"],
 CALLED:["IN_PROGRESS","NO_SHOW","RECALLED","WAITING","SKIPPED"],
 IN_PROGRESS:["PAUSED","COMPLETED","TRANSFERRED"],
 PAUSED:["IN_PROGRESS","CANCELLED"],
 RECALLED:["CALLED","NO_SHOW","WAITING"],
 ON_HOLD:["WAITING","CANCELLED"],
 NO_SHOW:[],SKIPPED:[],COMPLETED:[],CANCELLED:[],TRANSFERRED:[]
});
export function assertTransition(from,to,reason){
 if(!transitions[from]?.includes(to))throw Object.assign(new Error("INVALID_QUEUE_TRANSITION"),{status:409});
 if(["NO_SHOW","SKIPPED","CANCELLED","ON_HOLD"].includes(to)&&!reason?.trim())throw Object.assign(new Error("TRANSITION_REASON_REQUIRED"),{status:400});
}
export function priorityFromTriage(priority){
 return ({ROUTINE:0,URGENT:1,VERY_URGENT:2,EMERGENCY:3}[priority]??0);
}
