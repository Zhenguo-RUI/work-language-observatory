import assert from "node:assert/strict";

// Exercise the production rendering path with constructed examples and their
// opposites. No reader data, model service, or production database is involved.
export function checkReadingScope({local,bi,fixture,render}){
  const {readingView}=local("lib/reading-scope.ts");
  const {readingBlocks}=local("lib/reading-export.ts");
  const {joinLens}=local("lib/reading-sections.ts");
  const sample=raw=>{
    const a={...fixture(),raw_text:raw,status:"draft",revision:1};
    a.result.analysisVersion="work-language-v13";
    const d=a.result.depth;
    d.deliverables[0].quote=raw;
    d.workMap.quotes=[raw];
    return a;
  };
  const both=(a,lang,include,exclude=[])=>{
    const before=structuredClone(a);
    for(const value of [render(a,lang),readingBlocks(a,lang).map(x=>x.text).join("\n")]){
      for(const word of include)assert(value.includes(word),"Missing "+word);
      for(const word of exclude)assert(!value.includes(word),"Unexpected "+word);
    }
    assert.deepEqual(a,before);
  };
  const shown=a=>readingView(a,"zh").analysis.result;
  const glossary=(quote,question,alternative=bi("还要了解细节","Ask about the details"))=>({
    quote,term:"行业用语",meaning:bi("说明","Meaning"),alternative,question
  });
  const question=bi("补休按天还是按小时计算？","Is time off in lieu counted in days or hours?");
  const q="如需值班，能否补休面谈。";
  const a=sample(q);
  a.result.terms=[glossary(q,question)];
  both(a,"zh",[q,"有补休吗？如果有，补休按天还是按小时计算？"]);
  both(a,"en",["Is time off in lieu available? If so, is time off in lieu counted in days or hours?"]);
  assert.deepEqual(shown({...a,revision:2}),a.result);
  assert.deepEqual(shown({...a,status:"published"}),a.result);
  assert.deepEqual(shown({...a,engine:"curated"}),a.result);
  assert.deepEqual(shown({...a,engine:"rules"}),a.result);
  const older=structuredClone(a);
  older.result.analysisVersion="work-language-v12";
  assert.deepEqual(shown(older),older.result);
  for(const raw of ["可补休，时间面议。","可以补休，能否补休到下周面谈。","是否周末值班待定，店内提供补休。"]){
    const b=sample(raw);
    b.result.terms=[glossary(raw,question)];
    assert.deepEqual(shown(b).terms,b.result.terms);
  }
  const condition=bi("如果有补休，按天还是按小时计算？","If time off in lieu is available, how is it calculated?");
  a.result.terms=[glossary(q,condition),glossary("能否发放奖金面议",bi("奖金如何计算？","How is the bonus calculated?"))];
  assert.deepEqual(shown(a).terms,a.result.terms);
  const c=sample("质检时连续三件不合格就标记受影响的批次。");
  c.result.terms=[glossary(c.raw_text,bi("一批抽几件？","How many units do you sample?"),bi("没说中间有一件合格是否打断连续。","Unclear whether a passing item breaks the sequence."))];
  c.result.depth.preparation.practice=[{question:bi("检查时遇到不合格怎么办？","What if inspected units fail?"),approach:bi("把受影响的零件标出来。","Mark the affected parts.")}];
  both(c,"zh",["中间有一次合格","一批抽几件","把受影响的批次标出来。"],["没说中间有一件合格"]);
  both(c,"en",["A passing check","Mark the affected batch."],["Mark the affected parts."]);
  const safe=structuredClone(c);
  safe.raw_text+="另按累计数量处理，要标记受影响的零件。";
  assert.deepEqual(shown(safe),safe.result);
  const forbidden=sample("不得标记受影响的批次，只标记受影响的产品。");
  forbidden.result.depth.deliverables[0].check=bi("原文说“不得标记受影响的批次，只标记受影响的产品。”");
  forbidden.result.depth.preparation.practice=c.result.depth.preparation.practice;
  assert.deepEqual(shown(forbidden),forbidden.result);
  const k=sample("工作日09:30–15:00，周二至周五；人数面议。");
  k.result.conditions=[bi("工作日09:30–15:00限定周二至周五，周一是否出勤待定；周二至周五09:30–15:00。",
    "Weekdays 09:30–15:00, Tuesday to Friday, leaving Monday attendance unresolved; Tuesday to Friday, 09:30–15:00.")];
  both(k,"zh",["周二至周五 09:30–15:00。"],["周一"]);
  both(k,"en",["Tuesday to Friday, 09:30–15:00."],["Monday"]);
  for(const shift of ["每周一安排一次晨会。","周三上午远程办公。","另排值班。"]){
    assert.deepEqual(shown({...k,raw_text:k.raw_text+shift}),k.result);
  }
  const visit=sample("联系订阅即将到期的客户，协助续费。");
  visit.result.depth.deliverables[0].task=bi("联系客户","Call expiring clients.");
  both(visit,"en",["Call clients whose subscriptions are expiring."]);
  const cards=sample("入职签一年劳动合同。联系会员卡到期的客户提醒续费。");
  cards.result.depth.deliverables[0].task=visit.result.depth.deliverables[0].task;
  assert.deepEqual(shown(cards),cards.result);
  const privacy=sample("Remove names and contact information before sharing.");
  const output=bi("提交无可识别信息的记录。","Share records with no identifying information.");
  privacy.result.depth.deliverables[0].output=output;
  both(privacy,"zh",["已删去姓名和联系方式"]);
  both(privacy,"en",["with names and contact details removed"]);
  for(const source of ["Do not remove names and contact details.","Remove names and contact details. Then remove all identifying information."]){
    const b=sample(source);
    b.result.depth.deliverables[0].output=output;
    assert.deepEqual(shown(b),b.result);
  }
  const claim=sample("凭证齐全方可结案。缺材料时说明补偿所需的文件。");
  claim.result.depth.preparation.practice=[{question:bi("一份少了凭证，另一份凭证齐全，怎么处理？","One is missing a receipt. The other has complete documents. What next?"),approach:bi("先检查完整的申请，并把缺的凭证列出。","Review the complete claim with the missing document specified.")}];
  both(claim,"zh",["缺件的那笔"]);
  both(claim,"en",["on the incomplete claim only"]);
  const plain=structuredClone(claim);
  plain.result.depth.preparation.practice[0].question=bi("要补充哪份文件？","Which document is missing?");
  assert.deepEqual(shown(plain),plain.result);
  const independent=sample("资料缺失时不得自行关单。\n退款时不得自行改价。");
  const map=independent.result.depth.workMap;
  const tasks=independent.result.depth.deliverables;
  const [first,second]=independent.raw_text.split("\n");
  tasks[0].quote=first;tasks.push({...tasks[0],quote:second});
  map.authority=bi("组长离线时可发通知。","Send a notice if the lead is offline.");
  both(independent,"zh",["组长离线时可发通知。"]);
  both(independent,"en",["Send a notice if the lead is offline."]);
  map.authority=bi("资料缺失时记录；退款时不能自行关单、改价。","Record the details. Do not close or reprice a refund.");
  both(independent,"zh",[first,second],["退款时不能自行关单、改价"]);
  both(independent,"en",[first,second],["Do not close or reprice a refund."]);
  const lens=sample("凭记录可直接确认补偿。");
  const summary=bi("有记录的补偿可自行确认。","Staff may confirm a documented claim.");
  const zh=joinLens("分类决定谁当场有结果。","谁来认定记录有效？");
  const en=joinLens("Classification determines who gets an immediate result.","Who accepts the record?");
  Object.assign(lens.result.depth,{sociologyConceptId:"classification",sociologyQuotes:[lens.raw_text],sociologySummary:summary,sociologyOpenPointAt:{zh:zh.openPointAt,en:en.openPointAt}});
  lens.result.sociology=bi(zh.text,en.text);
  both(lens,"zh",[summary.zh,"谁来认定记录有效？"],["谁当场有结果"]);
  both(lens,"en",[summary.en,"Who accepts the record?"],["an immediate result"]);
  assert.equal(readingView({...lens,raw_text:lens.raw_text+"当天当场有结果。"},"zh").lens.reading,"分类决定谁当场有结果。");
  console.log(JSON.stringify({sourceBoundClarifications:true,unmodifiedArchive:true,counterexamples:true}));
}
