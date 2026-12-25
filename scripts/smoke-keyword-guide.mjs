// Delay only the supplied PNG. All non-GET requests are intercepted.
// Run with Chrome and Playwright, e.g. against a local production build:
// node scripts/smoke-keyword-guide.mjs http://127.0.0.1:5219
import assert from "node:assert/strict";
import {createRequire} from "node:module";
const {chromium}=createRequire(import.meta.url)("playwright");
const origin=new URL(process.argv[2]||"http://127.0.0.1:5219").origin;
const browser=await chromium.launch({channel:"chrome",headless:true});
const results=[];
try{
 for(const [width,fail] of [[375,false],[1366,false],[320,true]]){
  const context=await browser.newContext({isMobile:width<=900,hasTouch:width<=900,viewport:{width,height:835},reducedMotion:"reduce"});
  const page=await context.newPage(),errors=[];
  let unblock,resumeScripts,requested=false;
  const scripts=new Promise(resolve=>{resumeScripts=resolve;});
  const gate=new Promise(resolve=>{unblock=resolve;});
  page.setDefaultTimeout(15000);
  page.on("pageerror",err=>errors.push(err.message.slice(0,140)));
  await context.route("**/*",async route=>{
   const req=route.request();
   if(req.method()!=="GET")return route.fulfill({status:204});
   if(width===375&&req.resourceType()==="script")await scripts;
   if(req.resourceType()==="image"&&req.url().includes("pointer-hand")){
    requested=true;
    await gate;
    if(fail)return route.abort("failed");
   }
   return route.continue().catch(()=>{});
  });
  const state=()=>page.evaluate(()=>{
   const image=document.querySelector(".atlas-clerk-anchor img");
   const anchor=document.querySelector(".atlas-clerk-anchor");
   const row=document.querySelector(".atlas-term.selected");
   const rank=row.querySelector(".atlas-rank"),oval=row.querySelector(".atlas-pencil-oval");
   const number=document.createRange();
   number.selectNodeContents(rank);
   const rankSpace=oval.getBoundingClientRect().left-number.getBoundingClientRect().right;
   return {rankSpace,ready:!!(image?.complete&&image.naturalWidth>0),line:!!document.querySelector(".clerk-stick path"),
    shown:!!anchor&&getComputedStyle(anchor).visibility==="visible",row:!!row&&row.getBoundingClientRect().height>0,
    gap:Math.abs(anchor.getBoundingClientRect().bottom-row.getBoundingClientRect().bottom),
    fits:document.documentElement.scrollWidth===document.documentElement.clientWidth};
  });
  try{
   await page.goto(origin+"/?lang=zh&page=keywords&term="+encodeURIComponent("自驱力"),{waitUntil:"commit",timeout:45000});
   const toggle=page.locator(".atlas-directory-toggle");
   await toggle.waitFor({state:"attached"});
   const busyBeforeStart=width!==375||await toggle.isDisabled()&&await toggle.getAttribute('aria-busy')==="true";
   resumeScripts();
   await page.locator(".atlas-directory-toggle:enabled").waitFor({state:"attached"});
   await page.waitForTimeout(250);
   const requestedOnEntry=requested;
   if(width<=900)await page.locator(".atlas-directory-toggle").click();
   await page.locator(".atlas-term.selected").waitFor();
   await page.waitForTimeout(450);
   const during=await state();
   unblock();
   await page.waitForFunction(()=>document.querySelector(".atlas-clerk-anchor img")?.complete);
   await page.waitForTimeout(180);
   const after=await state();
   const pass=busyBeforeStart&&requestedOnEntry&&!during.ready&&!during.line&&!during.shown&&during.row&&during.fits&&after.row&&after.fits&&
    during.rankSpace>=4&&after.rankSpace>=4&&
    after.ready===!fail&&after.line===!fail&&after.shown===!fail&&(fail||after.gap<=1.1)&&!errors.length;
   results.push({width,fail,busyBeforeStart,requestedOnEntry,during,after,errors,pass});
  }finally{resumeScripts();unblock();await context.close();}
 }
}finally{await browser.close();console.log(JSON.stringify(results));}
assert(results.length===3&&results.every(x=>x.pass),"The guide failed to load with its line or the oval overlapped the rank.");
