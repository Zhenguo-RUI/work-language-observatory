import type {Analysis,AnalysisResult} from "./observatory-types";

// A word in a qualification may have no matching duty. Give it a home of
// its own on screen and in exports; never append untrusted text to a URL.
export function readingSections(analysis:Analysis){
  const {result:r,raw_text:raw,engine}=analysis;
  const tasks=r.depth?.deliverables||[];
  const draftDuties=engine==="rules"&&!!r.depth?.dutyCoverage?.length;
  const priority=draftDuties?tasks.find(task=>task.quote.length<=320&&raw.includes(task.quote)
    &&/批准|确认后|未经|不得|只能由|才可|才[能方]|须上报|通知.{1,6}后|只有|\b(?:approval|only after|authorised|authorized|must not|must report|confirm(?:ed|ation)?)\b/i.test(task.quote))?.quote:undefined;
  const attached=tasks.map(():typeof r.terms=>[]);
  const standalone:typeof r.terms=[];
  for(const term of draftDuties?[]:r.terms){
    const index=term.quote?tasks.findIndex(x=>x.quote&&(x.quote.includes(term.quote)||term.quote.includes(x.quote))):-1;
    if(index<0)standalone.push(term);
    else attached[index].push(term);
  }
  const mapQuotes=[...new Set(r.depth?.workMap?.quotes||[])].filter(s=>s.trim()&&raw.includes(s));
  return {attached,standalone,mapQuotes,priority,draftDuties,showReading:engine!=="rules"};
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

export function dutyLabels(analysis:Analysis,lang:"zh"|"en"){
  const t=(zh:string,en:string)=>lang==="zh"?zh:en;
  // A version tag alone cannot turn an older task/quote pair into a practice example.
  const hasPractice=analysis.result.depth?.deliverables.some(task=>task.action||task.scenario);
  return hasPractice&&analysis.result.analysisVersion==="work-language-v13"?
    {scenario:t("模拟练习","Practice scenario"),output:t("可以交什么","One possible output"),check:t("怎样核对","How to check it")}:
    {scenario:t("举个例子","An example"),output:t("最后交什么","What you hand over"),check:t("做到什么算好","What good work looks like")};
}
