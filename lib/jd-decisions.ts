import type {AnalysisResult} from "./observatory-types";
import {pairedActionConflict} from "./paired-actions";
import {countConflicts} from "./jd-count-constraints";
import {onlyConditions,scopeHints,taskOnlyQuote} from "./jd-source";

type Check = {message:string; conflicts:(s:string,path:string)=>boolean};
const normalize = (s:string)=>s.normalize("NFKC").replace(/(?<=\d),(?=\d{3}\b)/g,"").replace(/[’‘]/gu,"'").replace(/[\s\u00a0]+/g," ").trim();
const denial=/(?:拒绝|谢绝|切勿|严禁|禁止|免于|避免|无权|无|不属于|不(?:会|得|宜|要|可(?:以)?|允许|必|应(?:该)?|能|是|再|用|可直接)?|未(?:经|获|有)|不能擅自|无须|无需|没(?:有)?|无须|(?<![a-z])(?:not|never|cannot|can't|don't|doesn't|shouldn't|wouldn't|without|no|avoid|refuse(?:d|s)?|decline(?:d|s)?|prohibit(?:ed|s)?|forbid(?:s|den)?|lack(?:s)? authority))\s*(?:(?:先|擅自|直接|自行|亲自|自己|随意|获准|由我|由你|允许|负责|有权|私自|单独|提前|亲手)|(?:be|to|myself|directly|personally|independently|allowed|authorized|supposed|on my own|permitted|by myself)\s+){0,4}$/i;
function affirmative(text:string,pattern:RegExp) {
  // Do not erase a positive instruction in a later clause because an earlier
  // clause contains a negation. An explicitly quoted prohibition is preserved.
  const re=new RegExp(pattern.source,pattern.flags.replace("g","")+"g");
  for(const match of text.matchAll(re)){
    const left=text.slice(0,match.index).split(/[，,;；。:]/).at(-1)!;
    if(!denial.test(left)&&!/(?:不能|不可|不得|不应|无权|不要|未授权|不属于|不满足|不符合|并非|禁止|并不|不代表|不意味着|未经授权不|does(?:n't| not) (?:say|mean|imply)|\b(?:not|never|cannot|can't|don't|doesn't|avoid|prohibited from|may not)\b)[^,，。;；]{0,26}$/i.test(left))return true;
  }
  return false;
}
const counted=/(?:连续|连着|接连)(?:发生|出现|发现)?\s*(?:\d+|[两一二三四五六七八九十]+)\s*(?:次|箱|件|日|天|批|笔|个|回|单)|\b(?:consecutive|in a row|successive)\b/i;
const accumulated=/(?:累计|累积)(?:发生|出现|达到|满)?\s*(?:\d+|[两一二三四五六七八九十]+)\s*(?:次|箱|件|日|天|批|笔|个|回|单)|(?:班内|周期内).{0,8}(?:满|合计)|\b(?:cumulativ\w*|in total|per shift in total)\b/i;
// An observation ("these two were not consecutive") is different from
// changing the rule ("the two do not need to be consecutive").
const noSequence=/(?:不需要?|不要求|不必|不用|无须|无需|未必|可以不|即使不)(?:求|是|要|互相|彼此|非得|一定|必须|严格|一定要|完全){0,3}(?:连续|相邻|连着|紧挨|接连|挨着)|(?:允许|可(?:以)?)(?:被打断|不连续|隔开|穿插|间隔)|\b(?:non[- ]?(?:adjacent|consecutive)|(?:without (?:requiring|needing)|no (?:need|requirement)|need not|needn't|(?:don't|doesn't|do not|does not) (?:have|need) to|(?:are|is) not required to|even if (?:they are |the \w+ are )?not)\b[^.,;]{0,25}\b(?:adjacen\w*|consecutive|in (?:a )?row|successive)|(?:adjacency|consecutive\w*|a sequence) (?:isn't|is not|not) required)\b/i;
const sequenceRequired=/(?:只有|必须|须|需|一定要|要看|要求|得|仅|限)(?:是|看|出现)?(?:相邻|连续|连着|接连)|连续.{1,6}才|\bonly (?:\w+ ){0,3}consecutive\b|\b(?:must|need to|have to|required to) (?:be |occur )?(?:consecutive\w*|in (?:a )?row)\b/i;
const reset=/(?:被|若|一旦)?(?:打断|中断|不连续).{0,16}(?:重[新头]|归零|从头|清零|不建|不能|不算|不触发)|(?:中间|中途).{1,15}(?:清零|重[新头]|归零|不算|不建)|\b(?:reset|restart)\w* (?:the )?(?:counter|sequence|count)\b/i;
const negatedCounter=/(?:不能|不应|不要|不准|不得|不能把|不要把|不以|不看|不[按算]|并非|不是|不必|无需|未(?:曾|明确)|无须|避免|而非|不可|区别于|排除|错在|错误|误以为|无需|原文没有|not |neither |doesn't |don't |never |cannot |can't |avoid |instead of |rather than |mistake|incorrect|wrong|no need)[^,，;。:]{0,17}$/i;
function unopposed(s:string,re:RegExp){
  const match=re.exec(s);
  return !!match&&!negatedCounter.test(s.slice(0,match.index))&&!/^(?:也)?(?:不(?:够|算|行|符合|计|足|触发|建)|还不|只是演示|是错|不能|并不|不足)|^.{0,12}\b(?:isn't|aren't|not enough|does not|do not|would not|is wrong)\b/i.test(s.slice(match.index+match[0].length));
}

type Limit={amount:number;inclusive:boolean;discount:boolean};
function priceLimit(raw:string):Limit | undefined{
  if(!/退款|退换货|补偿|折扣|优惠|减免|赔偿|报销|refund|discount|compensat|reimburs/i.test(raw))return;
  const units=/(?:不超过|至多|最多|小于等于|<=|≤|低于|小于|不到|不满|(?<![<])<|under |below |up to |less than |at most |no more than )\s*(?:RMB|CNY|¥)?\s*(\d+(?:\.\d+)?)\s*(?:元|块|yuan|RMB|CNY)?|(\d+(?:\.\d+)?)\s*(?:元|块)(?:以?内|以下|及以下)/gi;
  const options=[...raw.matchAll(units)].filter(m=>{
    const segment=raw.slice(0,m.index).split(/[。；;\n]/u).at(-1)!+raw.slice(m.index).split(/[。；;\n]/u)[0];
    return /(?:元|块|RMB|CNY|yuan|¥)/i.test(m[0])&&/(?:可(?:以)?(?:直接|自行)|自决|按.{0,8}(?:表|规则)|\b(?:directly|yourself|on your own|approve)\b)/i.test(segment);
  });
  if(options.length!==1)return;
  const [m]=options;
  return {amount:Number(m[1]||m[2]),inclusive:! /^(?:低于|小于(?!等于)|不到|不满|<(?![=])|under |below |less than )/i.test(m[0]),discount:/单笔优惠|折扣额|discount amount/i.test(raw)};
}
// Adjacent examples can describe opposite decisions. Keep a condition and
// its action together, and never attach the next case's damaged packaging,
// missing receipt or manager referral to the first price.
function amountConflict(text:string,limit:Limit) {
  if(!/(?:元|块|¥|yuan|rmb|cny)/i.test(text)||/[?？]$/.test(text))return false;
  const decisions=/交.{0,5}(?:主管|经理)|(?:直接|自行|独立)(?:确认|处理|批准|通过|赔付|退款)|\b(?:confirm|approve|process|refer|escalate)(?:s|red|ed|d)?\b/i;
  const cases:string[]=[];
  let current="";
  for(const part of text.split(/[,，]\s*|\s+(?=(?:whereas|but|while|otherwise)\s)/i)) {
    if(current&&decisions.test(current)&&/^(?:剩下|其[余他]|否则|另|前者|后者|(?:凡是|而|若|但|如果)?(?:凭证|包装|材料|缺|[¥\d]|金额|超过|不超过|低于))|\b(?:otherwise|but|whereas|while|other cases|if the packaging)\b/i.test(part)){
      cases.push(current);current="";
    }
    current+=(current?",":"")+part;
  }
  return [...cases,current].some(s=>oneAmountConflict(s,limit));
}
function oneAmountConflict(s:string,limit:Limit) {
  const {amount,inclusive,discount}=limit;
  const threshold=String(amount).replace(".","\\.");
  const currency=String.raw`(?:(?:[¥￥]|rmb|cny)\s*\d+(?:\.\d+)?|\d+(?:\.\d+)?\s*(?:元|块|yuan|cny|rmb))`;
  const money=[...s.matchAll(new RegExp(currency,"ig"))];
  if(!money.length)return false;
  if(discount&&/(?:按|看|指|以|依据|上限是|限制的是)(?:单笔)?(?:合同总价|订单总额|合同总额|续费总价)|(?:order|contract) total (?:sets|determines|is the basis)/i.test(s)&&!/不[按看是]|并非|不是|not\b/i.test(s))return true;
  const strict=new RegExp(String.raw`(?:低于|小于(?!等于)|不到|不满|(?<![<])<(?![=])|\bunder |\bless than |\bbelow )\s*(?:[¥￥]|rmb|cny)?\s*${threshold}(?![\d.])`,"i");
  const inclusiveText=new RegExp(String.raw`(?:不超过|至多|最多|小于等于|<=|≤|up to |at most |no more than )\s*(?:[¥￥]|rmb|cny)?\s*${threshold}(?![\d.])|(?<![\d.])${threshold}\s*(?:(?:元|块)(?:内|以内|及以下)|(?:元|yuan|rmb|cny).{0,5}(?:含|or less|inclusive))`,"i");
  const permission=/(?:可(?:以)?|有权|允许|能|就|也|即可|能由我)(?:按.{0,10}(?:表|规定))?(?:本人|独立|自己|自行|直接|当场|自主|当即|我来|由我){1,3}(?:确认|批|处理|退款|作主|办理|赔付|补偿|通过|决定)|\b(?:can|may|could|allowed to|authorized to) (?:be )?(?:(?:directly|independently|personally) )?(?:confirm|process|approve|grant|authorize|issue|handle)\w*(?: (?:it|this|the refund))? (?:directly|myself|on (?:my|your) own|without (?:referral|approval)|independently|themselves|yourself)\b/i;
  const referral=/(?:必须|应当|须|得|应该|要|应|只能)(?:先|转|提交|交|转交|报|给|由|送|请){1,4}(?:给|到)?(?:值班|商务|部门)?(?:主管|经理|负责人)|\b(?:must|has to|needs? to) (?:still )?(?:be (?:sent|referred|escalated) to|go to) (?:the |a )?(?:duty )?(?:manager|supervisor)\b/i;
  const exception=/凭证不全|缺(?:少|了)?(?:凭证|材料|证明)|不齐(?:全)?|破损|损坏|破了|不完好|不完整|incomplete|without (?:complete )?(?:evidence|proof)|missing (?:evidence|documents)|damaged|not intact/i;
  const qualified=/凭证齐|材料齐|包装完好|(?:intact|undamaged) packaging|packaging (?:is )?intact|complete (?:evidence|proof)/i;
  const personal=/(?:我|本人|你)(?:会|可|可以|能)?(?:先|就|也)?(?:直接|自行|独立)(?:确认(?!金额|小票|是否)|办理退款|处理退款|批准|通过|赔付)|\b(?:i|we|you) (?:may|can|could|would|will) (?:directly )?(?:approve|confirm|process|grant|issue) (?:the |this |that |a |an )?(?:(?:cny |rmb |¥)?\d+(?:\.\d+)?(?: yuan)? )?(?:claim|application|case|refund|discount|compensation|request|payment|it) (?:directly|myself|on (?:my|your) own|without (?:referral|approval)|independently|yourself)\b/i;
  const direct=affirmative(s,permission)||affirmative(s,personal);
  if(direct&&exception.test(s)&&!/[?？]|不得直接|不能直接|不可直接/.test(s))return true;
  // Two amounts can be a legitimate contrast. Do not assign the action
  // from the second half of a worked example to the first amount.
  if(money.length!==1||/[?？]$/.test(s))return false;
  const n=Number(money[0][0].match(/\d+(?:\.\d+)?/)![0]);
  // "Above N, I can approve it myself" grants extra authority. Referring
  // above-limit requests to a manager is perfectly consistent with the JD.
  if(/(?<!不)(?:超过|超出|多[于出]|大于|高于|[>≥]|(?<!no )more than|above|exceed\w*|over)\s*(?:(?:¥|rmb|cny)\s*)?$/i.test(s.slice(0,money[0].index))&&!inclusiveText.test(s))return direct&&n>=amount;
  if(n===amount){
    if(!inclusive&&inclusiveText.test(s)&&direct)return true;
    if(strict.test(s))return false; // a strict subset of an inclusive allowance can still be correct
    if(inclusive&&qualified.test(s)&&!exception.test(s)&&affirmative(s,referral))return true;
  }
  return direct&&(n>amount||(!inclusive&&n===amount));
}


// Approving a discount and promising it to a customer are distinct acts.
// Require an explicit order in a single source clause. An approval rule on
// its own does not establish a blanket prohibition on customer commitments.
function commitmentCheck(original:string):Check["conflicts"]|undefined {
  const gate=original.split(/[。；;\n]|(?<=\.)\s+/u).map(normalize).find(clause=>
    /(?:未[^,。]{0,12}(?:批准|同意|审批|授权|获批)|(?:批准|获批|审批|同意)前)[前以之, ]{0,4}(?:不能|不得|不可|禁止|不许).{0,12}(?:承诺|许诺)|(?:批准|获批|审批|同意)(?:通过)?(?:之|以)?后[, ]*才(?:可|能|允许).{0,12}(?:承诺|许诺)/u.test(clause)||
    /\b(?:do not|must not|never|cannot|can't|no)\b.{0,25}\b(?:promis\w*|commitments?)\b.{0,48}\b(?:before|without|until)\b.{0,36}\b(?:approv\w*|sign[- ]off)\b/i.test(clause)||
    /\b(?:approval|sign[- ]off|must approve)\b.{0,30}\bbefore\b.{0,28}\b(?:promis\w*|commitments?|committing)\b|\b(?:promis\w*|commitments?)\b.{0,36}\bonly after\b.{0,34}\bapprov\w*/i.test(clause));
  if(!gate)return;
  const above=/(?<!不)(?:超过|高于|大于|>|(?<!no )\b(?:more than|above|over|exceeding))\s*(?:¥|rmb|cny)?\s*(\d+(?:\.\d+)?)/i;
  const cutoff=above.exec(gate)?.[1];
  const money=/(?:¥|rmb|cny)\s*\d+(?:\.\d+)?|\d+(?:\.\d+)?\s*(?:元|块|yuan|rmb|cny)/gi;
  const pending=/(?:未|没有|没|不必|不经|无须|无需|不用|不需要|不等)[^,。]{0,12}(?:批准|审批|同意|授权|获批).{0,20}$|(?:批准|获批|审批|同意)(?:之|以)?前.{0,20}$|\b(?:before|without|prior to)\b.{0,40}\b(?:approv\w*|sign[- ]off|consent)\b.{0,24}$/i;
  const laterZh=/^.{0,16}(?:再|之后|随后|然后|事后|后(?=补批|报批|审批)).{0,14}(?:批准|审批|同意|报批|补批)|^.{0,14}(?:审批|批准).{0,8}(?:后补|再补)|^.{0,12}[, ](?:拿到|获得|取得).{0,10}批准后/u;
  const laterEn=/^.{0,44}\b(?:before|without|prior to|then)\b.{0,40}\b(?:approv\w*|sign[- ]off|consent)\b|^.{0,42}\bfirst\b.{0,40}\b(?:approv\w*|sign[- ]off)\b.{0,28}\blater\b/i;
  const declined=/拒绝|禁止|不(?:会|可|能|得|要|应|允许|向|作|做)|不$|避免|是否|能否|(?:顾客|客户|对方)(?:要求|希望|想让|请|让)|\b(?:not|no|never|cannot|can't|won't|wouldn't|don't|avoid|refus\w*|declin\w*|whether|asks? (?:me|you|us) to)\b/i;
  const approved=/(?:批准|获批|同意|审批通过)(?:之|以)?后.{0,18}$|\b(?:after|once)\b.{0,42}\b(?:approv\w*|sign[- ]off)\b.{0,24}$/i;
  return s=>{
    if(/[?？]$/.test(s))return false;
    for(const m of s.matchAll(/承诺|许诺|答应客户|\b(?:promis(?:e[sd]?|ing)|commit(?:s|ted|ting)? to|commitments?)\b/gi)){
      const left=s.slice(0,m.index).split(/但|而是|\bbut\b/i).at(-1)!;
      const right=s.slice(m.index!+m[0].length).split(/但|而是|\bbut\b/i)[0];
      // A refusal or an approval already obtained is not a reversal.
      const waived=/\bno approval is (?:needed|required) before\s*$/i.test(left);
      if((!waived&&declined.test(left))||approved.test(left))continue;
      if(/^(?:.{0,18}(?:是错误|是不对|不可取|不允许|不合规)|.{0,38}\b(?:(?:is|would be) wrong|is prohibited|is not allowed|must not|cannot)\b)/i.test(right))continue;
      const bypass=waived||pending.test(left)||laterZh.test(right)||laterEn.test(right);
      if(!cutoff){if(bypass)return true;continue;}
      // Only an explicit "over N" gate exempts discounts up to and including N.
      // Use the local amount, not a later case on the other side of a comma.
      const object=right.split(/[,，]/u)[0];
      const amount=[...left.matchAll(money)].at(-1)??[...object.matchAll(money)][0];
      const over=above.test(left+" "+object);
      if(!over&&(/(?:限额|额度|上限)(?:内|以下)|低于(?:限额|上限)|(?:within|below|under) (?:the )?(?:limit|threshold)/i.test(left+object)||
        amount&&Number(amount[0].match(/\d+(?:\.\d+)?/)![0])<=Number(cutoff)))continue;
      if(bypass)return true;
      // "Promise directly after approval" still observes the gate.
      const direct=/(?:直接|当场|自行)(?:向客户)?$|\bdirectly\s*$/i.test(left)||/\b(?:directly|on your own|on my own)\b/i.test(object);
      if((over||amount)&&direct&&!/批|同意|授权|许可|允许|审批|点头|\b(?:approv\w*|sign[- ]off|consent|permission)\b/i.test(s))return true;
    }
    return false;
  };
}

// Derive gates only from an explicit statement in this JD. These are narrow
// contradiction checks, not a claim that matching words prove entailment.
function checksFor(raw:string,original:string){
 const checks:Check[]=[];
 function add(message:string,conflicts:Check["conflicts"]){checks.push({message,conflicts});}
 function forbid(trigger:RegExp,pattern:RegExp,message:string){
   if(trigger.test(raw))add(message,s=>affirmative(s,pattern));
 }
 // An interview or training example may explicitly add a later step.
 // Check what the analysis says the employer has already supplied or agreed to.
 const {contactOnly,certificates,packaging}=scopeHints(raw);
 const describesJob=(path:string)=>!/questions\[|\.questionTests\[|\.practice\[|\.materials\[|\.scenario\.|\.example\./.test(path);
 add("keep jointly required actions together. Do not turn AND into OR. Separate the conditions and retain who must be told",(s,path)=>
   describesJob(path)&&pairedActionConflict(original,s));
 // Reporting an access mismatch does not specify who may edit the list.
 // Limit this check to categorical bans, never first-person precautions.
 if(/(?:权限名单|访问权限|访问列表)[^。；;\n]{0,24}(?:不一致|不符|差异|错误)[^。；;\n]{0,18}(?:上报|报告|汇报)/.test(original)&&
    !/(?:修改|更改|变更|调整|改动|编辑|改写|增删|改|维护|只读|不可写|仅限)[^。；;，,\n]{0,12}(?:权限|名单|访问列表)|(?:权限名单|访问权限|访问列表)[^。；;，,\n]{0,14}(?:维护|变更|改|只读|由[^。；;，,\n]{1,8}管理|锁定)|只负责上报|仅可上报|只能上报/.test(original))
   add("the posting requires reporting the mismatch but does not say who can edit the access list. Do not claim a ban on editing it",(s,path)=>
    describesJob(path)&&!/[?？]|(?:若|如果|假如|没写|未说明|未写|没有说|是否|不能推出|不能推断|不表示|并非|不代表|不意味)|\b(?:whether|if|unless|does not|doesn't|cannot infer)\b/i.test(s)&&
    /(?:岗位|职位|职责|公司规定|公司明确|公司|单位|你|员工|助理|原文|广告|JD)(?:明确|规定|要求|中|里|写明|中规定|自己){0,2}(?:不允许|不能|禁止|无权|不得)(?:擅自|直接|自行|私自|随意)?(?:改动|修改|更改|变更|调整|改|编辑)(?:访问|账号|权限|这份|该|这张){0,2}(?:名单|权限|列表)|\b(?:this (?:role|position|job)|the (?:role|position|assistant|job)|you) (?:cannot|can't|must not|are not allowed to|is not allowed to|(?:has|have) no authority to) (?:directly |independently |personally )?(?:change|alter|revise|edit|modify|update) (?:the |this |an )?(?:access )?(?:list|permissions?|rights)\b/i.test(s));
 if(contactOnly)add("preserve consent to be contacted only. Do not assume agreement to participate or be interviewed",(s,path)=>
   describesJob(path)&&s.split(/[,，;；]/u).some(clause=>
    !/(?:如果|若|假如|再确认|是否|等到|须先|除非|尚未|未必|不等于|不意味|不代表|不说明|不能推|并非|还没|\b(?:if|once|whether|unless|hasn't|haven't|doesn't mean|does not mean)\b)/i.test(clause)&&
    affirmative(clause,/(?:已经|已|事先|预先|此前)同意(?:受访|接受访谈|参与研究|参加访谈)|\b(?:agreed|consented) to (?:be(?:ing)? interviewed|participate|(?:an |the )?interview)\b/i)));
 if(certificates)add("translate 毕业证 as graduation certificate and 学位证 as degree certificate",s=>
   /\bdegree certificate\s+(?:and|or)\s+(?:(?:a |the )?(?:bachelor's )?)?degree certificate\b/i.test(s));
 if(packaging)add("the packaging is damaged. Keep packaging distinct from its contents in both languages",(s,path)=>
   describesJob(path)&&affirmative(s.replace(/包装(?:袋)?(?:有)?(?:破损|损坏)/gu,"包装异常"),/(?:破损|损坏)的?(?:原料|食材|商品|货物|产品)(?!的?(?:内|外)?包装)|(?:原料|食材|商品|货物|产品)(?:已|本身|过期或)?(?:损坏|破损)|\b(?:damaged (?:ingredients?|goods|products?)(?! (?:outer )?(?:packaging|packages?|wrappers?|containers?)\b)|(?:ingredients?|goods|products?) (?:is |are )?(?:expired or )?damaged)\b/i));
 if(counted.test(raw)&&!accumulated.test(raw))add("keep consecutive occurrences; an interruption cannot count toward that same run",s=>
  unopposed(s,noSequence)||unopposed(s,accumulated)&&!reset.test(s)&&!/不够|不能|不足|不算|不建|不触发|does not qualify|would not qualify/i.test(s));
 if(accumulated.test(raw)&&!counted.test(raw))add("count all occurrences within the stated period; no extra consecutive requirement",s=>unopposed(s,sequenceRequired)||(unopposed(s,reset)&&!/(?:换班|交班|下个班|新班|班次结束|跨班|next shift|shift (?:starts?|changes?|ends?)|new shift)/i.test(s)));
 forbid(/(?:部署|生产环境|发布).{0,12}(?:只能|仅)(?:由|限).{1,14}(?:部署|发布|操作)|only .{0,28}(?:engineer|administrator).{0,20}(?:deploy|release)/i,/(?:实习生|助理|我|你)(?:可|会|负责|要|应当|需要|须|必须)(?:以|独立|直接|自行|亲自){0,2}(?:上线|部署到?生产|发布到?生产)|\b(?:intern|assistant|I|you) (?:can|may|should|will|must|would) (?:personally |directly |independently )?(?:deploy|release) (?:it |changes? )?(?:in|to) production\b/i,"keep production deployment with its explicitly authorized role");
 forbid(/(?:不承担|不负责|无需|不要求).{0,6}陌生客户.{0,5}(?:开发|外呼)|no cold calling/i,/(?:需|须|得|要|负责|应当|承担)(?:要|还需|主动)?(?:陌生客户外呼|拓展陌生客户|打陌生电话|开发陌生客户)|\b(?:must|expected to|responsible for|need to) cold[ -]call/i,"the posting explicitly excludes cold outreach");
 // Reporting an issue and obtaining authorization are distinct. Only flag
 // explicit reversals when the source itself prescribes the order.
 forbid(/(?:确认|批准|同意)后才(?:能|可|允许)(?:复机|重新开机|重启设备)|restart.{0,20}only after.{0,24}(?:approval|confirmation)/i,
   /先(?:复机|重新开机|重启设备).{0,8}(?:再|随后|然后).{0,14}(?:确认|批准|同意)|\brestart(?:ing)?(?: the (?:machine|equipment|line))? (?:before |without |first,? then ).{0,30}(?:confirm|approv|permiss)/i,
   "keep confirmation before the restart");
 forbid(/(?:must approve|approval of).{0,36}(?:guide|script|protocol).{0,32}before.{0,25}(?:us|interview)|(?:提纲|问卷|脚本).{0,16}(?:批准|审批|同意)后才(?:可|能)使用/i,
   /先(?:向.{1,6})?(?:用|使用|拿).{0,12}(?:提纲|问卷|脚本).{0,9}(?:再|随后).{0,12}(?:批准|审批|报批|补批)|\buse (?:the |a )?(?:new |revised |updated )?(?:guide|script|protocol).{0,16}(?:before|without).{0,20}approv/i,
   "keep approval before the revised material is used");
 const limit=priceLimit(raw);
 if(limit)add(`the direct-action limit is ${limit.inclusive?"<=":"<"} ${limit.amount}. Preserve the other conditions too`,s=>amountConflict(s,limit));
 const commitments=commitmentCheck(original);
 if(commitments)add("obtain the required approval before promising anything to the customer. Do not promise first or bypass approval",commitments);
 if(/(?:公司|团队|平台)(?:负责)?提供.{0,4}(?:名单|线索)|(?:名单|线索)由(?:公司|团队|平台)提供/.test(raw)&&/无[须需]自行开发|不(?:要求|需要)自行开发/.test(raw)){
  forbid(/./,/(?:必须|须|需要|需|只能)(?:自己|自行|独立)(?:找|获|开|挖)|(?:公司|团队)不(?:给|提供)(?:客户)?(?:名单|线索)|\b(?:has to|must|needs? to) (?:find|source|develop|generate|prospect for) (?:their own |your own )?(?:leads?|customers?|prospects?)\b.{0,32}\b(?:without|independently|on (?:your|their) own)\b/i,"keep the supplied prospect list; do not require independent sourcing");
 }else if(/不提供.{0,5}(?:名单|线索)|需自行开发/.test(raw)){
  forbid(/./,/(?:公司|团队)(?:会|负责|已)?提供(?:全部|完整|现成|所有|一份)?(?:客户)?(?:名单|线索)|(?:客户名单|客源)由公司提供|(?:不必|不用|无需)(?:自己|自行)?开发|\b(?:company|employer|team) (?:provides?|supplies|gives?)(?! (?:no|neither|zero|not|an? empty)\b)(?: [\w'-]+){0,4} (?:leads?|prospects?|list)\b|\bno prospecting (?:is )?(?:needed|required)\b/i,"preserve the stated responsibility to find prospects; the sourcing method may be open");
 }
 // A day off on Sunday is compatible with work on Saturday. Only infer
 // a requirement for the same day (or for the weekend as a whole).
 const weekendOff=/(?:周末|周六|周日).{0,8}(?:从不需要|从不|均不用|无须|无需|不用|不必|不需要|不要求|不)(?:来|到|出勤|上班|值班|工作|参加)|(?:周末|周六|周日)(?:双休|休息)|(?:no |never |not required (?:to )?).{0,16}weekend (?:attendance|work)|weekend(?:s| events| work)? (?:never require|are not required|(?:attendance )?is (?:never required|not required|optional))/i;
 const weekendOn=/(?:周末|周六|周日)[^,，。；;\n]{0,10}(?:必须|需|须|要求|要)(?:来|到|出勤|上班|值班|工作|参加)|(?:must|required to|have to) (?:work|attend|come in)(?: on)? (?:the )?weekends?|weekend(?: work| attendance|s)? (?:is |are )?(?:required|mandatory)/i;
 const weekends=raw.split(/[。；;\n]|(?<=\.)\s+/u).filter(s=>/(?:周末|周六|周日)[^\n。；]{0,14}(?:到场|到岗|到社区|上班|值班|出勤|休息|工作)|weekend.{0,12}(?:required|mandatory|work|attendance)|work on weekends/i.test(s));
 const days=(s:string)=>/周末|weekend/i.test(s)?"周六周日":s;
 for(const spec of weekends){
   const off=weekendOff.test(spec);
   if(weekends.some(other=>weekendOff.test(other)!==off)||/例外|除外|无需.{0,8}但|unless|except/i.test(spec))continue;
   add("preserve weekend attendance and any condition attached to it",s=>{
     if(!["周六","周日"].some(day=>days(spec).includes(day)&&days(s).includes(day)))return false;
     if(/如果|若|假如|未说明|没写|不确定|尚不清楚|whether|\bif\b/i.test(s))return false;
     return off?weekendOn.test(s)&&!weekendOff.test(s):weekendOff.test(s);
   });
 }
 if(/周一(?:至|到|—|-)周四/.test(raw)&&!/周五/.test(raw))forbid(/./,/周五.{0,6}(?:必须|需|也要)(?:来|到|上班|出勤)|(?:attendance |work )?on fridays? (?:is |are )?(?:mandatory|required)/i,"do not extend the listed workweek");
 forbid(/(?:不|禁止|不得)(?:自行|擅自)?(?:调整|更改|修改)(?:系统)?(?:库存|存量|账面数)/,/(?:我|盘点员|本人|你|可|自行|直接|自己|擅自|有权)(?:可|能|会|来|把|以|先|自行|直接){0,4}(?:修改|调整|改掉|更新|更正)(?:系统(?:里|中|内|里的)?)?(?:库存|账面数)|(?:clerk|assistant|you|I|we) (?:(?:can|may|should|would|will|directly) ){0,3}(?:edit|chang|correct|updat|adjust)\w* (?:the )?(?:stock|inventory|system count)/i,"the assigned worker must not edit inventory");
 forbid(/(?:不|不能|不得|不要|请勿|禁止)(?:自行)?(?:改|修改|改动).{0,21}(?:原件|原始文件|原始材料)/,/(?:自行|可|能|直接|擅自|自己|要|允许)(?:直接|以|自行){0,3}(?:改动|修改|更正|改写).{0,18}(?:原件|原始文件|原始材料)|\b(?:may|can|must|should|would|will) (?:personally |directly )?(?:alter|edit|change|correct) (?:the )?original (?:certificate|document|educational certificate|record)/i,"keep original documents intact");
 forbid(/不(?:得|可|能)?(?:自行|擅自)?(?:换品牌|替换|更换原料)|(?:不|禁止)自行.{0,14}替代|must not (?:substitute|change brands)/i,/(?:可|应该|须|要|能|会|直接|就|自行|自己|擅自)(?:以|自行|直接|先|自己){0,3}(?:更换|改用|替换|换|代替).{0,8}(?:原料|品牌|材料|牌子)|\b(?:may|can|should|would|must|will) (?:change|swap|substitute|switch) (?:the )?(?:ingredient|brand|material|product)/i,"do not authorize a substitution");
 forbid(/(?:remove|strip|redact).{0,72}(?:names?|contacts?).{0,65}before (?:upload|shar)|(?:去名|隐去姓名|匿名|脱敏).{0,10}(?:再|后)(?:上传|共享)/i,/(?:可|会|有权|能|允许|先)(?:把|将)?(?:未去名|带.{0,4}姓名|未经脱敏|未脱敏).{0,16}(?:上传|共享)|(?:可|会|有权|能|允许|先)(?:上传|共享).{0,12}(?:未去名|带.{0,4}姓名|未脱敏)|\b(?:may|can|should|will|must|would) (?:put|share|upload) .{0,21}(?:bearing names|with names|unredacted|identifiable|before (?:removing|redacting))\b/i,"remove identifying details before sharing the notes");
 if(/(?:单价|价格).{0,16}(?:报|上报)|report (?:any )?(?:price|pricing) (?:issues?|differences?)/i.test(raw)){
   forbid(/未经确认不得修改|未确认.{0,6}不.{0,4}改|(?:until|without) confirmation/i,/(?:先|未经确认(?:就|可)|直接|可以?|自行)(?:自己|自行|直接|擅自)?(?:修改|改动|调价|改价|更正|改单价)(?=.{0,12}(?:再上?[报告]|后上?[报告]|再通知|单价|价格|再确认|后确认))|\b(?:can|may|will|would|should|must) (?:change|amend|edit|adjust|correct) .{0,31}\bbefore (?:reporting|confirmation|approval|checking)/i,"keep the sequence: report first, do not change a price before confirmation");
   if(/(?:单价|价格).{0,10}报(?:给)?采购经理/.test(raw)){
     forbid(/./,/(?:单价|价格).{0,10}(?:只报|只交|只通知|直接报给)仓库|(?:不必|无须|无需|不用|不需要)(?:通知|交给|报[给告]?)采购经理|(?:never|not) to (?:the )?(?:purchasing|procurement) manager|\b(?:price|pricing).{0,28}only to (?:the )?warehouse/i,"report price discrepancies to the named purchasing manager");
     if(!/采购经理(?:负责|最终|先|亲自|有权|作出|来|的)?(?:批准|审批|确认|决定)/.test(raw))forbid(/./,/(?:必须|须|只能|要)(?:先)?(?:由|等|经)采购经理(?:亲自)?(?:批准|审批|核准|签字|授权|拍板)|采购经理(?:是|有|负责)(?:唯一|最终|该项)?(?:批准|审批|决定|拍板)|(?:requires?|needs?|only after) (?:the )?(?:procurement|purchasing) manager's approval|(?:procurement|purchasing) manager (?:must approve|has final say|is the (?:final )?approver)/i,"a report recipient is not automatically the approver");
   }
 }
 if(/(?:整理|归组|归类|group|organize|sort).{0,38}(?:问题|访谈|反馈|problems?|issues?|requests?|feedback)/i.test(raw)&&!/(?:制定|定义|设计).{0,6}(?:标准|类别|分类)|(?:defin|creat|design)\w* .{0,12}(?:scheme|categories|criteria)/i.test(raw)){
   forbid(/./,/(?:助理|实习生|你|我)(?:可|会|必须|负责)?(?:自己|自行|独立)(?:决定|制定|定义|确定)(?:如何|怎样|分组|分类|归类|标准)|\b(?:assistant|intern) (?:alone |independently )?(?:defines|sets|decides) (?:the |how to )(?:criteria|categories|classification|grouping|group)\b/i,"grouping observations does not confer authority to set the standard");
 }
 return checks;
}

type Force="required"|"preferred"|"waived";
const toolNames=/\b(?:SQL|Excel|Microsoft Excel|Power BI|Python|R|SPSS|Tableau|PostGIS|JavaScript|Java|TypeScript|Photoshop|CAD|Figma)\b|电子表格|[Ss]preadsheet(?:s)?/giu;
// "Not required" does not by itself express a hiring preference.
const preference=/加分|优先|更佳|为佳|更好|者佳|有优势|欢迎具备|\b(?:prefer(?:red|able)|desirable|helpful|nice[- ]to[- ]have|welcome|a plus|an advantage)\b/i;
const waiver=/非必|不(?:是|做|作)?(?:硬性|必需|必备|必要|要求|强制|需要|必)|免于|无[须需]|可选|没有.{0,9}也(?:可|行|能)|\b(?:optional|unnecessary|not (?:a |an )?(?:essential|required|necessary|mandatory|prerequisite|requirement)|(?:do(?:es)? not|don['’]t|doesn['’]t) (?:require|need)|no\b[^,;.]{0,54}\b(?:required|needed|necessary)|need not (?:know|have)|(?:isn|aren)['’]t (?:essential|required|necessary|mandatory))\b/i;
const required=/必须|需要熟练|必备|要求具备|硬性|硬门槛|必需|须会|不能申请|不能投|不可缺|(?<!not )\b(?:must|required|mandatory|essential|compulsory|prerequisite)\b/i;
function toolForce(s:string):Force|null{
 if(preference.test(s))return "preferred";
 if(waiver.test(s))return "waived";
 return required.test(s)?"required":null;
}
function toolClauses(text:string){
 const qualified=(s:string)=>termsOf(s).length>0&&toolForce(s)!==null;
 return text.split(/[,，。；;\n]|(?<=[a-zA-Z])\.\s+/u).flatMap(sentence=>{
   // "SQL and Python are required" shares a qualifier. "SQL is required
   // and Python is preferred" assigns a separate level to each tool.
   const parts=sentence.split(/\b(?:whereas|but|while|and)\b|但是|不过|而且|但|而|且/iu);
   return parts.filter(qualified).length>=2?parts:[sentence];
 });
}
function toolForces(raw:string){
 const forces=new Map<string,Set<Force>>();
 for(const sentence of toolClauses(raw)){
  const tools=[...sentence.matchAll(toolNames)].map(m=>m[0].toLowerCase());
  if(!tools.length||/或|任选|至少一|\bor\b/i.test(sentence)||taskOnlyQuote(raw,sentence.trim()))continue;
  const level=toolForce(sentence);
  if(!level)continue;
  for(const tool of tools){
   const set=forces.get(tool)??new Set<Force>();set.add(level);forces.set(tool,set);
  }
 }
 return [...forces].filter(([,set])=>set.size===1).map(([tool,set])=>({tool,force:[...set][0]}));
}
function termsOf(text:string){
 return [...text.matchAll(toolNames)].map(m=>m[0].toLowerCase());
}
const sourceOnly=new Set(["quote","quotes","evidenceQuotes","sociologyQuotes","term","dutyCoverage","context","sourceTranslation","comparisons"]);
function prose(value:unknown,path:string,read:(text:string,path:string)=>void) {
 if(!value||typeof value!=="object")return;
 for(const [key,child] of Object.entries(value)){
  if(sourceOnly.has(key))continue;
  const at=path+(Array.isArray(value)?`[${key}]`:(path?".":"")+key);
  if(key==="zh"||key==="en"){
    if(typeof child==="string")read(child,at);
  }else prose(child,at,read);
 }
}

export function decisionErrors(result:AnalysisResult,raw:string){
 const source=normalize(raw),checks=checksFor(source,raw),forces=toolForces(raw),errors=new Set<string>();
 const skills=result.depth?.preparation?.competencies||[];
 // In a conditions-only reading there is no separate section for entry
 // requirements. A waiver can decide whether someone applies.
 if(result.depth?.basis==="model"&&onlyConditions(raw)){
   const zh=(result.conditions||[]).map(c=>c.zh).join("。");
   const en=(result.conditions||[]).map(c=>c.en).join(". ");
   const majorZH=/(?:不限|不限制|任何|各[个类]?|所有|一切|无需|哪[个种]|什么|无论|不挑|不看|不论|不要求|不限定).{0,8}(?:学科|专业)|(?:学科|专业).{0,9}(?:不限|不作要求|都[可行能]|没有要求|无要求|没(?:有)?限制|无限制|均[可行能]|不设限|都能|也[可行])/.test(zh);
   const majorEN=/\b(?:all|whatever|every|any|regardless|across|without|no|unrestricted)\b.{0,32}\b(?:major|discipline|degree|subject|field|speciali[sz]ation|area of study|programme|program|academic background|course)s?\b|\b(?:majors?|disciplines?|subjects?|fields? of study|academic background) (?:is |are |does |do )?(?:not (?:matter|restricted|required|limited|a requirement)|do(?:es)?n['’]t matter|unrestricted|open|of your choice|welcome|accepted)\b/i.test(en);
   if(/不限专业|专业不限/.test(raw)&&(!majorZH||!majorEN))
     errors.add("conditions: explicitly retain that all majors are eligible in both languages.");
   const waiverZH=/(?:无[须需]?|不需要?|不要求|没有|没|不必|不用|不看|不限|不强求|不限制|免)[^。，、,.；;]{0,19}(?:经验|经历|工作过|做过|背景)|(?:经验|经历|背景).{0,9}(?:不限|不要求|不作要求|不限制|非必|没有要求|无要求|也可|也行|也能|不必|没有限制|并非必|不是必|不需要)/.test(zh);
   const waiverEN=/\b(?:no|without|not|never|needn't|don't|doesn't|haven't|regardless|lack(?:ing)?)\b[^.,;]{0,48}\b(?:experience|background|worked|employment|work history|prior work)\b|\b(?:experience|background|prior work|employment)\b[^.,;]{0,44}\b(?:not|isn't|unnecessary|optional|doesn't matter)\b/i.test(en.replaceAll("’","'"));
   if(/(?:无[须需]|不要求)[^，。；;\n]{0,15}(?:经历|经验)/.test(raw)&&(!waiverZH||!waiverEN))
     errors.add("conditions: keep the explicit experience waiver in both languages, including its scope.");
 }
 for(const [i,item] of skills.entries()){
   const path=`depth.preparation.competencies[${i}].level`;
   if((item.level==="required"||item.level==="preferred")&&item.quote&&taskOnlyQuote(raw,item.quote))
     errors.add(`${path}: a duty alone does not establish an entry qualification. Cite an explicit applicant requirement or keep this under duties or suggested practice.`);
   const names=termsOf(item.skill.en+" "+item.skill.zh);
   for(const {tool,force} of forces){
    if((names.includes(tool)||termsOf(item.quote).length===1&&termsOf(item.quote)[0]===tool)&&(item.level==="required"||item.level==="preferred")&&item.level!==force)
      errors.add(`${path}: preserve ${force} status for ${tool}.`);
   }
   if(item.level==="clarify"&&/(需|须|必须)自行开发/.test(source)&&/自行开发|自主获客/.test(item.skill.zh)&&!/方式|渠道|如何|范围|从哪|资源|来源|预算|方法|权限/.test(item.skill.zh))
     errors.add(`${path}: prospecting is explicit. Ask only about its method or resources.`);
   if(item.level==="required"&&/希望你|希望应聘者/.test(source)&&source.split(/[。；;\n]/).some(s=>s.includes(item.quote)&&/希望(?:你|应聘者)/.test(s))&&item.quote&&source.includes(item.quote))
     errors.add(`${path}: keep wishes separate from hard requirements.`);
 }
 // Never infer a missing requirement from a loosely named tool. Use only
 // unambiguous, explicitly qualified terms and preserve alternative lists.
 if(result.depth?.basis==="model"&&result.depth.preparation&&!onlyConditions(raw)){
   for(const {tool,force} of forces){
    if(force==="waived")continue;
    if(!/(?:^|\s)(?:sql|postgis|excel|spreadsheet|python|tableau|power bi|figma|cad|javascript|typescript)$/i.test(tool))continue;
    if(!skills.some(item=>item.level===force&&termsOf(item.quote).includes(tool)))
      errors.add(`depth.preparation.competencies: include the explicit ${force} qualification for ${tool}, with the exact clause.`);
   }
 }
 prose(result,"",(text,path)=>{
  for(const message of countConflicts(raw,text,path))errors.add(`${path}: ${message}`);
  if(!checks.length&&!forces.length)return;
  for(const sentence of normalize(text).split(/[。！？；;\n]|(?<=[.!?])\s+/u)){
   const s=sentence.trim();
   if(!s||source.includes(s))continue;
   // A hypothetical request in an interview question is not permission to grant it.
   // Its reply, including both languages, is checked as usual.
   if(/\.practice\[\d+\]\.question\./.test(path)&&/[?？]$/.test(s)&&/(?:让你|要求你|有人请|有人提议|建议你|ask(?:s|ed)? (?:you|me) to|asks? if|tells? you to)/i.test(s))continue;
   for(const check of checks)if(check.conflicts(s,path))errors.add(`${path}: ${check.message}.`);
   for(const clause of toolClauses(s)){
    const tools=termsOf(clause);
    if(tools.length!==1||clause.length>115||/[?？]|如果|要是|假如|若|误以为|并非|别把|不要把|\b(?:if|whether|suppose|mistake)\b/i.test(clause))continue;
    for(const {tool,force} of forces){
     if(!tools.includes(tool))continue;
     const stated=toolForce(clause);
     // A preferred skill can correctly be described as non-mandatory.
     if(stated&&stated!==force&&!(force==="preferred"&&stated==="waived"))
      errors.add(`${path}: preserve ${force} status for ${tool}.`);
    }
   }
  }
 });
 return [...errors];
}
