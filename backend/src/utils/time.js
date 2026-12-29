const TZ="Africa/Dar_es_Salaam";
export function tanzaniaDayParts(value=new Date()){
 const parts=new Intl.DateTimeFormat("en-GB",{timeZone:TZ,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(value);
 const get=type=>parts.find(part=>part.type===type)?.value;
 return {year:Number(get("year")),month:Number(get("month")),day:Number(get("day"))};
}
export function tanzaniaDayKey(value=new Date()){
 const {year,month,day}=tanzaniaDayParts(value);
 return String(year)+"-"+String(month).padStart(2,"0")+"-"+String(day).padStart(2,"0");
}
export function tanzaniaDayRange(value=new Date()){
 const {year,month,day}=tanzaniaDayParts(value);
 const start=new Date(Date.UTC(year,month-1,day)-3*60*60*1000);
 return {start,end:new Date(start.getTime()+24*60*60*1000)};
}
