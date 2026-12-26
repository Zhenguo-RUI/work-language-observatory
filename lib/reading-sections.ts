import type {Analysis,AnalysisResult} from "./observatory-types";

// A draft can follow a failed paid call or be requested without a model.
// Its origin does not tell us how many calls were made. Keep older records
// intact, but do not repeat their incorrect status messages in either output.
function readingNotes({engine,result,raw_text}:Analysis){
  if(engine!=="rules")return {displayConditions:result.conditions,limits:result.gaps};
  const limits=result.gaps.filter(g=>!g.zh.startsWith("当前为规则辅助草稿，未运行深度模型")
    &&!g.zh.startsWith("部分工作条件超出当前规则的翻译范围"));
  const clean=(s:string)=>s.trim().replace(/^\s*(?:\d{1,2}[.、)）](?!\d)|[（(]\d{1,2}[）)])\s*/,"").replace(/[。；;.]$/,"").trim();
  const tasks=new Set((result.depth?.dutyCoverage||[]).filter(x=>raw_text.includes(x.quote)).map(x=>clean(x.quote)));
  let incomplete=false;
  const displayConditions=result.conditions.filter(c=>!tasks.has(clean(c.zh))).map(c=>{
    if(!/still require translation|needs a full translation/.test(c.en))return c;
    incomplete=true;
    // Only use the supplied text itself in place of a translation placeholder.
    const original=c.zh.trim();
    if(!original||!raw_text.includes(original))return c;
    const partial=c.en.replace("This source condition needs a full translation.","").replace("Additional source details still require translation.","").trim();
    return {zh:c.zh,en:partial?`${partial} (${original})`:original};
  });
  if(incomplete)limits.push({zh:"有些内容还没有完整的英文译文，请核对原文。",en:"Some details are only available in the original posting."});
  return {displayConditions,limits};
}

// ruleDraft fills the required task and term slots even when no rule fits.
// Identify the original template, never a reviewed record or an ordinary
// rule reading that happens to have no numbered duties.
function placeholderQuotes({engine,status,revision,raw_text:raw,result:r}:Analysis){
  const d=r.depth;
  if(engine!=="rules"||status!=="draft"||revision!==1||d?.basis!=="rules"||
    d.dutyCoverage?.length||d.preparation||d.example||d.deliverables.length>1)return;
  const task=d.deliverables[0];
  const placeholder=r.terms.find(term=>task
    ?term.term==="工作交付 / Deliverable"&&term.quote===task.quote&&term.meaning.zh===task.task.zh&&term.meaning.en===task.task.en
      &&!task.action&&!task.object&&!task.purpose&&!task.scenario
    :term.term===term.quote.slice(0,28)&&term.meaning.zh==="这段原文可作为任务线索，但当前规则不能可靠补充具体解释。");
  if(!placeholder)return;
  const quotes=[...new Set([placeholder.quote,...d.workMap.quotes])].filter(q=>q.trim()&&raw.includes(q));
  return {placeholder,quotes};
}

// A word in a qualification may have no matching duty. Give it a home of
// its own on screen and in exports; never append untrusted text to a URL.
export function readingSections(analysis:Analysis){
  const {result:r,raw_text:raw,engine}=analysis;
  const sourceDraft=placeholderQuotes(analysis);
  const tasks=sourceDraft?[]:r.depth?.deliverables||[];
  const draftDuties=engine==="rules"&&!!r.depth?.dutyCoverage?.length;
  const priority=draftDuties?tasks.find(task=>task.quote.length<=320&&raw.includes(task.quote)
    &&/批准|确认后|未经|不得|只能由|才可|才[能方]|须上报|通知.{1,6}后|只有|\b(?:approval|only after|authorised|authorized|must not|must report|confirm(?:ed|ation)?)\b/i.test(task.quote))?.quote:undefined;
  const attached=tasks.map(():typeof r.terms=>[]);
  const standalone:typeof r.terms=[];
  for(const term of draftDuties?[]:r.terms){
    if(sourceDraft&&(term===sourceDraft.placeholder||!term.term.trim()||!term.quote.includes(term.term)||!raw.includes(term.quote)))continue;
    const index=term.quote?tasks.findIndex(x=>x.quote&&(x.quote.includes(term.quote)||term.quote.includes(x.quote))):-1;
    if(index<0)standalone.push(term);
    else attached[index].push(term);
  }
  const mapQuotes=[...new Set(r.depth?.workMap?.quotes||[])].filter(s=>s.trim()&&raw.includes(s));
  return {tasks,draftQuotes:sourceDraft?.quotes,attached,standalone,mapQuotes,priority,draftDuties,showReading:engine!=="rules",...readingNotes(analysis)};
}

