import type {Analysis} from "./observatory-types";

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

export function lensSections(analysis:Analysis,lang:"zh"|"en"){
  const r=analysis.result;
  const prose=r.sociology[lang].trim();
  const i=r.analysisVersion==="work-language-v13"?prose.lastIndexOf("\n\n"):-1;
  return i>0 ? {reading:prose.slice(0,i),limit:prose.slice(i+2)} : {reading:prose,limit:""};
}

export function dutyLabels(analysis:Analysis,lang:"zh"|"en"){
  const t=(zh:string,en:string)=>lang==="zh"?zh:en;
  // A version tag alone cannot turn an older task/quote pair into a practice example.
  const hasPractice=analysis.result.depth?.deliverables.some(task=>task.action||task.scenario);
  return hasPractice&&analysis.result.analysisVersion==="work-language-v13"?
    {scenario:t("模拟练习","Practice scenario"),output:t("可以交什么","One possible output"),check:t("怎样核对","How to check it")}:
    {scenario:t("举个例子","An example"),output:t("最后交什么","What you hand over"),check:t("做到什么算好","What good work looks like")};
}
