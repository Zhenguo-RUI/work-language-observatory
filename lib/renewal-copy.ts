import type {AnalysisResult,Bi} from "./observatory-types";

// The posting names a renewal but leaves its object open. A date can be
// approaching without the customer having agreed to renew anything.
const renewal=/即将到期的(?:企业)?客户[，、, ]?(?:并)?(?:了解|询问|确认|跟进|提醒|协助|办理|发送|沟通|洽谈)?(?:其|客户|对方)?(?:的|是否|及时)?续[费签约]/;
const specific=/合同|合约|订阅|会员|资格|证件|保单|\b(?:contract|subscription|membership)s?\b/i;
const quoted=/[“”「」『』"«»‘’`]|(?<!\w)'/;
const noRenewal=/(?:不(?:能|可|再|得|支持|允许|提供|予)?|无法|禁止)续[期签费约]|\b(?:cannot|[a-z]+n't|not|no|never|without)(?: [\w-]+){0,3} renew|\bnon-?renew/i;

function wording(zh:string,en:string){
  if(!/到期/.test(zh)||specific.test(zh+en)||noRenewal.test(zh+en))return en;
  if(!/客户|名单|续[费签约]/.test(zh)&&!/\bcounts? as nearing/i.test(en))return en;
  // In "benefits for customers due to expire" the date may belong to
  // the benefits. Don't guess which noun the modifier belongs to.
  if(/\b(?:for|of) (?:[\w-]+ ){0,4}(?:customers?|clients?)(?: on the list)? (?:due to expire|nearing expir)/i.test(en))return en;
  return en
    .replace(/\b(How many (?:days|weeks|months)) (?:ahead of|before) (?:expiry|expiration) does a (customer|client) count as nearing (?:expiry|expiration)\b/gi,
      "$1 in advance is a $2's renewal date considered close")
    .replace(/\ba (customer|client) counts as nearing (?:expiry|expiration)\b/gi,"a $1's renewal date is considered close")
    .replace(/\b((?:customers|clients) (?:yourself )?and (?:check|confirm) whether )they are nearing (?:expiry|expiration)\b/gi,
      "$1their renewal dates are approaching")
    .replace(/\bexpiring ((?:(?:enterprise|business) )?(?:customers|clients))\b(?!')/gi,
      (all,who)=>`${all.startsWith("E")?who[0].toUpperCase()+who.slice(1):who} whose renewal dates are approaching`)
    .replace(/\b((?:customers|clients)(?: on the list)?)(?: who are)? nearing (?:expiry|expiration)\b/gi,"$1 approaching their renewal dates")
    .replace(/\b((?:customers?|clients?)(?: on the list)?) due to expire\b/gi,"$1 due for renewal")
    // Only a direct subject can take this verb. A trailing prepositional
    // phrase in "discounts for new customers expire" is not the subject.
    .replace(/^(\s*(?!no\b)(?:(?:how many|[\w-]+) )?(?:(?:enterprise|business) )?(?:customers|clients)(?: on the list)?) expire\b/i,"$1 come up for renewal");
}

export function renewalCopy(result:AnalysisResult,raw:string):AnalysisResult{
  const d=result.depth;
  if(!d||specific.test(raw)||!raw.split(/[。！？\n]/).some(s=>renewal.test(s)&&!noRenewal.test(s)))return result;
  let changed=false;
  function copy(x:Bi):Bi{
    if(!/到期/.test(x.zh)||quoted.test(x.en))return x;
    // An unquoted English question may ask about a quoted Chinese term.
    if(quoted.test(x.zh)&&!/^“即将到期”[^“”]+？$/.test(x.zh))return x;
    const sentences=x.zh.match(/[^。！？\n]+/g)||[];
    let index=0;
    const en=x.en.replace(/[^.!?\n]+/g,s=>wording(sentences[index++]||"",s));
    if(en===x.en)return x;
    changed=true;
    return {...x,en};
  }
  const deliverables=d.deliverables.map(t=>{
    if(!t.quote||!raw.includes(t.quote))return t;
    const row={...t,task:copy(t.task),output:copy(t.output),check:copy(t.check)};
    for(const key of ["object","action","purpose"] as const)if(t[key])row[key]=copy(t[key]);
    if(t.scenario)row.scenario={...t.scenario,text:copy(t.scenario.text)};
    return row;
  });
  const p=d.preparation;
  const preparation=p&&{...p,
    competencies:p.competencies.map(c=>c.quote&&!raw.includes(c.quote)?c:{...c,application:copy(c.application)}),
    materials:p.materials.map(copy),
    practice:p.practice.map(q=>({...q,question:copy(q.question),approach:copy(q.approach)}))
  };
  const terms=result.terms.map(t=>t.quote&&raw.includes(t.quote)?
    {...t,meaning:copy(t.meaning),alternative:copy(t.alternative),question:copy(t.question)}:t);
  const view={...result,headline:copy(result.headline),role:copy(result.role),terms,
    conditions:result.conditions.map(copy),questions:result.questions.map(copy),
    depth:{...d,workMap:{...d.workMap,object:copy(d.workMap.object)},deliverables,...(preparation?{preparation}:{})}};
  return changed?view:result;
}
