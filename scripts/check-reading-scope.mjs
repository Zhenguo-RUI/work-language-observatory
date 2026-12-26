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
  const {practiceScenario,practiceMaterials}=local("lib/reading-practice.ts");
  // Compare the screen and both export languages. Change the input numbers,
  // remove the supporting quote, and try an explicit exception to each rule.
  {
    const prepare=raw=>{
      const a=sample(raw);
      a.result.depth.preparation.materials=[bi("准备一张练习表。","Prepare a practice sheet.")];
      return a;
    };
    const unchanged=a=>assert.deepEqual(shown(a).depth.preparation.materials,a.result.depth.preparation.materials);
    const rule="若同一接口在7分钟内累计失败6次，向维护人员发出告警。";
    const a=prepare(rule);
    a.result.questions=[bi("滚动还是固定分段？","Rolling or fixed periods?")];
    const test={questionIndex:0,quote:rule,answerA:bi("滚动窗口","Rolling"),answerB:bi("固定分段","Fixed"),
      difference:bi("决定是否等下一段再数。","Whether to wait for the next period.")};
    a.result.depth.questionTests=[test];
    both(a,"zh",["6 行失败日志","按请求号算有 5 次","次数够了就要发告警"],["等下一段"]);
    both(a,"en",["6 failed attempts","5 distinct request IDs","A fixed count resets"],["wait for the next"]);
    for(const extra of ["重试也计数。","失败按请求号去重。","延迟告警。"])unchanged(prepare(rule+extra));
    for(const invalid of ["连续失败6次","累计失败1次","累计失败99次"])unchanged(prepare(rule.replace("累计失败6次",invalid)));
    const stale=structuredClone(a);
    stale.raw_text="仅核对接口状态。";
    unchanged(stale);
    assert.deepEqual(shown(stale).depth.questionTests,[test]);
    for(const rev of [{revision:2},{status:"published"},{engine:"rules"}])unchanged({...a,...rev});
    const brief="Prepare a weekly summary of bug reports.";
    const noContact=brief+" Never contact customers directly.";
    both(prepare(noContact),"zh",["摘要页码","收件时漏登","不能直接联系客户"]);
    both(prepare(noContact),"en",["page number","without contacting the customer directly"]);
    unchanged(prepare(brief));
    unchanged(prepare(noContact.replace("bug reports","staffing changes")));
    const claim="材料齐全且金额低于280元，专员可直接确认，其他情况交主管复核。";
    both(prepare(claim),"zh",["279 元","少一份"]);
    both(prepare(claim),"en",["279 yuan","leave one document out"]);
    for(const invalid of ["低于或等于","不高于","高于"])unchanged(prepare(claim.replace("低于",invalid)));
    unchanged(prepare(claim.replace("可直接","不可直接")));
    unchanged(prepare(claim+"特殊情况另行通知。"));
    const ready=prepare(claim);
    ready.result.depth.preparation.materials=[bi("试一笔材料不全的。","Try incomplete paperwork.")];
    unchanged(ready);
    const once=shown(prepare(claim));
    unchanged({...prepare(claim),result:once});
  }
  const exercise=(quote,text)=>({quote,scenario:{kind:"hypothetical",text}});
  const contacts=exercise("自主拓客，登记续费日期。",bi("参照公开行业名录登记到期日。","Use a public directory to list renewal dates."));
  const hint=practiceScenario(contacts,contacts.quote);
  assert.match(hint.text.zh,/哪份记录/);
  assert.match(hint.text.en,/confirm/);
  assert.doesNotMatch(hint.text.zh,/留空/);
  assert.equal(practiceScenario(contacts,contacts.quote+"日期缺失填待补，禁止留空。"),contacts.scenario);
  assert.equal(practiceScenario(contacts,"员工不得自行开发。"),contacts.scenario);
  const logs=exercise("日志按版本分开放，找出重复错误。",bi("两条相同错误分属两个版本；先按版本分开，再在各版本内标记。","Two identical errors span two versions; sort them separately by version, then flag repeats within each version."));
  assert.match(practiceScenario(logs,logs.quote).text.en,/Add the same error/);
  for(const condition of ["同一版本内相同报错出现三次才标记为重复。","跨版本也算。","达到阈值才能标记。"]){
    assert.deepEqual(practiceScenario(logs,logs.quote+condition),logs.scenario);
  }
  const twoSheets={materials:[bi("两张报表数量不同，找出差异。","Find differences between two sheets.")],practice:[]};
  const clicks="识别重复点击，核对两张报表的点击数量，记录未查清的差异。";
  assert.equal(practiceMaterials(twoSheets,[{quote:clicks}],clicks),twoSheets.materials);
  const inventory="库存数量有差异，交仓库复点。登记未查清的差异。";
  const harder=practiceMaterials(twoSheets,[{quote:inventory}],inventory);
  assert.match(harder[0].zh,/三个数/);
  assert.match(harder[0].en,/three figures/);
  assert.equal(practiceMaterials(twoSheets,[exercise(inventory,bi("复点有五件，列出三个数。","Keep the three counts."))],inventory),twoSheets.materials);
  for(const detail of ["结果仅仓库可见，文员对未查清的差异只标异常，不填写数量。","不得查看复点数量。","Only the stockroom sees the results."]){
    assert.equal(practiceMaterials(twoSheets,[{quote:inventory}],inventory+detail),twoSheets.materials);
  }
  const labels={materials:[bi("用表格给反馈分类，统计每组有几条。","Count requests in a spreadsheet."),bi("用卡片给需求分组，统计每组有几条。","Count requests on cards.")],practice:[]};
  const classify="按功能分类用户反馈，写成周报。";
  assert.match(practiceMaterials(labels,[{quote:classify}],classify)[1].zh,/来源编号/);
  const grouped=exercise(classify,bi("分别报出这两个功能的数量。","List those two features and their counts."));
  const mixed=exercise(classify,bi("同一条反馈涉及两个功能。","A single response concerns two features."));
  assert.match(practiceMaterials(labels,[grouped],classify)[1].en,/same source ID/);
  assert.equal(practiceMaterials(labels,[mixed],classify),labels.materials);
  assert.equal(practiceMaterials(labels,[{quote:classify}],classify+"每条只能选一个功能。"),labels.materials);
  assert.equal(practiceMaterials(labels,[{quote:classify}],"卖场接待顾客。"),labels.materials);
  for(const detail of ["每条仅归一个功能，周报只列合计，不附明细和来源编号。","明细不附编号。","Use only one feature per response."]){
    assert.equal(practiceMaterials(labels,[grouped],classify+detail),labels.materials);
  }
  const run=sample("回看日志，同一种错误连续出现四次时通知值班员。");
  const text=bi("出现四次时通知；夹入其他错误时如何计数原文未写。","Notify at four; the ad does not say how to count when another error appears in between.");
  const item=run.result.depth.deliverables[0];item.action=text;
  const prompt=bi("如何看同一批次？","Which entries form a batch?");
  run.result.terms=[{term:"连续",quote:run.raw_text,meaning:bi("连续四次","Four in a row"),alternative:text,question:prompt}];
  both(run,"zh",["出现四次时通知","从一次算起","打断连续计数",prompt.zh],["计数原文未写"]);
  both(run,"en",["Notify at four","start at one","breaks the run",prompt.en],["does not say how to count"]);
  for(const detail of ["同一类错误单独计数。","忽略后台报错。","另有累计条件。","其他错误不打断连续。","同组内允许夹杂其他报错，已有次数保留。只有检查成功才清零。"]){
    const asIs=shown({...run,raw_text:run.raw_text+detail});
    assert.deepEqual(asIs.depth.deliverables[0].action,text);
    assert.deepEqual(asIs.terms[0].alternative,text);
  }

  const contact=sample("需具备主动性，联系未答复的客户，记录时间。");
  contact.result.competenceWords=[{term:"主动性",quote:"需具备主动性，联系未答复的客户，记录时间。",
    evidenceQuotes:["联系未答复的客户"],question:bi(""),
    meaning:bi("安排回访，并继续跟进直至对方答复。","Planning calls and following up until they respond.")}];
  contact.result.depth.preparation.competencies=[{level:"required",quote:"需具备主动性",
    skill:bi("主动性，没人催办也会回访","Initiative, calling without daily prompting"),
    application:bi("可以按上次通话时间安排。","Use the date of the last call.")}];
  const form=x=>shown(x).depth.preparation.competencies[0];
  assert.deepEqual(form(contact).skill,bi("主动性","Initiative"));
  both(contact,"zh",["一种理解","工作中怎么用","安排回访，并跟进未回复的客户。","什么时候停止跟进？"],["没人催办","直至对方答复"]);
  both(contact,"en",["One interpretation","In practice","customers who have not replied","When should I stop"],["until they respond","without daily prompting"]);
  for(const policy of ["回访直至客户回复。","一次未回就停止。","Do not call until they respond.","客户拒绝后不再联系。"]){
    const withPolicy={...contact,raw_text:contact.raw_text+policy};
    assert.deepEqual(shown(withPolicy).competenceWords,contact.result.competenceWords);
  }
  const compound=structuredClone(contact);
  compound.raw_text="需具备主动性和较强的沟通能力。";
  compound.result.competenceWords[0].quote=compound.raw_text;
  compound.result.depth.preparation.competencies[0].skill=bi("主动性，沟通能力","Initiative and communication skills");
  assert.deepEqual(form(compound),compound.result.depth.preparation.competencies[0]);
  for(const [zh,en] of [["主动性，每班回访五次","Initiative and five calls per shift"],["主动性，记录时间","Initiative, recording the time"]]){
    const grounded=structuredClone(contact);
    grounded.result.depth.preparation.competencies[0].skill=bi(zh,en);
    assert.deepEqual(form(grounded).skill,bi(zh,en));
  }
  const existing=structuredClone(contact);
  existing.result.competenceWords[0].question=bi("应记录哪些内容？","What should I record?");
  assert.deepEqual(shown(existing).competenceWords[0].question,existing.result.competenceWords[0].question);
  assert.deepEqual(shown({...contact,revision:2}),contact.result);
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
  const check=bi("核对是否将受影响的零件贴标，并登记每批数量。","Check that you tag the affected parts and log counts per batch.");
  for(const raw of [
    "仓库巡检员每日核对包装清单，标记受影响批次，并给受影响的零件贴标，最后通知主管。",
    "标记受影响的批次。受影响的零件也要单独做标记。",
    "标记受影响批次。受影响的零件须另行贴上标签。",
    "Mark the affected batch and tag the affected parts.",
    "Mark the affected batch and label each affected part.",
    "Mark the affected batch. The affected parts must also be tagged."
  ]){
    const mixed=sample(raw);
    mixed.result.depth.deliverables[0].check=check;
    mixed.result.depth.preparation.practice=c.result.depth.preparation.practice;
    assert.deepEqual(shown(mixed),mixed.result);
    both(mixed,"zh",[check.zh,"把受影响的零件标出来。"]);
    both(mixed,"en",[check.en,"Mark the affected parts."]);
  }
  const batchOnly=sample("检查三件零件后，标记受影响批次。");
  batchOnly.result.depth.deliverables[0].check=check;
  both(batchOnly,"zh",["将受影响的批次贴标"],["将受影响的零件贴标"]);
  both(batchOnly,"en",["tag the affected batch"],["tag the affected parts"]);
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
  // Two restrictions with their own conditions do not form one banned
  // list. A legitimate third permission must survive either punctuation.
  for(const separator of ["，","；"]){
    const full=structuredClone(independent);
    const m=full.result.depth.workMap;
    const extra="资料缺失时可自行催补。";
    full.raw_text+="\n"+extra;m.quotes=[first,second,extra];
    m.authority=bi("资料缺失可自行催补；退款时不得自行改价"+separator+"资料缺失时不得自行关单。",
      "Staff may request missing documents. They may not change prices on refunds or close an incomplete case.");
    both(full,"zh",[m.authority.zh]);
    both(full,"en",[m.authority.en]);
    m.authority=bi("资料缺失时记录；退款时不能自行关单、改价。","Staff may request missing documents.");
    both(full,"en",[m.authority.en]);
    m.authority=bi("资料缺失时记录；退款时不得自行改价，资料缺失时不得自行关单。","Record each case separately.");
    both(full,"zh",[m.authority.zh]);
  }
  const lens=sample("凭记录可直接确认补偿。");
  const summary=bi("有记录的补偿可自行确认。","Staff may confirm a documented claim.");
  const zh=joinLens("分类决定谁当场有结果。","谁来认定记录有效？");
  const en=joinLens("Classification determines who gets an immediate result.","Who accepts the record?");
  Object.assign(lens.result.depth,{sociologyConceptId:"classification",sociologyQuotes:[lens.raw_text],sociologySummary:summary,sociologyOpenPointAt:{zh:zh.openPointAt,en:en.openPointAt}});
  lens.result.sociology=bi(zh.text,en.text);
  both(lens,"zh",[summary.zh,"谁来认定记录有效？"],["谁当场有结果"]);
  both(lens,"en",[summary.en,"Who accepts the record?"],["an immediate result"]);
  assert.equal(readingView({...lens,raw_text:lens.raw_text+"当天当场有结果。"},"zh").lens.reading,"分类决定谁当场有结果。");
  function verifyLens(text,expected=text){
    const record=structuredClone(lens);
    for(const lang of ["zh","en"]){
      const limit=lang==="zh"?"谁来认定记录有效？":"Who accepts the record?";
      const joined=joinLens(text[lang],limit);
      record.result.sociology[lang]=joined.text;
      record.result.depth.sociologyOpenPointAt[lang]=joined.openPointAt;
      assert.deepEqual(readingView(record,lang).lens,{reading:expected[lang],limit});
      both(record,lang,[expected[lang],limit]);
    }
  }
  verifyLens(bi("分类决定由谁复核，并不代表当场有结果。材料不足会改变审核路径。",
    "The classification does not promise an immediate result. Missing evidence changes the review route."));
  verifyLens(bi("能否当场有结果？原文没有说明。","Is an immediate result guaranteed? The ad does not say."));
  verifyLens(bi("当场有结果的说法没有依据。","An immediate result is not guaranteed."));
  verifyLens(bi("可直接确认不足以证明当场有结果。","The wording does not imply an immediate result."));
  verifyLens(bi("分类决定哪些工单当场有结果，哪些要多等主管审核；金额或材料不满足就不能直接确认。",
    "Classification determines who gets an immediate result."),bi(summary.zh+"金额或材料不满足就不能直接确认。",summary.en));
  verifyLens(bi("将‘当场有结果’视为承诺是误读；其他申请须在两日内答复。",
    "Treating ‘an immediate result’ as guaranteed is a mistake; other applications require a response within two days."));
  verifyLens(bi("把分类决定谁当场有结果写进制度是误读。","It is a mistake to say classification determines who gets an immediate result."));
  verifyLens(bi("分类决定谁当场有结果；其他申请须在两日内答复。","Classification determines who gets an immediate result; other applications require a response within two days."),
    bi(summary.zh+"其他申请须在两日内答复。",summary.en+" Other applications require a response within two days."));
  verifyLens(bi("先检查材料。分类决定谁当场有结果。再记录分流原因。",
    "Check the evidence. Classification determines who gets an immediate result. Log the reason."),
    bi("先检查材料。"+summary.zh+"再记录分流原因。","Check the evidence. "+summary.en+" Log the reason."));
  verifyLens(bi("分类决定谁当场有结果。","The classification does not promise an immediate result."),
    bi(summary.zh,"The classification does not promise an immediate result."));
  verifyLens(bi("不同门槛决定谁当场有结果。","Different thresholds determine who gets an immediate result."),summary);
  console.log(JSON.stringify({sourceBoundClarifications:true,unmodifiedArchive:true,counterexamples:true}));
}
