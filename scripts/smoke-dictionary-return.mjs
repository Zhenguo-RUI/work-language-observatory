// Reopen a dictionary detour in a clean browser. URLs must never carry the
// private reading ID. Opening the same URL in a new tab must start clean.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
const load=createRequire(import.meta.url);
const {chromium}=load("playwright");
const record=structuredClone(load("../data/sample-analysis.json").analysis);
const origin=new URL(process.argv[2]||"http://127.0.0.1:5219").origin;
record.id="local-only-test-id";
record.title="测试岗位甲";
record.engine="model";
record.raw_text+="\n与测试人员沟通。";
record.result.headline={zh:"这份记录来自甲。",en:"This is reading A."};
const line={zh:"与测试人员沟通。",en:"Talk to testers."};
record.result.competenceWords=[{term:"沟通",quote:line.zh,evidenceQuotes:[],meaning:line,question:line}];
async function sharedStorageChange(page){
 await page.evaluate(()=>{
  const key="observatory-readings-v1",old=JSON.parse(localStorage.getItem(key))[0];
  localStorage.setItem(key,JSON.stringify([{...old,id:"another-test-reading"}]));
  window.dispatchEvent(new Event("focus"));
 });
}
const browser=await chromium.launch({channel:"chrome",headless:true});
const results=[];
try{
 for(const [width,lang] of [[375,"zh"],[1366,"en"]]){
  const ctx=await browser.newContext({viewport:{width,height:844},isMobile:width<500,hasTouch:width<500,reducedMotion:"reduce"});
  const issues=[];
  let restores=0;
  // A local Back/Forward pair should not fetch the analysis route again.
  // Delay the stale request if it happens. Reloading mid-flight used to
  // replace the second dictionary visit with a different page on WebKit.
  await ctx.route("**/*_rsc=*",async route=>{
   if(new URL(route.request().url()).searchParams.get("analysis")===record.id){
    restores++;
    await new Promise(r=>setTimeout(r,2600));
   }
   await route.continue().catch(()=>{});
  });
  await ctx.addInitScript(a=>localStorage.setItem("observatory-readings-v1",JSON.stringify([a])),record);
  await ctx.route("**/api/**",route=>route.request().method()==="GET"?route.continue():route.fulfill({status:204}));
  const page=await ctx.newPage();page.on("pageerror",e=>issues.push(e.message.slice(0,90)));
  page.setDefaultTimeout(18000);
  const status=async p=>{
   await p.locator("#atlas-detail-title").waitFor();
   await p.waitForFunction(()=>[...document.querySelectorAll("button")].some(b=>/回到刚才的分析|Back to your reading|回到 JD 分析|Back to JD analysis/.test(b.textContent)));
   // The title is server rendered. Wait for the client and local store
   // before interpreting the presence or absence of a return button.
   await p.locator('.atlas-directory-toggle[aria-busy="false"]').waitFor({state:"attached"});
   if(await p.evaluate(()=>history.state?.dictionaryVisit===true)){
    await p.waitForFunction(()=>!!document.querySelector(".atlas-back-reading"),null,{timeout:5500}).catch(()=>{});
   }
   return p.evaluate(()=>({
     entries:history.length,detour:history.state?.dictionaryVisit===true,back:!!document.querySelector(".atlas-back-reading"),
     sharedURL:!new URL(location.href).searchParams.has("analysis")&&!location.href.includes("local-only-test-id"),
     fit:document.documentElement.clientWidth===document.documentElement.scrollWidth
   }));
  };
  try{
   const opened=()=>page.waitForFunction(({id,headline})=>new URL(location.href).searchParams.get("analysis")===id&&document.querySelector(".handoff-quick-read")?.innerText.includes(headline),{id:record.id,headline:record.result.headline[lang]});
   await page.goto(origin+"/?lang="+lang+"&analysis="+record.id,{waitUntil:"domcontentloaded",timeout:35000});
   await opened();
   await page.locator(".handoff-competence-words a").first().click();
   const before=await status(page);
   const shared=await ctx.newPage();
   await shared.goto(page.url(),{waitUntil:"domcontentloaded",timeout:35000});
   const copied=await status(shared);
   await shared.close();
   await page.reload({waitUntil:"domcontentloaded",timeout:35000});
   const reloaded=await status(page);
   let returned=false;
   if(reloaded.back){
    await page.locator(".atlas-back-reading").first().click();
    await opened();returned=true;
    await page.goForward({waitUntil:"domcontentloaded"});
    assert((await status(page)).back);
    await page.goBack({waitUntil:"domcontentloaded"});
    await opened();
    // A different, newer reading must never become the return destination.
    await page.locator(".handoff-competence-words a").first().click();
    await status(page);
    await page.reload({waitUntil:"domcontentloaded",timeout:35000});
    await page.locator(".atlas-back-reading").first().waitFor();
    await sharedStorageChange(page);
    await page.locator(".atlas-back-reading").waitFor({state:"detached"});
    assert(!page.url().includes(record.id));
   }
   results.push({width,lang,before,copied,reloaded,returned,restores,issues,pass:restores===0&&before.detour&&before.back&&
     !copied.detour&&!copied.back&&reloaded.detour&&reloaded.back&&returned&&!issues.length&&
     [before,copied,reloaded].every(v=>v.sharedURL&&v.fit)});
  }finally{await ctx.close()}
 }
}finally{await browser.close()}
console.log(JSON.stringify(results));
assert(results.length===2&&results.every(r=>r.pass),"A term link shared to another tab and a reloaded detour have different destinations.");
