// Run with node scripts/check-local-save.mjs. No browser, server, or stored user data.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import ts from "typescript";

const source=file=>ts.transpileModule(readFileSync(new URL("../"+file,import.meta.url),"utf8"),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}
}).outputText;
const component=source("components/observatory.tsx"),storage=source("lib/local-readings.ts");
const draftKey="wlo-input-draft-v1",recordsKey="observatory-readings-v1";
const paste="A synthetic JD for a private test of reading and saving. No real application.";
const draft=raw=>JSON.stringify({raw,title:"",company:"",url:""});
const reading={id:"preview-test",revision:1,title:"Test role",raw_text:paste,company:"",source_url:"",updated_at:"2026-01-02T00:00:00Z",engine:"model",result:{headline:{zh:"测试",en:"Test"},terms:[]}};
const saved={...reading,id:"preview-saved",engine:"rules",raw_text:"Role A: Prepare a weekly report and verify the source of each item.",title:"Saved role A",company:"Example A",source_url:"https://example.invalid/a"};
const retry={};
runInNewContext(source("lib/reading-retry.ts"),{exports:retry});

// Exercise the actual top-level component, effects, and localStorage fallback.
// Child components are inert. The only network-shaped stub serves a fake bootstrap.
async function session({blocked="none",language="zh",link=false,otherInput=false,authenticated=false,withSaved=false,firstRequest="success",deferBootstrap=false,initialModelConfigured=false,connected=true,failBootstrap=false}={}){
  const submitted=authenticated?{...reading,id:"account-test"}:reading;
  const requests=[];
  let unblock;
  const hold=new Promise(done=>{unblock=done});
  let accountReadings=[];
  const data=new Map([[draftKey,draft("earlier input")]]);
  if(link)data.set(recordsKey,JSON.stringify([reading]));
  if(withSaved)data.set(recordsKey,JSON.stringify([saved]));
  const localStorage=blocked==="denied"?new Proxy({},{get(){throw Error("storage blocked")}}):{
    getItem:key=>data.get(key)??null,
    setItem(key,value){
      if(blocked==="all"||blocked==="records"&&key===recordsKey)throw Error("storage unavailable");
      data.set(key,value);
    },
    removeItem:key=>data.delete(key)
  };
  const local={},routes={};
  runInNewContext(source("lib/page-routes.ts"),{exports:routes});
  runInNewContext(storage,{exports:local,localStorage}); // IndexedDB unavailable by design.
  const location=new URL("https://example.invalid/"+(link?"?analysis="+reading.id:""));
  const events=new Map(),emit=(name,value)=>events.get(name)?.forEach(fn=>fn(value));
  const window={dispatchEvent(event){emit(event.type,event)},scrollTo(){},addEventListener(name,fn){if(!events.has(name))events.set(name,new Set());events.get(name).add(fn)},removeEventListener:(name,fn)=>events.get(name)?.delete(fn)};
  const stack=[],history={
    get length(){return stack.length+1},
    state:{},replaceState(state,_,url){this.state=state;location.href=url.href},
    pushState(state,_,url){stack.push([this.state,location.href]);this.replaceState(state,_,url)},
    back(){[this.state,location.href]=stack.pop();emit("popstate",{state:this.state})}
  };
  window.history=history;
  const hooks=[],effects=[];
  let cursor=0,tree;
  const effect=(fn,deps)=>{
    const index=cursor++,old=hooks[index];
    if(old&&deps.every((d,i)=>Object.is(d,old.deps[i])))return;
    effects.push(()=>{old?.cleanup?.();hooks[index]={deps,cleanup:fn()}});
  };
  const react={
    useState(init){
      const i=cursor++;
      if(!(i in hooks))hooks[i]=typeof init==="function"?init():init;
      return [hooks[i],value=>{hooks[i]=typeof value==="function"?value(hooks[i]):value}];
    },
    useRef(value){return hooks[cursor++]??={current:value}},
    useEffect:effect,useLayoutEffect:effect
  };
  const jsx=(type,props)=>{
    if(props.ref&&!props.ref.current)props.ref.current={value:props.id==="jd-text"&&!link&&!deferBootstrap?paste:"",focus(){}};
    return {type,props};
  };
  const fetch=async path=>{
      assert.equal(path,"/api/bootstrap");
      if(deferBootstrap)await hold;
      if(failBootstrap)throw new Error("timed out");
      return {ok:true,json:async()=>({analyses:accountReadings,user:{authenticated},settings:{modelConnected:connected}})};
    };
  const network={};
  runInNewContext(source("lib/client-load.ts"),{exports:network,fetch,setTimeout,clearTimeout,AbortController});
  const modules={
    "@/lib/client-load":network,"@/lib/browser-compat":{browserId:()=>"synthetic-id"},
    react,"react/jsx-runtime":{jsx,jsxs:jsx,Fragment:"Fragment"},"next/dynamic":loader=>loader.toString().match(/\bm\.([A-Z]\w+)\b/)?.[1]??"Dynamic",
    "@/lib/local-readings":local,"@/lib/communication-issue":{documentTitle:()=>"test"},
    "@/lib/page-routes":routes,
    "@/lib/browser-translation":{browserTranslationAvailable:async()=>false},
    "@/lib/jd-translation":{originalEnglish:async()=>null},
    "@/lib/localization":{localizeError:x=>x},"@/lib/usage-client":{trackUsage(){}},
    "./reading-experience":{recordAnalysisTiming(){},ModelRetryPanel:"ModelRetryPanel"},
    "@/lib/reading-retry":retry,
    "@/lib/analysis-stream":{requestAnalysis:async (input,_stage,signal)=>{
      requests.push({...input});
      if(requests.length===1){
        if(firstRequest==="later")await hold;
        if(firstRequest==="draft")return {analysis:{...submitted,engine:"rules",raw_text:input.rawText},ephemeral:true,modelError:true,modelFailure:"model_contract_invalid_after_one_repair"};
        if(firstRequest==="fail")throw new Error("analysis_rate_limited");
        if(firstRequest==="wait")return new Promise((_,reject)=>signal.addEventListener("abort",()=>reject(signal.reason),{once:true}));
      }
      if(otherInput)data.set(draftKey,draft("new input from another tab"));
      const analysis={...submitted,title:input.title||submitted.title,company:input.company,source_url:input.sourceUrl,raw_text:input.rawText};
      if(authenticated)accountReadings=[analysis];
      return {analysis,ephemeral:!authenticated};
    }}
  };
  const exports={},child=new Proxy({},{get:(_,name)=>name});
  runInNewContext(component,{
    exports,require:name=>modules[name]??child,window,document:{documentElement:{}},location,history,localStorage,
    URL,URLSearchParams,AbortController,DOMException,crypto:{randomUUID:()=>"synthetic-id"},queueMicrotask,requestAnimationFrame:queueMicrotask,cancelAnimationFrame(){},setTimeout,clearTimeout,
    fetch,Event
  });
  function nodes(n){return Array.isArray(n)?n.flatMap(nodes):n?.props?[n,...nodes(n.props.children)]:[]}
  function text(n){return Array.isArray(n)?n.map(text).join(""):typeof n==="string"?n:n?.props?text(n.props.children):""}
  const get=type=>nodes(tree).find(node=>node.type===type)?.props;
  async function render(){
    for(let pass=0;pass<4;pass++){
      cursor=0;
      tree=exports.default({initialLanguage:language,initialStudy:{},initialModelConfigured});
      effects.splice(0).forEach(fn=>fn());
      await new Promise(resolve=>setImmediate(resolve));
    }
  }
  const findButton=label=>nodes(tree).find(n=>n.type==="button"&&text(n).startsWith(label));
  async function click(label){
    const button=findButton(label);
    assert(button&&!button.props.disabled,label);
    button.props.onClick();await render();
  }
  await render();
  return {data,render,click,get,findButton,requests,unblock,modelCheckbox:()=>nodes(tree).find(n=>n.type==="input"&&n.props.type==="checkbox")?.props,text:()=>text(tree),focus:()=>emit("focus"),location,history};
}

