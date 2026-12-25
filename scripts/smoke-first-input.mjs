// Reproduce a paste into server-rendered HTML before JavaScript has loaded.
// Runs only synthetic input in a new, empty browser context. No POST is sent.
// Run against a production build with Chrome and Playwright on the test machine.
// node scripts/smoke-first-input.mjs http://127.0.0.1:5185
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const origin=new URL(process.argv[2] || 'http://127.0.0.1:5185').origin;
const out=[];
const draft={raw:"这里是上次打开网页时没有完成的内容。负责在周一核对上一周的出库单据并交给主管复查。",title:"上次标题",company:"上次公司",url:"https://example.org/previous"};
const fresh={raw:"每周检查到货清单和发票。数量差异交给仓库复点，单价有差异要报告给采购主管，尚未获得确认之前不能修改单据。",title:'对账助理',company:'模拟公司',url:"https://example.com/current"};
const fields={raw:'#jd-text',title:'.input-meta input',company:'#home-company',url:'.source-details input[type=url]'};
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true});
try{
 for(const [w,scenario] of [[1366,"fresh"],[375,"fresh"],[390,"replace"],[320,"raw-only"],[375,"restore"],[1366,"after"]]){
 const locale=w===320||scenario==="fresh"&&w<900?"en":"zh";
 const c=await b.newContext({viewport:{width:w,height:800},locale:locale==='zh'?'zh-CN':'en-GB',isMobile:w<850,hasTouch:w<850});
 const pre=['restore','replace','raw-only'].includes(scenario);
 if(pre)await c.addInitScript(item=>localStorage.setItem("wlo-input-draft-v1",JSON.stringify(item)),draft);
 let unblock;
 const gate=new Promise(resolve=>{unblock=resolve});
 const r={w,scenario,errors:[],blockedJS:0,writes:0};out.push(r);
 await c.route('**/*',async route=>{
  const req=route.request();
  if(req.method()!=="GET"){if(req.url().includes('/api/analyses'))r.writes++;return route.fulfill({status:204})}
  if(req.resourceType()==="script"&&req.url().startsWith(origin)){r.blockedJS++;await gate}
  if(req.url().includes("/api/bootstrap"))await new Promise(resolve=>setTimeout(resolve,180));
  return route.continue().catch(()=>{});
 });
 const p=await c.newPage();p.setDefaultTimeout(11000);
 p.on('pageerror',e=>r.errors.push(e.message.slice(0,90)));
 try{
 const get=key=>p.locator(fields[key]).first();
 const state=async()=>Object.fromEntries(await Promise.all(Object.keys(fields).map(async key=>[key,await get(key).inputValue()])));
 const paste=async()=>{
  await get('raw').fill(fresh.raw);
  if(scenario!=="raw-only"){
   await get("title").fill(fresh.title);
   await get("company").fill(fresh.company);
   await p.locator(".source-details summary").first().click();
   await get("url").fill(fresh.url);
  }};
 await p.goto(origin+'/?lang='+locale,{waitUntil:'commit',timeout:30000});
 await get('raw').waitFor();
 if(scenario!=='restore'&&scenario!=='after')await paste();
 const before=await state();r.pasted=before.raw===fresh.raw;
 const ready=p.waitForResponse(response=>response.url().includes("/api/bootstrap"),{timeout:33000});unblock();
 await ready;await p.waitForTimeout(650);
 if(scenario==="after"){await paste();await p.waitForTimeout(350)}
 const expected=scenario==='restore'?draft:scenario==='raw-only'?{raw:fresh.raw,title:'',company:'',url:''}:fresh;
 const after=await state(),saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('wlo-input-draft-v1')||"null"));
 r.lost=Object.keys(expected).filter(key=>after[key]!==expected[key]);
 r.storageMismatch=Object.keys(expected).filter(key=>saved?.[key]!==expected[key]);
 r.enabled=await p.locator('.home-submit-area .primary').first().isEnabled();
 r.ok=r.blockedJS>0&&r.enabled&&!r.lost.length&&!r.storageMismatch.length&&!r.writes&&!r.errors.length&&(["restore","after"].includes(scenario)||r.pasted);
 }catch(e){r.ok=false;r.errors.push(e.message.slice(0,160))}finally{unblock();await c.close()}
 console.log(w,scenario,r.ok,r.lost,r.errors);

 }
}finally{await b.close()}
assert(out.every(t=>t.ok));
})().then(()=>process.exit(0)).catch(e=>{console.error(e.message);process.exit(1)})

