import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {createRequire} from "node:module";
import {resolve,dirname} from "node:path";
const root=process.cwd(),require=createRequire(root+"/package.json"),ts=require("typescript"),React=require("react"),{renderToStaticMarkup}=require("react-dom/server"),cache=new Map();
function local(file){const path=resolve(root,file);if(path.endsWith(".json"))return JSON.parse(readFileSync(path,"utf8"));if(cache.has(path))return cache.get(path).exports;const m={exports:{}};cache.set(path,m);const js=ts.transpileModule(readFileSync(path,"utf8"),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;const dep=p=>{if(p==="@/components/observatory")return {__esModule:true,default:props=>React.createElement("div",{"data-route":"observatory","data-archive":props.initialArchive,"data-view":props.initialView,"data-lang":props.initialLanguage,"data-terms":props.initialStudy?.keywords.length})};if(p==="@/components/sample-reading")return {SampleReading:({lang})=>React.createElement("div",{"data-route":"sample","data-lang":lang})};if(p==="next/link")return {__esModule:true,default:({children,...props})=>React.createElement("a",props,children)};if(p.startsWith(".")||p.startsWith("@/")){const stem=p.startsWith("@/")?resolve(root,p.slice(2)):resolve(dirname(path),p);for(const ext of ["",".ts",".tsx"])if(existsSync(stem+ext))return local(stem+ext);throw Error(p)}return require(p)};new Function("require","module","exports",js)(dep,m,m.exports);return m.exports;}
const {PUBLIC_PAGES,resolvePublicPage,publicPageForView,publicPageHref}=local("lib/page-routes.ts"),Home=local("app/page.tsx").default;let checks=0;
for(const lang of ["zh","en"]){for(const [page,definition]of Object.entries(PUBLIC_PAGES)){const html=renderToStaticMarkup(await Home({searchParams:Promise.resolve({page,lang})}));assert(html.includes(`data-route="${definition.kind}"`));assert(!html.includes(lang==="zh"?"没有找到这个页面":"Page not found"));assert.deepEqual(resolvePublicPage(page),definition);if(definition.view)assert.equal(publicPageForView(definition.view),page);checks++;}for(const page of ["xxx","__proto__","constructor","Sample",["sample","research"],[]]){assert.equal(resolvePublicPage(page),null);const html=renderToStaticMarkup(await Home({searchParams:Promise.resolve({page,lang})}));assert(html.includes(lang==="zh"?"没有找到这个页面":"Page not found"));assert(!html.includes('data-route="observatory"'));assert(html.includes(publicPageHref("",lang).replaceAll("&","&amp;")));assert(html.includes(publicPageHref("sample",lang).replaceAll("&","&amp;")));checks++;}}
assert.equal(resolvePublicPage(undefined).view,"analyze");assert.equal(publicPageForView("read"),"");const legacy=renderToStaticMarkup(await Home({searchParams:Promise.resolve({analysis:"synthetic-id"})}));assert(legacy.includes('data-route="observatory"'));console.log(JSON.stringify({passed:true,checks:checks+3,live_model_calls:0}));

const {generateMetadata}=local("app/page.tsx");
const {issueInfo, previousIssue}=local("lib/communication-issue.ts");
for (const lang of ["zh","en"]) {
  const meta = query => generateMetadata({searchParams:Promise.resolve({lang, ...query})});
  const current = await meta({page:"research"});
  assert.equal(current.title, `${issueInfo[lang].title} · ${issueInfo[lang].site}`);
  assert.equal(current.description, issueInfo[lang].subtitle);
  if (lang==="en") assert(!/[\u3400-\u9fff]/u.test(current.description));
  for (const query of [{}, {page:"keywords"}, {page:"research",issue:previousIssue}]) {
    assert.equal((await meta(query)).title, issueInfo[lang].site);
  }
  const route = async query => renderToStaticMarkup(await Home({searchParams:Promise.resolve({lang, ...query})}));
  for (const query of [{page:"keywords",term:"自驱"},{page:"research",issue:previousIssue}]) {
    const html = await route(query);
    assert(html.includes(`data-lang="${lang}"`));
    assert(html.includes('data-terms="21"'));
    assert(html.includes(`data-view="${query.page==="keywords"?"lexicon":"research"}"`));
    assert(html.includes(`data-archive="${query.page==="research"}"`));
  }
  const issue = await route({page:"research"});
  assert(issue.includes('data-view="research"'));
  assert(issue.includes('data-archive="false"'));
  assert(!issue.includes("data-terms="), "The current publication must not require the dictionary payload.");
}
console.log(JSON.stringify({localized_server_metadata:true,previous_issue_and_atlas:true,standalone_current_issue:true,passed:true}));

// The early form hint may be serialized into public HTML. Only a boolean
// may cross the server/client boundary, even when credentials are present.
const mockSettings={
  ANALYSIS_PROVIDER:"deepseek",ANALYSIS_MODEL:"private-test-model",DEEPSEEK_API_KEY:"private-test-credential",
  DATABASE_URL:"postgresql://local.invalid/test-only",POSTGRES_URL:"",NODE_ENV:"production"
};
const previousSettings=Object.fromEntries(Object.keys(mockSettings).map(k=>[k,process.env[k]]));
try{
  for(const [override,expected] of [[{},true],[{DEEPSEEK_API_KEY:""},false],[{DATABASE_URL:""},false]]){
    Object.assign(process.env,mockSettings,override);
    const {props}=await Home({searchParams:Promise.resolve({lang:"zh"})});
    assert.equal(props.initialModelConfigured,expected);
    assert.doesNotMatch(JSON.stringify(props),/private-test-credential|private-test-model|local\.invalid/);
  }
}finally{
  for(const [k,value] of Object.entries(previousSettings)){
    if(value===undefined)delete process.env[k];else process.env[k]=value;
  }
}
console.log(JSON.stringify({booleanOnly:true,missingKey:true,missingStorage:true}));