// Startup is independent of the account/history round trip. A delayed or
// failed status request must never send a JD or select draft mode by itself.
for(const failBootstrap of [true,false]){
  const page=await session({initialModelConfigured:true,deferBootstrap:true,failBootstrap});
  assert.equal(page.modelCheckbox().checked,true);
  assert.equal(page.modelCheckbox().disabled,false);
  page.get("textarea").onChange({target:{value:paste}});await page.render();
  assert(!page.findButton("分析一份 JD").props.disabled);
  if(failBootstrap){page.unblock();await page.render()}
  assert.equal(page.requests.length,0);
  await page.click("分析一份 JD");
  assert.equal(page.requests[0].useModel,true);
  page.unblock();await page.render();
  assert.equal(page.requests.length,1);
}
{
  const page=await session({initialModelConfigured:true,deferBootstrap:true});
  page.modelCheckbox().onChange({target:{checked:false}});await page.render();
  page.unblock();await page.render();
  assert.equal(page.modelCheckbox().checked,false);
  page.get("textarea").onChange({target:{value:paste}});await page.render();
  await page.click("生成证据草稿");
  assert.equal(page.requests[0].useModel,false);
}
{
  const page=await session({initialModelConfigured:true,connected:false});
  assert.equal(page.modelCheckbox().disabled,true);
  assert.equal(page.modelCheckbox().checked,false);
  assert.equal(page.requests.length,0);
}
console.log(JSON.stringify({slowBootstrap:true,failedBootstrap:true,choicePreserved:true,serverDisabled:true}));

