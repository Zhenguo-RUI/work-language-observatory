import type {Bi,QuestionTest} from "./observatory-types";

// Share the same standard between the full read and a small second pass.
export const FOLLOW_UP_SCOPE=`先检查问题有没有把待商量的事当成承诺。连有没有都未定，先问有没有，两种回复分别举有和没有的情形。别直接问哪天用、能用几次。已有条件和谁能做决定，两种回复都要保留。
写 difference 前，连着读一遍题目和两个答复。如果还得另问一条规定才能得出结论，就删掉那句。可以说读者要记哪些数、核对哪份东西，或哪件事会占用时间。不要加一道手续、培训天数或首日要求。英文同样遵守。`;

// Supply domain examples only for postings that mention that topic.
export function followUpHints(raw:string){
  return [
    marked.test(raw)&&/批次|产品|物料|箱|货|零件|工单|\b(?:batch|shipment|part|product|package|lot|carton)s?\b/i.test(raw)&&"标记范围只决定要标到哪里。没有其他依据时，不能要求隔离、报废或减少原定批次。",
    /薪资|计薪|工资|课酬|报酬|补贴|薪酬|\b(?:salary|pay|wage|compensation)\b/i.test(raw)&&"计价单位影响拿什么算总额，不能推出哪天收钱或缺勤时怎么扣款。",
    /提成|佣金|\bcommission\b/i.test(raw)&&"签了约还没回款的那笔算不算，和几号确认、几号发钱是不同的问题。"
  ].filter(Boolean).join("\n");
}

const benefits=[
  {zh:"调休|补休",en:"time off in lieu|comp(?:ensatory)? (?:time|leave)|TOIL"},
  {zh:"奖金|年终奖",en:"(?:annual |year[ -]end )?bonus(?:es)?"},
  {zh:"加班费",en:"overtime pay"},
  {zh:"转正",en:"(?:permanent|full[ -]time) (?:job|position|role|offer)|conversion to permanent"},
].map(({zh,en})=>({
  unknown:new RegExp(`(?:能否|有无|是否|能不能|有没有)(?:可以|提供|安排|享受|获得|发放|申请|给|有|能|可|拿到)?(?:${zh})(?!到|至|在|期间|[几多]|的?[时日])|(?:${zh})(?:能否|是否|给不给)(?:提供|享受|发放|获批|有)|\\bwhether\\b[^.,;\\n]{0,32}\\b(?:${en})\\b(?! (?:in |on |before |after |this |next |for |during |by ))`,"i"),
  zh:new RegExp(zh),en:new RegExp(`\\b(?:${en})\\b`,"i")
}));

const conditionalZh=/是否|有无|有没有|能否|能不能|可不可以|(?:如果|假如|要是|若)[^，,。]{0,6}(?:能|可以|有|给|获批|允许|提供)|可以.{0,10}吗|有.{0,8}吗/;
const conditionalEn=/\bwhether\b|\b(?:if|assuming|provided that)\b[^,.]{0,30}\b(?:available|granted|approved|eligible|offered|provided|any|so|given|get|receive)\b/i;
const onlyDate=(a:Bi)=>/^(?:在|安排在)?(?:本|当|这|下|次)(?:个)?(?:周|星期|月|季度|年)(?:内|初|底|末|休|安排)?[。.]?$/.test(a.zh.trim())||
  /^(?:this|next|the following) (?:week|month|quarter|year)[.!]?$/i.test(a.en.trim());

// Negotiating a date for an agreed benefit is different from asking whether
// the benefit is available at all. Do not treat "if I work late" as "if offered".
export function presumesBenefit(raw:string,question:Bi,pair?:QuestionTest){
  return benefits.some(b=>{
    if(!b.unknown.test(raw))return false;
    const zh=b.zh.test(question.zh),en=b.en.test(question.en);
    if(zh&&!conditionalZh.test(question.zh)&&/怎么|如何|什么时间|什么方式|何时|哪天|几天|几次|多久|什么时候|多少|哪一|按什么/.test(question.zh))return true;
    if(en&&!conditionalEn.test(question.en)&&/\b(?:when|how|what (?:day|time|date)|which day)\b/i.test(question.en))return true;
    const asksIfAvailable=(zh&&/能否|有无|是否|有.{0,6}吗|能.{0,6}吗|能不能/.test(question.zh))||
      (en&&/^(?:can|is|does|do|will|would|are)\b/i.test(question.en.trim()));
    return !!(pair&&asksIfAvailable&&onlyDate(pair.answerA)&&onlyDate(pair.answerB));
  });
}

