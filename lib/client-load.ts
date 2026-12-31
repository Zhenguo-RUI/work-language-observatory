import type {Bootstrap} from "./observatory-types";

const delay = (ms:number)=>new Promise<void>(resolve=>setTimeout(resolve,ms));

export function bundleFailed(error:unknown):boolean{
 return error instanceof Error &&
   /ChunkLoadError|loading (?:css )?chunk|dynamically imported module|importing a module script/i.test(error.name+" "+error.message);
}

/** Only for JS/CSS imports. A rejected lazy import otherwise stays rejected
 *  until the next document load. Never pass a mutation or model call here. */
export async function loadBundle<T>(read:()=>Promise<T>):Promise<T>{
 try{return await read();}
 catch(error){
  if(typeof window==="undefined"||!bundleFailed(error))throw error;
  await delay(450);
  return read();
 }
}

/** Reader bootstrap is a private, idempotent GET. Bound the two attempts to
 *  less than the previous 15 s deadline. Never repeat auth or rate-limit errors. */
export async function readBootstrap():Promise<Bootstrap>{
 for(let attempt=0; ;attempt++){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),7000);
  try{
   const response=await fetch("/api/bootstrap",{cache:"no-store",signal:controller.signal});
   if(response.ok)return await response.json() as Bootstrap;
   if(attempt||![408,500,502,503,504].includes(response.status))throw new Error("bootstrap_"+response.status);
  }catch(error){
   if(attempt||(!controller.signal.aborted&&!(error instanceof TypeError)&&!(error instanceof SyntaxError)))throw error;
  }finally{clearTimeout(timer);}
  await delay(400);
 }
}
