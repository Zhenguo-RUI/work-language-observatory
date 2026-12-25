import {sourceClauses} from "./jd-source";
import {joinLens} from "./reading-sections";

type RecordValue = Record<string,unknown>;
function object(value:unknown):value is RecordValue {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
const blank = {zh:"",en:""};
const absent = {zh:"原文未写明",en:"Not specified"};
export function conditionsMap(raw:string) {
  return {object:absent,tools:absent,partners:absent,authority:absent,
    quotes:sourceClauses(raw).filter(s=>s.length<=1500).slice(-3)};
}

// Accept a difference in whitespace or typographic punctuation only if the
// source span is unique. Never change words, numbers or comparison operators.
function sourceQuote(raw:string,quote:unknown) {
  if(typeof quote!=="string"||!quote||quote.length>1500||raw.includes(quote))return quote;
  const text=quote.trim();
  if(text&&raw.includes(text))return text;
  const form=(s:string)=>s.replace(/\s+/gu,"").replace(/[，]/g,",").replace(/[；]/g,";").replace(/[：]/g,":").replace(/[。]/g,".");
  const target=form(text);
  if(!target)return quote;
  const stream=form(raw),at=stream.indexOf(target);
  if(at<0||stream.indexOf(target,at+1)>=0)return quote;
  let start=-1,count=0;
  for(let i=0;i<raw.length;i++){
    if(/\s/u.test(raw[i]))continue;
    if(count===at)start=i;
    count++;
    if(count===at+target.length&&start>=0)return raw.slice(start,i+1);
  }
  return quote;
}
function alignEvidence(value:unknown,raw:string):unknown {
  if(Array.isArray(value))return value.map(x=>alignEvidence(x,raw));
  if(!object(value))return value;
  return Object.fromEntries(Object.entries(value).map(([key,v])=>{
    if(key==="companyBrief")return [key,v];
    if(key==="quote")return [key,sourceQuote(raw,v)];
    if(["quotes","evidenceQuotes","sociologyQuotes"].includes(key)&&Array.isArray(v))return [key,v.map(q=>sourceQuote(raw,q))];
    return [key,alignEvidence(v,raw)];
  }));
}

// A lens is optional. A generic counterfactual such as "if they ignored
// the rule, the rule would no longer hold" adds no information. Keep the
// reading with its limit or omit both. The normal evidence and language
// checks still apply to every field that will appear in the result.
function supportedLens(v:unknown){
  if(!object(v)||!object(v.reading)||!object(v.openPoint)||!object(v.summary)
    ||!Array.isArray(v.quotes)||!v.quotes.length)return null;
  const {reading,openPoint,summary}=v;
  const evidence=v.quotes.filter(q=>typeof q==="string").join(" ");
  // Sorting a file does not show how a person or case is classified.
  // A generic pressure-tolerance requirement says nothing about regulating
  // emotional expression. Look at the cited passage, never the exercise.
  if(v.conceptId==="classification"&&/排序|按.{0,10}(?:时间|日期|字母|编号).{0,5}(?:整理|归档)|\b(?:sort|file|order)\w* .{0,35}\b(?:date|number|time|alphabet)/i.test(evidence)
    &&!/标准|等级|准入|门槛|分类|合格|分流|评分|评定|评级|划分|标注|分为|分成|达标|(?:criteria|classif|categories|eligib|qualif|rubric|escalat)/i.test(evidence))return null;
  if(v.conceptId==="emotional_labor"&&!/安抚|情绪|安慰|疏导|微笑|劝解|平复|冷静|耐心|缓和|慰问|倾听|共情|reassur|de[- ]?escalat|sooth|calm|compos(?:ure|ed)|empath|patien(?:tly|ce)|emotional|smil(?:e|ing)/i.test(evidence))return null;
  const merged={zh:"",en:""},openPointAt={zh:0,en:0};
  for(const lang of ["zh","en"] as const){
    const point=openPoint[lang],claim=reading[lang];
    if(typeof claim!=="string"||typeof point!=="string"||!point.trim()||!claim.trim())return null;
    if(point.trim()===summary[lang]||claim.includes(point.trim()))return null;
    if(/(?:这个|该|上述|这种|这一)(?:解释|分析|解读|结论|区分|分工|判断|推论|读法).{0,6}(?:不成立|失效|站不住)|(?:reading|interpretation|explanation) would (?:fail|not hold|break down)/i.test(point+claim))return null;
    const joined=joinLens(claim,point);
    merged[lang]=joined.text;
    openPointAt[lang]=joined.openPointAt;
  }
  return {summary,quotes:v.quotes,conceptId:v.conceptId,reading:merged,openPointAt};
}

// The flat transport removes duplicate references, not semantic checks.
// Only complete JSON goes in. Each numbered quote travels with the job it
// supports. A missing, repeated or swapped anchor fails currentReadingErrors.
export function unpackReading(value:unknown,raw:string,sources:string[],short:boolean):unknown {
  if(!object(value)||"depth" in value||!("followUps" in value))return value;
  const a=value;
  if(!Array.isArray(a.followUps)||!a.followUps.every(object))return value;
  if(short&&["duties","materials","practice","lens","workMap","terms","competencies"].some(k=>k in a&&a[k]!==null&&!(Array.isArray(a[k])&&!a[k].length)))return value;
  const given=short?[]:a.duties;
  if(!Array.isArray(given)||!given.every(object))return value;
  const deliverables=given.map(({quote,scenario,...item},idx)=>{
    // Expand an explicit D1/D2 reference only at its own expected position.
    const literal=sources[idx]&&quote===`D${idx+1}`?sources[idx]:quote;
    return {...item,quote:literal,scenario:{kind:"hypothetical",text:scenario}};
  });
  const lens=supportedLens(a.lens);
  const coverage=sources.length?deliverables.map(({quote},index)=>({quote,deliverableIndexes:[index],mergeReason:blank})):[];
  const core={
    headline:a.headline,role:a.role,conditions:a.conditions,competenceWords:a.competenceWords,
    questions:a.followUps.map(test=>test.question),terms:short?[]:a.terms,
    comparisons:a.comparisons??[],gaps:[],sociology:lens?lens.reading:blank,companyBrief:a.companyBrief,
    depth:{
      protocol:"work-language-v2",basis:"model",
      workMap:short?conditionsMap(raw):a.workMap,deliverables,dutyCoverage:coverage,
      preparation:short?{competencies:[],materials:[],practice:[]}:{competencies:a.competencies,materials:a.materials,practice:a.practice},
      example:null,sociologySummary:lens?lens.summary:blank,sociologyQuotes:lens?lens.quotes:[],sociologyConceptId:lens?lens.conceptId:null,
      ...(lens?{sociologyOpenPointAt:lens.openPointAt}:{}),
      questionTests:a.followUps.map((test,questionIndex)=>({questionIndex,answerA:test.answerA,answerB:test.answerB,difference:test.difference,quote:test.quote}))
    }
  };
  return alignEvidence(core,raw);
}
