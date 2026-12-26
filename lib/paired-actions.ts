// Recognize only a few concrete instructions. A destination, a report form
// or a shutdown time alone is not an action.
const actions=[
  /(?:放|移|送|转|放置|转移)(?:到|在|至|进|入|往).{0,8}(?:隔离|待处理|暂存|待检)区|单独(?:存放|放置)|隔离(?!区|带|栏|架|箱|室|员|专员|组|负责人)|\b(?:isolate|quarantine(?! (?:area|team|officer|staff|lead|manager|zone|bin))|segregate|set aside|set .{1,25} aside|(?:move|put|place|send|transfer) .{0,35}\b(?:holding|hold|quarantine|isolation|pending) (?:area|zone|bin))\b/i,
  /停(?:机|工|线)(?!时间|时长|原因|记录|通知|报告|按钮|人员|负责人)|(?:暂停|停止|关停|停下)(?:操作|作业|设备|机器|生产|运行|流水线)|\b(?:stop|halt|pause|shut down)(?=\s*(?:$|[.,]|(?:the |a )?(?:machine|equipment|line|conveyor|production|work|operation|device|it|immediately)\b))/i,
  /(?:上报|汇报|报给|报告|通知|告知|通报)(?!单|表|书|文件|模板)|报(?=主管|组长|班长|领班|负责人|经理)|\b(?:notify|inform|alert|tell|escalate|report(?! (?:forms?|templates?|files?))|call (?:the |your )?(?:supervisor|manager|shift lead))\b/i,
  /(?:记录|记下|记入|登记|录入)(?!表|单|簿|本)|\b(?:log|record|document)\b/i,
  /拍照|拍下|\b(?:photograph|take (?:a |some )?(?:photos?|pictures?))\b/i,
];
const choice=/或(?:者|是)?|\bor\b/i;
const uncertain=/[?？]|是否|询问|建议|最好|练习|训练|例如|比如|假设|误以为|并非|而非|不(?:是|要|能|得|应|可|必|用|足|够|对|准|许|允许|需要|意味着|代表|符合)|避免|禁止|严禁|切勿|别把|无[须需]|错误|有误|误读|\b(?:whether|suggest\w*|recommend\w*|practice|example|avoid|instead of|rather than|incorrect|wrong|not|never|cannot|no|\w+n['’]t)\b/i;
// "If a label is wrong, ..." names the trigger, not a correction.
const hedged=(text:string)=>uncertain.test(text.replace(/^\s*(?:if|when)\s+[^,;?.]{1,45} (?:is|are|goes) (?:wrong|incorrect),\s*/i,""));
const orderOnly=/哪个在先|先后顺序|都(?:要|得|须|需)做|\bboth (?:steps |actions )?(?:are |must |have to |required)\b/i;
const optional=/可(?!疑|见|靠|用|燃)|任选|酌情|视情况|必要时|自愿|\b(?:optional|may|can|could|might|if needed|if necessary)\b/i;
const modifiers=/^(?:(?:先|再|立即|及时|马上|同时|直接|按规定|按流程|要|需|可|可以|then|also|immediately|first|promptly|to)\s*){0,4}(?:(?:把|将|向|给).{1,12})?$/i;

function action(phrase:string,right:boolean){
  const starts=actions.map(pattern=>phrase.search(pattern));
  const id=starts.findIndex(start=>start>=0);
  if(id<0||starts.some((start,i)=>i!==id&&start>=0))return;
  const before=phrase.slice(0,starts[id]).trim();
  if(right&&!modifiers.test(before))return;
  if(/(?:查阅|检查|查看|核对|收到|接到|等待|生成|提交|填写|的|\b(?:a|an|the|your|this|that|any|each))$/i.test(before))return;
  // "If asked to stop or report, ..." joins conditions, not duties.
  if(/(?:如|如果|若|当|遇到|发现|出现)(?:已|要|需|先|设备)?$|\b(?:if|when|before|after|unless)(?: \w+){0,4}$/i.test(before))return;
  return id;
}

function pairs(text:string){
  const both=new Set<string>(),either=new Set<string>();
  // Commas separate conditions from instructions, except before a connector.
  const parts=text.normalize("NFKC").split(/((?:,\s*)?(?:并且?|同时|然后|再|或(?:者|是)?|\band(?: then)?\b|\bthen\b|\bor\b)|,)/i);
  for(let i=1;i<parts.length;i+=2){
    if(parts[i]===",")continue;
    const left=action(parts[i-1],false),right=action(parts[i+1],true);
    if(left===undefined||right===undefined||left===right)continue;
    const key=[left,right].sort().join("/");
    (choice.test(parts[i])?either:both).add(key);
  }
  return {both,either};
}

// A separate prohibition after the pair need not negate the instruction.
const boundary=/[。;；!！\n]|(?<=[.?？])\s+|[,，]\s*(?=未经|不得|禁止|严禁|切勿|不可|不要|不准|must not|do not|never|without)/iu;

export function pairedActionConflict(raw:string,sentence:string):boolean{
  if(!choice.test(sentence)||orderOnly.test(sentence)||/[?？]/u.test(sentence))return false;
  // A separate caution about discarding, replacing, etc. does not make
  // "report OR isolate" an acceptable restatement of "isolate AND tell".
  const prefix=sentence.split(/[,，]\s*(?=不能|禁止|不可|不得|不自行|do not|never|must not)|\s+(?=instead of |rather than )/i,1)[0];
  if(!choice.test(prefix)||hedged(prefix))return false;
  const {both:affirmed,either:claims}=pairs(prefix);
  for(const key of affirmed)claims.delete(key);
  if(!claims.size)return false;
  const required=new Set<string>();
  for(const rule of raw.split(boundary)){
    const {both,either}=pairs(rule);
    // If another branch allows the same choice, its scope is ambiguous.
    for(const key of either)claims.delete(key);
    if(either.size||hedged(rule)||optional.test(rule))continue;
    for(const key of both)required.add(key);
  }
  return [...claims].some(key=>required.has(key));
}
