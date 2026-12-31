/** Run against "next start" only. Playwright and its two engines must be installed.
 *  node scripts/smoke-mobile-resilience.mjs 5202
 *  No live model calls, analytics writes or real saved readings.
 */
import assert from "node:assert/strict";
import {createRequire} from "node:module";
const load=createRequire(import.meta.url);
const {chromium,webkit,devices}=load("playwright");
const port=Number(process.argv[2]||3000);
assert(Number.isInteger(port)&&port>0&&port<65536);
const origin="http://127.0.0.1:"+port;
const jd="测试岗位。负责整理门禁设备反馈，核对刷卡时间，联系维修人员复查异常记录，并在每周五交付问题清单。";
const guest={user:{authenticated:false,email:"",displayName:"Guest"},operator:false,analyses:[],stats:{},
 settings:{modelConnected:true,model:"",version:"test-only",methodNote:""}};
const sample=load("../data/sample-analysis.json").analysis;

async function check(browser,engine,scenario){
 const context=await browser.newContext(devices[engine==="webkit"?"iPhone 13":"Pixel 5"]);
 const page=await context.newPage();
 const errors=[];
 page.on("pageerror",err=>errors.push(err.message));
 page.setDefaultTimeout(12000);
 let docs=0,boot=0,writes=0,failed=0,outage="",recovered=false,switching=false;
 if(scenario==="legacy")await page.addInitScript(()=>{
  Object.defineProperty(Crypto.prototype,"randomUUID",{value:undefined});
  for(const key of ["timeout","any"])Object.defineProperty(AbortSignal,key,{value:undefined});
  Object.defineProperty(AbortSignal.prototype,"throwIfAborted",{value:undefined});
 });
 await context.route("**/*",async route=>{
  const req=route.request(),url=new URL(req.url()),path=url.pathname;
  if(url.origin!==origin)return route.abort();
  if(req.isNavigationRequest())docs++;
  if(path==="/api/bootstrap"){
   boot++;
   if(scenario==="status"&&boot===1)return route.abort("connectionclosed");
   return route.fulfill({json:guest});
  }
  if(req.method()!=="GET"){
   if(path==="/api/analyses"){
    writes++;
    assert.equal(scenario,"legacy");
    assert.equal(req.postDataJSON().rawText,jd);
    return route.fulfill({json:{analysis:sample,ephemeral:true}});
   }
   return route.fulfill({status:204});
  }
  if(scenario==="navigation"&&switching&&path.endsWith(".css")){
   failed++;
   return route.abort("connectionclosed");
  }
  const target=(scenario==="style"&&path.endsWith(".css"))||
   (scenario==="runtime"&&path.includes("/webpack-"))||
   (scenario==="startup"&&path.includes("/main-app-"))||
   (scenario==="history"&&switching&&req.resourceType()==="script");
  if(target&&!outage)outage=path;
  if(target&&path===outage&&!recovered&&(!failed||scenario==="startup"||scenario==="history")){
   failed++;
   return route.abort("connectionclosed");
  }
  return route.continue();
 });
 try{
  await page.goto(origin+"/?lang=zh",{waitUntil:"commit"});
  const text=page.locator("#jd-text"),action=page.locator(".home-submit-actions .primary");
  await text.fill(jd);
  if(scenario==="startup"){
   const banner=page.locator("[data-wlo-recovery]");
   await banner.waitFor({state:"visible"});
   await page.waitForFunction(()=>document.readyState==="complete");
   await page.waitForTimeout(600);
   assert.equal(failed,2,"expected one automatic retry");
   recovered=true;
   await banner.locator("button").click();
   await banner.waitFor({state:"hidden"});
  }
  await page.waitForFunction(()=>document.querySelector(".home-submit-actions .primary")?.disabled===false);
  await page.waitForFunction(()=>getComputedStyle(document.querySelector(".public-reader")).getPropertyValue("--paper").trim());
  assert.equal(await text.inputValue(),jd);
  if(scenario==="legacy"){
   await action.click();
   await page.locator(".view-read .handoff-reading").waitFor();
   await page.reload();
   await page.locator(".view-read .handoff-reading").waitFor();
  }else if(scenario==="navigation"){
   // Simulate losing access to the stylesheet CDN right after the first paint.
   switching=true;
   for(const [tab,selector] of [[1,".wlo-history"],[2,"#atlas-detail-title"],[3,".article-space"]]){
    await page.locator(".site-nav button").nth(tab).click();
    await page.locator(selector).first().waitFor();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),0);
   }
   assert(await page.locator(".article-space").evaluate(el=>getComputedStyle(el).getPropertyValue("--gutter").trim()));
   assert.equal(failed,0,"tab changes should not need another stylesheet");
   await page.locator(".site-nav button").first().click();
   await text.waitFor();
   assert.equal(await text.inputValue(),jd);
  }else if(scenario==="history"){
   switching=true;
   await page.locator(".site-nav button").nth(1).click();
   await page.locator('.view-history [role="status"] button').waitFor();
   assert.equal(failed,2,"lazy view retry should be bounded");
   recovered=true;
   await page.evaluate(()=>window.dispatchEvent(new Event("online")));
   await page.locator(".wlo-history").waitFor();
   await page.locator(".site-nav button").first().click();
   await text.waitFor();
   assert.equal(await text.inputValue(),jd);
  }
  if(["style","runtime"].includes(scenario))assert.equal(failed,1);
  if(scenario==="status"){
   // When a server-side model hint is present, the form is ready before
   // the background retry. Wait for the read, not the enabled button.
   if(boot<2)await page.waitForResponse(r=>r.url()===origin+"/api/bootstrap"&&r.ok());
   assert.equal(boot,2);
   assert.equal(await text.inputValue(),jd);
  }
  assert.equal(docs,scenario==="legacy"?2:1);
  assert.equal(writes,scenario==="legacy"?1:0);
  assert.deepEqual(errors,[]);
  console.log(engine,scenario,"passed");
 }finally{await context.close()}
}

for(const [engine,tool] of Object.entries({chromium,webkit})){
 const browser=await tool.launch({headless:true});
 try{
  for(const scenario of ["status","style","runtime","startup","history","navigation","legacy"]){
   await check(browser,engine,scenario);
  }
 }finally{await browser.close()}
}
