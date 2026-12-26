"use client";

import {useEffect, useRef, useState, useSyncExternalStore} from "react";
import {ArrowUpRight, ArrowLeft, ChevronDown, ChevronRight, Copy, Check, Search, X, Menu} from "lucide-react";
import {WloIllustration} from "./design-symbols";
import {trackUsage} from "@/lib/usage-client";
import type {PublicStudy, KeywordEntry} from "@/lib/public-study-types";
import {comparisonQuestion, lookupEntry, matchesEntry, matchesLabel, searchKey} from "@/lib/keyword-directory";
import {keywordContexts, keywordGroups, type KeywordGroup} from "@/lib/keyword-contexts";
import {fillStats} from "@/lib/research-stats";
import "./research-pages.css";
import "./keyword-handoff.css";

type Lang = "zh" | "en";
// The directory can be painted before its click handler is connected.
// Show its loading state only on the initial HTML, never on in-app visits.
const subscribeToClient = () => () => {};
const connected = () => true;
const awaitingClient = () => false;
type PointerLine = {path:string;endX:number;endY:number;width:number;height:number;clerkTop:number|null;visible:boolean};

function PencilOval({index=false}:{index?:boolean}){
  return <svg className="atlas-pencil-oval" viewBox="0 0 220 90" preserveAspectRatio="none" aria-hidden="true"><path d={index?"M0 68C-13 47 14 15 61 7C111-4 185 2 211 27C242 59 191 84 132 86C89 90 53 84 34 77":"M179 10C145-2 54 1 19 25C-18 51 22 83 89 85C146 88 209 72 216 44C222 24 196 12 176 12"}/></svg>;
}
function PaperTape({extra=false}:{extra?:boolean}){
  return <svg className={`atlas-tape${extra?" atlas-tape-extra":""}`} viewBox="0 0 150 40" aria-hidden="true"><path d="M7 4L18 3L26 5L37 3L48 5L61 3L72 4L85 3L97 4L111 3L123 4L143 3L140 10L143 15L139 20L142 25L138 30L140 36L126 35L113 37L101 35L89 36L76 35L63 37L50 35L38 36L25 35L12 36L3 35L6 29L3 25L7 20L4 15L8 10Z"/></svg>;
}
function ContextArrow(){
  return <svg className="atlas-context-arrow" viewBox="0 0 30 116" aria-hidden="true"><g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 4C13 15 15 26 14 36M6 13L14 3L23 14M14 82C13 94 15 102 14 112M6 103L14 113L23 102"/></g><g fill="var(--sage)"><circle cx="14" cy="49" r="2"/><circle cx="14" cy="59" r="2"/><circle cx="14" cy="69" r="2"/></g></svg>;
}
function PaperFold(){
  return <svg className="atlas-paper-fold" viewBox="0 0 24 24" aria-hidden="true"><path d="M1 23L23 1L23 24H1Z" fill="var(--paper)"/><path d="M1 23L2 5Q2 2 6 2L23 1L1 23" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.2" strokeLinejoin="round"/></svg>;
}

