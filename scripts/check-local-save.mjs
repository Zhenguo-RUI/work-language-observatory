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
const reading={id:"preview-test",title:"Test role",raw_text:paste,company:"",source_url:"",updated_at:"2026-01-02T00:00:00Z",engine:"model",result:{headline:{zh:"测试",en:"Test"},terms:[]}};

// Exercise the actual top-level component, effects, and localStorage fallback.
// Child components are inert. The only network-shaped stub serves a fake bootstrap.
async function session({blocked="none",language="zh",link=false,otherInput=false}={}){
  const data=new Map([[draftKey,draft("earlier input")]]);
  if(link)data.set(recordsKey,JSON.stringify([reading]));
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
  const window={scrollTo(){},addEventListener(name,fn){if(!events.has(name))events.set(name,new Set());events.get(name).add(fn)},removeEventListener:(name,fn)=>events.get(name)?.delete(fn)};
  const stack=[],history={
    state:{},replaceState(state,_,url){this.state=state;location.href=url.href},
    pushState(state,_,url){stack.push([this.state,location.href]);this.replaceState(state,_,url)},
    back(){[this.state,location.href]=stack.pop();emit("popstate",{state:this.state})}
  };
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
    if(props.ref&&!props.ref.current)props.ref.current={value:props.id==="jd-text"&&!link?paste:"",focus(){}};
    return {type,props};
  };
  const modules={
    react,"react/jsx-runtime":{jsx,jsxs:jsx,Fragment:"Fragment"},"next/dynamic":()=>()=>null,
    "@/lib/local-readings":local,"@/lib/communication-issue":{documentTitle:()=>"test"},
    "@/lib/page-routes":routes,
    "@/lib/browser-translation":{browserTranslationAvailable:async()=>false},
    "@/lib/jd-translation":{originalEnglish:async()=>null},
    "@/lib/localization":{localizeError:x=>x},"@/lib/usage-client":{trackUsage(){}},
    "./reading-experience":{recordAnalysisTiming(){}},
    "@/lib/analysis-stream":{requestAnalysis:async input=>{
      assert.equal(input.rawText,paste);
      if(otherInput)data.set(draftKey,draft("new input from another tab"));
      return {analysis:reading,ephemeral:true};
    }}
  };
  const exports={},child=new Proxy({},{get:(_,name)=>name});
  runInNewContext(component,{
    exports,require:name=>modules[name]??child,window,document:{documentElement:{}},location,history,localStorage,
    URL,URLSearchParams,AbortController,queueMicrotask,requestAnimationFrame:queueMicrotask,cancelAnimationFrame(){},setTimeout,clearTimeout,
    fetch:async path=>{
      assert.equal(path,"/api/bootstrap");
      return {ok:true,json:async()=>({analyses:[],user:{authenticated:false},settings:{modelConnected:true}})};
    }
  });
  function nodes(n){return Array.isArray(n)?n.flatMap(nodes):n?.props?[n,...nodes(n.props.children)]:[]}
  function text(n){return Array.isArray(n)?n.map(text).join(""):typeof n==="string"?n:n?.props?text(n.props.children):""}
  const get=type=>nodes(tree).find(node=>node.type===type)?.props;
  async function render(){
    for(let pass=0;pass<4;pass++){
      cursor=0;
      tree=exports.default({initialLanguage:language,initialStudy:{}});
      effects.splice(0).forEach(fn=>fn());
      await new Promise(resolve=>setImmediate(resolve));
    }
  }
  async function click(label){
    const button=nodes(tree).find(n=>n.type==="button"&&text(n).startsWith(label));
    assert(button&&!button.props.disabled,label);
    button.props.onClick();await render();
  }
  await render();
  return {data,render,click,get,text:()=>text(tree),focus:()=>emit("focus"),location,history};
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
  page.get("HandoffReading").onTerm("沟通");await page.render();
  assert(!page.location.searchParams.has("analysis"));
  assert(!JSON.stringify(page.history.state).includes(paste));
  page.focus();await page.render();
  page.get("KeywordAtlas").onReturn();await page.render();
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
const english=await session({language:"en",blocked:"all"});
await english.click("Analyse a JD");
assert.match(english.text(),/Keep this tab open. Download a PDF or Markdown/);
assert.doesNotMatch(english.text(),/Saved here/);
console.log("Local save, temporary readings, lookup return, draft ownership and deep links passed.");