// The draft belongs to this tab only until somebody else replaces it.
// Clearing it cannot depend on an in-flight bootstrap response.
for(const other of [true,false]){
  const page=await session({deferBootstrap:true});
  assert.equal(page.get("textarea").value,"earlier input");
  if(other)page.data.set(draftKey,draft("newer tab"));
  await page.click("清空");
  assert.equal(page.data.get(draftKey),other?draft("newer tab"):undefined);
  page.unblock();await page.render();
  assert.equal(page.data.get(draftKey),other?draft("newer tab"):undefined);
  assert.equal(page.get("textarea").value,"");
}

// A retry can finish in history or while a different draft is being read.
for(const openOther of [false,true]){
  const page=await session({withSaved:true,firstRequest:"later"});
  const second={...saved,id:"second-draft",title:"Second",raw_text:paste};
  page.data.set(recordsKey,JSON.stringify([second,saved]));
  page.focus();await page.render();await page.click("我的分析");
  page.get("ReadingHistory").onRead(saved);await page.render();
  page.get("ModelRetryPanel").onRetry();await page.render();
  assert(page.get("ModelRetryPanel").generating);
  await page.click("我的分析");
  if(openOther){
    page.get("ReadingHistory").onRead(second);await page.render();
    assert(!page.get("ModelRetryPanel").generating);
  }
  page.unblock();await page.render();
  assert(JSON.parse(page.data.get(recordsKey)).some(r=>r.id===reading.id&&r.raw_text===saved.raw_text));
  if(openOther){
    assert.equal(page.get("HandoffReading").analysis.id,second.id);
    assert.equal(page.location.searchParams.get("analysis"),second.id);
  }else assert.equal(page.location.searchParams.get("page"),"history");
}

// Retrying saved role A must not advertise a retry for the unsent form B.
for(const firstRequest of ["fail","wait"]){
  const page=await session({withSaved:true,firstRequest});
  const expected={rawText:saved.raw_text,title:saved.title,company:saved.company,sourceUrl:saved.source_url,useModel:true};
  async function retrySaved(){
    await page.click("我的分析");
    page.get("ReadingHistory").onRead(page.get("ReadingHistory").records.find(a=>a.id===saved.id));
    await page.render();
    page.get("ModelRetryPanel").onRetry();await page.render();
  }
  await retrySaved();
  if(firstRequest==="fail")assert.match(page.get("ModelRetryPanel").message.zh,/请求较多/);
  await page.click("JD 分析");
  if(firstRequest==="wait")await page.click("取消并保留草稿");
  assert.equal(page.findButton("重试"),undefined);
  assert.equal(page.get("textarea").value,paste);
  assert.equal(page.data.get(draftKey),draft(paste));
  assert.deepEqual(JSON.parse(page.data.get(recordsKey)),[saved]);
  assert.deepEqual(page.requests,[expected]);
  await retrySaved();
  assert.deepEqual(page.requests,[expected,expected]);
  assert.equal(page.get("HandoffReading").analysis.raw_text,saved.raw_text);
  assert.equal(page.data.get(draftKey),draft(paste));
}

// The in-page status and retry control remain visible without a fixed
// success/failure popup covering the next action on a narrow screen.
for(const kind of ["ok","draft"]){
  const page=await session({firstRequest:kind});
  await page.click("分析一份 JD");
  assert.match(page.text(),/已存本机/);
  assert.doesNotMatch(page.text(),/分析已完成，已保存到|当前展示证据草稿|重新生成模型分析/);
  if(kind==="draft")assert.match(page.get("ModelRetryPanel").message.zh,/未通过/);
}

// Failed form submissions can still retry their own payload. A changed form
// is a new submission and cancellation alone must not offer a retry.
for(const scenario of ["retry","edit","cancel"]){
  const page=await session({firstRequest:scenario==="cancel"?"wait":"fail"});
  await page.click("分析一份 JD");
  const first={rawText:paste,title:"",company:"",sourceUrl:"",useModel:true};
  if(scenario==="cancel")await page.click("取消并保留草稿");
  assert.deepEqual(page.requests,[first]);
  assert.equal(page.data.get(draftKey),draft(paste));
  assert.equal(JSON.parse(page.data.get(recordsKey))[0].raw_text,paste);
  if(scenario==="cancel"){assert.equal(page.findButton("重试"),undefined);continue;}
  assert(page.findButton("重试"));
  if(scenario==="edit"){
    page.get("textarea").onChange({target:{value:saved.raw_text}});await page.render();
    assert.equal(page.findButton("重试"),undefined);
    await page.click("分析一份 JD");
    assert.deepEqual(page.requests,[first,{...first,rawText:saved.raw_text}]);
  }else{
    await page.click("重试");
    assert.deepEqual(page.requests,[first,first]);
  }
  assert.equal(page.get("HandoffReading").analysis.raw_text,page.requests[1].rawText);
}