type KeywordAtlasProps={
  data:PublicStudy;lang:Lang;initialTerm?:string;onResearch?:()=>void;
  onSelectTerm?:(term:string)=>void;onReturn?:()=>void;hasReading?:boolean;
};
export function KeywordAtlas({data,lang,initialTerm="",onResearch,onSelectTerm,onReturn,hasReading}:KeywordAtlasProps) {
  const ready=useSyncExternalStore(subscribeToClient,connected,awaitingClient);
  const [directoryOpen,setDirectoryOpen]=useState(false);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<KeywordGroup | "">("");
  const [localTerm, setLocalTerm] = useState(initialTerm);
  const term = onSelectTerm ? initialTerm : localTerm;
  const menu = useRef<HTMLButtonElement>(null);
  const closeMenu = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const detail = useRef<HTMLElement>(null);
  const indexTrack = useRef<HTMLDivElement>(null);
  const indexScroll = useRef<HTMLDivElement>(null);
  const clerk = useRef<HTMLDivElement>(null);
  const [pointerLine,setPointerLine] = useState<PointerLine|null>(null);
  const t = (z: string, e: string) => lang === "zh" ? z : e;
  const stat = (key: string) => fillStats(`{{stat:${key}|int}}`, lang);
  const selected = term.trim()?lookupEntry(data.keywords,term):data.keywords[0];
  const matches = data.keywords.filter(k => {
    const context = keywordContexts[k.term];
    return (!group || context?.group === group) && matchesEntry(k, query, context ? [context.short.zh,context.short.en] : []);
  });
  const exact = lookupEntry(matches,query);
  const filtered = exact ? [exact,...matches.filter(k=>k!==exact)] : matches;
  const closeDirectory = () => {setDirectoryOpen(false);menu.current?.focus({preventScroll:true});};
  const choose = (value: string) => {
    trackUsage("keyword_select", {view: "keywords"});
    if(onSelectTerm)onSelectTerm(value);
    else setLocalTerm(value);
    setDirectoryOpen(false);
    const u = new URL(location.href);
    u.searchParams.set("term", value);
    history.replaceState(history.state, "", u);
    requestAnimationFrame(()=>{
      const heading=detail.current?.querySelector<HTMLElement>("#atlas-detail-title");
      heading?.focus({preventScroll:true});
      if (window.matchMedia("(max-width: 900px)").matches || (heading?.getBoundingClientRect().top??0)<75)
        detail.current?.scrollIntoView({behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start"});
    });
  };
  useEffect(()=>{
    if(!directoryOpen)return;
    const close=(event:KeyboardEvent)=>{if(event.key==="Escape")closeDirectory();};
    window.addEventListener("keydown",close);
    return()=>window.removeEventListener("keydown",close);
  },[directoryOpen]);
  useEffect(()=>{
    const track=indexTrack.current,scroll=indexScroll.current,figure=clerk.current;
    if(!track||!scroll||!figure)return;
    const artwork=figure.querySelector("img");
    let frame=0,cancelled=false,reveal=true,previousHeight=0;
    const measure=()=>{
      frame=0;
      const active=track.querySelector<HTMLElement>(".atlas-term.selected");
      const ring=active?.querySelector<SVGElement>(".atlas-pencil-oval");
      const rank=active?.querySelector<HTMLElement>(".atlas-rank");
      const mobile=window.matchMedia("(max-width: 900px)").matches;
      // On desktop the top of the list moves until the index becomes sticky.
      // A row can be inside its list yet still be below the browser window.
      const top=scroll.getBoundingClientRect().top;
      const room=mobile?"":Math.min(624,Math.max(186,Math.floor(window.innerHeight-Math.max(0,top)-44)))+"px";
      if(scroll.style.maxHeight!==room)scroll.style.maxHeight=room;
      const box=track.getBoundingClientRect(),list=scroll.getBoundingClientRect();
      if(!box.width||!box.height){reveal=true;setPointerLine(null);return;}
      const resized=previousHeight!==list.height;
      previousHeight=list.height;
      // Reveal a selection on open/reset/resize only. Wheel and touch scrolling
      // remain independent of the selection. Never scroll the document here.
      if(reveal||resized){
        if(active&&!query.trim()){
          const rect=active.getBoundingClientRect();
          if(rect.top<list.top||rect.bottom>list.bottom)scroll.scrollTop+=rect.top-list.top-(list.height-rect.height)*.4;
        }else if(reveal)scroll.scrollTop=0;
        reveal=false;
      }
      if(!active||!ring||!rank){setPointerLine(null);return;}
      const target=ring.getBoundingClientRect(),image=figure.getBoundingClientRect();
      const row=active.getBoundingClientRect(),number=rank.getBoundingClientRect();
      // Feet follow the selected row, including when the index itself scrolls.
      const clerkTop=row.bottom-box.top-image.height;
      // The reference has a short marginal gesture below the numeral, not a
      // straight pointer from the raised hand through the rank and term.
      const endX=target.left-box.left;
      const endY=target.top-box.top+target.height*68/90;
      const limit=mobile?22:34;
      let span=limit*.78;
      let startX=0,startY=0,middleX=0,middleY=0;
      const point=(t:number)=>({x:(1-t)**2*startX+2*(1-t)*t*middleX+t*t*endX,y:(1-t)**2*startY+2*(1-t)*t*middleY+t*t*endY});
      // Measure the curve, not only its chord; shorten deterministically to
      // respect the phone/desktop limits while keeping the oval endpoint fixed.
      for(let attempt=0;attempt<16;attempt++){
        startX=endX-span;
        startY=Math.max(endY+4,number.bottom-box.top+3);
        const chord=Math.hypot(endX-startX,endY-startY);
        middleX=(startX+endX)/2-chord*.35;
        middleY=Math.max(startY,endY)+chord*.35;
        let length=0,previous=point(0),clear=true;
        for(let step=1;step<=32;step++){
          const p=point(step/32);length+=Math.hypot(p.x-previous.x,p.y-previous.y);previous=p;
          if(p.x>=number.left-box.left-1&&p.x<=number.right-box.left+1&&p.y<number.bottom-box.top+2)clear=false;
        }
        if(length<=limit&&clear)break;
        span*=.88;
      }
      // A layout box exists even while the image is pending or broken.
      // Keep the line and figure together, including on a cold mobile open.
      const visible=!!artwork?.complete&&artwork.naturalWidth>0&&row.top>=list.top-1&&row.bottom<=list.bottom+1;
      const next={path:`M ${startX.toFixed(2)} ${startY.toFixed(2)} Q ${middleX.toFixed(2)} ${middleY.toFixed(2)} ${endX.toFixed(2)} ${endY.toFixed(2)}`,endX,endY,width:box.width,height:box.height,clerkTop,visible};
      setPointerLine(previous=>JSON.stringify(previous)===JSON.stringify(next)?previous:next);
    };
    const schedule=()=>{if(!cancelled&&!frame)frame=requestAnimationFrame(measure)};
    const observer=new ResizeObserver(schedule);
    observer.observe(track);observer.observe(scroll);observer.observe(figure);
    const ring=track.querySelector<SVGElement>(".atlas-term.selected .atlas-pencil-oval");if(ring)observer.observe(ring);
    artwork?.addEventListener("load",schedule);
    artwork?.addEventListener("error",schedule);
    scroll.addEventListener("scroll",schedule,{passive:true});
    window.addEventListener("resize",schedule,{passive:true});
    window.addEventListener("scroll",schedule,{passive:true,capture:true});
    void document.fonts.ready.then(schedule);schedule();
    return()=>{
      cancelled=true;
      if(frame)cancelAnimationFrame(frame);
      observer.disconnect();
      artwork?.removeEventListener("load",schedule);
      artwork?.removeEventListener("error",schedule);
      scroll.removeEventListener("scroll",schedule);
      window.removeEventListener("resize",schedule);
      window.removeEventListener("scroll",schedule,true);
    };
  },[selected?.term,selected?.rank,lang,query,group,directoryOpen]);
  if (!data.keywords.length) return null;

  return <div className="study-page keyword-atlas">
    <header className="section-heading">
      <div><h1>{t("同一个词，不同的工作要求。", "One word, different work.")}</h1><p>{t("保留岗位与语境，比较熟悉的能力词如何被使用。", "Keep the role and context in view to compare familiar work terms.")}</p></div>
      {onResearch && <button className="text-button" onClick={onResearch}>{t("研究报告", "Research report")}<ArrowUpRight size={16}/></button>}
    </header>
    <div className="study-source-strip">
      <span>{stat("corpus.n")} {t("份去重广告", "unique ads")}</span>
      <span>{stat("corpus.dictionary_terms")} {t("个词条 · 按工作语境读", "terms · read in context")}</span>
    </div>
    <button ref={menu} className="text-button atlas-directory-toggle" disabled={!ready} aria-busy={!ready} aria-expanded={directoryOpen} aria-controls="keyword-directory" onClick={()=>{setDirectoryOpen(!directoryOpen);if(!directoryOpen)requestAnimationFrame(()=>closeMenu.current?.focus({preventScroll:true}));}}><Menu size={18}/>{ready?t("词条目录","Term directory"):t("正在载入目录","Loading directory…")}<WloIllustration name="hand" width={44} className="atlas-directory-hand"/></button><div className="atlas-layout">
      <aside id="keyword-directory" className={`atlas-index ${directoryOpen?"is-open":""}`} aria-label={t("关键词排名与检索", "Keyword ranking and search")}>
        <button ref={closeMenu} className="icon-button atlas-directory-close" aria-label={t("关闭目录","Close directory")} onClick={closeDirectory}><X size={18}/></button>
        <label className="atlas-search"><Search size={17}/><span className="sr-only">{t("搜索词语或岗位", "Search terms or roles")}</span>
          <input ref={search} type="search" value={query} onChange={e=>setQuery(e.target.value)}
            onKeyDown={event=>{if(event.key==="Enter"&&!event.nativeEvent.isComposing&&filtered[0])choose(filtered[0].term);}}
            placeholder={t("搜索词语或岗位", "Search terms or roles")}/>
        </label>
        <label className="atlas-group-filter"><span>{t("按用途查词", "Browse by group")}</span><select value={group} onChange={e => setGroup(e.target.value as KeywordGroup | "")}><option value="">{t("全部词条", "All terms")}</option>{Object.entries(keywordGroups).map(([key, label]) => <option key={key} value={key}>{label[lang]}</option>)}</select></label>
        <div className="atlas-list-label"><span aria-live="polite">{t("词条索引", "Term index")}{(query.trim()||group)&&` · ${filtered.length}`}</span><span>{t("广告数", "Ads")}</span></div>
        <div className="atlas-index-track term-index" ref={indexTrack}><div className="atlas-list" ref={indexScroll}>{filtered.map(k => <button key={k.term} className={`atlas-term ${selected?.term === k.term ? "selected" : ""}`} aria-pressed={selected?.term === k.term} onClick={() => choose(k.term)}>
          <span className="atlas-rank">{k.exploratory?"+":String(k.rank).padStart(2, "0")}</span>
          <span className="atlas-term-name"><span className="atlas-term-label">{lang === "zh" ? k.term : k.english}{selected?.term === k.term&&<PencilOval index/>}</span><small>{lang === "zh" ? k.english : k.term}</small></span>
          <span className="atlas-count">{stat(`term.${k.term}.ads`)}</span>
        </button>)}</div>
        <div ref={clerk} className={`atlas-clerk-anchor${pointerLine?.visible?" has-target":""}`} style={pointerLine?.clerkTop!=null?{top:pointerLine.clerkTop,bottom:"auto"}:undefined}><WloIllustration name="pointer-hand" loading="eager" width={44} className="atlas-index-pointer clerk"/></div>
        {pointerLine?.visible&&<svg className="clerk-stick" width={pointerLine.width} height={pointerLine.height} viewBox={`0 0 ${pointerLine.width} ${pointerLine.height}`} aria-hidden="true"><path d={pointerLine.path}/><circle cx={pointerLine.endX} cy={pointerLine.endY} r="1.8"/></svg>}
        </div>
        {!filtered.length && <p className="atlas-empty">{t("没查到这个词或岗位。", "No matching term or role.")} <button className="text-button" onClick={()=>{setQuery("");setGroup("");search.current?.focus();}}>{t("看全部","Show all")}</button></p>}
        <p className="atlas-index-note">{stat("corpus.candidate_terms")} {t("项候选词 · 每份广告计一次", "candidate terms · counted once per ad")}</p>
      </aside>
      <section className="atlas-detail" ref={detail} aria-labelledby="atlas-detail-title">
        {hasReading&&onReturn&&<button className="text-button atlas-back-reading" onClick={onReturn}><ArrowLeft size={15}/> {t("回到刚才的分析","Back to your reading")}</button>}
        {selected ? <TermDetail key={selected.term} entry={selected} lang={lang} corpusN={data.methods.uniqueN} query={query} /> :
          <div className="atlas-missing"><h2 id="atlas-detail-title" tabIndex={-1}>{t("还没收录这个词","This term isn't in the dictionary yet")}</h2>
          <p>{term}</p><button className="text-button" onClick={()=>{setQuery(term);setGroup("");setDirectoryOpen(true);requestAnimationFrame(()=>search.current?.focus());}}>{t("在词条和岗位里搜索","Search terms and roles")}</button></div>}
        <div className="atlas-next">
          {onResearch&&<button className="text-button" onClick={onResearch}>{t("研究观察","Research report")} <ArrowUpRight size={16}/></button>}
          {onReturn&&<button className="text-button" onClick={onReturn}><ArrowLeft size={16}/> {hasReading?t("回到刚才的分析","Back to your reading"):t("回到 JD 分析","Back to JD analysis")}</button>}
        </div>
      </section>
    </div>
    <details className="study-method"><summary>{t("词表与统计方法", "Vocabulary and counting method")}</summary>
      <p>{t("卡片里的工作描述根据归档广告改写，已去掉身份信息。三个例子用来比较工作内容，各种用法各占多少，不能从这三张卡推算。","The cards paraphrase de-identified ads. The three examples illustrate how tasks differ. They do not estimate the frequency of each meaning.")}</p>
      <p>{t("在广告正文中检索，同一个词每份广告只计一次。独立站、服务器、机器学习等复合词里的命中单独标记。这里报告检索结果，尚无人工抽查的准确率。","We count each matching ad once per term. Matches in listed compounds are flagged separately. Precision has not been independently verified.")}</p>
      <p>{t("目录按命中广告数排列，后补的词单独标出。按用途分组是为了方便检索。","The index is ordered by ad count. Later additions are marked separately. Groups help you browse.")}</p>
      <p className="study-vocabulary">{data.methods.candidateVocabulary?.join(" · ")}</p>
      <a className="text-button" href="/work-language-study-aggregates.json" download>{t("下载词频与交叉表", "Download frequencies and cross-tabs")}<ArrowUpRight size={14}/></a>
    </details>
  </div>;
}

function TermDetail({entry,lang,corpusN,query}:{entry:KeywordEntry;lang:Lang;corpusN:number;query:string}) {
  const t = (zh:string,en:string) => lang==="zh"?zh:en;
  const context=keywordContexts[entry.term];
  const prompt=comparisonQuestion[entry.term]?.[lang==="zh"?0:1];
  const ratio=new Intl.NumberFormat(lang==="zh"?"zh-CN":"en-GB",{style:"percent",maximumFractionDigits:2}).format(entry.documents/corpusN);
  const n=(value:number)=>value.toLocaleString("en-US");
  const cards=useRef<Array<HTMLElement|null>>([]);
  const [open,setOpen]=useState<number[]>([]);
  const [copied,setCopied]=useState<"ok"|"blocked"|null>(null);
  const text=useRef<HTMLParagraphElement>(null);
  const allOpen=open.length===entry.examples.length;
  const select=(index:number)=>{
    setOpen([index]);
    requestAnimationFrame(()=>{
      const node=cards.current[index];
      node?.focus({preventScroll:true});
      node?.scrollIntoView({block:"center",behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
    });
  };
  async function copy(){
    try{await navigator.clipboard.writeText(prompt);setCopied("ok");}
    catch{
      if(text.current){
        const range=document.createRange();range.selectNodeContents(text.current);
        const selection=window.getSelection();selection?.removeAllRanges();selection?.addRange(range);
      }
      setCopied("blocked");
    }
  }
  useEffect(()=>{
    if(!copied)return;
    const timer=setTimeout(()=>setCopied(null),3500);return()=>clearTimeout(timer);
  },[copied,lang]);
  return <>
    <header className="atlas-detail-heading">
      <div className="atlas-title-row">
        <h2 id="atlas-detail-title" tabIndex={-1}><span>{t(entry.term,entry.english)}</span><PencilOval/></h2>
        <p className="atlas-gloss">{t(entry.english,entry.term)}</p>
        {entry.exploratory&&<span className="atlas-count-slip">{t("增补", "Added")}</span>}
      </div>
      <p className="atlas-data-line">{n(entry.documents)} {t("份广告命中","ads matched")} / {n(corpusN)} {t("份广告","ads")} · {ratio}
        {context&&<span>{keywordGroups[context.group][lang]}</span>}
      </p>
      <p className="atlas-count-note">{t("统计整篇广告，提到这个词的地方也可能是工作内容或产品名。","We search the entire Chinese ad. A match can describe a task or a product as well as a job requirement.")}</p>
      <div className="atlas-closing atlas-lead">
        <WloIllustration name="twocards" width={120} className="atlas-two-cards"/>
        <p className="atlas-definition atlas-term-summary">{(context?.short || entry.short)[lang]}
          <svg viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true"><path d="M2 7Q23 2 43 6T86 6T128 7T169 6T213 7T259 6T298 5"/></svg>
        </p>
      </div>
    </header>
    <div className="atlas-contexts-heading"><h3>{entry.exploratory?t("同篇广告还提到什么？","What else do the ads mention?"):t("出现在哪些岗位","Where it appears")}</h3><span>{n(entry.examples.length)} {t("个例子","examples")}</span></div>
    <div className="atlas-jump">
      {entry.examples.map(({role},i)=>{
        const key=searchKey(query);
        const hit=!!key&&[role.zh,role.en].some(v=>matchesLabel(v,key));
        return <button type="button" key={i} aria-pressed={open.includes(i)} aria-controls={`atlas-case-${i}`}
          className={hit?"role-hit":""} onClick={()=>select(i)}><small>{String(i+1).padStart(2,"0")}</small><span>{role[lang]}</span><ChevronRight size={17}/></button>;
      })}
    </div>
    <div className="atlas-contexts-heading atlas-case-heading">
      <h3>{t("三个语境","Three contexts")}</h3>
      <button type="button" className="text-button" onClick={()=>setOpen(allOpen?[]:entry.examples.map((_,i)=>i))}>
        {allOpen?t("全部收起","Close all"):t("全部展开","Open all")}<ChevronDown size={16} aria-hidden style={{transform:allOpen?"rotate(180deg)":undefined}}/>
      </button>
    </div>
    <p className="atlas-note">{entry.exploratory?t("这三组按广告里一起出现的词归类。谁定目标、谁能批准调整，可以用卡片里的例子追问。","We grouped words that appeared together in the ads. Use the exercises to ask who sets goals and who can approve changes."):t("每张卡先举个例子。绿线旁是广告里写的工作。展开看怎么理解、怎么练。","The green line marks a paraphrase of the ad. The example illustrates one possible situation. Open a card for a reading and a practice task.")}</p>
    <div className="atlas-examples">{entry.examples.map((example,i)=>{
      const added=context?.examples[i];
      const extra=added?.sourceRoleZh===example.role.zh?added:undefined;
      const expanded=open.includes(i);
      return <article key={i} id={`atlas-case-${i}`} ref={node=>{cards.current[i]=node;}} tabIndex={-1}
        aria-labelledby={`atlas-role-${i}`} className={`atlas-example card-index${expanded?" is-expanded":""}`}
        style={{"--tilt":`${[-1.2,.8,-.6][i%3]}deg`} as React.CSSProperties}>
        <PaperTape/><PaperFold/>{i===0&&<WloIllustration name="peek" width={100} className="atlas-card-peek"/>}{i===1&&<PaperTape extra/>}{i>0&&<ContextArrow/>}
        <div className="atlas-example-top"><span className="atlas-example-number">{String(i + 1).padStart(2, "0")}</span><h3 id={`atlas-role-${i}`}>{example.role[lang]}</h3></div>
        <p className="atlas-reading"><span className="atlas-voice">{extra?t("举例","Example"):t("一种读法","A reading")}</span><span>{extra?.task[lang]||example.reading[lang]}</span></p>
        <p className="atlas-source-paraphrase"><span className="atlas-voice">{entry.exploratory?t("共现","Also in the ad"):t("广告改写","Ad paraphrase")}</span><span>{example.context[lang]}</span></p>
        <details className="atlas-context-detail" open={expanded}>
          <summary onClick={event=>{event.preventDefault();setOpen(prev=>prev.includes(i)?prev.filter(x=>x!==i):[...prev,i]);}}>
            {t("准备与追问","How to prepare")} <ChevronDown size={16}/>
          </summary>
          {extra&&<>
            <p className="atlas-expert-reading">{extra.expertTake[lang]}</p>
            {extra.scenario[lang]&&<div className="atlas-scenario"><span className="atlas-detail-label">{t("试一试","Try this")}</span><p>{extra.scenario[lang]}</p></div>}
            <p className="atlas-deliverable"><span>{t("可以带","You could bring")}</span>{extra.deliverable[lang]}</p>
          </>}
          <div className="atlas-follow-up"><span className="atlas-detail-label">{t("可以问","Ask the employer")}</span><p>{(extra?.question||example.question)[lang]}</p></div>
        </details>
      </article>;
    })}</div>
    {prompt&&<div className="atlas-takeaway">
      <p ref={text}>{prompt}</p>
      <button type="button" aria-label={t("复制问题","Copy question")} title={t("复制问题","Copy question")} onClick={copy}>{copied==="ok"?<Check size={18}/>:<Copy size={18}/>}</button>
      <small role="status">{copied==="ok"?t("已复制","Copied"):copied==="blocked"?t("已选中问题，请手动复制。","The question is selected. Copy it manually."):""}</small>
    </div>}
    <details className="atlas-archive-contexts"><summary>{t("这个数字怎么算？","How did we count?")}</summary>
      <p>{t(`${n(corpusN)} 份归档广告中，${n(entry.documents)} 份符合“${entry.term}”的检索条件。同一份广告出现多次，只计一份。`,
        `Of ${n(corpusN)} archived ads, ${n(entry.documents)} matched this term. Each ad counts once, however often the term appears.`)}</p>
      {entry.term==="自驱"&&<p>{t("“自驱”是后来补的词条。检索包括“自驱”“自驱力”和“自我驱动”。","This entry was added later. The search covers 自驱, 自驱力 and 自我驱动.")}</p>}
      {entry.term==="沟通"&&<p>{t("词典统计整篇广告。研究观察还把职责和任职要求分开检索，两处数字回答的问题不同。","The dictionary searches whole ads. The study also examines duties and requirements separately, so its counts answer a different question.")}</p>}
    </details>
  </>;
}
