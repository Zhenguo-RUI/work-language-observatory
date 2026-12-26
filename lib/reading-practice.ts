import type {Bi,DutyBreakdown,QuestionTest,ReadingPreparation} from "./observatory-types";

// These are practice suggestions. They may extend a hypothetical exercise,
// never the employer's conditions, its quotes, the user's saved text or an
// edited analysis. Skip exercises which already test the harder case.
const hasQuote=(b:Bi)=>/[“”‘「」『』"«»]/.test(b.zh+b.en);
const more=(b:Bi,zh:string,en:string):Bi=>({
  zh:b.zh.trimEnd().replace(/([^。！？])$/,"$1。")+zh,
  en:b.en.trimEnd().replace(/([^.!?])$/,"$1.")+" "+en
});

// Only extend a task whose supporting passage occurs in the JD. A second
// practice sheet lets the reader change one condition without turning a
// proposed test case into an extra qualification or a workplace procedure.
const alertThreshold=(q:string)=>q.match(/同一接口在\s*[1-9]\d{0,2}\s*分钟内累计失败\s*([1-9]\d?)\s*次[，,][^，,。；;\n]{0,18}(?:发出?告警|报警)/);
const alertExceptions=/(?:不|无|免|禁|取消|延迟|暂缓|推迟|暂停|抑制|等到|待)[^，,。；;\n]{0,12}(?:告警|报警)|(?:告警|报警).{0,10}(?:延迟|等待|冷却|静默)|禁止|不再|无需|不适用|已废止|旧规则/;

export function windowFollowUp(test:QuestionTest,raw:string):QuestionTest{
  // Window choice affects which events count together. It does not imply
  // a grace period once the threshold has been reached.
  if(!raw.includes(test.quote)||!alertThreshold(test.quote)||alertExceptions.test(raw))return test;
  const answers=test.answerA.zh+" "+test.answerB.zh;
  if(!/滚动/.test(answers)||!/固定/.test(answers)
    ||!/等(?:到)?下一(?:段|期|个周期)/.test(test.difference.zh)
    ||!/\bwait\b.{0,24}\bnext\b/i.test(test.difference.en)||hasQuote(test.difference))return test;
  return {...test,difference:{
    zh:"如果几次失败刚好跨过分段线，固定分段会从头计数。滚动窗口会把仍在时限内的失败算在一起，次数够了就要发告警。",
    en:"A fixed count resets at the boundary. A rolling window still counts earlier failures within the time limit. If those failures bring the total to the threshold, send the alert."
  }};
}

function comparisonSheet(lines:string[],raw:string,activity:string):Bi|undefined{
  for(const q of lines){
    const failures=Number(alertThreshold(q)?.[1]);
    if(failures>=2&&failures<=12&&!alertExceptions.test(raw)
      && !/重试|去重|每次尝试|不同请求|同一请求|请求(?:号|编号|标识|ID)|不计|只计|按请求|retr(?:y|ies)|request ID/i.test(raw+"\n"+activity)){
      return {
        zh:`为同一接口模拟 ${failures} 行失败日志，时间都写在同一分钟内。只有最后两行的请求号相同。按尝试次数算有 ${failures} 次，按请求号算有 ${failures-1} 次。哪种算法会触发告警？拿这份日志问清重试怎么算。`,
        en:`Make up ${failures} failed attempts on one endpoint in the same minute. Only the last two share a request ID. You have ${failures} attempts and ${failures-1} distinct request IDs. Which count triggers the alert? Use the log to ask how retries count.`
      };
    }

    if(/bug reports?|缺陷报告|故障报告/i.test(q)&&/\bdigest\b|\bsummary\b|摘要|简报/i.test(q)
      && /(?:do not|must not|never) contact customers directly|(?:不得|禁止|不能)直接联系客户/i.test(raw)
      && !/漏掉|漏收|漏报|遗漏|漏登|omitted|left out|missing report|missing from|摘要页码/i.test(activity)
      && !/无需(?:收集|汇总)|停止收集|do not (?:collect|summarize)|only (?:collect|forward)/i.test(raw)){
      return {
        zh:"一条严重故障没出现在摘要里。给练习表加一列，填上每条报告对应的摘要页码。拿原报告核对，这条故障是收件时漏登了，还是写摘要时漏掉了？不能直接联系客户，缺的复现步骤可以找谁核实？",
        en:"A serious bug is missing from your digest. Add a page number for each report on your practice sheet. Check the original reports against the sheet. Was the bug missing from the list, or did it drop out when you edited the digest? Who could clarify the steps to reproduce it without contacting the customer directly?"
      };
    }

    const limit=q.match(/(?:凭证|单据|材料)齐全且(?:维修费|费用|金额)低于\s*([1-9]\d{0,6})\s*元[，,][^，,。；;\n]{0,10}(?<!不)可直接确认[，,]其他情况交[^，,。；;\n]{1,12}复核/);
    if(limit&&Number(limit[1])>1&&!/例外|除外|另有|特殊情况|以下规则不适用|作废|已取消|无需复核|不得直接|旧规则|新规则|废止|不可直接|不能直接|未必可|禁止|不适用|不再|不允许/.test(raw)
      && !/(?:缺|少|漏).{0,8}(?:凭证|材料|单据)|(?:凭证|材料|单据).{0,4}(?:缺|不全|不齐)|missing (?:proof|evidence|receipts?|documents?)|incomplete (?:paperwork|documents?)/i.test(activity)){
      const cost=Number(limit[1])-1;
      return {
        zh:`另做两张练习单，金额都写 ${cost} 元。第一张附齐凭证，第二张少一份。哪张可以直接确认，哪张要送复核？在每张单子上圈出决定你怎么处理的那条信息。`,
        en:`Make two sample claims for ${cost} yuan each. Give one a complete set of documents and leave one document out of the other. Which can you confirm yourself? Which needs review? Circle the detail that decides each case.`
      };
    }
  }
}

export function practiceMaterials(p:ReadingPreparation,tasks:DutyBreakdown[],raw:string):Bi[]{
  const list=p.materials;
  if(!list.length||list.some(m=>!m.zh.trim()||!m.en.trim()))return list;
  const lines=tasks.map(t=>t.quote).filter(q=>q&&raw.includes(q));
  const activity=[...list,...tasks.flatMap(t=>t.scenario?[t.scenario.text]:[]),...p.practice.flatMap(v=>[v.question,v.approach])].map(b=>b.zh+" "+b.en).join("\n");
  const extend=(i:number,zh:string,en:string)=>list.map((v,j)=>j===i?more(v,zh,en):v);

  if(list.length===1){
    const sheet=comparisonSheet(lines,raw,activity);
    if(sheet)return [...list,sheet];
  }

  const restrictions=raw+"\n"+list.map(m=>m.zh+" "+m.en).join("\n");

  // If two exercises only sort and count, let the learner trace one
  // observation across categories. Counts of responses and requests differ.
  if(list.length>1&&list.every(m=>/反馈|请求|需求/.test(m.zh)&&/计数|数一数|数每|统计|合计|数量/.test(m.zh))
    && !/跨.{0,5}功能|(?:提到|涉及|含|提及|对应|一条|同一条).{0,8}(?:多个|两个|两项)功能|同时涉及|来源行|原始行|编号|row (?:id|number)|multiple features|(?:one|single|same) (?:comment|response|item|request|piece of feedback).{0,32}two features/i.test(activity)
    && !/不得|无需|不用|禁止|只能|限选|单选|不必|不按|仅|只(?:列|报|选|归|填|记|看|含|允许|展示)|不(?:附|列|填|写|报|留|展示|提供|记录|含)|限(?:一|1|单)|\b(?:not|never|no need|single choice|only|restricted|without|exclude|omit)\b/i.test(restrictions)
    && lines.some(q=>/按(?:产品)?功能.{0,12}(?:分类|分组|归类)|\b(?:group|sort|categorize|classify)\b[^.\n]{0,40}\bby feature\b/i.test(q))
    && lines.some(q=>/周报|每周.{0,7}简报|\bweekly (?:note|digest|report)\b/i.test(q))){
    return extend(1,"再改一条反馈，让同一个人对两个功能各提一个请求。在自己的练习表里，给这两个请求标上同一个来源编号。你收到了几条反馈，记下了几个请求？",
      "Now change one note so the same person requests a change to each of two features. Give both requests the same source ID on your practice sheet. How many responses did you receive, and how many requests did they contain?");
  }

  // A recount can produce a third figure. The exercise concerns the origin
  // of each figure, not permission to amend either original document.
  const countAction=/(?<!重)复点(?!击|赞|播|选|单|名)|复盘数量|重新清点|二次清点|\brecount\b/i;
  const recount=lines.some(q=>countAction.test(q)&&/数量|件数|货单|库存|实物|盘点|账面|\b(?:stock|inventory|quantit(?:y|ies)|units)\b/i.test(q));
  const unresolved=lines.some(q=>/未(?:查清|结|处理|解决|核实).{0,10}(?:差异|差额|数量)|\bunresolved (?:discrepancies|differences)\b/i.test(q));
  const i=list.findIndex(m=>/数量/.test(m.zh)&&/不符|不同|差异|不一致/.test(m.zh)&&/(?:两|2)张|各.{0,3}行/.test(m.zh)&&/表|Excel/.test(m.zh));
  if(i>=0&&recount&&unresolved
    && !/仅|只(?:读|标|记|能|报|填|看|限)|不可见|不公开|不提供|无权|保密|限于|禁止|不(?:可|得|用|写|填|要|展示|记录|显示|列出).{0,14}(?:数|复点|记录|填|查看|明细|结果)|\b(?:only|unavailable|restricted|confidential|do not|inaccessible|cannot|must not|no access|without)\b/i.test(restrictions)
    && !/不用|不必|无需|不得|取消|禁止|不允许|\b(?:do not|must not|no need|never)\b/i.test(lines.flatMap(q=>q.split(/[，；;。,\n]/)).filter(q=>countAction.test(q)).join(" "))
    && !/第三个|三(?:项|个|列|种)数|复点.{0,10}(?:仍|还|也).{0,6}(?:不一|不同|不符)|three (?:counts|quantities|figures)|third (?:figure|count)/i.test(activity)){
    return extend(i,"另做一行练习，给复点结果编个和两张表都不同的数。三个数各出自哪里？把来源写在这一行，差异先留着。",
      "On a practice row, invent a recount that matches neither sheet. Show all three figures with their sources and leave the discrepancy open.");
  }
  return list;
}

export function practiceScenario(t:DutyBreakdown,raw:string){
  const sc=t.scenario;
  if(!t.quote||!raw.includes(t.quote)||sc?.kind!=="hypothetical"||hasQuote(sc.text))return sc;
  const b=sc.text;
  // A public contact list is not evidence of a private renewal date.
  if(/自行开发|自主拓客|开发客户|寻找客户|prospect(?:ing)?|source (?:your own )?clients/i.test(t.quote)
    && /续费|续签|续约|renew/i.test(raw)&&!/无需|不用|不必|不得|不可|禁止|待补|留空|缺失|未提供日期|日期不详|\b(?:pending|do not|not required|no need|missing dates?)\b/i.test(raw)
    && /公开.{0,13}(?:名录|名单|清单)/.test(b.zh)&&/到期(?:日|时间)|续费日/.test(b.zh)
    && /\b(?:public|directory|exhibitor list)\b/i.test(b.en)&&/\b(?:expiry|expiration|renewal) dates?\b/i.test(b.en)
    && !/核实|待查|待补|未定|确认|不详|未知|留空|不确定|若|如果|缺失|已列出|已注明|verify|unconfirmed|unknown|blank|missing|pending|if (?:no|the)/i.test(b.zh+" "+b.en)){
    return {...sc,text:more(b,"如果名录没写到期日，你会找谁核实？哪份记录能证明这个日期？",
      "If a date is missing, who could confirm it? Which record would support it?")};
  }

  // One entry per group cannot demonstrate a within-group duplicate.
  // The extra line is a change to the test data, not a ticketing rule.
  if(/版本/.test(t.quote)&&/报错|错误/.test(t.quote)&&/重复/.test(t.quote)
    && !/跨版本|合并版本|忽略版本|不区分版本|版本无关|不标记|不再|无需|不得|次数|阈值|(?:次|条)[^，。；\n]{0,12}(?:标记|才算|视为|判定|重复)|threshold|counts? as a duplicate/i.test(raw)
    && /(?:^|，)(?:两|2)条相同(?:报错|错误)分属(?:两|2)个版本[；，]先按版本分开，再在各版本内标记[。.]?$/.test(b.zh)
    && /\btwo identical errors\b[^.;]*\btwo versions; (?:file|group|sort) them separately by version, then flag repeats within each version\.$/i.test(b.en)
    && !/三次|第三|追加|另加|再次|only after|third|\badd\b/i.test(b.zh+" "+b.en)){
    return {...sc,text:{
      zh:b.zh.replace(/[；，]先按版本分开，再在各版本内标记[。.]?$/,"。按版本分开后，哪组有重复？再给其中一版添一条同样的报错，看看要标记哪些记录。"),
      en:b.en.replace(/; [^;]+$/,". Does either version have a duplicate? Add the same error to just one version, then check which entries to flag.")
    }};
  }
  return sc;
}
