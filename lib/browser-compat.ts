// Some embedded mobile browsers support Web Crypto and AbortController
// but lack the newer convenience methods. Keep IDs and timeouts on those
// paths too. In particular a reconstructed request must keep the same ID.
export function browserId():string{
 if(typeof crypto.randomUUID==="function")return crypto.randomUUID();
 const bytes=crypto.getRandomValues(new Uint8Array(16));
 bytes[6]=(bytes[6]&15)|64;
 bytes[8]=(bytes[8]&63)|128;
 return Array.from(bytes,(b,i)=>
  ([4,6,8,10].includes(i)?"-":"")+b.toString(16).padStart(2,"0")
 ).join("");
}

export function timeLimit(ms:number):AbortSignal{
 if(typeof AbortSignal.timeout==="function")return AbortSignal.timeout(ms);
 const timer=new AbortController();
 setTimeout(()=>timer.abort(new DOMException("Time limit exceeded","TimeoutError")),ms);
 return timer.signal;
}

export function eitherSignal(a:AbortSignal,b:AbortSignal):AbortSignal{
 if(typeof AbortSignal.any==="function")return AbortSignal.any([a,b]);
 if(a.aborted)return a;
 if(b.aborted)return b;
 const combined=new AbortController();
 const abort=(event:Event)=>{
  a.removeEventListener("abort",abort);
  b.removeEventListener("abort",abort);
  combined.abort((event.target as AbortSignal).reason);
 };
 a.addEventListener("abort",abort);
 b.addEventListener("abort",abort);
 return combined.signal;
}
