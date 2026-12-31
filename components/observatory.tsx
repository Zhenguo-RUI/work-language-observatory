"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import {documentTitle,previousIssue} from "@/lib/communication-issue";
import {publicPageForView,resolvePublicPage} from "@/lib/page-routes";
import {displayTerm,localizeError} from "@/lib/localization";
import {useEffect,useLayoutEffect,useRef,useState} from "react";
import {ArrowRight,ArrowUpRight,BookOpen,Check,CheckCircle2,ChevronLeft,ChevronRight,Clock3,Database,Download,ExternalLink,FileText,LayoutDashboard,Search,Settings,ShieldCheck,X} from "lucide-react";
import "./home-handoff.css";
import {SiteFooter} from "./site-footer";
import {HomeResearchNote} from "./home-research-note";
import {HomeContexts} from "./home-contexts";
import {WloMark,WloIllustration} from "./design-symbols";
import {SourceTranslationPanel} from "./source-translation";
import {browserTranslationAvailable,translateInBrowser} from "@/lib/browser-translation";
import {sourceFingerprint,originalEnglish} from "@/lib/jd-translation";
import type {PublicStudy} from "@/lib/public-study-types";
import {PUBLIC_DEMO} from "@/lib/public-demo";
import type {SourceTranslation} from "@/lib/observatory-types";
import {DeepReadingEditor} from "./deep-reading";
import {loadView} from "./recover-view";
import {browserId} from "@/lib/browser-compat";
import {loadBundle,readBootstrap} from "@/lib/client-load";
import {loadLocalReadings,saveLocalReading,deleteLocalReading,mergeReadings} from "@/lib/local-readings";
import {requestAnalysis} from "@/lib/analysis-stream";
import {modelRetrySubmission,modelFailureText,type ReadingSubmission} from "@/lib/reading-retry";
import {trackUsage} from "@/lib/usage-client";
import {GenerationProgress,CompanyContext,ReadingFeedback,ModelRetryPanel,recordAnalysisTiming} from "./reading-experience";
import {CompanyLookupPreview} from "./company-lookup";
import type {Analysis,AnalysisResult,Bi,Bootstrap,CorpusEntry} from "@/lib/observatory-types";
type Lang="zh"|"en";
const CommunicationIssue = dynamic(() => loadView(()=>import("./communication/issue").then(m=>m.default)));
const HandoffReading = dynamic(() => loadView(()=>import("./handoff-reading").then(m=>m.HandoffReading)));
const UsageDashboard = dynamic(() => loadView(()=>import("./usage-dashboard").then(m=>m.UsageDashboard)));
const ReadingHistory = dynamic(() => loadView(()=>import("./reading-history").then(m=>m.ReadingHistory)));
const KeywordAtlas = dynamic(() => loadView(()=>import("./keyword-atlas").then(m=>m.KeywordAtlas)));
const ResearchReport = dynamic(() => loadView(()=>import("./research-report").then(m=>m.ResearchReport)));
const loadStudy = () => loadBundle(()=>import("@/data/public-study.json")).then(m=>m.default as PublicStudy);

