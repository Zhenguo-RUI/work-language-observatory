import {followUpHints} from "./jd-followup";
/**
 * Source-side hints. Keep the original spelling, punctuation and ownership of
 * each clause. Hints are never a translation and never evidence of a policy.
 */
const dutyHeading=/(?:岗位职责|工作职责|主要职责|职位职责|岗位工作|工作内容|岗位描述|职位描述|主要工作内容|职务职责|职责描述|(?:^|\n)[ \t]*职责|\b(?:job |key |main )?(?:responsibilities|duties)\b)\s*[：:]?/iu;
const nextHeading=/(?:基本任职条件|任职[资格要求条件]{2,4}|岗位(?:资格|要求|条件)|应聘(?:要求|条件|资格)|职位(?:要求|资格)|工作要求|申请(?:方式|要求|条件)|福利待遇|薪酬福利|薪资待遇|薪酬待遇|加分项|优先条件|投递方式|\b(?:qualifications|requirements|benefits|what we offer)\b|(?:^|\n)[ \t]*(?:要求|薪酬|待遇|福利|排班说明)[ \t]*[：:])\s*[：:]?/iu;
const marker=/(?:^|\n|[；;。][ \t]*)(?:[ \t]*)(?:\d{1,3}(?:[、)）]|[.．](?!\d))|[（(]\d{1,3}[）)]|[一二三四五六七八九十]{1,3}、|[①②③④⑤⑥⑦⑧⑨⑩])\s*/gu;
const qualification=/在校|在读|毕业|年(?:以上)?(?:工作|相关|从业)?经验|经历|学历|专业不限|不限专业|应届|大专|本科|硕士|博士|证书|优先|熟练|具备|掌握|加分|会用|会写|需会|须有|能用|能够|不限经验|经验不限|任职|能适应|\b(?:required|mandatory|preferred|essential|experience|proficien\w*|skills?|qualifications?|degree|student|fluent|must have|a plus|nice[- ]to[- ]have)\b/i;
const timeOrPay=/排班|轮班|倒班|出勤|到岗|到场|早班|白班|晚班|夜班|班车|调休|轮休|工作地|兼职|现场(?:实习|办公)|远程办公|工时|薪资|薪酬|月薪|年薪|时薪|底薪|日薪|提成|奖金|餐补|补贴|福利|报酬|课酬|交通自理|实习时长|周[一二三四五六日末天]|工作日|(?:每周|一周|一星期|每星期|实习|合作|每月).{0,12}(?:天|个?月|小时|晚|日|周|元)|(?:每天|每月|每小时|每日|每晚|每年|每班)\s*\d+(?:[.,]\d+)?\s*元|\d+\s*元\s*[/／]\s*[天日月年周时]|(?:\d{1,2}[:：]\d\d)\s*[-–至到]|\b(?:salary|paid|benefits|office days|location|hybrid|in[- ]office|shift|weekend|hours? per|days? (?:each|a|per) week|placement|remote|per hour|on[- ]site)\b/i;
const decision=/未经|不得|不能|不允许|不自行|不负责|不承担|不要求|无需|才(?:可|能|[^\s]{0,3}单)|签字|复核|审批|批准|部署|确认后|可直接|上报|报[给请]?[^，。；]{0,8}(?:经理|主管|负责人)|由.{0,18}(?:决定|提供|确认)|(?:仅|只|自行)(?:限|能|可|开发|决定)|名单|超过|低于|累计|连续|不满|\b(?:only|approval|approve\w*|prior to|must not|do not|may not|will not|without|consecutive\w*|at most|less than|at least|no more than)\b/i;
const authorizedAction=/(?:未经|需经|须经|获得|得到|待|只有|由).{0,20}(?:签字|批准|复核|授权|审核|确认|同意|允许).{0,15}(?:才|方|后|才能|放行|可以|禁止|不得)|\b(?:only after|must obtain|requires? (?:the )?(?:manager.s )?approval|with (?:prior )?approval|pending approval)\b/i;
const activity=/发布|刊发|推送|放行|放款|放货|撰写|更新|审阅|排版|签收|交接|检验|回收|备货|装卸|上架|配货|核对|复核|核算|查验|扫码|发放|发给|给.{0,10}发|交回|填写|编写|维护|拍摄|登记|记录|统计|汇总|清点|盘点|称量|清洗|配料|送餐|标记|上传|回访|拜访|跟进|整理|归档|安排|收集|分析|协助.{1,18}(?:项目|活动|客户|业务)|开展|编制|解答|接听|联系客户|处理|巡检|抽检|测量|提交|制作|操作|授课|陪伴|接待|搬运|培训客户|服务客户|售票|带班|布展|翻译|分拣|配送|\b(?:publish|post|release|receive|inspect|update|review|check|record|deliver|prepare|send|submit|process|contact|help|assist|file|schedule|maintain|support|write|design|collect|call|clean|serve|log|report)\b/i;
// A noun such as "requirements" in "gather customer requirements" is
// still part of a task. Only a section heading ends the list of duties.
function sectionEnd(section:string){
  const headings=new RegExp(nextHeading.source,"giu");
  for(const m of section.matchAll(headings)){
    if(/[:：]$/.test(m[0])||/^\s*$|(?:\n|[。；;]|\.\s+)[ \t]*$/.test(section.slice(0,m.index)))return m.index;
  }
  return -1;
}
const statement=(text:string)=>text.replace(/^[ \t]*(?:[（(]?\d+[.)）．、]|[①②③④⑤⑥⑦⑧⑨⑩]|[一二三四五六七八九十]+、)\s*/u,"").trim();

