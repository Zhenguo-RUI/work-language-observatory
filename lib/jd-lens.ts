import type {AnalysisResult} from "./observatory-types";

// These are conservative admission checks on cited text, not a classifier of
// occupations. A coursework example or a possible reading is not evidence
// that two departments, a policy or an emotional demand exist at this job.
const interpersonal=/客户|顾客|旅客|患者|病人|家属|家长|学生|居民|访客|乘客|消费者|用户|来电|来访|客人|老人|儿童|孩子|投诉人|受访者|观众|员工|同事|\b(?:customer|caller|client|visitor|parent|student|patient|child|children|passenger|guest|resident|famil(?:y|ies)|colleague|user|employee)s?\b/i;
const expression=/安抚|安慰|疏导|微笑|劝解|平复|冷静|镇静|缓和|慰问|共情|管理.{0,4}情绪|控制.{0,4}情绪|保持.{0,6}(?:耐心|平和|热情)|耐心(?:地)?(?:倾听|接待|解释|回应|处理投诉|解答|疏导)|reassur|de[- ]?escalat|sooth|\bcalm|compos(?:ure|ed)|empath|patiently (?:listen|respond|explain)|(?:remain|stay|be) patient|manag\w* .{0,12}emotions|smil(?:e|ing)/i;
const decision=/决定|决策|审批|批准|核准|授权|签发|认定|签字|签批|拍板|定夺|否决|决定权|裁定|最终.{0,5}(?:审|确认|判断)|(?:须|需要|必须|不得|未经|交由|交给).{0,14}(?:确认|同意|审核)|\b(?:approv(?:e\w*|al)|authori[sz]\w*|determin\w*|decid\w*|sign[ -]?off|final (?:say|review|decision)|veto\w*)\b/i;
const allocation=/交(?:给|由)|由.{1,24}(?:决定|确认|审批|负责|签|发布|定夺)|经.{1,20}(?:同意|审核|批准)|提出.{0,10}建议|可(?:以)?自行|无权|没有.{0,4}权限|主管|经理|负责人|专员|老师|工程师|医师|医生|护士|研究员|编辑|审核人|法务|财务|\b(?:researcher|lead|supervisor|specialist|manager|physician|doctor|nurse|analyst|engineer|director|editor|legal|authorities|committee|agency|finance|board|head)s?\b/i;
const categorise=/过期|破损|准入|门槛|分类|分级|分流|分诊|分组|分成|分为|划分|打分|评分|评定|评级|判定|判为|标为|标注|归类|区分|分档|打标签|优先级|符合.{0,6}(?:标准|条件)|等级|资格|合格|达标|[一二三四五六七八九十百千\d]+(?:元|天|个|次|件)?以内|低于|高于|超过|不满|不少于|连续.{1,6}次|累计.{1,6}次|\b(?:expired|damaged|qualif\w*|eligib\w*|criteri\w*|classif\w*|categori\w*|thresholds?|rubrics?|triage|tag(?:ging)?|label(?:led|ed|ling|ing)?|rate|rank|scor\w*|pass or fail|up to|at least|under|below|above|exceed\w*)\b/i;
const disposition=/隔离|待处理区|分派|转给|转交|交给|交由|(?:转|交).{0,4}(?:组|专员|主管|部门|工程师|研究员|经理|负责人)|通过|驳回|确认|批准|处理|退回|复核|审核|升级|拒绝|入选|淘汰|赔付|补偿|受理|排除|放行|工单|跟进|回复|退费|退款|发放|处置|封禁|录用|面试名单|\b(?:isolate|quarantine|send|sent|assign|rout|refer|forward|allow|approv|reject|review|admit|admissi|escalat|release|respond|refund|exclude|shortlist|pay|compensat|accept|return|ticket|reimburse|pass|fail)\w*\b/i;
const artefact=/文档|表格|清单|手册|规范|指南|标准|说明书|规则|模板|指标|量表|细则|图纸|图谱|编码表|报表|看板|评分表|模型|台账|\b(?:documents?|lists?|checklists?|rubrics?|standards?|scorecards?|drawings?|forms?|templates?|guides?|guidelines?|maps?|metrics?|spreadsheets?|dashboards?|manuals?|protocols?|reports?)\b/i;
const shared=/共用|共享|共同使用|同一(?:套|张|份|个|本|项)|各自|两(?:个)?(?:组|部门|团队)|\b(?:shar(?:e[ds]?|ing)|same|both teams|jointly|across teams)\b/i;
const separateUse=/分别(?:用|据|拿|依|按|负责|用于)|各自(?:用于|使用|用|据|负责)|(?:据此|用它|用来|用于|拿它|依此).{1,60}(?:据此|用它|用来|用于|拿它|依此)|\b(?:uses? .{0,50} (?:while|and|whereas) .{1,35} (?:to |for |use)|respectively|each .{0,30} (?:uses|for))\b/i;
const groups=/运营|算法|研发|销售|研究员|产品(?:部|团队|经理|组|人员)|标注员|财务|法务|采购|工程师|客服|设计师|审核员|团队|部门|老师|主管|\b(?:engineer|annotator|designer|teacher|operations|sales|researcher|reviewer|product|finance|support|procurement|department|team|developer|analyst)s?\b/gi;

export function hasLensEvidence(concept:unknown,quotes:readonly string[]){
 const lines=quotes.map(q=>q.normalize("NFKC").replace(/\s+/g," ").trim()).filter(Boolean);
 const text=lines.join(" ");
 switch(concept){
  case "emotional_labor":
   return lines.some(line=>expression.test(line)&&interpersonal.test(line));
  case "jurisdiction":
   return lines.some(line=>decision.test(line)&&allocation.test(line));
  case "classification":
   return categorise.test(text)&&disposition.test(text);
  case "boundary_objects":
   return artefact.test(text)&&shared.test(text)&&separateUse.test(text)&&
    (new Set(text.toLowerCase().match(groups)).size>=2||/两(?:个)?(?:组|部门|团队)|\bboth teams\b/i.test(text));
  default:return false;
 }
}

// Some long lists and repaired replies use the older, nested wire format.
// Do not leave an orphan citation, summary or export fragment after omission.
// Missing/forged anchors still go through the normal source-span checks.
export function pruneUnsupportedLens(result:AnalysisResult,raw:string){
 const d=result.depth;
 if(!d?.sociologyConceptId||!d.sociologyQuotes.length||!d.sociologyQuotes.every(q=>q&&raw.includes(q)))return;
 if(hasLensEvidence(d.sociologyConceptId,d.sociologyQuotes))return;
 result.sociology={zh:"",en:""};
 d.sociologySummary={zh:"",en:""};
 d.sociologyConceptId=null;
 d.sociologyQuotes=[];
 delete d.sociologyOpenPointAt;
}