type View="analyze"|"read"|"history"|"lexicon"|"research"|"overview"|"queue"|"corpus"|"settings"|"edit";
type CorpusRow=CorpusEntry&{review?:{status:string;note:string}|null};
const statusText:Record<string,Bi>={draft:{zh:"待复核",en:"Draft"},in_review:{zh:"复核中",en:"In review"},published:{zh:"已发布",en:"Published"},archived:{zh:"已归档",en:"Archived"}};
const engineText:Record<string,Bi>={curated:{zh:"项目案例",en:"Project case"},rules:{zh:"证据草稿",en:"Evidence draft"},model:{zh:"模型分析",en:"Model reading"}};
const formatDate=(s:string,l:Lang)=>new Date(s).toLocaleString(l==="zh"?"zh-CN":"en-GB",{month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false});
function startReadingTimer(){
 const startedAt=Date.now();
 return {startedAt,elapsed:()=>Date.now()-startedAt};
}
const inputDraftKey="wlo-input-draft-v1";
function missingReadingNotice(language:string){
 return language==="en"?"This reading is no longer available. Showing your history.":"没有找到这份记录，已返回我的分析。";
}
function removeMatchingDraft(snapshot:string|null){
 // A retry, another tab, or a direct link may have left a different JD here.
 try{if(snapshot&&localStorage.getItem(inputDraftKey)===snapshot)localStorage.removeItem(inputDraftKey);}catch{/* Storage may be disabled. */}
}
function download(name:string,value:string,type="text/plain;charset=utf-8"){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([value],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
async function api<T>(url:string,options?:RequestInit):Promise<T>{const response=await fetch(url,{...options,headers:{...(options?.body?{"Content-Type":"application/json"}:{}),...options?.headers}});const data=await response.json() as T & {error?:string};if(!response.ok)throw new Error(response.status===401?"AUTH_REQUIRED":data.error||"操作未完成 / Request failed");return data;}
function Status({value,lang}:{value:string;lang:Lang}){return <span className={`status ${value}`}><i/>{statusText[value]?.[lang]||value}</span>}
function BiField({label,value,onChange,large=false}:{label:string;value:Bi;onChange:(value:Bi)=>void;large?:boolean}){return <div className="bi-field"><label>{label}</label><div className="bi-columns">{(["zh","en"] as const).map(l=><div key={l}><span>{l==="zh"?"Chinese / 中文":"English"}</span><textarea aria-label={`${label} · ${l}`} rows={large?5:3} value={value[l]} onChange={e=>onChange({...value,[l]:e.target.value})}/></div>)}</div></div>}
function publicShell():Bootstrap{return {user:{displayName:"Guest",email:"",authenticated:false},operator:false,analyses:[],stats:{total:0,draft:0,in_review:0,published:0,archived:0,feedback:0,reviews:0},activity:[],feedback:[],settings:{model:"",modelConnected:false,authConfigured:false,storageConfigured:false,methodNote:"",version:"connecting"}};}
export default function Observatory({admin=false,publicEntry=false,initialLanguage="zh",initialView="analyze",initialKeyword="",initialStudy=null,initialArchive=false,initialModelConfigured=false}:{admin?:boolean;publicEntry?:boolean;initialModelConfigured?:boolean;initialLanguage?:Lang;initialView?:"analyze"|"history"|"lexicon"|"research";initialKeyword?:string;initialStudy?:PublicStudy|null;initialArchive?:boolean}){
 const [lang,setLang]=useState<Lang>(initialLanguage),[view,setView]=useState<View>(admin?"overview":initialView),[boot,setBoot]=useState<Bootstrap|null>(()=>admin?null:publicShell()),[auth,setAuth]=useState(false),[loading,setLoading]=useState(true),[notice,setNotice]=useState("");
 const [historyLoading,setHistoryLoading]=useState(!admin);
 const bootstrapRequest=useRef<Promise<Bootstrap>|null>(null),settingsReady=useRef(false);
 const [title,setTitle]=useState(""),[company,setCompany]=useState(""),[raw,setRaw]=useState(""),[url,setUrl]=useState(""),[modelChoice,setModelChoice]=useState<boolean|null>(null),[busy,setBusy]=useState(false),[selectedId,setSelectedId]=useState<string|null>(null),[selectedQuote,setSelectedQuote]=useState("");
 // Bootstrap can time out on a slow connection. Only use the server's
 // initial hint while status is unknown. An explicit opt-out always wins.
 const awaitingSettings=!admin&&boot?.settings.version==="connecting";
 const canRequestModel=awaitingSettings?initialModelConfigured:!!boot?.settings.modelConnected;
 const waitingForMode=loading&&!canRequestModel;
 const useModel=canRequestModel&&(modelChoice??true);
 const [preview,setPreview]=useState<Analysis|null>(null);
 // Never include failed writes in the saved list or a browser history entry.
 const [temporaryReadings,setTemporaryReadings]=useState<Analysis[]>([]);
 const lastInputDraft=useRef<string|null>(null),localReadVersion=useRef(0);
 const [draftUnavailable,setDraftUnavailable]=useState(false);
 const [readingFailures,setReadingFailures]=useState<Record<string,Bi>>({});
 const [localReadings,setLocalReadings]=useState<Analysis[]>([]),[generation,setGeneration]=useState<{retryId?:string}|null>(null),[generationStage,setGenerationStage]=useState("sending"),[generationStarted,setGenerationStarted]=useState(0),[exportingPdf,setExportingPdf]=useState(false);
 const [archive,setArchive]=useState(initialArchive);
 const currentIssue=view==="research"&&!admin&&!archive;
 const [study,setStudy]=useState<PublicStudy|null>(initialStudy),[studyError,setStudyError]=useState(false),[studyAttempt,retryStudy]=useState(0),[initialTerm,setInitialTerm]=useState(initialKeyword),[routeReady,setRouteReady]=useState(false);
 const [filter,setFilter]=useState("all"),[query,setQuery]=useState(""),[edit,setEdit]=useState<AnalysisResult|null>(null),[reviewNote,setReviewNote]=useState(""),[issues,setIssues]=useState<string[]>([]);
 const [corpusQuery,setCorpusQuery]=useState(""),[platform,setPlatform]=useState(""),[term,setTerm]=useState(""),[offset,setOffset]=useState(0),[corpus,setCorpus]=useState<{total:number;items:CorpusRow[]}>({total:0,items:[]}),[corpusLoading,setCorpusLoading]=useState(false),[corpusRefresh,setCorpusRefresh]=useState(0);
 const [modelName,setModelName]=useState(""),[methodNote,setMethodNote]=useState("");
 const [translations,setTranslations]=useState<Record<string,SourceTranslation>>({}),[translating,setTranslating]=useState(false),[translationError,setTranslationError]=useState(""),[localTranslator,setLocalTranslator]=useState(false);
 const generationController=useRef<AbortController|null>(null);
 // A request can finish after Back, a trip to the dictionary or opening a
 // different record. Saving its answer and showing it are separate decisions.
 const currentPage=useRef({view,selectedId});
 useLayoutEffect(()=>{currentPage.current={view,selectedId};},[view,selectedId]);
 const generating=generation!==null;
 const retryingCurrent=!!generation?.retryId&&generation.retryId===selectedId;
 const [formFailure,setFormFailure]=useState<{submission:ReadingSubmission;message:Bi}|null>(null);
 // Only offer a retry while the visible form matches the failed submission,
 // including the user's choice of whether to send it for AI analysis.
 const failed=formFailure?.submission;
 const retryableForm=failed&&failed.rawText===raw&&failed.title===title&&failed.company===company&&failed.sourceUrl===url&&failed.useModel===useModel?formFailure:null;
 const draftTitle=useRef<HTMLInputElement>(null),draftCompany=useRef<HTMLInputElement>(null),draftUrl=useRef<HTMLInputElement>(null);
 const [draftReady,setDraftReady]=useState(false);
 const translationRun=useRef(0),jdInput=useRef<HTMLTextAreaElement>(null),focusJdInput=useRef(false);
 const t=(zh:string,en:string)=>lang==="zh"?zh:en;
 const allReadings=admin?boot?.analyses||[]:mergeReadings(localReadings,boot?.analyses||[]);
 const temporary=temporaryReadings.find(a=>a.id===selectedId);
 const selected=(preview?.id===selectedId?preview:null)||allReadings.find(a=>a.id===selectedId)||temporary||null;
 const selectedTranslation=selected?(selected.result.sourceTranslation||translations[selected.id]):undefined;
 const titleFor=(a:Analysis)=>lang==="en"?(a.result.sourceTranslation||translations[a.id])?.titleEn||a.title:a.title;
 // The server already selected the page and keyword. A saved analysis can
 // finish loading before the first frame, so don't reset its view here.
 useEffect(()=>{
  if(!admin)window.dispatchEvent(new Event("wlo:mounted"));
  const frame=requestAnimationFrame(()=>{
   if(!admin&&initialView==="research"&&/^#research-(?!methods$)/.test(location.hash))setArchive(true);
   setRouteReady(true);
  });
  return()=>cancelAnimationFrame(frame);
 },[admin,initialView]);
 useEffect(()=>{if(!routeReady||admin)return;const u=new URL(location.href),page=publicPageForView(view);if(page){u.searchParams.set("page",page);u.searchParams.delete("analysis");}else{u.searchParams.delete("page");if(view==="read"&&selectedId)u.searchParams.set("analysis",selectedId);else if(view==="analyze"&&!loading&&!historyLoading)u.searchParams.delete("analysis");}if(view!=="lexicon")u.searchParams.delete("term");else if(initialTerm)u.searchParams.set("term",initialTerm);
  if(view==="research"&&archive)u.searchParams.set("issue",previousIssue);
  else u.searchParams.delete("issue");
  if(view!=="research"&&/^#(?:research-|(?:zh|en)-[1-8]$)/.test(u.hash))u.hash="";
  const state={...history.state};
  if(view!=="lexicon"){delete state.dictionaryVisit;delete state.dictionarySource;}
  history.replaceState(state,"",u);
 },[view,routeReady,admin,initialTerm,selectedId,loading,historyLoading,archive]);
 // A comparison is a detour from a saved reading. Keep the JD and local ID
 // out of the dictionary URL, including when someone shares a term link.
 function compareFromReading(word:string){
  if(!admin&&selectedId){
   const next=new URL(location.href);
   next.searchParams.delete("analysis");
   next.searchParams.set("page","keywords");
   next.searchParams.set("term",word);
   next.hash="";
   history.pushState({...history.state,dictionaryVisit:true,dictionarySource:selectedId},"",next);
  }
  setNotice("");
  setInitialTerm(word);
  setView("lexicon");
  window.scrollTo({top:0,behavior:"instant"});
 }
 // A reload drops selectedId, but the detour still belongs to this
 // browser entry. A copied term URL has no such entry. Never look up a
 // saved JD by "most recent": revisit checks the real destination again.
 const detour=!admin&&routeReady&&view==="lexicon"&&window.history.length>1&&window.history.state?.dictionaryVisit===true;
 const sourceId=detour?window.history.state.dictionarySource:null;
 const canGoBack=detour&&typeof sourceId==="string"?
   preview?.id===sourceId||allReadings.some(a=>a.id===sourceId)||temporaryReadings.some(a=>a.id===sourceId):!!selected;
 function returnFromDictionary(){
  if(detour&&canGoBack){
   history.back();
   return;
  }
  setView(selected?"read":"analyze");
  window.scrollTo({top:0,behavior:"instant"});
 }
 // The user may have visited another reading, cleared the form or
 // deleted the original record while this entry was in the back stack.
 // The destination URL determines what can be shown and downloaded.
 const revisit=useRef<(event:PopStateEvent)=>void>(()=>{});
 useLayoutEffect(()=>{
  if(admin)return;
  revisit.current=(event:PopStateEvent)=>{
   const u=new URL(location.href),q=u.searchParams;
   const page=resolvePublicPage(q.get("page")??undefined);
   if(page?.kind!=="observatory")return;
   const language=q.get("lang");
   if(language==="zh"||language==="en")setLang(language);
   if(page.view==="lexicon")setInitialTerm(q.get("term")||"");
   if(page.view==="research")setArchive(q.get("issue")===previousIssue||/^#research-(?!methods$)/.test(u.hash));
   const id=page.view==="analyze"?q.get("analysis"):null;
   // These two entries belong to this same mounted view. Let the browser
   // move its cursor, then restore the local reading ourselves. A second
   // router traversal can send the local id back to the server and, on
   // a slow connection, overwrite a more recent dictionary visit. Leave
   // every other Back/Forward event to the normal route handlers.
   const backToSource=detour&&id&&sourceId===id;
   const forwardToTerm=view==="read"&&selectedId&&page.view==="lexicon"
     &&event.state?.dictionaryVisit===true&&event.state.dictionarySource===selectedId;
   if(backToSource||forwardToTerm)event.stopImmediatePropagation?.();
   if(!id){setView(page.view);return}
   const exists=preview?.id===id||[localReadings,temporaryReadings,boot?.analyses].some(rows=>rows?.some(a=>a.id===id));
   translationRun.current++;setTranslating(false);setTranslationError("");setSelectedQuote("");
   if(exists){
    setNotice("");setSelectedId(id);setView("read");return;
   }
   setSelectedId(null);
   // The two async restore handlers will re-read location.search when ready.
   if(loading||historyLoading){setView("analyze");return}
   q.delete("analysis");q.set("page","history");
   history.replaceState(history.state,"",u);
   setNotice(missingReadingNotice(language||lang));
   setView("history");
  };
 },[admin,boot?.analyses,localReadings,temporaryReadings,preview,loading,historyLoading,lang,detour,sourceId,view,selectedId]);
 // Keep the listener in place while the store, selected view and language
 // change. Window listeners may run in registration order even in capture.
 useLayoutEffect(()=>{
  if(admin)return;
  const handle=(event:PopStateEvent)=>revisit.current(event);
  window.addEventListener("popstate",handle,true);
  return()=>window.removeEventListener("popstate",handle,true);
 },[admin]);
 useEffect(()=>{
  if(!["lexicon","research"].includes(view)||currentIssue||study)return;
  let active=true;
  const fetchStudy=()=>loadStudy().then(data=>{
   if(active){setStudy(data);setStudyError(false);}
  }).catch(()=>{if(active)setStudyError(true);});
  void fetchStudy();
  window.addEventListener("online",fetchStudy);
  return()=>{active=false;window.removeEventListener("online",fetchStudy);};
 },[view,study,currentIssue,studyAttempt]);
 const retryMaterials=studyError?<span role="alert">
  {t("连接中断，材料未加载。","The connection dropped before the page loaded.")}
  <button type="button" className="text-button" onClick={()=>{setStudyError(false);retryStudy(n=>n+1);}}>{t("重新加载","Try again")}</button>
 </span>:null;
 useEffect(()=>{if(view!=="research"||currentIssue||!study)return;const reveal=()=>{let id;try{id=decodeURIComponent(location.hash.slice(1))}catch{return}if(!id)return;const target=document.getElementById(id);if(!target)return;let parent:HTMLElement|null=target;while(parent){if(parent instanceof HTMLDetailsElement)parent.open=true;parent=parent.parentElement;}if(id==="research-methods"){const details=document.querySelector<HTMLDetailsElement>("#research-method details.study-method");if(details)details.open=true;}requestAnimationFrame(()=>target.scrollIntoView());};reveal();window.addEventListener("hashchange",reveal);return()=>window.removeEventListener("hashchange",reveal);},[view,study,currentIssue]);
 useEffect(()=>{if(view==="read"||admin)void browserTranslationAvailable().then(setLocalTranslator).catch(()=>{});},[view,admin]);
 useEffect(()=>{if(!selected||selectedTranslation)return;let cancelled=false;originalEnglish(selected.title,selected.raw_text).then(value=>{if(value&&!cancelled)setTranslations(old=>({...old,[selected.id]:value}));});return ()=>{cancelled=true};},[selected?.id,selected?.raw_text,selected?.title,!!selectedTranslation]);
 async function translateSelected(){
  if(!selected||translating)return;
  const current=selected,run=++translationRun.current;setTranslating(true);setTranslationError("");
  try{
   let translation:SourceTranslation;
   if(boot?.settings.modelConnected){const payload=boot.analyses.some(a=>a.id===current.id)?{analysisId:current.id}:{title:current.title,rawText:current.raw_text};const response=await api<{translation:SourceTranslation;analysis?:Analysis}>("/api/translate",{method:"POST",body:JSON.stringify(payload)});translation=response.translation;if(response.analysis)await refresh();}
   else translation=await translateInBrowser(current.title,current.raw_text);
   if(translation.sourceHash!==await sourceFingerprint(current.title,current.raw_text))throw new Error(t("译文与当前岗位名或正文不匹配。","The translation does not match the current title and JD."));
   if(run===translationRun.current){setTranslations(old=>({...old,[current.id]:translation}));if(!admin)await rememberReading({...current,result:{...current.result,sourceTranslation:translation}});}
  }catch(e){if(run===translationRun.current)setTranslationError(localizeError((e as Error).message,lang));}
  finally{if(run===translationRun.current)setTranslating(false);}
 }

 async function refresh(){
  if(bootstrapRequest.current)return bootstrapRequest.current;
  const controller=new AbortController(),timer=admin?setTimeout(()=>controller.abort(),15000):undefined;
  const request=(admin?api<Bootstrap>("/api/bootstrap?scope=ops",{signal:controller.signal}):readBootstrap()).then(data=>{
   setBoot(data);setAuth(false);
   if(!settingsReady.current){settingsReady.current=true;setModelName(data.settings.model);setMethodNote(data.settings.methodNote);}
   return data;
  }).finally(()=>{clearTimeout(timer);bootstrapRequest.current=null;});
  bootstrapRequest.current=request;return request;
 }
 // Anonymous direct visits to the dictionary or journal need neither the
 // account database nor local JD history. Returning from a saved JD does.
 const needsReaderData=!publicEntry||detour||(view!=="lexicon"&&view!=="research");
 useEffect(()=>{const preferencesFrame=requestAnimationFrame(()=>{try{const q=new URLSearchParams(location.search).get("lang");const l=q||localStorage.getItem("observatory-language");if(l==="en"||l==="zh")setLang(l);}catch{}});
  return()=>cancelAnimationFrame(preferencesFrame);
 },[]);
 useEffect(()=>{
  if(!needsReaderData)return;
  let active=true;
  const restoreReading=(records:Analysis[])=>{const id=new URLSearchParams(location.search).get("analysis"),a=records.find(a=>a.id===id);if(a&&active){setSelectedId(a.id);setView(admin?"edit":"read");if(admin)setEdit(structuredClone(a.result));}};
  // Neither the public form nor local history waits for the other storage service.
  if(!admin)loadLocalReadings().then(records=>{if(active){setLocalReadings(old=>mergeReadings(records,old));restoreReading(records);}}).catch(()=>{if(active)setNotice("浏览器保存不可用，请下载重要结果 / Browser storage is unavailable; download important results");}).finally(()=>{if(active)setHistoryLoading(false)});
  refresh().then(data=>restoreReading(data.analyses)).catch(e=>{
   if(!active)return;
   if(admin&&(e.message==="AUTH_REQUIRED"||e.message.includes("Operator access required")))setAuth(true);
   else if(admin)setNotice(e.message);
   else if(!initialModelConfigured)setNotice("暂时无法读取服务状态，仍可查看本机历史 / Service status unavailable. You can still read your local history.");
  }).finally(()=>{if(active)setLoading(false)});
  return()=>{active=false};
 },[admin,initialModelConfigured,needsReaderData]);
 useEffect(()=>{if(!routeReady||admin)return;trackUsage("view_open",{view:view==="lexicon"?"keywords":["read","history","research"].includes(view)?view:"analyze"});if(view==="history")trackUsage("history_open",{view:"history"});},[view,routeReady,admin]);
 useEffect(()=>{
  if(admin||!needsReaderData)return;
  const reload=()=>{
   const version=++localReadVersion.current;
   loadLocalReadings().then(records=>{if(version===localReadVersion.current)setLocalReadings(records);}).catch(()=>{});
  };
  window.addEventListener("focus",reload);
  return()=>window.removeEventListener("focus",reload);
 },[admin,needsReaderData]);
 // A focus refresh can remove the open record without a popstate event.
 // Wait for both stores so an available account or temporary copy still wins.
 useEffect(()=>{
  if(admin||view!=="read"||selected||loading||historyLoading)return;
  let active=true;
  queueMicrotask(()=>{
   if(!active)return;
   translationRun.current++;setTranslating(false);setTranslationError("");setSelectedQuote("");
   setSelectedId(null);setNotice(missingReadingNotice(lang));setView("history");
  });
  return()=>{active=false};
 },[admin,view,selected,loading,historyLoading,lang]);
 async function rememberReading(a:Analysis){
  try{await saveLocalReading(a);}
  catch{
   setTemporaryReadings(old=>mergeReadings(old,[a]));
   return false;
  }
  localReadVersion.current++;
  setLocalReadings(old=>mergeReadings(old,[a]));
  setTemporaryReadings(old=>old.filter(x=>x.id!==a.id));
  return true;
 }
 async function removeLocalReading(a:Analysis){try{await deleteLocalReading(a.id);localReadVersion.current++;setLocalReadings(old=>old.filter(x=>x.id!==a.id));setTemporaryReadings(old=>old.filter(x=>x.id!==a.id));if(preview?.id===a.id)setPreview(null);setNotice(t("本机记录已删除。","Local reading deleted."));}catch{setNotice(t("删除未完成，请重试。","Deletion failed. Please retry."));}}

 // The server renders an editable form before the client handlers attach.
 // Capture a paste during that interval before a bootstrap or route update
 // commits the empty initial state. Keep one coherent form, never a new JD
 // combined with the employer, title or link from an older saved draft.
 useLayoutEffect(()=>{
  if(admin)return;
  let active=true;
  const pending={
   raw:jdInput.current?.value??"",title:draftTitle.current?.value??"",
   company:draftCompany.current?.value??"",url:draftUrl.current?.value??""
  };
  if(!Object.values(pending).some(Boolean)&&!new URLSearchParams(location.search).has("analysis")){
   try{
    const restored=localStorage.getItem(inputDraftKey);
    const saved=JSON.parse(restored||"null");
    if(typeof saved?.raw==="string"){
     // Clearing before bootstrap finishes may only remove this exact draft.
     lastInputDraft.current=restored;
     pending.raw=saved.raw.slice(0,24000);
     for(const field of ["title","company","url"] as const)if(typeof saved[field]==="string")pending[field]=saved[field];
    }
   }catch{/* Browser storage is optional. A typed JD can stay in memory. */}
  }
  queueMicrotask(()=>{
   if(!active)return;
   setRaw(pending.raw);setTitle(pending.title);setCompany(pending.company);setUrl(pending.url);
   setDraftReady(true);
  });
  return()=>{active=false;generationController.current?.abort();};
 },[admin]);
 useEffect(()=>{
  if(admin||!draftReady||view!=="analyze")return;
  const snapshot=raw.trim()?JSON.stringify({raw,title,company,url}):null;
  let unavailable=false;
  if(!snapshot){
   removeMatchingDraft(lastInputDraft.current);
   lastInputDraft.current=null;
  }else if(snapshot!==lastInputDraft.current){
   try{localStorage.setItem(inputDraftKey,snapshot);lastInputDraft.current=snapshot;}
   catch{unavailable=true;}
  }
  queueMicrotask(()=>setDraftUnavailable(unavailable));
 },[raw,title,company,url,view,admin,draftReady]);
 useEffect(()=>{document.title=documentTitle(lang,currentIssue);document.documentElement.lang=lang==="zh"?"zh-CN":"en";try{localStorage.setItem("observatory-language",lang)}catch{}},[lang,currentIssue]);
 useEffect(()=>{
  if(!needsReaderData)return;
  const onFocus=()=>{if(!document.hidden&&!busy&&view!=="edit")void refresh().catch(()=>{});};
  window.addEventListener("focus",onFocus);
  window.addEventListener("online",onFocus);
  const timer=admin?setInterval(onFocus,20000):undefined;
  return()=>{
   window.removeEventListener("focus",onFocus);window.removeEventListener("online",onFocus);
   if(timer)clearInterval(timer);
  };
 },[admin,busy,view,needsReaderData]);
 useEffect(()=>{if(!["corpus"].includes(view))return;let alive=true;const timer=setTimeout(()=>{setCorpusLoading(true);const p=new URLSearchParams({q:corpusQuery,platform,term,offset:String(offset)});api<{total:number;items:CorpusRow[]}>(`/api/corpus?${p}`).then(d=>{if(alive)setCorpus(d)}).catch(e=>alive&&setNotice(e.message)).finally(()=>alive&&setCorpusLoading(false));},180);return ()=>{alive=false;clearTimeout(timer)}},[view,corpusQuery,platform,term,offset,corpusRefresh]);

 function choose(a:Analysis,editing=false){if(!admin)trackUsage(view==="history"?"history_read":"analysis_open",{view:"read"});translationRun.current++;setTranslating(false);setTranslationError("");setSelectedId(a.id);setSelectedQuote("");setView(editing?"edit":"read");setReviewNote("");setIssues([]);if(editing)setEdit(structuredClone(a.result));window.scrollTo({top:0,behavior:"smooth"});}
 function prepareReadingInput(clear:boolean){
  if(busy||generating)return;
  translationRun.current++;setTranslating(false);setTranslationError("");setSelectedQuote("");setNotice("");setFormFailure(null);setReviewNote("");setIssues([]);setEdit(null);
  if(clear){if(!admin)trackUsage("next_jd",{view:"analyze"});setTitle("");setCompany("");setRaw("");setUrl("");setSelectedId(null);setPreview(null);setFilter("all");setQuery("");setGenerationStage("sending");setGenerationStarted(0);}
  else if(selected){setTitle(selected.title);setCompany(selected.company);setRaw(selected.raw_text);setUrl(selected.source_url);}
  focusJdInput.current=true;setView("analyze");
 }
 useEffect(()=>{if(view!=="analyze"||!focusJdInput.current)return;focusJdInput.current=false;jdInput.current?.focus({preventScroll:true});window.scrollTo({top:0,behavior:"smooth"});},[view]);
 async function submit(submission:ReadingSubmission={title,company,rawText:raw,sourceUrl:url,useModel},retryReadingId?:string){
  if(busy)return;if(submission.rawText.trim().length<40){setNotice(t("请粘贴至少40字的完整岗位描述。","Paste a job description of at least 40 characters."));return;}
  const onSourcePage=()=>{
   const page=currentPage.current;
   return retryReadingId? page.view==="read"&&page.selectedId===retryReadingId : page.view==="analyze";
  };
  const controller=new AbortController();generationController.current=controller;setFormFailure(null);setNotice("");
  const timer=startReadingTimer();setGenerationStarted(timer.startedAt);setGenerationStage("sending");setGeneration({retryId:retryReadingId});setBusy(true);trackUsage("analyze_click",{view:"analyze"});
  try{
   const d=await requestAnalysis(submission,setGenerationStage,controller.signal);
   if(controller.signal.aborted)throw new DOMException("Aborted","AbortError");
   setGenerationStage("saving");
   const stored=admin||await rememberReading(d.analysis);
   if(stored&&!admin&&!retryReadingId)removeMatchingDraft(JSON.stringify({raw:submission.rawText,title:submission.title,company:submission.company,url:submission.sourceUrl}));
   // A guest result is already in localReadings or temporaryReadings. A second
   // copy in preview would keep it downloadable after deletion in another tab.
   if(!d.ephemeral)void refresh().then(data=>{if(data.analyses.some(a=>a.id===d.analysis.id&&a.revision>=d.analysis.revision))setPreview(current=>current?.id===d.analysis.id?null:current)}).catch(()=>{});
   if(!d.modelError&&!d.reused)recordAnalysisTiming(timer.elapsed(),submission.useModel);
   if(d.modelError){const reason=modelFailureText(d.modelFailure);setReadingFailures(old=>({...old,[d.analysis.id]:reason}));}
   if(!onSourcePage()){
    if(!stored)setNotice(t("刚完成的分析暂未保存，请从「我的分析」打开临时结果并下载。","The new reading could not be saved. Open the temporary result in My Analyses and download it."));
    return;
   }
   setPreview(d.ephemeral?null:d.analysis);
   choose(d.analysis);
   // The reading already shows its save status, a persistent retry panel or
   // the download warning. A second sticky notice obscures the first answer.
   if(!d.modelError&&d.reused&&stored)setNotice(t("已打开同一文本的已有结果。","Opened the existing result for this text."));
  }catch(e){
   const cancelled=controller.signal.aborted;let draftSaved=false;
   if(!admin&&!retryReadingId){const date=new Date().toISOString();draftSaved=await rememberReading({id:`draft-${browserId()}`,title:submission.title||t("未完成的分析","Unfinished reading"),company:submission.company,raw_text:submission.rawText,source_url:submission.sourceUrl,text_hash:"",engine:"rules",status:"draft",revision:1,created_at:date,updated_at:date,result:{headline:{zh:"分析尚未完成",en:"Analysis unfinished"},role:{zh:"已保留原文，可以修改后重新分析。",en:"The original text is saved. Edit it or try the analysis again."},terms:[],sociology:{zh:"",en:""},questions:[],conditions:[],gaps:[],comparisons:[]}});}
   if(cancelled&&retryReadingId){setNotice(t("已取消重新分析，原记录未改动。","Retry cancelled. The original reading is unchanged."));return;}
   if(cancelled){setNotice(draftSaved?t("已取消等待，输入已保存为本机草稿。","Waiting cancelled. Your input is saved as a local draft."):t("已取消等待，输入仍在当前页面。","Waiting cancelled. Your input remains on this page."));return;}
   const original=(e as Error).message,network=/fetch failed|failed to fetch|network\s*error|load failed|analysis_connection|analysis_stream_invalid|connection ended|connection unavailable/i.test(original);const message=network?modelFailureText("analysis_connection_error"):/^analysis_/.test(original)?modelFailureText(original):{zh:localizeError(original,"zh"),en:localizeError(original,"en")};
   if(retryReadingId)setReadingFailures(old=>({...old,[retryReadingId]:message}));
   else setFormFailure({submission,message});
   if(onSourcePage())setNotice(message[lang]);
  }finally{generationController.current=null;setGeneration(null);setBusy(false);}
 }

 async function saveReview(status:Analysis["status"]){if(!selected||!edit||busy)return;setBusy(true);try{const d=await api<{analysis:Analysis}>(`/api/analyses/${selected.id}`,{method:"PATCH",body:JSON.stringify({result:edit,status,revision:selected.revision,note:reviewNote,issues})});await refresh();setEdit(structuredClone(d.analysis.result));setNotice(status==="published"?t("复核版本已保存。云端记录会更新；匿名分享副本不会改写用户的本机历史。","Reviewed version saved. Cloud records update; anonymously shared copies do not overwrite a visitor’s local history."):t("已保存复核记录与版本。","Review and version saved."));setReviewNote("");}catch(e){setNotice((e as Error).message)}finally{setBusy(false)}}

 async function markCorpus(c:CorpusRow,status:string){try{const note=prompt(t("补充复核说明（可留空）","Review note (optional)"),c.review?.note||"");if(note===null)return;await api(`/api/corpus/${c.id}`,{method:"PATCH",body:JSON.stringify({status,note})});setCorpusRefresh(x=>x+1);await refresh();setNotice(t("档案复核状态已保存。","Archive review saved."))}catch(e){setNotice((e as Error).message)}}
 const nav=admin?[{id:"overview",icon:LayoutDashboard,z:"运营概览",e:"Overview"},{id:"queue",icon:ShieldCheck,z:"分析与复核",e:"Review queue"},{id:"corpus",icon:Database,z:"语料管理",e:"Corpus"},{id:"research",icon:BookOpen,z:"研究结果",e:"Research"},{id:"settings",icon:Settings,z:"分析设置",e:"Settings"}]:[{id:"analyze",icon:FileText,z:"JD 分析",e:"JD Analysis"},{id:"history",icon:Clock3,z:"我的分析",e:"My Analyses"},{id:"lexicon",icon:BookOpen,z:"工作关键词",e:"Work Keywords"},{id:"research",icon:LayoutDashboard,z:"研究观察",e:"Research Notes"}];
 const activeView=view==="read"?"analyze":view==="edit"?"queue":view;

 async function exportReading(a:Analysis,format:"markdown"|"pdf"){
  const value=a.result.sourceTranslation||translations[a.id],reading=value?{...a,result:{...a.result,sourceTranslation:value}}:a;
  if(format==="markdown"){try{
   const {readingMarkdown}=await loadBundle(()=>import("@/lib/reading-export"));
   download(`work-language-${a.id}-${lang}.md`,readingMarkdown(reading,lang));trackUsage("export_download",{view:"read",format});
  }catch{setNotice(t("导出未完成，请重试。","Download failed. Please try again."));}
  return;}
  if(exportingPdf)return;setExportingPdf(true);setNotice(t("正在生成 PDF；首次导出需加载中文字体，文件在本机生成。","Preparing PDF. The first export loads a Chinese font; the file is generated on your device."));
  try{const {exportReadingPdf}=await loadBundle(()=>import("@/lib/reading-pdf"));await exportReadingPdf(reading,lang);trackUsage("export_download",{view:"read",format});}catch{setNotice(t("PDF未能生成，请重试或先下载 Markdown。","The PDF could not be generated. Retry, or download Markdown."));}finally{setExportingPdf(false);}
 }

 function archiveTable(){return <><div className="section-heading"><div><p className="eyebrow">COMPARATIVE ARCHIVE</p><h1>{t(admin?"语料管理":"浏览研究档案",admin?"Corpus management":"Browse the archive")}</h1><p>{t("按标题、已标记词和来源检索本部署载入的档案；公开源码不含个体语料。","Search the records loaded in this deployment. The public source export contains no individual corpus rows.")}</p></div></div><div className="filter-bar"><div className="search-box"><Search size={17}/><input aria-label="Search corpus" placeholder={t("搜岗位、雇主、词语或 ID","Search title, employer, term or ID")} value={corpusQuery} onChange={e=>{setCorpusQuery(e.target.value);setOffset(0)}}/></div><select aria-label="Source" value={platform} onChange={e=>{setPlatform(e.target.value);setOffset(0)}}><option value="">{t("全部来源","All sources")}</option><option>51job</option><option>boss</option><option>liepin</option></select><select aria-label="Term" value={term} onChange={e=>{setTerm(e.target.value);setOffset(0)}}><option value="">{t("全部关键词","All terms")}</option>{["独立","SQL","抗压","数据","沟通","协作"].map(s=><option key={s} value={s}>{displayTerm(s,lang)}</option>)}</select></div><p className="small muted">{corpusLoading?t("正在检索…","Searching…"):`${corpus.total.toLocaleString()} ${t("条匹配","matches")}`}</p><div className="table-wrap panel"><table><thead><tr><th>{t("岗位与来源","Role / source")}</th><th>{t("词面线索","Literal terms")}</th><th>{t("语境记录","Context reading")}</th>{admin&&<th>{t("运营复核","Review")}</th>}</tr></thead><tbody>{corpus.items.map(c=><tr key={c.id}><td><strong>{c.title}</strong><small>{c.employer||t("雇主未记录","Employer unavailable")} · {c.platform}</small><a className="small source-link" href={c.url} target="_blank" rel="noreferrer">{c.id}<ExternalLink size={11}/></a></td><td><div className="tags">{c.terms.slice(0,5).map(x=><span key={x}>{x}</span>)}</div></td><td className="context-cell">{c.semantic?<><span className="micro-label">{t("模型语境初码","Model-coded context")}</span>{lang==="en"&&<small>Original-language coding note</small>}<p>{c.semantic}</p></>:<span className="muted small">{t("仅词面索引，尚无逐条语义复核","Lexical index; no item-level semantic review")}</span>}</td>{admin&&<td><select aria-label={`Review ${c.id}`} value={c.review?.status||"unreviewed"} onChange={e=>markCorpus(c,e.target.value)}><option value="unreviewed">{t("待核","Unreviewed")}</option><option value="verified">{t("收录","Retained")}</option><option value="rejected">{t("排除","Excluded")}</option></select>{c.review?.note&&<small>{c.review.note}</small>}</td>}</tr>)}</tbody></table>{!corpus.items.length&&!corpusLoading&&<div className="empty">{t("没有匹配的档案，试试另一组词。","No matching records. Try another query.")}</div>}</div><div className="pagination"><span>{offset+1}—{Math.min(offset+30,corpus.total)} / {corpus.total}</span><button className="icon-button" aria-label={t("上一页","Previous page")} disabled={offset===0} onClick={()=>setOffset(Math.max(0,offset-30))}><ChevronLeft size={18}/></button><button className="icon-button" aria-label={t("下一页","Next page")} disabled={offset+30>=corpus.total} onClick={()=>setOffset(offset+30)}><ChevronRight size={18}/></button></div></>}
 return <div lang={lang} className={`app-shell ${admin?"admin-shell":currentIssue?"reader-shell public-reader wlo-handoff current-issue":"reader-shell public-reader wlo-handoff"}`}>
 <a className="skip-link" href="#main-content">{t("跳至正文","Skip to content")}</a>
 <header className="site-header"><div className="site-header-inner">
 <Link prefetch={false} className="site-brand" href={admin?"/ops":"/"} aria-label={t("工作语言观察站首页","Work Language Observatory home")}><WloMark/><span><strong>{t("工作语言观察站","Work Language Observatory")}</strong><small>{admin?t("运营工作台","Operations"):t("WORK LANGUAGE OBSERVATORY","工作语言观察站")}</small></span></Link>
 <nav className="site-nav" aria-label={t("主要导航","Main navigation")}>{nav.map(n=><button key={n.id} aria-current={activeView===n.id?"page":undefined} className={activeView===n.id?"active":""} onClick={()=>{if(n.id!=="research")setArchive(false);setView(n.id as View);if(n.id==="history")setFilter("all");setSelectedQuote("");window.scrollTo({top:0,behavior:"smooth"});}}><n.icon size={20}/><span>{t(n.z,n.e)}</span>{n.id==="queue"&&!!boot?.stats.draft&&<b>{boot.stats.draft}</b>}</button>)}</nav>
 <div className="site-tools"><div className="wlo-language" aria-label={t("界面语言","Interface language")}>{(["zh","en"] as const).map(l=><button key={l} aria-pressed={lang===l} onClick={()=>{const u=new URL(location.href);
  u.searchParams.set("lang",l);
  if(currentIssue&&lang!==l){
    const here=document.querySelector<HTMLAnchorElement>(".chapter-list a[aria-current]")?.hash;
    if(here&&(u.hash||!here.endsWith("-1")))u.hash=here.replace(/^#(?:zh|en)-/,`#${l}-`);
  }
  history.replaceState(history.state,"",u);
  setLang(l);}}>{l==="zh"?"中":"EN"}</button>)}</div>{boot?.user.authenticated&&<a className="text-button" href="/auth/signout" target="_top">{t("退出","Sign out")}</a>}</div>
 </div></header>
 <div className="workspace">
 <main id="main-content" className={`main-content view-${view}`}>{admin&&loading?<div className="loading-state"><div className="spinner"/>{t("正在连接工作区…","Connecting to the workspace…")}</div>:auth?<div className="auth-card panel"><span className="eyebrow">OPERATIONS ACCESS</span><h1>{t("运营端需要管理账号。","Operations requires the owner account.")}</h1><p>{t("请使用项目所有者账号登录。公开工具、匿名预览和汇总结果无需登录。","Sign in with the project owner account. The public tool, anonymous previews and aggregate findings need no sign-in.")}</p><a className="button primary" href={`/auth/signin?return_to=${encodeURIComponent(admin?"/ops":"/")}`} target="_top">{t("登录工作区","Sign in to workspace")}<ArrowRight size={17}/></a></div>:!boot?<div className="empty panel"><h2>{t("工作区暂未连接","Workspace unavailable")}</h2><button className="button" onClick={()=>{setLoading(true);refresh().catch(e=>setNotice(e.message)).finally(()=>setLoading(false))}}>{t("重新连接","Reconnect")}</button></div>:<>
 {view==="history"&&temporaryReadings.length>0&&<section className="analysis-availability">
  <strong>{t("以下结果未能保存到本机。请保留本页，刷新或关闭前先下载。","These readings could not be saved locally. Keep this tab open and download them before refreshing or closing it.")}</strong>
  {temporaryReadings.map(a=><div key={a.id}><button className="text-button" onClick={()=>choose(a)}>{t("打开临时结果","Open temporary reading")} · {titleFor(a)} · {formatDate(a.updated_at,lang)}</button></div>)}
 </section>}
 {view==="lexicon"&&temporary&&<div className="analysis-availability" role="status">
  {t("刚才的结果未能保存到本机，请保留本页。","Your reading could not be saved locally. Keep this tab open.")} <button className="text-button" onClick={returnFromDictionary}>{t("回到分析页下载","Return to download")}</button>
 </div>}
 {view==="analyze"&&<>
 <div className="wlo-home-layout"><div className="wlo-home-main">
 <div className="section-heading hero-heading"><div><h1>{lang==="zh"?<>把招聘里的词，<span className="pencil-underline">放回具体工作。</span></>:<>Put hiring words <span className="pencil-underline">back into the work.</span></>}</h1><p>{t("“自驱”“沟通”“抗压”，在不同岗位里意味着什么？","What do autonomy, communication and resilience mean in different jobs?")}</p><p className="wlo-home-description">{t("贴一份招聘描述，看清每条职责具体做什么、要交什么，面试前该问清什么。","Paste a job description to see what each duty involves, what you would produce, and what to clarify before an interview.")}</p></div></div>
 {!loading&&awaitingSettings&&canRequestModel&&<div className="analysis-availability" role="status">{t("服务状态还没返回。你可以直接提交分析，或稍后再试。","The status check timed out. You can still request an analysis or try again later.")}</div>}
 {!loading&&!canRequestModel&&<div className="analysis-availability" role="status">{t("模型暂未连接，目前可以生成证据草稿。","The model is unavailable. You can still create an evidence draft.")}</div>}
 <section className="panel input-panel" aria-label={t("分析岗位描述","Analyse a job description")}>
 <div className="jd-input-wrap"><WloIllustration name="ladder" width={110} className="home-ladder" alt={t("站在梯子上整理招聘文字的小人","A person on a ladder arranging job-description notes")}/><label className="sr-only" htmlFor="jd-text">{t("完整岗位描述","Complete job description")}</label><textarea ref={jdInput} id="jd-text" className="jd-input" readOnly={generating} placeholder={t("把职责、任职要求和工作条件整段贴进来。\n例如：负责跨部门推进需求实施，具备较强的自驱力……","Paste the JD, including responsibilities, requirements and working conditions.")} value={raw} maxLength={24000} onChange={e=>setRaw(e.target.value)}/></div>
 <div className="input-footer"><svg className="example-curve" viewBox="0 0 54 44" aria-hidden="true"><path d="M49 36C21 40 11 33 13 10M7 17l6-9 7 8"/><circle cx="13" cy="8" r="2"/></svg><button className="text-button demo-button" disabled={busy} onClick={()=>{setTitle(t(PUBLIC_DEMO.titleZh,PUBLIC_DEMO.titleEn));setCompany("");setUrl("");setRaw(lang==="zh"?PUBLIC_DEMO.rawZh:PUBLIC_DEMO.rawEn);jdInput.current?.focus();}}>{t("试试示例（假设）","Try an example (hypothetical)")}</button><a className="text-button" href={`/?page=sample&lang=${lang}`}>{t("直接看一份分析结果","View a complete sample")}</a><span className="t-mono">{raw.length.toLocaleString()} / 24,000</span>{<button className="text-button clear-input" disabled={busy||!raw} onClick={()=>{setRaw("");setTitle("");setCompany("");setUrl("");setFormFailure(null);jdInput.current?.focus();}}>{t("清空","Clear")}</button>}{generating&&!generation.retryId&&<span className="pill pill--draft">{draftUnavailable?t("仅本页保留输入","Input kept in this tab"):t("已保留","Input kept")}</span>}</div>
 <div className="input-meta"><label>{t("岗位名称","Role title")}<span className="optional-label">{t("（可选）"," (optional)")}</span><input ref={draftTitle} readOnly={generating} placeholder={t("如：高级产品经理","e.g. Senior product manager")} value={title} onChange={e=>setTitle(e.target.value)}/></label><div className="home-company-field"><label htmlFor="home-company">{t("公司名称","Company")}<span className="optional-label">{t("（可选）"," (optional)")}</span></label><div className="home-company-row"><input ref={draftCompany} id="home-company" readOnly={generating} placeholder={t("如：星云科技","e.g. Acme Technology")} value={company} onChange={e=>setCompany(e.target.value)}/><CompanyLookupPreview company={company} lang={lang} disabled={busy||generating} compact/></div></div></div>
 <details className="source-details"><summary>{t("来源链接与更多分析选项","Source link and analysis options")}</summary><label>{t("来源链接（可选）","Source URL (optional)")}<input ref={draftUrl} readOnly={generating} placeholder="https://…" type="url" value={url} onChange={e=>setUrl(e.target.value)}/></label><label className="model-choice"><input type="checkbox" checked={useModel} disabled={!canRequestModel||generating} onChange={e=>setModelChoice(e.target.checked)}/>{t("使用 AI 分析","Use AI analysis")}</label><p className="small muted">{t("关闭后仅生成规则辅助的证据草稿。","Turn off to create a rule-assisted evidence draft only.")}</p></details>
 {!generating&&<div className="home-submit-area"><div className="home-submit-actions"><button className="button primary" disabled={waitingForMode||busy||raw.trim().length<40} onClick={()=>void submit()}>{waitingForMode?t("正在准备…","Preparing…"):t(useModel?"分析一份 JD":"生成证据草稿",useModel?"Analyse a JD":"Create draft")}<ArrowRight size={20}/></button><button className="text-button" onClick={()=>setView("lexicon")}>{t("从一个关键词开始","Start with a keyword")}</button></div><div className="home-submit-note"><div className="wlo-promises"><p>{waitingForMode?t("可以先粘贴 JD，正在准备分析服务。","Paste your JD while the analysis service connects."):useModel?t("JD 发送至 AI 服务分析，不向其他访客公开。","Your JD goes to the AI service, not to other visitors."):t("当前生成规则辅助草稿。","A rule-assisted draft will be generated.")}</p><p className="save-note">{draftUnavailable?t("当前输入未能保存，请保留本页。","The input could not be saved. Keep this tab open."):temporaryReadings.length?t("有结果未存到本机，请在「我的分析」中打开并下载。","Some readings could not be saved locally. Open My Analyses to download them."):t("结果会尝试保存到本机的「我的分析」。","This browser will try to save the result in My Analyses.")}</p></div><WloIllustration name="pair" width={220} className="home-pair" alt={t("两人举着标出同一个词的不同工作说明","Two people comparing the same word in different job descriptions")}/></div></div>}
 {generating&&<>{generation.retryId?<p role="status">{t("正在重新分析「我的分析」中的一份草稿。","A saved draft from My Analyses is being analysed again.")}</p>:<><WloIllustration name="reader" width={110} className="home-loading-figure"/><GenerationProgress stage={generationStage} startedAt={generationStarted} model={useModel} lang={lang}/></>}<button className="text-button cancel-generation" onClick={()=>generationController.current?.abort()}>{t("取消并保留草稿","Cancel and keep draft")}</button></>}
 {retryableForm&&<div className="wlo-generation-failure" role="alert"><WloIllustration name="torn" width={85}/><div><strong>{t("分析未完成","Analysis unfinished")}</strong><p>{retryableForm.message[lang]}</p><p>{t("输入已保留，无需重贴。可以再试一次，或先看完整示例。","Your input is kept. Retry, or read the complete sample.")}</p><button className="button secondary" disabled={busy} onClick={()=>void submit(retryableForm.submission)}>{t("重试","Retry")}</button> <button className="text-button" onClick={()=>setView("history")}>{t("查看草稿","View drafts")}</button> <a className="text-button" href={`/?page=sample&lang=${lang}`}>{t("查看完整示例","Read the complete sample")}</a></div></div>}
 </section>
 <HomeResearchNote lang={lang}/>
 </div><HomeContexts lang={lang} onCompare={()=>{setInitialTerm("数据");setView("lexicon")}}/></div>
 </>}
 {view==="read"&&!selected&&<p className="small muted" role="status">{t("正在核对可用的分析记录…","Checking available readings…")}</p>}
 {view==="read"&&selected&&<>
 <div className="result-heading"><div className="wlo-result-tools"><button className="text-button" disabled={busy||generating} onClick={()=>prepareReadingInput(false)}>{t("修改这份 JD","Edit this JD")}</button><details className="wlo-download"><summary>{t("下载","Download")}</summary><div><button className="text-button" disabled={exportingPdf} onClick={()=>void exportReading(selected,"pdf")}><Download size={15}/>{exportingPdf?t("正在生成…","Preparing…"):"PDF"}</button><button className="text-button" onClick={()=>void exportReading(selected,"markdown")}>Markdown</button></div></details></div><button className="button primary compact" disabled={busy||generating} onClick={()=>prepareReadingInput(true)}>{t("分析下一份","Analyse another")}<ArrowRight size={16}/></button></div>
 <div className="wlo-reading-status" aria-live="polite" aria-atomic="true"><span>{engineText[selected.engine][lang]} · {formatDate(selected.updated_at,lang)}</span><button className="text-button" onClick={()=>setView("history")}>{!temporary&&localReadings.some(a=>a.id===selected.id)?t("已存本机 · 我的分析","Saved here · My Analyses"):t("我的分析","My Analyses")}<ChevronRight size={14}/></button></div>
 {temporary&&<div className="analysis-availability" role="alert">
  <strong>{t("本次结果未能保存到本机。","This version could not be saved locally.")}</strong>{" "}
  {t("输入草稿可能仍留在本机。","A draft of your input may still be on this device.")}{" "}
  {t("请保留本页，刷新或关闭前先下载 PDF 或 Markdown。","Keep this tab open. Download a PDF or Markdown copy before refreshing or closing it.")}{" "}
  <button className="text-button" onClick={()=>void exportReading(selected,"markdown")}><Download size={15}/>{t("下载 Markdown","Download Markdown")}</button>
 </div>}
 {selected.engine==="rules"&&<>{waitingForMode?<p className="small muted" role="status">{t("正在准备分析服务，已保存的结果可以继续阅读。","Preparing the analysis service; your saved reading is available below.")}</p>:<ModelRetryPanel lang={lang} message={readingFailures[selected.id]} canRun={canRequestModel} disabled={busy||generating||translating} generating={retryingCurrent} onRetry={()=>void submit(modelRetrySubmission(selected),selected.id)}/>}{retryingCurrent&&<GenerationProgress stage={generationStage} startedAt={generationStarted} model lang={lang}/>}</>}
 <HandoffReading key={selected.id} analysis={selected} lang={lang} title={titleFor(selected)} selectedQuote={selectedQuote} onEvidence={setSelectedQuote} onTerm={compareFromReading} companyPanel={selected.result.context?<CompanyContext context={selected.result.context} lang={lang}/>:null} feedbackPanel={<ReadingFeedback key={selected.id} analysis={selected} lang={lang}/>} sourcePanel={<><SourceTranslationPanel rawText={selected.raw_text} title={selected.title} translation={selectedTranslation} lang={lang} selectedQuote={selectedQuote} onQuote={setSelectedQuote} onTranslate={translateSelected} translating={translating} canTranslate={boot.settings.modelConnected||localTranslator} translationError={translationError}/>{selected.source_url&&<a className="source-link" href={selected.source_url} target="_blank" rel="noreferrer">{t("公开招引","Original posting")}<ExternalLink size={13}/></a>}</>}/>
 <div className="reading-end-actions"><button className="text-button" onClick={()=>setView("history")}><ChevronLeft size={15}/>{t("我的分析","My Analyses")}</button><button className="button secondary" disabled={busy||generating} onClick={()=>prepareReadingInput(true)}>{t("分析下一份","Analyse another")}<ArrowRight size={16}/></button></div>
 </>}
 {view==="history"&&historyLoading&&<p className="small muted" role="status">{t("正在读取本机记录…","Loading readings saved on this device…")}</p>}
 {(view==="history"||view==="queue")&&<ReadingHistory records={allReadings} localIds={new Set(localReadings.map(a=>a.id))} admin={admin} authenticated={boot.user.authenticated} lang={lang} titleFor={titleFor} onRead={a=>choose(a,admin)} onNew={()=>prepareReadingInput(true)} onDelete={a=>void removeLocalReading(a)} query={query} onQuery={setQuery} filter={filter} onFilter={setFilter} onKeyword={word=>{setInitialTerm(word);setView("lexicon")}}/>}

 {view==="overview"&&<><div className="section-heading"><div><p className="eyebrow">OPERATIONS WORKSPACE</p><h1>{t("从一份草稿，到一次可靠的交付。","From a draft to a considered reading.")}</h1><p>{t("这里显示实际保存、复核与反馈记录；研究样本数量另行展示。","Actual saved readings, reviews and feedback. Research sample sizes are reported separately.")}</p></div><Link prefetch={false} href="/" className="button secondary">{t("打开阅读端","Open reader")}<ArrowUpRight size={16}/></Link></div><div className="metric-grid">{[[t("分析记录","Readings"),boot.stats.total,FileText],[t("待复核","Awaiting review"),boot.stats.draft+boot.stats.in_review,Clock3],[t("已发布","Published"),boot.stats.published,CheckCircle2],[t("人工复核记录","Review records"),boot.stats.reviews,ShieldCheck]].map(([label,n,Icon],i)=>{const I=Icon as typeof FileText;return <div className="metric-card panel" key={i}><div><span>{label as string}</span><I size={18}/></div><strong>{n as number}</strong><small>{i===2?t("含项目案例，不等同人评通过","Includes project cases; not a human-accuracy measure"):t("来自工作区真实记录","Actual workspace records")}</small></div>})}</div><UsageDashboard lang={lang}/><div className="overview-grid"><section className="panel overview-panel"><div className="section-row"><h2>{t("接下来处理","Next to review")}</h2><button className="text-button" onClick={()=>{setView("queue");setFilter("draft")}}>{t("全部记录","All readings")}<ArrowRight size={15}/></button></div>{boot.analyses.filter(a=>a.status==="draft"||a.status==="in_review").slice(0,5).map(a=><button className="review-task" key={a.id} onClick={()=>choose(a,true)}><span className="task-icon"><FileText size={19}/></span><span><strong>{titleFor(a)}</strong><small>{engineText[a.engine][lang]} · {formatDate(a.updated_at,lang)}</small></span><Status value={a.status} lang={lang}/><ArrowUpRight size={16}/></button>)}{!boot.analyses.some(a=>a.status==="draft"||a.status==="in_review")&&<div className="empty"><CheckCircle2 size={30}/><h3>{t("目前没有待复核草稿","No drafts waiting")}</h3><p>{t("云端保存或用户主动提交复核的分析会出现在这里。","Cloud-saved readings and samples shared voluntarily for review appear here.")}</p></div>}</section><section className="panel overview-panel"><div className="section-row"><h2>{t("怎样进入复核队列","How readings reach the review queue")}</h2><span className="micro-label">SAVE · SHARE · REVIEW</span></div><div className="workflow-step"><span>01</span><div><h3>{t("访客保留本机历史","Visitors keep local history")}</h3><p>{t("未登录的JD与分析保存在各自浏览器；上方统计只记录流程和操作，不包含正文。","Signed-out visitors keep JDs and results in their browsers. The metrics above record flow and actions without the JD body.")}</p></div></div><div className="workflow-step"><span>02</span><div><h3>{t("主动提交样本","Readers share a sample voluntarily")}</h3><p>{t("用户在反馈处勾选附上JD与分析后，样本才进入受保护的复核队列。云端已保存的记录也在队列中。","A reader must select the option to attach a JD and reading before it enters the protected queue. Existing cloud-saved readings also appear there.")}</p></div></div><div className="workflow-step"><span>03</span><div><h3>{t("留存修改与复核依据","Keep revisions and review evidence")}</h3><p>{t("查看证据、修改解释并记录原因；反馈和使用指标只作为改进线索，不当作专家准确率。","Inspect evidence, edit interpretations and record reasons. Ratings and usage guide improvement; they are not expert accuracy scores.")}</p></div></div></section></div><section className="panel overview-panel activity-panel"><div className="section-row"><h2>{t("工作区动态","Workspace activity")}</h2><span className="muted small">{t("保留发布与修改痕迹","Changes and publication remain traceable")}</span></div>{boot.activity.slice(0,6).map(a=><div className="activity-row" key={a.id}><span className="activity-dot"/><div><strong>{({initialized:t("载入项目案例","Project cases loaded"),created:t("创建分析","Reading created"),updated:t("保存修改","Reading updated"),published:t("发布结果","Reading published"),feedback:t("收到反馈","Feedback received"),feedback_shared:t("用户提交复核样本","Reading shared for review"),corpus_reviewed:t("复核语料","Corpus reviewed"),settings_updated:t("更新设置","Settings updated"),model_failed:t("模型结果待处理","Model response needs attention")} as Record<string,string>)[a.action]||a.action}</strong><span>{lang==="en"?"Original record: ":""}{a.detail}</span></div><time>{formatDate(a.created_at,lang)}</time></div>)}</section></>}
 {view==="edit"&&selected&&edit&&<><div className="result-heading"><button className="text-button" onClick={()=>setView("queue")}><ChevronLeft size={16}/>{t("返回复核队列","Back to queue")}</button><a className="text-button" href={`/?analysis=${encodeURIComponent(selected.id)}`} target="_blank" rel="noreferrer">{t("前台查看","View reader result")}<ArrowUpRight size={15}/></a></div><div className="section-heading"><div><p className="eyebrow">EVIDENCE · INTERPRETATION · REVIEW</p><h1 className="edit-title">{titleFor(selected)}</h1></div>{admin&&<Status value={selected.status} lang={lang}/>}</div><div className="editor-grid"><div className="panel editor-panel"><BiField label={t("岗位判断","Headline")} value={edit.headline} onChange={v=>setEdit({...edit,headline:v})}/><BiField label={t("具体工作解释","Role reading")} value={edit.role} onChange={v=>setEdit({...edit,role:v})}/>{edit.terms.map((term,i)=><section className="edit-term" key={i}><div className="section-row"><h3>{t("词条","Term")} {i+1}</h3><span className="micro-label">SOURCE ANCHOR REQUIRED</span></div><label>{t("能力词","Term")}<input value={term.term} onChange={e=>{const terms=[...edit.terms];terms[i]={...term,term:e.target.value};setEdit({...edit,terms})}}/></label><BiField label={t("语境解释","Meaning")} value={term.meaning} onChange={v=>{const terms=[...edit.terms];terms[i]={...term,meaning:v};setEdit({...edit,terms})}}/><label>{t("原文证据（必须连续、逐字匹配）","Evidence (must match the JD verbatim)")}<textarea rows={2} value={term.quote} onChange={e=>{const terms=[...edit.terms];terms[i]={...term,quote:e.target.value};setEdit({...edit,terms})}}/></label><details><summary>{t("竞争解释与追问","Alternative and follow-up")}</summary><BiField label={t("另一种读法","Alternative")} value={term.alternative} onChange={v=>{const terms=[...edit.terms];terms[i]={...term,alternative:v};setEdit({...edit,terms})}}/><BiField label={t("追问","Question")} value={term.question} onChange={v=>{const terms=[...edit.terms];terms[i]={...term,question:v};setEdit({...edit,terms})}}/></details></section>)}{edit.sourceTranslation&&<details className="translation-editor"><summary>{t("岗位名称与JD全文译文","Job title and full JD translation")}</summary><label>{t("英文岗位名称","English job title")}<input value={edit.sourceTranslation.titleEn} onChange={e=>setEdit({...edit,sourceTranslation:{...edit.sourceTranslation!,titleEn:e.target.value,basis:"curated"}})}/></label>{edit.sourceTranslation.paragraphs.map((p,i)=><label key={i}>{t("第","Paragraph ")}{i+1}<blockquote>{p.source}</blockquote><textarea rows={4} value={p.en} onChange={e=>{const paragraphs=[...edit.sourceTranslation!.paragraphs];paragraphs[i]={...p,en:e.target.value};setEdit({...edit,sourceTranslation:{...edit.sourceTranslation!,paragraphs,basis:"curated"}})}}/></label>)}</details>}{edit.depth&&<DeepReadingEditor reading={edit.depth} questions={edit.questions} lang={lang} onChange={depth=>setEdit({...edit,depth})}/>}<BiField label={t("社会学分析","Sociological reading")} value={edit.sociology} onChange={v=>setEdit({...edit,sociology:v})} large/>{edit.questions.map((q,i)=><BiField key={i} label={`${t("最值得确认","Useful follow-up")} ${i+1}`} value={q} onChange={v=>{const qs=[...edit.questions];qs[i]=v;setEdit({...edit,questions:qs})}}/>)}<details><summary>{t("条件、范围与对照","Conditions, scope and comparisons")}</summary>{edit.conditions.map((q,i)=><BiField key={`c${i}`} label={`${t("条件","Condition")} ${i+1}`} value={q} onChange={v=>{const a=[...edit.conditions];a[i]=v;setEdit({...edit,conditions:a})}}/>)}{edit.gaps.map((q,i)=><BiField key={`g${i}`} label={`${t("范围","Scope")} ${i+1}`} value={q} onChange={v=>{const a=[...edit.gaps];a[i]=v;setEdit({...edit,gaps:a})}}/>)}{edit.comparisons.map((q,i)=><BiField key={`p${i}`} label={q.title} value={q.reading} onChange={v=>{const a=[...edit.comparisons];a[i]={...q,reading:v};setEdit({...edit,comparisons:a})}}/>)}</details></div><aside className="review-rail"><div className="panel review-controls"><h2>{t("复核与发布","Review and publish")}</h2><p className="muted small">{t("每次保存产生新版本，前台读取同一条记录。","Every save creates a version. The reader uses this same record.")}</p><label>{t("复核意见","Review note")}<textarea rows={4} value={reviewNote} onChange={e=>setReviewNote(e.target.value)} placeholder={t("说明判断依据、修订或仍存分歧。","Record reasoning, changes or remaining disagreement.")}/></label><div className="issue-options">{[["overreach",t("推断过度","Overreach")],["evidence",t("证据问题","Evidence")],["meaning",t("语义边界","Meaning")],["translation",t("翻译","Translation")]].map(([k,v])=><label key={k}><input type="checkbox" checked={issues.includes(k)} onChange={()=>setIssues(issues.includes(k)?issues.filter(x=>x!==k):[...issues,k])}/>{v}</label>)}</div><button className="button primary full" disabled={busy} onClick={()=>saveReview("published")}><CheckCircle2 size={17}/>{t("发布到前台","Publish to reader")}</button><button className="button secondary full" disabled={busy} onClick={()=>saveReview("in_review")}>{t("保存，继续复核","Save for further review")}</button><button className="text-button archive-button" disabled={busy} onClick={()=>saveReview(selected.status==="archived"?"draft":"archived")}>{t(selected.status==="archived"?"恢复为草稿":"归档这条记录",selected.status==="archived"?"Restore as draft":"Archive this record")}</button><div className="evidence-meta">v{selected.revision} · {formatDate(selected.updated_at,lang)}</div></div><details className="panel editor-source" open><summary>{t("对照原文","Compare source")}</summary><pre>{selected.raw_text}</pre></details></aside></div></>}
 {view==="corpus"&&boot.operator&&archiveTable()}
 {view==="lexicon"&&(study?<KeywordAtlas data={study} lang={lang} initialTerm={initialTerm} onSelectTerm={setInitialTerm} hasReading={canGoBack} onReturn={returnFromDictionary} onResearch={()=>{setArchive(false);setView("research");window.scrollTo({top:0,behavior:"instant"})}}/>:<div className="panel empty" role="status">{retryMaterials??t("正在加载关键词语境…","Loading keyword contexts…")}</div>)}
 {currentIssue&&<CommunicationIssue lang={lang}/>}
 {view==="research"&&!currentIssue&&<>
 {!admin&&<a className="text-button" href={`/?page=research&lang=${lang}`}>{t("返回本期研究观察","Read the current issue")} →</a>}
 {study?<ResearchReport data={study} lang={lang} onSelectTerm={word=>{setArchive(false);setInitialTerm(word);setView("lexicon");window.scrollTo({top:0,behavior:"smooth"})}}/>:<div className="panel empty" role="status">{retryMaterials??t("正在加载研究材料…","Loading the research…")}</div>}
 </>}
 {view==="settings"&&<><div className="section-heading"><div><p className="eyebrow">METHOD & CONNECTIONS</p><h1>{t("让分析，有清楚的边界。","Give analysis clear boundaries.")}</h1><p>{t("管理模型连接和方法说明。密钥只在服务端环境保存。","Manage the model connection and method note. Credentials stay in the server environment.")}</p></div></div><div className="settings-grid"><section className="panel settings-panel"><div className="section-row"><h2>{t("自动分析模型","Analysis model")}</h2><span className={`connection ${boot.settings.modelConnected?"connected":""}`}><i/>{t(boot.settings.modelConnected?"已连接":"待连接",boot.settings.modelConnected?"Connected":"Not connected")}</span></div><p>{t("项目案例、规则证据草稿、复核与发布可以直接使用。新JD的模型解读需要单独连接模型服务。","Project cases, rule-assisted drafts, review and publishing are available. Model-generated readings of new JDs require a model connection.")}</p><label>{t("模型名称","Model name")}<input placeholder={t("连接服务后填写模型名称","Enter a model identifier after connecting")} value={modelName} onChange={e=>setModelName(e.target.value)}/></label><div className="settings-note"><ShieldCheck size={18}/><p>{t("DeepSeek 的 API 密钥只在服务端配置，不进入网页或公开源代码。","The DeepSeek API key stays on the server, never in the browser or public source.")}</p></div><label>{t("方法补充说明","Method note")}<textarea rows={6} value={methodNote} onChange={e=>setMethodNote(e.target.value)}/></label><button className="button primary" disabled={busy} onClick={async()=>{setBusy(true);try{await api("/api/settings",{method:"PATCH",body:JSON.stringify({model:modelName,methodNote})});await refresh();setNotice(t("设置已保存。","Settings saved."))}catch(e){setNotice((e as Error).message)}finally{setBusy(false)}}}><Check size={16}/>{t("保存设置","Save settings")}</button></section><section className="panel settings-panel"><h2>{t("这个版本的交付流程","Workflow in this version")}</h2>{[["01",t("前台提交","Reader submits"),t("原始JD、来源和分析记录持久保存。","The source JD, provenance and reading are persisted.")],["02",t("证据检查","Evidence check"),t("解释引用须与当前JD逐字匹配。","Evidence quotes must match the submitted JD verbatim.")],["03",t("运营复核","Editorial review"),t("编辑双语解释，记录分歧与修改版本。","Edit both languages and retain disagreements and versions.")],["04",t("发布与反馈","Publish and learn"),t("前台同步新版本，使用反馈回到复核队列。","Reader results update; feedback returns to operations.")]].map(([n,h,p])=><div className="workflow-step" key={n}><span>{n}</span><div><h3>{h}</h3><p>{p}</p></div></div>)}<p className="small muted">{t("证据定位通过不等于社会学解释正确；发布操作也不自动构成人评准确率。","Passing an evidence check does not validate interpretation; publishing does not establish human-rated accuracy.")}</p></section></div></>}
 </>}</main><SiteFooter lang={lang} currentIssue={currentIssue} admin={admin} authenticated={!!boot?.user.authenticated}/></div>{notice&&<div className="toast" role="status"><span>{localizeError(notice,lang)}</span><button aria-label="Dismiss" onClick={()=>setNotice("")}><X size={16}/></button></div>}</div>
}