export function sourceClauses(raw:string){
  return raw.split(/\r?\n|(?<=[。；！？;])|(?<=[.!?])\s+(?=[A-Z])/u)
    .map(s=>s.trim()).filter(Boolean);
}

// Unlabelled numbered lists need positive evidence of work in more than one
// item. A numbered list of credentials on its own is not a list of tasks.
export function numberedDuties(raw:string):string[]{
  const head=dutyHeading.exec(raw);
  let section=head ? raw.slice(head.index+head[0].length) : raw;
  const end=sectionEnd(section);
  if(end>=0)section=section.slice(0,end);
  const marks=Array.from(section.matchAll(marker));
  if(!marks.length||marks.length>30)return [];
  const items:string[]=[];
  for(const [i,m] of marks.entries()){
    let quote=section.slice(m.index!+m[0].length,marks[i+1]?.index??section.length).trim();
    // Only the last item can have an unnumbered block of conditions
    // after it. Keep continuation lines with a task or approval condition.
    if(i===marks.length-1){
      const suffix=/\n[ \t]*(?:有.{0,12}培训|有.{0,12}经验|接受.{0,8}班|岗位写明|薪资|排班|工作地|学历|需要求职者|周末|上班时间|实习时间|福利|工作时间|要求|待遇|任职|资格|Schedule:|Pay:)/gi;
      for(const line of quote.matchAll(suffix)){
        const tail=quote.slice(line.index).trim();
        // “有设备操作培训” describes training offered, not operating a device.
        // Strip only that clause while testing for actions, never from a quote.
        const hasAction=sourceClauses(tail).some(clause=>{
          const s=clause.replace(/^有[^，,。；;！？!?\n]{0,12}培训(?:[，,。；;！？!?]|$)/u,"").trim();
          return activity.test(s)&&!(/^(?:会用|能用|有|具备|熟悉|掌握|熟练|要求具备)/.test(s)&&qualification.test(s));
        });
        if(authorizedAction.test(tail)||hasAction)continue;
        quote=quote.slice(0,line.index).trim();
        break;
      }
    }
    if(!quote||quote.length>1500)return [];
    items.push(quote);
  }
  if(!head&&(items.length<2||!items.every(s=>activity.test(s)&&!/^熟练|^具备|^能(?:够|独立)|^熟悉|^有.+经验/.test(s))))return [];
  return items;
}