for(const blocked of ["records","all","denied"]){
  const page=await session({blocked});
  assert.equal(page.get("textarea").value,paste);
  if(blocked==="records")assert.equal(page.data.get(draftKey),draft(paste));
  await page.click("分析一份 JD");
  assert.match(page.text(),/请保留本页.*下载 PDF 或 Markdown/);
  assert.doesNotMatch(page.text(),/已存本机|已保存到/);
  assert.equal(page.data.has(recordsKey),false);
  assert.equal(page.data.get(draftKey),blocked==="records"?draft(paste):draft("earlier input"));
  page.focus();await page.render();
  assert.equal(page.get("HandoffReading").analysis.id,reading.id);
  assert.match(page.text(),/未能保存到本机/);
  page.get("HandoffReading").onTerm("沟通");await page.render();
  assert(!page.location.searchParams.has("analysis"));
  assert(!JSON.stringify(page.history.state).includes(paste));
  assert.equal(page.history.state.dictionaryVisit,true);
  assert.equal(page.history.state.dictionarySource,reading.id);
  assert.equal(page.history.length,2);
  page.focus();await page.render();
  page.get("KeywordAtlas").onReturn();await page.render();
  assert.equal(page.history.length,1);
  assert.equal(page.history.state.dictionaryVisit,undefined);
  assert.equal(page.history.state.dictionarySource,undefined);
  assert.equal(page.get("HandoffReading").analysis.raw_text,paste);
  assert.match(page.text(),/未能保存到本机/);
  await page.click("我的分析");
  assert.equal(page.get("ReadingHistory").records.length,0);
  await page.click("打开临时结果");await page.click("修改这份 JD");
  assert.equal(page.get("textarea").value,paste);
}
for(const otherInput of [false,true]){
  const page=await session({otherInput});
  await page.click("分析一份 JD");
  assert.match(page.text(),/已存本机/);
  assert.equal(JSON.parse(page.data.get(recordsKey))[0].raw_text,paste);
  assert.equal(page.data.get(draftKey),otherInput?draft("new input from another tab"):undefined);
}
const linked=await session({link:true});
assert.equal(linked.get("HandoffReading").analysis.id,reading.id);
assert.equal(linked.data.get(draftKey),draft("earlier input"));
// Simulate a second tab removing the only local record while this tab is
// either displaying it or looking up a word. A cloud copy remains readable.
for(const authenticated of [false,true]){
  for(const dictionary of [false,true]){
    const page=await session({authenticated,language:dictionary?"zh":"en"});
    await page.click(dictionary?"分析一份 JD":"Analyse a JD");
    const id=page.get("HandoffReading").analysis.id;
    assert.equal(JSON.parse(page.data.get(recordsKey))[0].id,id);
    if(dictionary){page.get("HandoffReading").onTerm("沟通");await page.render();}
    page.data.set(recordsKey,"[]");
    page.focus();await page.render();
    if(dictionary){
      assert.equal(page.get("KeywordAtlas").hasReading,authenticated);
      page.history.back();await page.render();
    }
    if(authenticated){
      assert.equal(page.get("HandoffReading").analysis.id,id);
      assert.equal(page.location.searchParams.get("analysis"),id);
      assert.doesNotMatch(page.text(),/已存本机|Saved here|未能保存到本机|could not be saved locally/);
    }else{
      assert.equal(page.get("HandoffReading"),undefined);
      assert.equal(page.get("ReadingHistory").records.length,0);
      assert.equal(page.location.searchParams.get("page"),"history");
      assert(!page.location.searchParams.has("analysis"));
      assert.match(page.text(),dictionary?/没有找到这份记录/:/This reading is no longer available/);
      assert.doesNotMatch(page.text(),/Markdown/);
    }
  }
}
// A different local record cannot stand in for the one from a direct link.
linked.data.set(recordsKey,JSON.stringify([{...reading,id:"other",title:"Other role"}]));
linked.focus();await linked.render();
assert.equal(linked.get("HandoffReading"),undefined);
assert.equal(linked.get("ReadingHistory").records.length,1);
assert.equal(linked.get("ReadingHistory").records[0].id,"other");
assert.match(linked.text(),/没有找到这份记录/);
assert.equal(linked.data.get(draftKey),draft("earlier input"));
const english=await session({language:"en",blocked:"all"});
await english.click("Analyse a JD");
assert.match(english.text(),/Keep this tab open. Download a PDF or Markdown/);
assert.doesNotMatch(english.text(),/Saved here/);
console.log("Local save, cross-tab deletion, cloud and temporary readings, lookup return, draft ownership and deep links passed.");
