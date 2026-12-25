import {sourceClauses} from "./jd-source";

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
  const lens=object(a.lens)?a.lens:null;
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
      questionTests:a.followUps.map((test,questionIndex)=>({questionIndex,answerA:test.answerA,answerB:test.answerB,difference:test.difference,quote:test.quote}))
    }
  };
  return alignEvidence(core,raw);
}