// A short label can end inside a technical noun. Keep offsets unchanged so
// another occurrence in the same sentence can still describe the applicant.
const blank = (match:string) => " ".repeat(match.length);
export function maskTechnicalCompounds(text:string) {
  return text
    .replace(/独立(?:站|工作(?:[站室区台间证桌]|空间|席位|账号|电脑|终端)|公司|法人|董事|核算|账户|悬架|实验室)|微服务|服务(?:器|端|网格|发现)/gu,blank)
    .replace(/(?:机器|深度|强化|迁移|监督|对比|联邦|增量|元)学习|学习率(?!先)|主动学习(?=算法|模型)|学习管理系统|数据敏感[性度](?=分析)/gu,blank)
    .replace(/抗压(?:试验|检测|测试|强度|性能|参数|等级|指标|系数|设计|值|性测试|设备)|(?:试件|试块|试样|样品|构件|零件|纸板|纸箱|材料|包装箱?|产品|混凝土|设备)的?抗压/gu,blank)
    .replace(/压力(?:表|计|传感器|变送器|试验|测试)|(?:管道|管路|气缸|阀门|设备)(?:的|工作|内部)?压力|\bstress[ -](?:test(?:s|ing)?|analysis)\b/giu,blank)
    .replace(/自我?驱动式?(?=装置|设备|传感器|机器人|电机|车辆|汽车|控制系统)|协作机器人|团队协作平台|闭环控制(?:系统|器|算法|电路)|主动脉|适应[症证]/gu,blank)
    .replace(/\b(?:machine|deep|reinforcement|transfer|federated|contrastive|(?:un)?supervised|meta)[ -]learning\b|\blearning[ -]rate\b/giu,blank)
    .replace(/\b(?:self[ -]driven?[ -](?:cars?|vehicles?)|micro[ -]?services?|service[ -](?:mesh|discovery)|query[ -]execution|execution[ -]plans?)\b/giu,blank);
}

export function abilityInContext(term:string,left:string,right:string):boolean {
  const l=left.split(/[，；。！？,;：:\n]/u).at(-1)!.slice(-32);
  const r=right.split(/[，；。！？,;：:\n]/u)[0].slice(0,32);
  if(/(?:无需|不必|不考(?:核|查)|无须|不设|不要求|不以|没有|无)[^，；。]{0,9}$/.test(l)||/^(?:不作要求|不计入|不要求|无要求|不考核)/.test(r))return false;
  if(maskTechnicalCompounds(l+term+r).slice(l.length,l.length+term.length)!==term)return false;
  if(/学习/.test(term)&&/在线课程$/.test(l))return false;
  if(/执行/.test(term)&&!/(?:执行力|执行能力|执行意识)/.test(term))return false;
  if(/沟通/.test(term)&&!/能力|技巧|意识|强|顺畅|良好|好|表达/.test(term)&&/面试|面谈|应聘|录取|报到|报酬|薪资|薪酬|招聘方|人事|补贴|补助|入职前|投递|工资|待遇|另行|岗位地点|详情|报名/.test(l+term+r))return false;
  if(/协调/.test(term)&&/^(?:会|员|人|小组|记录|单号|组长|部门|组会)/.test(r))return false;
  if(/耐心/.test(term)&&/^等(?:待|候)/.test(r)&&(/(?:请|投递|面试|等待|应聘|审核|回执|报名|简历|通知)/.test(l+r)||!l))return false;
  if(/数据敏感/.test(term)&&/^(?:分级|信息|字段|级别|标签|分类|权限|数据|内容)/.test(r))return false;
  if(/主动性|积极主动|耐心|责任心|自驱|自我驱动/.test(term)&&/(?:用户|学生|学员|孩子|客户|参与者|访谈对象|受试者|受访人|消费者)(?:的)?$/.test(l))return false;
  // A recruiter or teacher may be assessing somebody else's skills.
  if(/(?:评估|考察|观察|测评|培养|分析|记录|跟踪)(?:学生|学员|孩子|用户|客户|顾客|候选人|应聘者)的?(?:(?:学习|沟通|团队协作|独立思考|自驱力?|责任心|耐心|主动性)(?:能力)?[、和及与])*$/u.test(l))return false;
  return true;
}

const ability=/抗压(?:能力)?(?:强|良好)?|自驱(?:力|意识)?(?:强)?|自我驱动(?:能力)?|(?:良好的?|较强的?|优秀的?)?(?:沟通(?:协调)?|协调|学习|逻辑思维|执行力?|团队协作|时间管理|独立思考|独立工作)(?:能力|意识|技巧|意愿)?(?:强|良好|好|顺畅)?|责任心(?:强)?|耐心|细心|主动性|积极主动|数据敏感(?:性|度)?|独立负责/gu;
export function advertisedAbilities(raw:string){
  const result=new Set<string>();
  for(const m of raw.matchAll(ability)){
    const i=m.index!;
    if(abilityInContext(m[0],raw.slice(Math.max(0,i-42),i),raw.slice(i+m[0].length,i+m[0].length+42)))result.add(m[0]);
  }
  return [...result].slice(0,30);
}
// A term may be valid in one occurrence and incidental in another.
export function incidentalUse(quote:string,term:string){
  if(!term||!quote.includes(term))return false;
  const matches=Array.from(quote.matchAll(ability)).filter(m=>m[0].includes(term)||term.includes(m[0]));
  // The draft also checks short labels outside the advertised-ability list
  // (e.g. 协作). An explicit specialist label such as 独立站 keeps its gloss.
  if(!matches.length)return maskTechnicalCompounds(term)===term&&!maskTechnicalCompounds(quote).includes(term);
  return matches.every(m=>!abilityInContext(m[0],quote.slice(0,m.index),quote.slice(m.index!+m[0].length)));
}

