import {browserId} from "./browser-compat";
export function trackUsage(name:string,properties:Record<string,unknown>={}){
 try{
 const body=JSON.stringify({name,eventId:browserId(),...properties});
 void fetch("/api/usage/events",{method:"POST",headers:{"Content-Type":"application/json"},body,keepalive:true}).catch(()=>{});
 }catch{/* Unsupported or disabled analytics must never stop the reader. */}
}
export function feedbackIdentity(readingId:string){
 const key="observatory-feedback-ids-v1";
 try{const ids=JSON.parse(localStorage.getItem(key)||"{}") as Record<string,string>;if(!ids[readingId]){ids[readingId]=browserId();localStorage.setItem(key,JSON.stringify(ids));}return ids[readingId];}catch{return browserId();}
}