const marked=/标记|标注|贴标|划定|\b(?:mark(?:ed|ing)?|flag(?:ged|ging)?|tag(?:ged|ging)?|label(?:led|ed|ling|ing)?)\b/i;
const disposal=/隔离|封存|报废|销毁|扣留|\b(?:quarantin(?:e|ed|ing)|isolat(?:e|ed|ing)|scrap(?:ped|ping)?|discard(?:ed|ing)?|(?:put|keep)\b.{0,28}\bon hold|(?:hold|holding|hold back)\s+(?:the |a |all )?(?:whole |entire )?(?:lot|batch|stock|goods|shipment|cartons?|items?|products?))\b/i;
const absencePay=/(?:缺勤|请假|缺席).{0,12}(?:扣|结法|结算|工资|计薪|薪资|报酬|发钱|扣款)|(?:\babsence\b|miss(?:ing)? a (?:day|shift)).{0,45}\b(?:deduct\w*|dock\w*|affect\w*|change\w*|cut\w*|redu[cs]\w*)\b/i;
const commission=/提成|佣金|\bcommission\b/i;
const commissionTiming=/(?:何时|什么时候|多久|几号|时间|早晚).{0,10}(?:确认|计入|结算|发放|拿到)(?:提成|佣金)|(?:提成|佣金).{0,10}(?:确认|发放|结算|入账)(?:的?时间|日|早晚)|\bwhen\b.{0,50}\b(?:credited|paid|counted|recognised|recognized|confirmed|receive)\b.{0,30}\bcommission\b|\bwhen\b.{0,25}\bcommission\b.{0,25}\b(?:paid|credited|confirmed|recognised|recognized)\b/i;
const monetaryBasis=/按.{0,16}(?:项目|日数|天数|合同|签约|回款|金额|到[账款]|额)|计价|每单|\b(?:per (?:day|unit|project)|based on|payments? received|contract value|signed amount)\b/i;
const qualified=/[?？]|另问|还得问|另行|确认一下|问清|另.{0,4}确认|能否|是否|可能|未必|未定|没说|没写|没提|未写|不一定|不代表|不能|不等于|无法|未说明|不意味着|无需|不必|不涉及|未要求|没要求|\b(?:neither|nor|might|could|may|whether|unknown|not|ask|check with|unclear|unconfirmed|can't|cannot|doesn['’]t)\b/i;

// A hypothetical reply may name a new condition. Compare only claims that
// appear in neither the source nor that question's hypothetical replies.
export function extraPolicy(raw:string,question:Bi,pair:QuestionTest,perUnit:RegExp){
  const inputs=[raw,question.zh,question.en,pair.answerA.zh,pair.answerA.en,pair.answerB.zh,pair.answerB.en];
  const asserts=(test:RegExp)=>!inputs.some(s=>test.test(s))&&[pair.difference.zh,pair.difference.en].some(s=>
    s.split(/(?<=[。！？;；\n])|(?<=[.!?])\s+/u).some(sentence=>test.test(sentence)&&!qualified.test(sentence)&&
      (!/如果|\bif\b/i.test(sentence)||/(?:必须|一律|就要|就得|须要|\b(?:must|have to|required)\b)/i.test(sentence))));
  if([pair.quote,...inputs.slice(1)].some(s=>marked.test(s))&&asserts(disposal))
    return "Compare what gets marked. Marking does not require you to hold, isolate or discard anything.";
  if(!inputs.slice(1).some(s=>perUnit.test(s)||monetaryBasis.test(s)))return;
  if(inputs.some(s=>/报酬|工资|薪资|计薪|计费|结算|提成|薪酬|\b(?:pay|paid|remuneration|salary|fee|wages?)\b/i.test(s))&&asserts(absencePay))
    return "Compare what counts towards pay. The replies do not specify an absence or deduction policy.";
  if(inputs.some(s=>commission.test(s))&&asserts(commissionTiming))
    return "Compare which transactions count towards commission. Its calculation basis alone does not set a recognition or payment date.";
}
