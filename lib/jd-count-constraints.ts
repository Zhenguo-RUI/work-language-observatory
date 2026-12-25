// Compare an explicit rule with the same rule restated in the reading.
// Retain the event, unit, period, action and recipient in a trigger's key.
type Rule = {key:string; n:number; sufficient?:boolean};
const english = ["zero","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve"];
const ordinals = ["zeroth","first","second","third","fourth","fifth","sixth","seventh","eighth","ninth","tenth","eleventh","twelfth"];
const chinese = "零一二三四五六七八九十";

function normalize(s:string) {
  return s.normalize("NFKC").toLowerCase()
    .replace(/(?:[一二三四五六七八九]?十[一二三四五六七八九]?|[一两二三四五六七八九])(?=\s*(?:次|箱|件|批|笔|单|天|日))/gu,t=>{
      const [a,b]=t.replace("两","二").split("十");
      return String(b===undefined?chinese.indexOf(a):(a?chinese.indexOf(a):1)*10+chinese.indexOf(b));
    })
    .replace(/\b[a-z]+\b/g,t=>{
      const n=english.indexOf(t),ord=ordinals.indexOf(t);
      return n>0?String(n):ord>0?ord+"th":t;
    }).replace(/(\d)(?:st|nd|rd)\b/g,"$1th")
    .replace(/[ \t]+/g," ").trim();
}

const example=/例如|比如|举例|假设|假如|假定|情境|模拟|练习|示例|误以为|并非|不是|不要|不能|不用|无需|不应|不足|未满|不够|未达|不代表|不意味着|误读|有误|错误说法|看情况|不需要|不必|不要求|是否|可能|建议|可以|自愿|优先|最好|最多|至多|不超过|\b(?:example|suppose|imagine|hypothetical|scenario|practice|if|might|could|may|not|never|incorrect|wrong|instead of|rather than|(?:do|does|is|are|would|should)n[’']t|optional|preferred|up to|at most|no more than)\b/i;
const weeklyZh=/(?:至少|最少|必须|需(?:要)?|须|要求|不少于)?(?:每周|每星期|一周)(?:至少|最少|必须|需(?:要)?|只需(?:要)?|须|要求|保证|不少于|应){0,3}(?:到岗|到场|到公司|到办公室|坐班|出勤)(?:至少|最少|满|不少于)?(\d+)(?:天|日)(?!半)(?:即可|就行|足够)?/;
const weeklyEn=/\b(\d+) (?:(?:working|on[- ]?site|office|in[- ]office) )?days? (?:on[- ]?site |in the office )?(?:a|per|each|every) week\b/;
const attendance=/\b(?:(?:be|work|attend) (?:on[- ]?site|in the office)|come in|(?:on[- ]?site|in[- ]office|office) (?:attendance|days?)|days? (?:(?:a|per|each|every) week )?(?:on[- ]?site|in the office))\b/;
const required=/至少|最少|必须|需|须|要求|不少于|\b(?:at least|minimum|must|required|mandatory|need(?:s)? to)\b/;
const sufficient=/即可|就行|足够|\b(?:enough|sufficient)\b/;
const exception=/如果|若|假期|考试周|考试期间|试用期|旺季|淡季|除外|例外|特殊情况|\b(?:except|unless|during|season|probation)\b/;

function weekly(clause:string) {
  if(clause.match(/\d+/g)?.length!==1)return;
  const zh=weeklyZh.exec(clause.replace(/ /g,""));
  const match=zh||(attendance.test(clause)&&weeklyEn.exec(clause));
  if(!match||+match[1]<1||+match[1]>7)return;
  // A required action later in the sentence need not govern attendance.
  const wording=zh?zh[0]:clause;
  const hard=required.test(wording);
  if(hard||sufficient.test(wording))return {key:"weekly attendance",n:+match[1],sufficient:!hard};
}

function trigger(s:string):Rule|undefined {
  if(!/通知|上报|报告|报给|登记|记录|建单|停机|停线|\b(?:notify|inform|alert|report|escalate|record|log|stop)\b/.test(s))return;
  if(!/(?:连续|累计|累积)(?:发生|出现|达到|满)?(?:第)?\s*\d+\s*(?:次|件|箱|批|笔|单)|第\s*\d+\s*(?:次|件|箱|批|笔|单)|\b(?:after|upon|on|at|following) (?:the )?\d+(?:th\b| (?:consecutive|successive|cumulative)\b)/.test(s))return;
  const nums=s.match(/\d+/g);
  if(nums?.length!==1||+nums[0]===0)return;
  const key=s.replace(/\d+/,"#").replace(/^(?:岗位要求|要求|如果|若|当)[: ]?/,"")
    .replace(/[时后则就才便需须必应当要, ]{1,8}(?=通知|上报|报告|报给|登记|记录|建单|停机|停线)/g,"")
    .replace(/\b(?:must|should|please)\b/g,"").replace(/[,\s]/g,"");
  return {key,n:+nums[0]};
}

function rules(text:string) {
  const out:Rule[]=[];
  for(const piece of text.split(/[。;!\n]|(?<=\?)|(?<=\.)\s+/u)){
    const s=piece.trim().replace(/\.$/,"");
    if(!s||s.includes("?")||example.test(s)||/\d\s*(?:[-~–—至到]|或|\/|\.)\s*\d/.test(s))continue;
    const t=trigger(s);
    if(t)out.push(t);
    if(exception.test(s))continue;
    for(const part of s.split(",")){
      const rule=weekly(part);
      if(rule)out.push(rule);
    }
  }
  return out;
}

export function countConflicts(source:string, prose:string, path=""):string[] {
  if(/(?:^|\.)(?:practice|questionTests|questions?|quote[s]?|evidenceQuotes|sourceTranslation|example|comparisons|dutyCoverage)(?:\.|\[|$)/.test(path))return [];
  const text=normalize(prose);
  if(!/\d/.test(text))return [];
  const claims=rules(text);
  if(!claims.length)return [];
  const original=normalize(source);
  if(original.includes(text))return [];
  const facts=rules(original),errors=new Set<string>();
  for(const claim of claims){
    const matches=facts.filter(f=>f.key===claim.key);
    if(matches.length!==1||matches[0].n===claim.n)continue;
    if(matches[0].sufficient||(claim.sufficient&&claim.n>matches[0].n))continue;
    errors.add(claim.key==="weekly attendance"
      ? "preserve the stated weekly attendance requirement of "+matches[0].n+" days."
      : "preserve the stated trigger count of "+matches[0].n+" for the same event and action.");
  }
  return [...errors];
}
