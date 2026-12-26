"use client";
import {useRef,useState,type ReactNode} from "react";
import {ArrowRight,ArrowUpRight} from "lucide-react";
import type {Analysis} from "@/lib/observatory-types";
import {sourceSections,onlyConditions} from "@/lib/jd-source";
import {dutyLabels,groupedDuties,readingSections} from "@/lib/reading-sections";
import {readingView} from "@/lib/reading-scope";
import {dictionaryTerm} from "@/lib/competence-links";
import {displayTerm} from "@/lib/localization";
import {sociologyReference} from "@/lib/sociology-references";
import {QuestionsPanel} from "./deep-reading";
import {WloIllustration} from "./design-symbols";
import "./handoff-reading.css";

type Props={defaultExpanded?:boolean;analysis:Analysis;lang:"zh"|"en";title:string;selectedQuote:string;onEvidence:(quote:string)=>void;onTerm:(term:string)=>void;sourcePanel:ReactNode;companyPanel:ReactNode;feedbackPanel:ReactNode};
export function HandoffReading({analysis:stored,lang,title,selectedQuote,onEvidence,onTerm,sourcePanel,companyPanel,feedbackPanel,defaultExpanded=false}:Props){
 const [tab,setTab]=useState<"reading"|"source">("reading"),[active,setActive]=useState("work");
 const sourceRef=useRef<HTMLElement>(null),readPosition=useRef(0);
 const {analysis,lens,rules}=readingView(stored,lang);
 const t=(zh:string,en:string)=>lang==="zh"?zh:en,r=analysis.result,depth=r.depth;
 const {tasks,draftQuotes,attached,standalone,mapQuotes,priority,draftDuties,showReading,displayConditions,limits}=readingSections(analysis);
 const preparation=depth?.preparation;
 const levelLabel={required:t("明确要求","Required"),preferred:t("优先考虑","Preferred"),suggested:t("准备建议","Suggested"),clarify:t("待确认","Clarify")};
 const requiredSkills=[...new Set((preparation?.competencies||[]).filter(item=>item.level==="required"&&item.quote.trim()&&analysis.raw_text.includes(item.quote.trim())&&!/(优先|加分|preferred|nice[ -]to[ -]have|a plus)/i.test(item.quote)).map(item=>item.skill[lang].trim()).filter(Boolean))];
 const current=["work-language-v13","work-language-v14"].includes(r.analysisVersion??"")||analysis.engine==="rules";
 const overviewOnly=!!draftQuotes||(current&&!tasks.length&&onlyConditions(analysis.raw_text));
 const source=current?sourceSections(analysis.raw_text):undefined;
 const evidence=source?[...new Set([...source.eligibility,...source.schedule,...source.rules])]:[];
 const preferred=(preparation?.competencies||[]).filter(item=>item.level==="preferred"&&item.quote.trim()&&analysis.raw_text.includes(item.quote)).map(item=>item.skill[lang].trim()).filter(Boolean);
 const sectionId=overviewOnly&&active==="work"?"overview":active;
 const keyQuestion=r.questions.find(question=>question[lang]?.trim())?.[lang];
 const conditions=!!r.conditions.length&&<div className="handoff-conditions" aria-label={t("工作条件","Advertised conditions")}>{r.conditions.map((condition,i)=><p key={i}>{condition[lang]}</p>)}</div>;
 const grouped=groupedDuties(analysis,lang);
 const duty=dutyLabels(analysis,lang);
 const hasSociology=showReading&&Boolean(r.sociology[lang].trim()),concept=sociologyReference(depth?.sociologyConceptId);
 const shortSociology=Array.from(r.sociology.zh.trim()||r.sociology[lang].trim()).length<=250;
 const providedSummary=depth?.sociologySummary?.[lang]?.trim()||"";
 const distinctSummary=providedSummary&&!r.sociology[lang].includes(providedSummary)?providedSummary:"";
 function sourceLabel(quote:string){const index=r.sourceTranslation?.paragraphs.findIndex(p=>p.source.includes(quote))??-1;return index>=0?`¶${String(index+1).padStart(2,"0")}`:t("原文","Source");}
 function markedQuote(quote:string){const words=r.terms.map(term=>term.term).filter(term=>term&&quote.includes(term));if(!words.length)return quote;const word=words.sort((a,b)=>b.length-a.length)[0];const at=quote.indexOf(word);return <>{quote.slice(0,at)}<mark>{word}</mark>{quote.slice(at+word.length)}</>; }
 const lensContent=hasSociology&&<>
  {depth?.sociologyQuotes.map((quote,i)=><button key={i} className="handoff-quote quote" onClick={()=>showSource(quote)}>{quote}</button>)}
  {lens.limit&&<h3>{t("一种读法","One interpretation")}</h3>}
  <p>{lens.reading}</p>
  {lens.limit&&<><h3>{t("还缺哪条信息","What the ad leaves open")}</h3><p>{lens.limit}</p></>}
  {concept&&<p className="small"><a href={concept.url} target="_blank" rel="noreferrer">{concept.concept[lang]} · {concept.citation} ↗</a></p>}
 </>;
 function showSource(quote:string){
  onEvidence(quote);
  if(window.matchMedia("(max-width: 900px)").matches){readPosition.current=window.scrollY;setTab("source");requestAnimationFrame(()=>sourceRef.current?.scrollIntoView({block:"start"}));}
 }
 function termDetails(term:typeof r.terms[number],index:number){
  const canonical=dictionaryTerm(term.term,term.quote);
  return <div key={index} className="handoff-term-explanation">
   <h4>{displayTerm(term.term,lang)}</h4>
   {term.quote&&<button className="handoff-quote quote" onClick={()=>showSource(term.quote)}>{term.quote}</button>}
   <p>{term.meaning[lang]}</p>
   <p className="muted">{term.alternative[lang]}</p>
   {term.question[lang]?.trim()&&<p className="handoff-term-question">{term.question[lang]}</p>}
   {canonical&&<button type="button" className="text-button" onClick={()=>onTerm(canonical)}>{t("查词典","Look up")} · {displayTerm(canonical,lang)} <ArrowRight size={14}/></button>}
  </div>;
 }
 function changeTab(next:"reading"|"source"){
  if(next==="source")readPosition.current=window.scrollY;
  setTab(next);
  if(next==="reading")requestAnimationFrame(()=>window.scrollTo({top:readPosition.current,behavior:"instant"}));
 }
 return <div className="handoff-reading" data-mobile-tab={tab}>
  <header className="handoff-reading-intro">
   <div className="handoff-title"><h1>{title}</h1>{analysis.engine==="rules"&&<span className="slip">{t("草稿","Draft")}</span>}</div>
   <dl id="overview" className="handoff-quick-read">
    {draftQuotes?<div><dt>{t("岗位原文","Job posting")}</dt><dd>{draftQuotes.length?draftQuotes.map(quote=>
     <button type="button" key={quote} className="handoff-quote quote" onClick={()=>showSource(quote)}><span>{quote}</span><ArrowUpRight aria-hidden="true" size={15}/></button>
    ):t("请核对完整原文。","Check the full posting.")}</dd></div>:
    <div><dt>{overviewOnly?t("岗位信息","What we know"):t("主要做什么","The work")}</dt><dd>{r.headline[lang].trim()||r.role[lang]}</dd></div>}
    {(!current||!!requiredSkills.length)&&<div><dt>{t("明确要求","Required")}</dt><dd>{requiredSkills.length?requiredSkills.join(t("；","; ")):t("这份结果未提取到明确要求，请核对原文。","No explicit requirements were extracted in this result; check the source.")}</dd></div>}
    {current&&!!preferred.length&&<div><dt>{t("优先考虑","Preferred")}</dt><dd>{preferred.join(t("；","; "))}</dd></div>}
    {current&&!!displayConditions.length&&<div><dt>{analysis.engine==="rules"?t("原文选段","From the posting"):t("工作条件","Conditions")}</dt><dd>{displayConditions.map((condition,i)=><span key={i} className="handoff-condition">{condition[lang]}</span>)}</dd></div>}
    {!draftQuotes&&(priority?<div><dt>{t("先核对这句","Check this clause")}</dt><dd><button className="text-button" onClick={()=>showSource(priority)}>{priority}</button></dd></div>:
    <div><dt>{t("最值得问","A key question")}</dt><dd>{keyQuestion||t("当前结果没有列出需追问的事项。","This result does not include a follow-up question.")}</dd></div>)}
   </dl>
   {!draftQuotes&&<details className="handoff-intro-details" key={`role-${analysis.id}`}><summary>{t("岗位概览","Role overview")}</summary><p className="handoff-role">{r.role[lang]}</p></details>}
   {!!r.competenceWords?.length&&<section className="handoff-competence-words" aria-label={t("这份 JD 里的能力词","Competence words in this JD")}><h2>{t("这份 JD 里的能力词","Competence words in this JD")}</h2>{r.competenceWords.map((word,i)=>{const canonical=dictionaryTerm(word.term,word.quote);return <article key={i}><h3>{word.term}</h3><button className="handoff-quote quote" onClick={()=>showSource(word.quote)}>{word.quote}</button><p><span className="handoff-explanation-label">{t("一种理解","One interpretation")}</span>{word.meaning[lang]}</p>{!!word.evidenceQuotes.length&&<details><summary>{t("依据的职责与条件","Duties and conditions behind this reading")}</summary>{word.evidenceQuotes.map((quote,j)=><button key={j} className="handoff-quote quote" onClick={()=>showSource(quote)}>{quote}</button>)}</details>}{word.question[lang]?.trim()&&<p>{word.question[lang]}</p>}{canonical&&<a className="text-button" href={`/?page=keywords&lang=${lang}&term=${encodeURIComponent(canonical)}`} onClick={event=>{
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    onTerm(canonical);
   }}>{t("看这个词在其他岗位里的用法","See how this word is used in other roles")} →</a>}</article>})}</section>}
   {!current&&!!r.conditions.length&&<details className="handoff-intro-details" key={`conditions-${analysis.id}`}><summary>{t("工作条件与待确认事项","Conditions and points to clarify")}</summary>{conditions}</details>}
   {!!evidence.length&&<details className="handoff-intro-details handoff-evidence"><summary>{t("核对要求和条件原文","Check the original wording")}</summary>
    {evidence.map(text=><button type="button" key={text} onClick={()=>showSource(text)}><span>{text}</span><ArrowUpRight aria-hidden="true" size={15}/></button>)}
   </details>}
   <div className="handoff-company-row">{analysis.company.trim()?<><span>{r.context?.company.name[lang]||analysis.company}</span>{companyPanel&&<details><summary>{t("公司背景","Company background")}</summary>{companyPanel}</details>}</>:<p>{t("未填写公司，本次只依据 JD 原文","No company was entered; this reading uses the JD only.")}</p>}</div>
  </header>
  <div className="handoff-mobile-tabs" aria-label={t("阅读视图","Reading view")}><button aria-pressed={tab==="reading"} onClick={()=>changeTab("reading")}>{t("拆解","Reading")}</button><button aria-pressed={tab==="source"} onClick={()=>changeTab("source")}>{t("原文","Original")}</button></div>
  <div className="handoff-main">
   {!!tasks.length&&<details className="handoff-chain handoff-outputs handoff-module"><summary>{t("工作概览","At a glance")}</summary><ul>{tasks.map((task,i)=><li key={i}><span title={task.task[lang]}>{task.task[lang]}</span></li>)}</ul></details>}
   {(!overviewOnly||!!standalone.length)&&<section id="work" className="handoff-section">{!overviewOnly&&<div className="section-row"><h2>{t("逐条拆解工作职责","The work, step by step")}</h2><span className="t-mono">{tasks.length||r.terms.length} {t("条","items")}</span></div>}
    {!!grouped.length&&<details className="handoff-coverage"><summary>{t("职责合并与拆分说明","How source duties were grouped")}</summary>{grouped.map((item,i)=><div key={i}><button className="text-button" onClick={()=>showSource(item.quote)}>{item.quote}</button><p>{item.description}</p></div>)}</details>}
    {tasks.length?tasks.map((task,i)=><article className="handoff-task" key={i}>
     <details className="handoff-task-body" open={defaultExpanded}><summary><h3><span className="handoff-task-number">{String(i+1).padStart(2,"0")}</span>{task.task[lang]}</h3><span className="task-expand-label">{t("查看拆解","Read this task")} <ArrowRight size={14}/></span></summary>
     <button className={`handoff-quote quote ${selectedQuote===task.quote?"selected":""}`} onClick={()=>showSource(task.quote)}><span>{markedQuote(task.quote)}</span><span className="t-mono">{sourceLabel(task.quote)} <ArrowUpRight size={13}/></span></button>
     {!(analysis.engine==="rules"&&depth?.dutyCoverage?.length)&&<><p className="handoff-task-reference">{t("以下做法、示例与交付供准备时参考。","The approaches, examples and outputs below are suggestions for preparation.")}</p>
     <dl className="handoff-task-detail">
      {task.object&&<div><dt>{t("对象","Object")}</dt><dd>{task.object[lang]}</dd></div>}
      {task.action&&<div><dt>{t("具体做什么","What you do")}</dt><dd>{task.action[lang]}</dd></div>}
      {task.purpose&&<div><dt>{t("为什么要做","Why it matters")}</dt><dd>{task.purpose[lang]}</dd></div>}
      {task.scenario&&<div className="handoff-duty-example"><dt>{duty.scenario}</dt><dd>{task.scenario.text[lang]}</dd></div>}
      <div><dt>{duty.output}</dt><dd>{task.output[lang]}</dd></div><div><dt>{duty.check}</dt><dd>{task.check[lang]}</dd></div></dl></>}
     {!!attached[i].length&&<details className="handoff-task-terms"><summary>{t("这项里的行业用语","Industry terms in this task")}</summary>{attached[i].map(termDetails)}</details>}
    </details></article>):null}
    {!!standalone.length&&<details className="handoff-task-terms handoff-standalone" open={defaultExpanded||!tasks.length}>
     <summary>{t("原文里的行业用语","Other terms in the ad")}</summary>
     {standalone.map(termDetails)}
    </details>}
   </section>}
   <div className="handoff-mobile-character"><WloIllustration name="ladder" width={156}/></div>
   {depth?.example&&<details className="handoff-example"><summary>{t("举例：把工作串起来看","Example: how the work fits together")} <span className="slip">{t("假设","Hypothetical")}</span></summary><p>{depth.example.scenario[lang]}</p><ol>{depth.example.steps.map((step,i)=><li key={i}>{step[lang]}</li>)}</ol><p>{depth.example.lesson[lang]}</p></details>}
   {overviewOnly?<div id="prepare"><QuestionsPanel questions={r.questions} tests={depth?.questionTests} lang={lang} onEvidence={showSource}/></div>:<section id="prepare" className="handoff-section handoff-preparation"><details className="handoff-module" open={defaultExpanded}><summary><h2>{draftDuties?t("可以问清楚的事","What to ask"):t("能力与准备","Skills and preparation")}</h2></summary>
    {preparation&&<><ul className="handoff-competencies">{preparation.competencies.map((item,i)=><li key={i}><span className={`requirement-level ${item.level}`}>{levelLabel[item.level]}</span><div><strong>{item.skill[lang]}</strong>{item.application[lang]&&<p>{(item.level==="required"||item.level==="preferred")&&<span className="handoff-explanation-label">{t("工作中怎么用","In practice")}</span>}{item.application[lang]}</p>}{item.quote&&<button className="text-button small" onClick={()=>showSource(item.quote)}>{t("查看依据","See source")} ↗</button>}</div></li>)}</ul>{!!preparation.materials.length&&<div className="handoff-materials"><h3>{t("可以准备的材料","Materials you could prepare")} <span className="slip">{t("建议","Suggested")}</span></h3><ul>{preparation.materials.map((item,i)=><li key={i}>{item[lang]}</li>)}</ul></div>}{!!preparation.practice.length&&<div className="handoff-practice"><h3>{t("面试可以练什么","Practice for the interview")} <span className="slip">{t("练习","Practice")}</span></h3>{preparation.practice.map((item,i)=><div key={i}><h4>{item.question[lang]}</h4><p>{item.approach[lang]}</p></div>)}</div>}</>}{depth&&!draftDuties&&<details className="handoff-work-map-details"><summary>{t("工具、协作与决定权","Tools, collaboration and decisions")}</summary><dl className="handoff-work-map"><div><dt>{t("面对什么工作","What you work on")}</dt><dd>{depth.workMap.object[lang]}</dd></div><div><dt>{t("用到的工具","Tools involved")}</dt><dd>{depth.workMap.tools[lang]}</dd></div><div><dt>{t("与谁协作","Who you work with")}</dt><dd>{depth.workMap.partners[lang]}</dd></div><div><dt>{t("哪些决定要确认","Decisions to clarify")}</dt><dd>{rules.length?rules.map((rule,i)=><div key={i} className="handoff-decision-rule">
       <button className="handoff-quote quote" onClick={()=>showSource(rule.quote)}>{rule.quote}</button>
       {lang==="en"&&/[\u3400-\u9fff]/.test(rule.quote)&&<>
        {rule.action?.en&&<p><strong>Example approach</strong> {rule.action.en}</p>}
        <p><strong>How to check it</strong> {rule.check.en}</p>
       </>}
      </div>):depth.workMap.authority[lang]}</dd></div></dl>
     {!!mapQuotes.length&&<details className="handoff-intro-details handoff-evidence"><summary>{t("查看分工原文","See the wording on this division of work")}</summary>
      {mapQuotes.map(quote=><button type="button" key={quote} onClick={()=>showSource(quote)}><span>{quote}</span><ArrowUpRight aria-hidden="true" size={15}/></button>)}
     </details>}</details>}
    {!preparation&&!!tasks.length&&!depth?.dutyCoverage?.length&&<details className="handoff-prepare-material"><summary>{t("可以准备的材料","Materials you could prepare")} <span className="slip">{t("建议","Proposed")}</span></summary><p className="small muted">{t("从上面的交付建议中挑一项，用自己的真实经历展示做法。","Choose an output above and use your own experience to show your approach.")}</p><ul>{tasks.slice(0,2).map((task,i)=><li key={i}>{task.output[lang]}</li>)}</ul></details>}
    <QuestionsPanel questions={r.questions} tests={depth?.questionTests} lang={lang} onEvidence={showSource}/>
   </details></section>}
   {hasSociology&&<section id="understand" className="handoff-section handoff-sociology">
    <h2>{t("社会学分析","A sociological reading")}</h2>
    {shortSociology?lensContent:<details><summary>{distinctSummary}<span className="text-button">{t("阅读 / 收起完整分析","Read / close the full analysis")}</span></summary>{lensContent}</details>}
   </section>}
   {!!r.comparisons.length&&<details className="handoff-comparisons"><summary>{t("对照相近岗位","Compare related roles")}</summary>{r.comparisons.map(c=><article key={c.id}><h3>{lang==="en"?(c.titleEn||c.title):c.title}</h3><p>{c.reading[lang]}</p></article>)}</details>}
   {!!limits.length&&<details className="handoff-limits"><summary>{t("还有哪些信息不清楚","What remains unclear")}</summary>{limits.map((gap,i)=><p key={i}>{gap[lang]}</p>)}</details>}
   {feedbackPanel}
  </div>
  <aside className="handoff-source" ref={sourceRef}><h2>{t("原文","Original")}</h2>{sourcePanel}</aside>
  <aside className="handoff-margin"><nav aria-label={t("本页目录","On this page")}>{[overviewOnly?["overview",draftQuotes?t("岗位原文","Job posting"):t("已知条件","Conditions")]:["work",t("工作拆解","The work")],["prepare",overviewOnly?t("最值得确认","Follow-ups"):t("能力与准备","Preparation")],["understand",t("进一步理解","Further reading")]].filter(([id])=>id!=="understand"||hasSociology).map(([id,label])=><a key={id} href={`#${id}`} className={sectionId===id?"active":""} onClick={()=>{setActive(id);const detailsPanel=document.getElementById(id)?.querySelector<HTMLDetailsElement>("details.handoff-module");if(detailsPanel)detailsPanel.open=true;}}>{sectionId===id&&<ArrowRight size={16}/>}<span>{label}</span></a>)}</nav><WloIllustration name="ladder" width={168}/><WloIllustration name="twocards" width={168}/></aside>
 </div>;
}
