import type {Analysis, Bi, CompetenceWord, DutyBreakdown, ReadingPreparation, TermReading} from "./observatory-types";
import {lensSections} from "./reading-sections";
import {renewalCopy} from "./renewal-copy";
import {practiceMaterials,practiceScenario,windowFollowUp} from "./reading-practice";

// Read-only presentation of model readings. Never patch saved results, quoted
// material, source translations, audit records, or the inputs to a second pass.
// Limit each clarification to the field whose own evidence supports it.

const quoted=(x:Bi)=>/[“”‘「」『』"«»]|(?:^|\s)'[^'\n]+'/.test(x.zh+" "+x.en);

const offers = [
  {name:/调休|补休/, en:/\b(?:time off in lieu|comp(?:ensatory)? (?:time|leave)|TOIL)\b/i, ask:"Is time off in lieu available?"},
  {name:/年终奖|奖金/, en:/\bbonus(?:es)?\b/i, ask:"Is a bonus offered?"},
  {name:/加班费/, en:/\bovertime pay\b/i, ask:"Is overtime paid?"},
].map(o=>({...o, undecided:new RegExp(
  `(?:能否|有无|是否|有没有|能不能)(?:提供|可以|安排|享受|发放|申请|有|给|可|能|获得)?(${o.name.source})(?=尚未|面议|面谈|待定|另议|另谈|待商量|不确定|[，。；;!?？！]|$)`
)}));

function offerQuestion(quote:string, q:Bi):Bi{
  // "If I work on Sunday" does not settle whether time off is offered.
  // If the date alone is negotiable, keep the question as written.
  for(const offer of offers){
    const match=offer.undecided.exec(quote);
    if(!match||quoted(q))continue;
    const zh=offer.name.test(q.zh)&&/哪天|多久|怎么|如何|什么时候|几天|几次|多少|计[算发]|按[日月年天时次]|还是/.test(q.zh)
      && !/(?:能否|是否|有无|有没有|能不能)|(?:如果|若|要是)[^，。]{0,8}(?:获批|可以|提供|给|有|能)|(?:可以|有|能).{0,8}吗/.test(q.zh);
    const en=offer.en.test(q.en)&&/\b(?:when|how|which|what|or|counted|calculated)\b/i.test(q.en)
      && !/\bwhether\b|\b(?:if|assuming|provided that)\b[^,.]{0,32}\b(?:so|available|granted|offered|provided|given|get|receive|approved)\b/i.test(q.en);
    if(!zh&&!en)continue;
    const question=match[1]==="年终奖"?"Is a year-end bonus offered?":offer.ask;
    return {
      zh:zh?`有${match[1]}吗？如果有，${q.zh}`:q.zh,
      en:en?`${question} If so, ${q.en.replace(/^(?:When|How|What|Which|Is|Are|Do|Does|Will|Can)\b/,w=>w.toLowerCase())}`:q.en
    };
  }
  return q;
}

// A bare quality may be explained elsewhere. In a list of actual requirements
// retain only the quality if that is the complete, independently cited clause.
// Never split a multi-part requirement or translate an unknown label by guesswork.
const qualities=new Map([
  ["自驱力","Self-motivation"],["主动性","Initiative"],["责任心","A sense of responsibility"],
  ["沟通能力","Communication skills"],["学习能力","Ability to learn"],["团队协作","Teamwork"],
]);
function statedSkill(item:ReadingPreparation["competencies"][number],raw:string,words:CompetenceWord[]|undefined){
  if((item.level!=="required"&&item.level!=="preferred")||!item.quote||!raw.includes(item.quote)||quoted(item.skill))return item;
  const term=words?.find(w=>w.term&&raw.includes(w.quote)&&w.quote.includes(w.term)&&item.quote.includes(w.term))?.term;
  const en=term&&qualities.get(term);
  if(!term||!en||!item.skill.zh.startsWith(term)||!/^[:：，,]/.test(item.skill.zh.slice(term.length))||raw.includes(item.skill.zh))return item;
  const expansion=item.skill.zh.slice(term.length+1).trim();
  if(!expansion||raw.includes(expansion)||/(?:至少|至多|或|同时|以及|另需|还须|必须|还[要需]|[；、\d]|[一二三四五六七八九十]+[笔次个项天日小时周月年])/.test(expansion)
    ||/\d|\b(?:or|at least|at most|minimum|maximum)\b/i.test(item.skill.en))return item;
  const clause=item.quote.trim().replace(/[。；，,;]$/,"");
  if(!raw.split(/[。；，,;\n]/).some(s=>s.trim()===clause))return item;
  const phrase=clause.replace(/^(?:需要?|要求|希望你|须|必须)?(?:具备|具有|有)?/,"").replace(/(?:者)?优先$/,"");
  if(phrase!==term||item.level==="required"&&/优先|希望/.test(clause))return item;
  return {...item,skill:{zh:term,en}};
}

// Following up does not impose a stopping rule. If both versions add one,
// turn the unsupported part into a question. Explicit contact policies win.
function followUp(word:CompetenceWord,raw:string):CompetenceWord{
  if(!word.quote||!raw.includes(word.quote)||quoted(word.meaning))return word;
  const question=offerQuestion(word.quote,word.question);
  const evidence=[word.quote,...word.evidenceQuotes].filter(s=>s&&raw.includes(s));
  const basic={...word,question};
  if(!evidence.some(s=>/(?:跟进|联系|回访)(?:未|没|尚未)(?:有)?(?:回复|回应|答复)的?客户/.test(s))
    ||/直到|直至|为止|至(?:有|得到|收到|对方)|停止|暂停|不再|免打扰|拒绝|退订|勿扰|上限|最多|不得|无需|禁止|次|轮|\b(?:until|till|stop|limit|opt[ -]?out)\b/i.test(raw))return basic;
  const zh=word.meaning.zh.replace(/([，,]|并|再)(?:持续|反复|继续)(?:联系|跟进)(?:直到|直至)(?:有|客户|对方)(?:回复|答复)(?=[。.]?$)/,"$1跟进未回复的客户");
  const en=word.meaning.en.replace(/\band (?:keeping up contact|continuing to (?:contact|follow up with) them|following up) until they (?:reply|respond)(?=\.?$)/i,"and following up with customers who have not replied");
  if(zh===word.meaning.zh||en===word.meaning.en)return basic;
  const ask=question.zh.trim()||question.en.trim()?question:{
    zh:"客户一直没回复，什么时候停止跟进？",
    en:"When should I stop following up if a customer doesn’t reply?"
  };
  return {...basic,meaning:{zh,en},question:ask};
}

// Decide what counts as the same ordered series before counting a run.
// A different error in that series breaks it. Filtering, exemptions and
// cumulative counts are different policies, so leave those texts intact.
function singleSeries(quote:string,raw:string){
  return /同(?:一个|一|种|一种)(?:报错|错误|故障)连续(?:出现|发生)?[两二三四五六七八九十\d]+次/.test(quote)
    && !/累计|累积|不(?:要求|必|用|计|限|按|再|连续)|无须|无需|忽略|例外|排除|除外|筛选|过滤|跳过|跨版本|合并|穿插|夹杂|夹入|间隔|中断|重置|重新计数|清零|保留次数|次数保留|允许|无视|不影响|不打断|不算|另计|计数范围|(?:分别|单独)(?:统计|计数|计算)|\b(?:except|ignore|reset|cumulative|filter)\b/i.test(raw);
}
function sequenceNote(value:Bi,field:"task"|"term"):Bi{
  if(quoted(value))return value;
  const zh=value.zh.replace(/[；;](?:夹入|中间夹入)(?:其他|别的)(?:报错|错误|故障)时?如何计数原文(?:未写|没写|未说明)(?:，不自行补规则)?。?$/,
    field==="task"?"。同一组里要是出现了另一种报错，下次再见到原来的报错，就从一次算起。":"。在同一组记录里，中间出现另一种报错就会打断连续计数。");
  const en=value.en.replace(/; the (?:text|ad|posting) does not say how to count when another (?:error|fault) (?:interrupts the sequence|appears in between)(?:, so no extra rule is assumed)?\.?$/i,
    field==="task"?". If a different error intervenes in that group, start at one the next time the original error appears.":". A different error in the same group breaks the run.");
  return zh!==value.zh&&en!==value.en?{zh,en}:value;
}

function termView(term:TermReading,raw:string){
  if(!term.quote||!raw.includes(term.quote))return term;
  let alternative=term.alternative;
  // A question about which units are sampled remains useful. A passing
  // inspection within the same series explicitly breaks a consecutive run.
  if(!quoted(alternative)&&/连续[两二三四五六七八九十\d]+(?:次|箱|件|批|个|笔)(?:检查|检验|检测)?不合格/.test(term.quote)
    && !/累计|累积|无须连续|无需连续|不要求连续|不连续|不计入|忽略|例外|除外|不按|不以|取消|不再/.test(raw)
    && /(?:没说|未说|没写|未说明|未写).{0,20}(?:中间|之间|夹).{0,12}(?<!不)合格.{0,12}(?:断|连续)/.test(alternative.zh)
    && !/抽查|抽检|跳过|未检|漏检|复检|批次不同/.test(alternative.zh)){
    alternative={zh:"按检查顺序看，中间有一次合格，前后的不合格记录就不算连续。",en:"A passing check between two failures breaks the sequence of failed checks."};
  }
  let question=offerQuestion(term.quote,term.question);
  if(singleSeries(term.quote,raw)){
    const note=sequenceNote(alternative,"term");
    if(note!==alternative&&!quoted(question)&&/(?:夹|插).{0,6}(?:别的|其他)(?:报错|错误).{0,12}连续计数.{0,10}重新开始/.test(question.zh)
      && /\banother error\b.*\bconsecutive count restart\b/i.test(question.en)&&/日志/.test(raw)){
      question={zh:"看连续报错时，哪些日志要放在一起按时间排？",en:"Which log entries belong in the same sequence when checking for consecutive errors?"};
    }
    alternative=note;
  }
  return {...term,alternative,question};
}

const days=["一","二","三","四","五","六","日"];
const names=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
function scheduleView(raw:string,conditions:Bi[]){
  // Only condense an explicit, unqualified weekday range with one matching
  // time interval. Never infer a day off. Keep every separate shift or exception.
  const dayRange=/(?:^|[。；\n])\s*工作日\s*(\d{1,2}:\d\d\s*[-–—至到]\s*\d{1,2}:\d\d)\s*[,，]\s*周([一二三四五])(?:至|到|[-–—])周([一二三四五])(?=[。；;\n]|$)/u.exec(raw);
  if(!dayRange||/另排|轮值|轮休|值班|调班|节假日|另行|例外|轮班/.test(raw))return conditions;
  const [,time,a,b]=dayRange,from=days.indexOf(a),to=days.indexOf(b);
  if(from>=to||/(?:周|星期)[一二三四五六日天末]/.test(raw.replace(dayRange[0],"")))return conditions;
  return conditions.map(c=>{
    const extra=c.zh.match(/[，,]周([一二三四五六日])(?:是否)?(?:需要)?(?:出勤|上班|到岗)(?:尚|还)?(?:未定|没写|待定|未明确|不清楚)(?=[，,。；;]|$)/);
    if(!extra||days.indexOf(extra[1])>=from&&days.indexOf(extra[1])<=to)return c;
    const day=names[days.indexOf(extra[1])];
    const ungrounded=new RegExp(`, (?:leaving )?${day} (?:attendance|work|hours) (?:is )?(?:unresolved|unclear|not specified|uncertain)(?=[;,.]|$)`,"i");
    if(!ungrounded.test(c.en)||!c.en.includes(names[from])||!c.en.includes(names[to]))return c;
    const zh=c.zh.replace(extra[0],""),en=c.en.replace(ungrounded,"");
    // Condense only a repeated day and time. Preserve any other detail,
    // even if it was in the same sentence as the unsupported extra day.
    const remainder=zh.replaceAll(time,"").replace(/工作日|周[一二三四五]|原文|时间|时段|写|又|限定|说明|可确认|上班|出勤|是|为|的|到|至|[“”「」；;，,。.\s]/g,"");
    if(remainder||!zh.includes(time)||!zh.includes("周"+a)||!zh.includes("周"+b)||!en.includes(time))return {zh,en};
    const leftover=en.replaceAll(time,"").replaceAll(names[from],"").replaceAll(names[to],"")
      .replace(/\b(?:the|advert|ad|says|and|also|workdays|weekdays|from|to|through|confirmed|slot|is|hours|are)\b|[“”"';,.\s]/gi,"");
    if(leftover)return {zh,en};
    return {zh:`周${a}至周${b} ${time}。`,en:`${names[from]} to ${names[to]}, ${time}.`};
  });
}

function renewalWording(en:string,subject:string){
  if(/["“”‘’]/.test(en))return en;
  // Customers stay on the list. Their contracts or subscriptions expire.
  return en.replace(/\bexpiring (customers|clients)\b/gi,(_,who)=>`${who} whose ${subject}s are expiring`)
    .replace(/\b([Aa]) (customer|client)( on the list)? is (exactly )?(\d+) (days?|weeks?|months?) from expiry\b/g,
      (_,article,who,list,exact,n,unit)=>`${article} ${who}${list||""} has a ${subject} that expires in ${exact||""}${n} ${unit}`);
}

function markScope(s:Bi):Bi{
  if(quoted(s)||/(?:不[得能可用必]?|无需|禁止|别|并非|不能只)(?:再|只|仅|自行|另外|单独|擅自|手动){0,3}(?:标|把)|\b(?:not|no|never|avoid|without|don't)\b.{0,16}\b(?:mark|label|tag)/i.test(s.zh+s.en))return s;
  return {
    zh:s.zh.replace(/(标记|标出|标注|把|将)(?:所有)?受影响的?(?:箱子?|产品|包装|零件|件)(?=标|做标记|贴标|并|，|。|$)/g,"$1受影响的批次")
      .replace(/标记是否(?:盖住|覆盖)受影响的?(?:箱子?|产品|包装|零件)(?=，|、|。|$)/g,"受影响的批次是否都已标记"),
    en:s.en.replace(/\b(mark|tag|label|marking|tagging|labelling|the mark covers) the affected (?:boxes|cartons|packages|units|parts|items)\b/gi,"$1 the affected batch")
  };
}

function viewTask(t:DutyBreakdown,raw:string,byBatch:boolean):DutyBreakdown{
  if(!t.quote||!raw.includes(t.quote))return t;
  let {task,output,check}=t;
  let scenario=practiceScenario(t,raw);
  const action=t.action&&singleSeries(t.quote,raw)?sequenceNote(t.action,"task"):t.action;
  if(/到期|expir/i.test(t.quote)&&/续[费签约]|renew/i.test(raw)&&/客户|\b(?:customer|client)/i.test(t.quote)){
    // An employment contract in the benefits section tells us nothing
    // about the object that is being renewed by a customer.
    const context=t.quote+" "+(t.object?.zh||"")+" "+(t.object?.en||"");
    const contract=/(?:合同|合约)(?:即将)?到期|到期(?:的)?(?:合同|合约)|\bcontracts?\b/i.test(context)
      && /(?<!劳动)(?<!雇佣)(?<!用工)(?:合同|合约)|\bcontracts?\b/i.test(raw)
      && !/劳动合同|雇佣合同|用工合同|会员卡|资格|employment contract|membership/i.test(context);
    const subscription=/订阅|\bsubscription/i.test(t.quote);
    if(contract!==subscription){
      const subject=contract?"contract":"subscription";
      task={...task,en:renewalWording(task.en,subject)};
      if(scenario)scenario={...scenario,text:{...scenario.text,en:renewalWording(scenario.text.en,subject)}};
    }
  }
  // Redacting two fields does not, on its own, establish anonymity.
  if(!quoted(output)&&!/(?:不要|不得|不必|无需|禁止|不可|严禁|不应).{0,6}(?:删除|删去|去除|移除)|\b(?:not|never|without|don't|cannot|avoid)\b.{0,20}\bremov/i.test(t.quote)
    && /(?:删除|删去|去除|移除)姓名(?:和|与|及)联系方式|remove names and contact (?:details|information)/i.test(t.quote)
    && !/匿名|所有.{0,4}个人信息|anonym|all (?:personal|identifying)/i.test(raw)){
    output={
      zh:output.zh.replace(/无(?:任何)?可识别信息的(笔记|记录|文档)/g,"已删去姓名和联系方式的$1"),
      en:output.en.replace(/with no (?:personally )?identif(?:ying|iable) information/gi,"with names and contact details removed")
    };
  }
  if(byBatch&&batchRule.test(t.quote))check=markScope(check);
  return {...t,task,output,check,...(action?{action}:{}),...(scenario?{scenario}:{})};
}
const batchRule=/(?:标记|标注|标明|标出)(?:所?有)?受影响的?批次|\b(?:mark|label|tag) (?:the )?affected batch\b/i;
const negatedBatch=/(?:不[得能可用必]?|没有?|无需|无须|禁止|严禁|别|取消)(?:再|只|仅|自行|另外|单独|擅自|手动){0,3}(?:标记|标注|标明|标出)[^，。；\n]{0,8}批次|\b(?:not|never|avoid|without|don't|cannot)\b.{0,20}\b(?:mark|tag|label)/i;
// A batch and its contents can both need labels. Check both word orders,
// including an item followed by the instruction to label it.
const itemObject=/(?:每箱|单箱|逐箱|每件|受影响的?(?:箱子?|件|产品|零件|包装))/;
const itemMark=/(?:标记|标注|标出|贴标|贴上标签|打标|打上标记)/;
const itemRule=new RegExp("逐(?:箱|件)|"+itemMark.source+"[^，。；\\n]{0,6}"+itemObject.source+
  "|"+itemObject.source+"(?:上|也|还|都|应|需|须|要|另行|单独|分别|逐一|做|作|进行){0,5}"+itemMark.source);
const englishItem=/\b(?:(?:each|every)(?: affected)?|(?:the )?affected) (?:box(?:es)?|cartons?|items?|units?|parts?|packages?)\b/;
const englishItemRule=new RegExp("\\b(?:mark|label|tag) "+englishItem.source+
  "|"+englishItem.source+" (?:must |should |also |individually |be |are |is )*(?:marked|labelled|labeled|tagged)\\b","i");

function practiceView(p:{question:Bi;approach:Bi},raw:string,byBatch:boolean){
  let {approach}=p;
  if(byBatch&&/不合格|巡检|检查|defect|inspect|fail/i.test(p.question.zh+" "+p.question.en))approach=markScope(approach);
  // When two claims go for review, don't accidentally assign the missing
  // document to the complete one in the trailing phrase of an answer.
  if(!quoted(approach)&&/凭证齐全/.test(raw)&&/缺|少/.test(raw)&&/补偿|理赔/.test(raw)
    && /(?:缺|少).{0,5}凭证.{0,20}另.{0,20}凭证齐全/.test(p.question.zh)
    && /(?:missing|lacks?).{0,45}(?:other|second).{0,42}complete doc/i.test(p.question.en)){
    approach={
      zh:approach.zh.replace(/[，,](?:并|同时)?(?:把|将)(?:所缺|缺少?|缺失)的?(?:凭证|材料|文件)(?:写清|列出|注明|写明|标清)(?:楚|白|来)?。$/,"。我会在缺件的那笔上写清少了哪份凭证。"),
      en:approach.en.replace(/ with (?:the )?missing (?:document|item|evidence|documentation) (?:stated|noted|specified|identified|listed)\.$/i,". I would list the missing document on the incomplete claim only.")
    };
  }
  return {...p,approach};
}

// A single paraphrase can merge two independent restrictions under the last
// trigger. Let readers see which action each restriction actually belongs to.
function restrictions(tasks:DutyBreakdown[],raw:string,authority:Bi){
  if(quoted(authority))return [];
  const rows=tasks.filter(t=>t.quote&&raw.includes(t.quote)&&/不自行|不得(?:自行|擅自)|禁止(?:自行|擅自)|不可擅自/.test(t.quote));
  const clauses=authority.zh.split(/[，]?[\uFF1B;。]/).filter(Boolean);
  if(rows.length<2||clauses.length!==rows.length)return [];
  // Check for actual transfer of a restriction. Multiple distinct decisions
  // alone are not evidence of a mix-up. Do not replace an unrelated decision.
  const actions=rows.map(t=>t.quote.match(/(?:不自行|不得(?:自行|擅自)|禁止(?:自行|擅自)|不可擅自)([^，。；、或和及]{2,8})/)?.[1]);
  if(actions.some(x=>!x)||new Set(actions).size!==rows.length)return [];
  // An authorization can be present alongside the restrictions. In that
  // case the quotes alone cannot replace the complete account in either language.
  if(/可以|可(?:直接|先|自行|独立|单独)|有权|获准|允许|授权|许可|\b(?:may|can|permitted|authori[sz]ed|allowed|right to)\b/i.test(authority.zh+" "+authority.en))return [];
  const merged=clauses.some(s=>{
    const list=s.match(/不(?:能|可|得)?(?:自行|擅自)([^，,。；;！!？?\n]+)/)?.[1];
    if(!list||/时|若|则|不(?:得|能|可|自行)|禁止|才可/.test(list))return false;
    const verbs=list.split(/、|或(?:者)?|和|及/).map(x=>x.trim());
    return actions.every(verb=>verb&&verbs.includes(verb));
  });
  const clean=(s:string)=>s.replace(/[的已\s]/g,"");
  return merged&&clauses.every((s,i)=>{
    const trigger=s.match(/^([^，,；。\n]+)时/)?.[1];
    return trigger&&clean(trigger).length>=2&&clean(rows[i].quote).includes(clean(trigger));
  })?rows:[];
}

function clarifyTiming(text:string,summary:string){
  // Keep the surrounding sentences. A later condition on who can approve
  // a claim need not negate an earlier statement about timing.
  return text.split(/(?<=[。！？!?\n])|(?<=\.)(?=\s)/u).map(part=>{
    const sentence=part.trim();
    if(/[?？“”‘「」『』"«»]|(?:^|\s)'[^'\n]+'/.test(sentence))return part;
    // Touch only a direct timing assertion in the first clause. Preserve
    // independent limits, qualifications and evidence after a semicolon.
    const [claim,...rest]=sentence.split(/[;；]/);
    if(!/当场有结果|\bimmediate results?\b/i.test(claim)
      ||!/决定(?:谁|哪些|哪一)|\bdetermines? (?:who|which)\b/i.test(claim))return part;
    if(/不(?!同)|未|并非|没有|没说|没写|无从|无依据|难以|能否|是否|误读|错误|误解|假如|如果|可能|\b(?:no|not|never|cannot|without|whether|unclear|unknown|unlikely|uncertain|incorrect|mistake|wrong|if|might|could)\b|n['’]t\b/i.test(claim))return part;
    const tail=rest.join(sentence.includes("；")?"；":";").trim();
    const kept=tail?(sentence.includes("；")?"":" ")+tail.replace(/^[a-z]/,v=>v.toUpperCase()):"";
    return part.replace(sentence,()=>summary+kept);
  }).join("");
}

export function readingView(stored:Analysis,lang:"zh"|"en"){
  const {raw_text:raw,result:r}=stored,d=r.depth;
  const lens=lensSections(stored,lang);
  if(stored.engine!=="model"||stored.status!=="draft"||stored.revision!==1||r.analysisVersion!=="work-language-v13"||!d)return {analysis:stored,lens,rules:[]};
  const byBatch=batchRule.test(raw)&&!itemRule.test(raw)&&!englishItemRule.test(raw)&&!negatedBatch.test(raw);
  const tasks=d.deliverables.map(t=>viewTask(t,raw,byBatch));
  const terms=r.terms.map(t=>termView(t,raw));
  const competenceWords=r.competenceWords?.map(w=>followUp(w,raw));
  const preparation=d.preparation?{...d.preparation,
    competencies:d.preparation.competencies.map(item=>statedSkill(item,raw,competenceWords)),
    materials:practiceMaterials(d.preparation,tasks,raw),
    practice:d.preparation.practice.map(p=>practiceView(p,raw,byBatch))
  }:d.preparation;
  const questionTests=d.questionTests?.map(test=>windowFollowUp(test,raw));
  const result={...r,conditions:scheduleView(raw,r.conditions),terms,...(competenceWords?{competenceWords}:{}),depth:{...d,deliverables:tasks,...(questionTests?{questionTests}:{}),...(preparation?{preparation}:{})}};
  // "May confirm directly" specifies who decides, not how fast a case closes.
  // Prefer the existing scope summary over a claim of immediate resolution.
  const summary=d.sociologySummary;
  if(d.sociologyConceptId==="classification"&&lens.limit&&summary?.zh&&summary.en
    && d.sociologyQuotes.some(q=>raw.includes(q)&&/可直接确认|may confirm directly/i.test(q))
    && !/当场|当即|即刻|立刻|即时|马上|immediate|on the spot/i.test(raw+summary.zh+summary.en)
    && /自行确认/.test(summary.zh)){
    lens.reading=clarifyTiming(lens.reading,summary[lang]);
  }
  return {analysis:{...stored,result:renewalCopy(result,raw)},lens,rules:restrictions(tasks,raw,d.workMap.authority)};
}