const explicitlyDeferred=/(?:工作(?:职责|内容|任务|安排)?|日常分工|具体(?:分工|工作|事务|职责|任务|项目|安排)|岗位职责|负责的.{1,15}|项目职责|任务内容|职责范围|所做工作|岗位内容).{0,38}(?:另议|面谈|另行(?:安排|商定|沟通|通知)|面议|面试|待定|到岗后|未定|详谈)|(?:面谈|面议|面试|另行).{0,15}(?:工作内容|具体工作|日常分工|职责)|\b(?:duties|tasks|responsibilities).{0,27}(?:to be (?:agreed|confirmed|discussed)|at (?:the )?interview|tbd|not specified)/i;
const specificTask=/发布|刊发|推送|放行|排版|签收|核对|复核|查验|发放|登记|清点|交回|编写|制作|接待|服务顾客|照看|布展|计时|分发|回访|发号牌|整理|巡检|\b(?:check|assist|register|record|handle|clean|serve|organise|hand out)\b/i;
// The title may be auto-filled from line one. Keep eligibility or
// attendance statements even when they happen to end with a job noun.
export function plainRoleTitle(s:string){
  return s.length<52&&!/[，,。；;：:\d]|每周|每天|到岗|出勤|在读|学历|要求|经验|薪资|每月|限招|只招|只收|接受|至少|薪酬|必须|must|only|required|salary|each week/i.test(s)
    &&/(?:生|师|员|岗|经理|顾问|专员|兼职|助理|助教|实习|intern|assistant|associate|clerk|coordinator)$/i.test(s);
}
export function onlyConditions(raw:string){
  if(raw.length>2400||numberedDuties(raw).length)return false;
  const pieces=sourceClauses(raw);
  const deferred=pieces.some(s=>explicitlyDeferred.test(s));
  let hasCondition=false;
  for(const [i,part] of pieces.entries()){
    const s=statement(part);
    if(!s)continue;
    // Skip a standalone job title, never a one-line description of a task.
    if(!i&&pieces.length>1&&plainRoleTitle(s))continue;
    if(authorizedAction.test(s))return false;
    if(explicitlyDeferred.test(s)&&!specificTask.test(s)){hasCondition=true;continue;}
    if(/^(?:不限|无需|无须|欢迎|只接受|仅接受|接受|有.{0,16}(?:经验|经历)|需要在校|专业不限|希望你|对.{1,12}有兴趣|资格|学历)/.test(s)&&!specificTask.test(s)){hasCondition=true;continue;}
    if(activity.test(s)||/负责.{1,24}|协助|管理|看护|打扫|修理|销售|培训|为.{1,20}提供|运送|对接|独立完成|前台值班|招募|拍照|讲解|录入|配送|打包|收银|发货|收货/.test(s))return false;
    if(timeOrPay.test(s)||qualification.test(s)||/面谈|面议|面试|有兴趣|报名|自理|另议|在线|地点|欢迎|任职|招募|双休|工作日/.test(s)){hasCondition=true;continue;}
    // Unknown content can be a terse but real task. Avoid erasing it.
    if(!deferred||s.length>15)return false;
  }
  return hasCondition;
}

// A line in a responsibilities list can document use of a tool without
// requiring prior experience. Only flag unambiguous, separately headed
// sections; many short ads mix qualifications with unnumbered tasks.
export function taskOnlyQuote(raw:string,quote:string){
  const start=raw.search(dutyHeading);
  if(start<0||!quote.trim())return false;
  const end=sectionEnd(raw.slice(start));
  if(end<0)return false;
  const tasks=raw.slice(start,start+end);
  const elsewhere=raw.slice(0,start)+"\n"+raw.slice(start+end);
  if(!tasks.includes(quote)||elsewhere.includes(quote))return false;
  const lines=sourceClauses(tasks).filter(s=>s.includes(quote));
  if(lines.length!==1)return false;
  const line=lines[0];
  return !qualification.test(line)&&!/(?:应聘者|候选人|求职者|入职前|须有|需有|须会|需会|得会|需用过|须用过|用过|精通|善于|经验|要求|掌握|熟悉|优先|擅长|学历|证照|持有|能力|会用|能独立|愿意|接受|\b(?:applicants?|candidates?|ability|knowledge|proficiency|background|must (?:have|know|be able|be proficient)|need to (?:have|know)|prior|familiar|welcome|desired|necessary|helpful|qualification)\b)/i.test(line);
}