// Preserve the full prose for validation and editing. Only the flat protocol
// supplies two distinct fields. Both can contain their own paragraph breaks.
const separator="\n\n";
export function joinLens(reading:string,openPoint:string){
  const prefix=reading.trim()+separator;
  return {text:prefix+openPoint.trim(),openPointAt:prefix.length};
}

export function lensParts(result:AnalysisResult,lang:"zh"|"en"){
  const prose=result.sociology[lang],at=result.depth?.sociologyOpenPointAt?.[lang];
  // A legacy reading, a long-list response, or an edit that moved the
  // separator has no reliable boundary. Keep every word under the one heading.
  if(at!==undefined&&Number.isInteger(at)&&at>separator.length&&at<prose.length&&prose.slice(at-separator.length,at)===separator){
    const reading=prose.slice(0,at-separator.length).trim(),limit=prose.slice(at).trim();
    if(reading&&limit)return {reading,limit};
  }
  return {reading:prose.trim(),limit:""};
}

export function lensSections(analysis:Analysis,lang:"zh"|"en"){
  return lensParts(analysis.result,lang);
}

// A long posting may group two source duties into one task. Keep the
// other clause visible even when the reason appears on only one of them.
export function groupedDuties({raw_text,result}:Analysis,lang:"zh"|"en"){
  const tasks=result.depth?.deliverables||[];
  const source=(result.depth?.dutyCoverage||[]).filter(d=>d.quote.trim()&&raw_text.includes(d.quote)
    &&d.deliverableIndexes.length&&d.deliverableIndexes.every(i=>Number.isInteger(i)&&i>=0&&i<tasks.length));
  const grouped=new Set<number>(),seen=new Set<number>();
  for(const row of source)for(const i of row.deliverableIndexes){
    if(seen.has(i)||row.deliverableIndexes.length>1||row.mergeReason[lang].trim())grouped.add(i);
    seen.add(i);
  }
  return source.filter(row=>row.deliverableIndexes.some(i=>grouped.has(i))).map(row=>{
    const indices=row.deliverableIndexes.map(i=>i+1).join(lang==="zh"?"、":", ");
    const reason=row.mergeReason[lang].trim();
    const label=lang==="zh"?`对应拆解第 ${indices} 项`:`Reading item${row.deliverableIndexes.length===1?"":"s"} ${indices}`;
    return {quote:row.quote,description:reason?label+" · "+reason:label};
  });
}

export function dutyLabels(analysis:Analysis,lang:"zh"|"en"){
  const t=(zh:string,en:string)=>lang==="zh"?zh:en;
  // A version tag alone cannot turn an older task/quote pair into a practice example.
  const hasPractice=analysis.result.depth?.deliverables.some(task=>task.action||task.scenario);
  return hasPractice&&["work-language-v13","work-language-v14"].includes(analysis.result.analysisVersion??"")?
    {scenario:t("模拟练习","Practice scenario"),output:t("可以交什么","One possible output"),check:t("怎样核对","How to check it")}:
    {scenario:t("举个例子","An example"),output:t("最后交什么","What you hand over"),check:t("做到什么算好","What good work looks like")};
}
