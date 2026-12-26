import type {AnalysisResult} from "./observatory-types";

import {extraPolicy,presumesBenefit} from "./jd-followup";
import {decisionErrors} from "./jd-decisions";

export const MAX_DUTY_GROUPS=8;
// Server-owned generation provenance; saved readings without it remain valid.
export const ANALYSIS_CONTRACT_REVISION="source-and-decision-v11" as const;

export {advertisedAbilities as extractAdvertisedCompetenceTerms,numberedDuties as extractNumberedDuties} from "./jd-source";
import {advertisedAbilities as extractAdvertisedCompetenceTerms,numberedDuties as extractNumberedDuties,incidentalUse} from "./jd-source";

// Ask for the missing pay terms. A refund limit elsewhere in the JD doesn't
// supply an hourly rate. Exercise quantities outside this question are fine.
const payTerm=/底薪|薪资|薪酬|报酬|工资|[时日月年]薪|补贴|课酬|提成|待遇|\b(?:salary|pay|compensation|stipend|commission|wages?|allowance|remuneration|fee)\b/i;
const deferred=/面谈|另谈|面议|待定|面试|另行说明|\b(?:negotiable|at (?:the )?interview|to be (?:discussed|agreed))\b/i;
const amount=/(?:\d[\d,.]*|[一二两三四五六七八九十百千万]+)\s*(?:元|块钱|人民币|英镑|美元|%|％)|(?:[£$¥￥€]|\b(?:rmb|cny|usd|gbp)\s*)\s*\d[\d,.]*|\d[\d,.]*\s*(?:yuan|dollars?|pounds?|RMB|CNY|GBP|USD)\b/gi;
const perUnit=/按(?:实际)?(?:完成的?)?(?:出勤|到岗|天|月|日|小时|课|次|场|周|项目|件数?|单数?)|按整月|每(?:月|天|小时)固定|计薪|\b(?:(?:per|by) (?:completed )?(?:day|session|hour|class|project|piece|task)s?|flat monthly|days? (?:worked|attended))\b/i;
const payday=/(?:交付|完工|验收|结项|交件)(?:之?后|了|时)(?:才|就|再)(?:可|可以|能)?(?:拿钱|收钱|付款|发钱|收款|有收入)|(?:等|待|要到|须到).{0,12}(?:完工|完成|交付|验收|结项).{0,6}(?:有收入|收款|发钱|拿到钱|付款|拿钱)|(?:项目|工作|任务|订单)(?:完成|完工|交付|验收|结束)后.{0,5}(?:才有收入|结清|付款|拿到钱|收款|发钱)|\b(?:paid|payment|income|money|paycheck|pay)\b.{0,22}\b(?:after|upon|once|until|when)\b.{0,32}\b(?:complet\w*|finish\w*|approv\w*|deliver\w*)\b|到账|当(?:天|日|周|月).{0,6}(?:拿|发|结清)|月底.{0,6}(?:领|拿|发|结)|发(?:薪|放)(?:日|时间)|(?:日结|周结)(?!算)|(?:pay|money|payment).{0,15}(?:arrives?|received|hits|credited)|paid (?:on|at the end of|the same) |payday/i;
const unsure=/另(?:问|确认)|还得问|不能推|未说明|不代表|不等于|不能说明|不能确定|不意味着|未必|还需|无法判断|没(?:有)?写|不一定|并不|(?:does not|doesn['’]t|cannot|can't) (?:say|tell|mean|imply|infer|conclude|assume)|check (?:the (?:payment|pay)|when)|ask when|not specified|unconfirmed/i;
const firstDay=/(?:上岗|入职|到岗)?第(?:一|1)天|首日|入职当天|\b(?:day (?:one|1)|first (?:working )?(?:day|shift))\b/i;
function inventsStart(text:string){
 return text.split(/(?<=[。！？;；])|(?<=[.!?])\s+/u).some(s=>firstDay.test(s)&&
   /要求|必须|要你|须在|就(?:要|得|能|需|独立|直接)|\b(?:must|has to|have to|requires?|required|expected|need to)\b/i.test(s)&&
   !/[?？]|未必|不一定|不等于|没写|没说|是否|不代表|不能推|还得问|并非|如果|未说明|\b(?:whether|not|if|may|might|could|doesn't|wouldn't|unclear)\b/i.test(s));
}
function followupErrors(result:AnalysisResult,raw:string){
 const errors:string[]=[];
 for(const [i,q] of (result.questions||[]).entries()){
  if(!q.zh.trim()||!q.en.trim())errors.push(`questions[${i}]: supply the same question in both languages.`);
 }
 const undisclosed=raw.split(/[。；;\n]/).some(s=>payTerm.test(s)&&deferred.test(s));
 const key=(s:string)=>s.replace(/[\s,]/g,"").replace(/\.(?!\d)/g,"").replace(/^[£$¥￥€]|rmb|cny|usd|gbp|元|人民币|英镑|美元|yuan|dollars?|pounds?/gi,"");
 const quotedAmounts=new Set((raw.match(amount)||[]).map(key));
 const unquoted=(s:string)=>(s.match(amount)||[]).some(value=>!quotedAmounts.has(key(value)));
 const newAmount=(v:{zh:string;en:string})=>unquoted(v.zh)||unquoted(v.en);
 for(const [i,pair] of (result.depth?.questionTests||[]).entries()){
  const {answerA,answerB,difference}=pair;
  const a=answerA.zh.trim(),b=answerB.zh.trim();
  const question=result.questions?.[pair.questionIndex];
  const path=`depth.questionTests[${i}]`;
  if(question){
   if(presumesBenefit(raw,question,pair))
    errors.push(`questions[${pair.questionIndex}]: first ask whether the benefit is available. Allow a yes and a no. Do not assume the employer has already agreed to it.`);
   const issue=extraPolicy(raw,question,pair,perUnit);
   if(issue)errors.push(`${path}.difference: ${issue}`);
  }
  // A possible assignment says nothing about how soon a newcomer works alone.
  // A question or an alternative can explicitly introduce a start date.
  if([difference?.zh,difference?.en].some(t=>t&&inventsStart(t))&&
     ![raw,question?.zh,question?.en,a,b,answerA.en,answerB.en].some(t=>t&&firstDay.test(t)))
    errors.push(`${path}.difference: compare the work itself. Neither the ad nor the replies specify a day-one obligation or a training schedule.`);
  if(question&&payTerm.test([question.zh,question.en,pair.quote].join(" "))){
   if(undisclosed){
    const message="do not supply a pay amount, rate or commission percentage. Ask how it is calculated or paid; keep the alternatives non-numeric.";
    // A question itself cannot be changed with an answer-only patch.
    if(newAmount(question))errors.push(`questions[${pair.questionIndex}]: ${message}`);
    else if([answerA,answerB].some(newAmount)||[difference?.zh,difference?.en].some(s=>s&&payTerm.test(s)&&unquoted(s)))
     errors.push(`${path}: ${message}`);
   }
   // A rate per shift or attendance allowance says nothing about the payday.
   const basis=[a,b,answerA.en,answerB.en].join(" ");
   if(perUnit.test(basis)&&!payday.test(basis+" "+raw)&&
      [difference?.zh,difference?.en].some(s=>s&&s.split(/[，,;；。]|(?<=[.!?])\s+/).some(clause=>payday.test(clause)&&!unsure.test(clause))))
    errors.push(`${path}.difference: distinguish a rate or unit of work from a payment date. Explain how the total varies with attendance or work completed. Do not infer when money arrives.`);
  }
  if(a.length>46&&b.length>46&&(a.slice(-32)===b.slice(-32)||a.slice(0,32)===b.slice(0,32)))
   errors.push(`${path}: remove the repeated wording from both replies. Keep just the different answers, one short sentence each.`);
 }
 return errors;
}

export function currentReadingErrors(result:AnalysisResult,raw:string):string[]{
 const errors:string[]=[];
 if(!Array.isArray(result.competenceWords))errors.push("competenceWords: supply the separate advertised competence-word analysis, including [] if absent.");
 const words=result.competenceWords||[];
 for(const term of extractAdvertisedCompetenceTerms(raw))if(!words.some(w=>w.term.includes(term)))errors.push(`competenceWords: preserve the advertised expression verbatim: ${term}`);
 for(const [i,w]of words.entries()){
  const path=`competenceWords[${i}]`;
  if(!raw.includes(w.term)||!raw.includes(w.quote)||!w.quote.includes(w.term))errors.push(`${path}: term and containing sentence must be exact contiguous JD spans.`);
  if(incidentalUse(w.quote,w.term)||incidentalUse(raw,w.term))errors.push(`${path}: a term in an application procedure, a technical noun or another person's attribute is not a candidate trait. Remove it.`);
  if(w.evidenceQuotes.some(q=>!raw.includes(q)))errors.push(`${path}.evidenceQuotes: every supporting duty/condition must be an exact source span.`);
  if(!w.meaning.zh.trim()||!w.meaning.en.trim())errors.push(`${path}.meaning: explain the local meaning in both languages.`);
  if(!w.evidenceQuotes.length&&(!w.question.zh.trim()||!w.question.en.trim()||!/未(?:写|说|明确)|没(?:写|说)|不清楚/.test(w.meaning.zh)))errors.push(`${path}: without supporting duties, say what the JD leaves unclear and give a bilingual clarification question.`);
 }
 const duties=extractNumberedDuties(raw),items=result.depth?.deliverables||[],coverage=result.depth?.dutyCoverage;
 if(!coverage)errors.push("depth.dutyCoverage: supply the coverage map, including [] when no numbered duties are detected.");
 if(duties.length){
  for(const quote of duties)if(!coverage?.some(c=>c.quote===quote))errors.push("depth.dutyCoverage: every numbered source duty needs its exact full clause and destination indexes.");
  for(const c of coverage||[]){
   if(!duties.includes(c.quote))errors.push("depth.dutyCoverage.quote must equal a supplied sourceDuties clause.");
   if(!c.deliverableIndexes.length||c.deliverableIndexes.some(i=>!Number.isInteger(i)||i<0||i>=items.length))errors.push("depth.dutyCoverage: indexes must refer to existing deliverables.");
  }
  const mapped=new Set(coverage?.flatMap(c=>c.deliverableIndexes)||[]);
  if(items.some((_,i)=>!mapped.has(i)))errors.push("depth.dutyCoverage: every generated deliverable needs a source duty.");
  if(duties.length<=MAX_DUTY_GROUPS){
   if(items.length!==duties.length)errors.push(`depth.deliverables: for ${duties.length} numbered source duties, keep exactly ${duties.length} separate groups in source order; do not merge or split independent numbered clauses.`);
   for(const [index,quote]of duties.entries()){
    const matches=coverage?.filter(c=>c.quote===quote)||[];
    if(matches.length!==1||matches[0].deliverableIndexes.length!==1||matches[0].deliverableIndexes[0]!==index)errors.push("depth.dutyCoverage: a short numbered list requires exactly one ordered mapping per source duty, with no shared, duplicate or split destination.");
    if(items[index]?.quote!==quote)errors.push("depth.deliverables.quote: each short-list group must retain its own full numbered source clause; do not borrow a neighboring duty's scope.");
    if(matches.some(c=>c.mergeReason.zh.trim()||c.mergeReason.en.trim()))errors.push("depth.dutyCoverage.mergeReason: separate short-list duties need empty merge reasons; do not invent a causal or workflow relationship between them.");
   }
  }
  if(duties.length>MAX_DUTY_GROUPS&&duties.length!==items.length&&!coverage?.some(c=>c.mergeReason.zh.trim()&&c.mergeReason.en.trim()))errors.push("depth.dutyCoverage: source/output duty counts differ; provide a bilingual merge/split explanation.");
 }
 errors.push(...followupErrors(result,raw));
 errors.push(...unsupportedProcedureErrors(result,raw),...decisionErrors(result,raw));
 // This narrow direction guard supplements, never replaces, existing evidence checks.
 if(/外呼|呼出|主动(?:拨打|致电)|outbound/i.test(raw)&&!/接听|来电|呼入|inbound|incoming calls?/i.test(raw)){
  for(const item of items)for(const field of [item.task,item.object,item.action])if(field&&/接听(?:电话|来电)|呼入|answer(?:ing)? incoming|inbound calls?/i.test(field.zh+" "+field.en))errors.push("depth.deliverables: the JD specifies outbound calls, not answering inbound calls; preserve direction.");
 }
 return [...new Set(errors)];
}

// A narrow source-action guard, not semantic entailment. In particular, checking
// records and reporting an issue does not establish authority to stop use/work.
// It also inspects scenarios: a fictional scene cannot turn an extra procedure
// into a mandatory company rule. A local conditional proposal remains allowed.
function unsupportedProcedureErrors(result:AnalysisResult,raw:string):string[]{
 const controls=[
  {name:"withholding or returning equipment to use",equipment:true,pattern:/停用|暂停使用|停止使用|禁用|不得使用|不可使用|禁止使用|(?:未|没有|不|勿|暂不).{0,8}(?:放回|归还|投入|恢复).{0,12}(?:可用|使用|运行)|等(?:待)?.{0,20}(?:后|再).{0,8}(?:放回|恢复使用)|\b(?:withhold|remov\w*|tak\w*).{0,30}(?:from use|from service|out of service)|\b(?:stop|suspend|prohibit).{0,15}(?:use|using)|\b(?:must not|do not|don't|may not|cannot)\s+(?:use|operate)\b|\b(?:not|never).{0,25}(?:returned|return|put).{0,25}(?:usable|use|service)|\bwait.{0,45}before.{0,25}(?:return|put)/i},
  {name:"halting work or production",equipment:false,pattern:/停工|停产|叫停|停止(?:作业|生产|流程|操作)|\b(?:halt|shut down|stop).{0,20}(?:production|operations?|work|process)/i},
  {name:"disposing of or returning materials",equipment:false,pattern:/销毁|报废|退货|\b(?:scrap|destroy|dispose of|return to (?:the )?supplier)\b/i}
 ];
 const equipment=/量具|卡尺|设备|仪器|机器|机台|测试台|\b(?:gauges?|calipers?|equipment|instruments?|machines?)\b/i;
 const permission=/(?:如果|若|在).{0,30}(?:约定|规定|流程|规程|授权|负责人).{0,20}(?:允许|许可|授权|同意|确认)|经.{0,20}(?:允许|许可|授权|同意).{0,5}(?:后|时)|\bif\b.{0,60}\b(?:agreed|approved|authorized|established)\b.{0,35}\b(?:procedure|policy|protocol)\b.{0,25}\b(?:allows?|permits?|authorizes?)\b|\bif authorized by\b|\bsubject to\b.{0,30}\b(?:approval|permission)\b/i;
 const qualified=/可(?:以)?考虑|建议(?:先)?(?:确认|询问)|待确认|是否|未(?:说明|写明|明确|要求)|没有(?:说明|要求)|不(?:代表|等于|意味着)|\b(?:whether|could consider|not specified|does not (?:state|specify|imply|require)|doesn't (?:state|specify|imply|require))\b/i;
 const authorityDenial=/无权|没有.{0,12}(?:决定权|审批权|权限|权力)|无.{0,8}(?:决定权|审批权)|未授权|\b(?:not authorized|no authority|lack(?:s)? authority)\b/i;
 // Negating a control action differs from prohibiting ordinary use: in
 // “不得使用量具” the match itself is the hold rule, with no negating prefix.
 const deniesControl=(clause:string,pattern:RegExp)=>{const match=pattern.exec(clause);return !!match&&(authorityDenial.test(clause)||/(?:不得|禁止|不能|不(?:要|应|可)|勿)(?:擅自|自行|独自|自己|直接)?(?:决定)?$|\b(?:must not|cannot|may not|do not|don't)\s+(?:(?:unilaterally|independently)\s+)?$/i.test(clause.slice(0,match.index)));};
 const negativeAdvice=(clause:string,pattern:RegExp)=>{
  if(/公司(?:规定|要求|政策)|按照?公司|\b(?:company (?:policy|requires?|rules?)|must)\b/i.test(clause))return false;
  const matches=[...clause.matchAll(new RegExp(pattern.source,pattern.flags+"g"))];
  return matches.length>0&&matches.every(match=>{
   const before=clause.slice(0,match.index),after=clause.slice(match.index!+match[0].length);
   return /(?:不要|勿|避免|不建议|不宜)(?:自行|擅自|独自|自己)(?:决定)?$/u.test(before)||(/\b(?:do not|don't|avoid)\s+(?:(?:unilaterally|independently)\s+)?$/i.test(before)&&(/\b(?:unilaterally|independently)\s*$/i.test(before)||/^.{0,25}\b(?:yourself|on your own|unilaterally)\b/i.test(after)));
  });
 };
 const recordReference=/(?:核对|查看|检查|登记|整理|汇总).{0,35}?(?:台账|记录|报告)|\b(?:check|review|inspect|record)\b.{0,50}?\b(?:logs?|records?|reports?)\b/i;
 const onlyNamesRecords=(clause:string,pattern:RegExp)=>{const match=recordReference.exec(clause);return !!match&&pattern.test(match[0])&&!pattern.test(clause.slice(0,match.index)+clause.slice(match.index+match[0].length));};
 const clauses=(text:string)=>text.split(/[，,。；;\n]|并(?:且)?|然后|\b(?:and|then)\b/iu);
 const duties=extractNumberedDuties(raw),errors:string[]=[];
 for(const [index,item]of(result.depth?.deliverables||[]).entries()){
  const anchors=(result.depth?.dutyCoverage||[]).filter(c=>c.deliverableIndexes.includes(index)&&duties.includes(c.quote)).map(c=>c.quote);
  const source=anchors.length?anchors.join("\n"):raw;
  const fields={task:item.task,object:item.object,action:item.action,purpose:item.purpose,output:item.output,check:item.check,scenario:item.scenario?.text};
  for(const control of controls){
   if(control.equipment&&!equipment.test(source+Object.values(fields).map(value=>value?value.zh+" "+value.en:"").join(" ")))continue;
   if(clauses(source).some(clause=>control.pattern.test(clause)&&!deniesControl(clause,control.pattern)&&!onlyNamesRecords(clause,control.pattern)))continue;
   const sourceDenial=clauses(source).some(clause=>control.pattern.test(clause)&&deniesControl(clause,control.pattern)&&!onlyNamesRecords(clause,control.pattern));
   for(const [key,value]of Object.entries(fields))if(value)for(const language of ["zh","en"] as const){
    for(const sentence of value[language].split(/[。！？;；\n]|(?<=[.!?])\s+/u)){
     if(source.includes(sentence.trim())||permission.test(sentence))continue;
     if(clauses(sentence).some(clause=>control.pattern.test(clause)&&!qualified.test(clause)&&!onlyNamesRecords(clause,control.pattern)&&!negativeAdvice(clause,control.pattern)&&!(sourceDenial&&deniesControl(clause,control.pattern))))errors.push(`depth.deliverables[${index}].${key}.${language}: the mapped source duty does not state ${control.name}. Do not assert an extra required procedure or authority; retain the stated action, or make the additional method explicitly conditional on the agreed procedure or permission.`);
    }
   }
  }
 }
 return [...new Set(errors)];
}
