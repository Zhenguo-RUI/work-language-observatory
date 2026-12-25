// Cross-reading navigation after a dictionary detour. Use only a clean,
// isolated browser profile with two local copies of the public sample.
// Run with Chrome and Playwright against the running site, no generation.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
const load=createRequire(import.meta.url);
const {chromium}=load("playwright");
const publicSample=load("../data/sample-analysis.json").analysis;
const origin=new URL(process.argv[2]||"http://127.0.0.1:5219").origin;
const records=["甲","乙"].map((label,i)=>{
  const copy=structuredClone(publicSample);
  copy.id="navigation-"+i;
  copy.title="测试岗位"+label;
  copy.engine="model";
  copy.raw_text+="\n与测试人员沟通。";
  copy.result.headline.zh="这份记录来自"+label+"。";
  const line={zh:"与测试人员沟通。",en:"Talk to testers."};
  copy.result.competenceWords=[{term:"沟通",quote:line.zh,evidenceQuotes:[],meaning:line,question:line}];
  return copy;
});
const browser=await chromium.launch({channel:"chrome",headless:true});
const results=[];
try{
 for(const width of [1366,375]){
  for(const action of ["other","delete","fresh"]){
   const mobile=width<600;
   const context=await browser.newContext({viewport:{width,height:844},isMobile:mobile,hasTouch:mobile,reducedMotion:"reduce"});
   await context.addInitScript(data=>{
     if(!localStorage.getItem("navigation-test")){
       localStorage.setItem("observatory-readings-v1",JSON.stringify(data));
       localStorage.setItem("navigation-test","1");
     }
   },records);
   await context.route("**/api/**",route=>route.request().method()==="GET"?route.continue():route.fulfill({status:204}));
   const page=await context.newPage();
   page.setDefaultTimeout(12500);
   const issues=[];
   page.on("pageerror",e=>issues.push(e.message.slice(0,110)));
   const check=async i=>await page.waitForFunction(({id,headline})=>{
     const link=new URL(location.href);
     return link.searchParams.get("analysis")===id&&document.querySelector(".handoff-quick-read")?.innerText.includes(headline);
   },{id:records[i].id,headline:records[i].result.headline.zh});
   try{
    await page.goto(origin+"/?lang=zh&analysis="+records[0].id,{waitUntil:"domcontentloaded",timeout:30000});
    await check(0);
    await page.locator(".handoff-competence-words a").first().click();
    await page.locator("#atlas-detail-title").waitFor();
    assert(!page.url().includes(records[0].id));
    if(action==="fresh"){
      await page.goBack();await check(0);
      await page.getByRole("button",{name:"分析下一份"}).first().click();
      await page.locator(".input-panel textarea").waitFor();
      await page.goForward();
    }else{
      await page.locator(".site-nav button").nth(1).click();
      await page.locator(".wlo-history-title").first().waitFor();
      if(action==="other"){
        await page.locator(".wlo-history-title").filter({hasText:records[1].title}).click();
        await check(1);
      }else{
        await page.getByRole("button",{name:"更多操作："+records[0].title}).click();
        await page.getByRole("button",{name:"删除本机记录"}).click();
        await page.locator(".history-delete-submit").click();
        await page.locator(".wlo-history-title").filter({hasText:records[0].title}).waitFor({state:"detached"});
      }
      await page.goBack();
    }
    await page.waitForTimeout(450);
    const snapshot=await page.evaluate(()=>({
      page:new URL(location.href).searchParams.get("page"),
      id:new URL(location.href).searchParams.get("analysis"),
      headline:document.querySelector(".handoff-quick-read dd")?.textContent,
      records:document.querySelectorAll(".wlo-history-title").length,
      word:document.getElementById("atlas-detail-title")?.textContent.trim(),
      fit:document.documentElement.clientWidth===document.documentElement.scrollWidth
    }));
    const ok=action==="fresh"?snapshot.word==="沟通"&&snapshot.page==="keywords"&&!snapshot.id:
      action==="delete"?snapshot.page==="history"&&!snapshot.id&&snapshot.records===1:
      snapshot.headline===records[0].result.headline.zh&&snapshot.id===records[0].id;
    results.push({width,action,...snapshot,issues,pass:ok&&snapshot.fit&&!issues.length});
   }finally{await context.close()}
  }
 }
}finally{await browser.close()}
console.log(JSON.stringify(results));
assert(results.length===6&&results.every(x=>x.pass),"History and the visible record must agree.");
