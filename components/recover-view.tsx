"use client";
import {useCallback,useEffect,useRef,useState,type ComponentType} from "react";
import {bundleFailed,loadBundle} from "@/lib/client-load";

// A lazy import caches its rejected promise. Resolve it to a small local
// retry view instead, so a longer outage cannot take down navigation or
// interrupt a reading that's being generated in another tab of the app.
type Loader<P> = ()=>Promise<ComponentType<P>>;
type ViewProps = {lang:"zh"|"en"};

function RetryView<P extends ViewProps>({load,props}:{load:Loader<P>;props:P}){
 const [Ready,setReady]=useState<ComponentType<P>|null>(null);
 const [pending,setPending]=useState(false);
 const busy=useRef(false);
 const en=props.lang==="en";
 const retry=useCallback(async()=>{
  if(busy.current)return;
  busy.current=true;
  setPending(true);
  try{
   const component=await loadBundle(load);
   setReady(()=>component);
  }catch{
   // Keep the button available during a longer outage.
  }finally{
   busy.current=false;
   setPending(false);
  }
 },[load]);
 useEffect(()=>{
  if(Ready)return;
  window.addEventListener("online",retry);
  return()=>window.removeEventListener("online",retry);
 },[retry,Ready]);
 if(Ready)return <Ready {...props}/>;
 return <section className="panel empty" role="status" aria-busy={pending}>
  <p>{en?"This section could not load. Check your connection and try again.":"这个栏目没加载完。网络恢复后可以重试。"}</p>
  <button type="button" className="button secondary" disabled={pending} onClick={retry}>
   {pending?(en?"Loading…":"正在加载…"):(en?"Retry":"重新加载")}
  </button>
 </section>;
}

export async function loadView<P extends ViewProps>(load:Loader<P>):Promise<ComponentType<P>>{
 try{return await loadBundle(load);}
 catch(error){
  if(typeof window==="undefined"||!bundleFailed(error))throw error;
  let cached:ComponentType<P>|undefined;
  const recover=async()=>cached??(cached=await load());
  return function Disconnected(props:P){
   const View=cached;
   return View?<View {...props}/>:<RetryView load={recover} props={props}/>;
  };
 }
}