// Keep translation hints in the same place as the source conditions that
// activate them. Only fixed text may go into the instruction channel.
export function scopeHints(raw:string){
  // A statement about obtaining consent later does not establish prior consent.
  const interviewConsent=/\b(?:agreed|consented) to (?:participat\w*|be(?:ing)? interviewed|(?:an |the )?interview)|(?:已经|已|事先|此前)?同意(?:受访|参与研究|参加访谈|接受访谈)/gi;
  const participation=[...raw.matchAll(interviewConsent)].some(m=>
    !/(?:未|不等于|尚未|是否|如果|假如|若|待确认|未必|不代表|不意味着|不能推断|不$|\b(?:if|not|whether|never|unless|haven't|hasn't))[^,，。;；.\n]{0,28}$/i.test(raw.slice(Math.max(0,m.index-48),m.index)));
  const contactOnly=!participation&&/(?:agreed|consented) to (?:be(?:ing)? contacted|contact\b)|opted in to (?:further )?contact|同意(?:被|接受)(?:后续)?联系/i.test(raw);
  const certificates=/毕业证(?:书)?[ \t]*(?:及|和|与|、|以及|或)[ \t]*(?:本科)?学位证/.test(raw);
  const packaging=/(?:包装(?:袋)?(?:有)?破损|damaged packaging|packaging (?:is )?damaged)/i.test(raw)
    &&!/(?:原料|食材|商品|货物|产品)(?:本身)?(?:损坏|破损)|(?:破损|损坏)的?(?:原料|食材|商品|货物|产品)|damaged (?:ingredients?|goods|products?)\b/i.test(raw.replace(/包装(?:袋)?(?:有)?破损/g,""));
  return {contactOnly,certificates,packaging};
}

export function scopeInstructions(raw:string){
  const {contactOnly,certificates,packaging}=scopeHints(raw);
  return [
    followUpHints(raw),
    /到期|\bexpir\w*/i.test(raw)&&/续费|续约|续签|\brenew\w*/i.test(raw)&&"到期的是合同、服务或订阅。联系客户确认续费时，别把到期日写成已约定的续费日。英文也要区分 the subscription expires 和 the customer has agreed to renew。示例沿用原文时间。",
    contactOnly&&"同意被联系只涉及联系这一步。中英两栏都别写成已同意受访、参会或参加研究。保留两次决定的区别。",
    certificates&&"毕业证用 graduation certificate，学位证用 degree certificate。保留原文对两份材料的要求和连接词。",
    packaging&&"包装破损指外包装有问题。保留受损的对象，比如 goods with damaged packaging，不要写成货品本身损坏。"
  ].filter(Boolean).join("\n");
}

export type SourceSections={eligibility:string[];schedule:string[];rules:string[];duties:string[]};
// Return whole source spans, without piecing together figures from different clauses.
// A refund, voucher or sales target alone never becomes a wage.
export function sourceSections(raw:string):SourceSections{
  const out:SourceSections={eligibility:[],schedule:[],rules:[],duties:numberedDuties(raw)};
  const numbered=out.duties.length>0;
  const add=(key:keyof SourceSections,s:string)=>{if(!out[key].includes(s))out[key].push(s);};
  for(const s of sourceClauses(raw)){
    if(!s||/^(?:工作内容|任职要求|工作要求|岗位职责|任职资格|要求|薪资|福利|待遇|Responsibilities|Requirements)\s*[：:]?$/i.test(s))continue;
    if(timeOrPay.test(s))add("schedule",s);
    if(qualification.test(s))add("eligibility",s);
    if(decision.test(s))add("rules",s);
    if(!numbered&&activity.test(s)&&!/^(?:任职要求|具备|熟悉|熟练|有.{0,18}(?:经验|经历))/.test(s))add("duties",s);
  }
  return out;
}
