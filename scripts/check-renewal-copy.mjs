import assert from "node:assert/strict";

export function checkRenewalCopy({local,bi,fixture,render}){
  const {renewalCopy}=local("lib/renewal-copy.ts");
  const {readingBlocks}=local("lib/reading-export.ts");
  const raw="给即将到期的客户发送续签提醒，等客户回复后再提交申请。";
  const a={...fixture(),raw_text:raw,status:"draft",revision:1};
  const r=a.result,d=r.depth,t=d.deliverables[0],p=d.preparation;
  r.analysisVersion="work-language-v13";
  r.sourceTranslation={basis:"model",titleEn:"Renewal desk",sourceHash:"sample",paragraphs:[{source:raw,en:"Remind expiring clients."}]};
  r.headline=bi("向即将到期的客户发提醒","Notify expiring clients.");
  r.conditions=[bi("每两周核对到期客户","Check clients nearing expiry every two weeks."),bi("每班限四小时","Four hours per shift.")];
  r.terms=[{term:"即将到期",quote:raw,meaning:bi("日期临近","The date is near."),
    alternative:bi("没说明离到期还剩多久。","It is unclear when a client counts as nearing expiration."),
    question:bi("“即将到期”指提前多少周？","How many weeks before expiration does a client count as nearing expiration?")}];
  d.workMap.quotes=[raw];
  d.workMap.object=bi("即将到期的名单客户","Clients on the list who are nearing expiration");
  Object.assign(t,{quote:raw,task:bi("核对到期客户","Check expiring business customers."),
    action:bi("确认客户是否即将到期","Call clients and confirm whether they are nearing expiry."),
    scenario:{kind:"hypothetical",text:bi("名单上六家客户将在12天内到期，等回复再申请。",
      "Six clients on the list expire within 12 days. Wait for replies before applying.")}});
  p.competencies[0]={...p.competencies[0],quote:raw,application:bi("联系到期客户","Phone expiring customers.")};
  p.practice=[{question:bi("哪些客户下季度到期？","Which customers expire next quarter?"),
    approach:bi("我会先列出周五到期的两家客户。","I would list the two customers due to expire on Friday first.")}];
  const before=structuredClone(a),view=renewalCopy(r,raw);
  assert.equal(view.sourceTranslation,r.sourceTranslation);
  assert.equal(view.conditions.length,r.conditions.length);
  assert.equal(view.terms[0].question.en,"How many weeks in advance is a client's renewal date considered close?");
  assert.equal(view.terms[0].alternative.en,"It is unclear when a client's renewal date is considered close.");
  assert.equal(renewalCopy(view,raw),view);
  const evidence=record=>JSON.stringify(record,(key,value)=>key==="en"?undefined:value);
  assert.equal(evidence(view),evidence(r));
  for(const output of [render(a,"en"),readingBlocks(a,"en").map(b=>b.text).join("\n")]){
    for(const phrase of [
      "Notify clients whose renewal dates are approaching.","Check clients approaching their renewal dates every two weeks.",
      "Clients on the list approaching their renewal dates","Check business customers whose renewal dates are approaching.",
      "Call clients and confirm whether their renewal dates are approaching.",
      "Six clients on the list come up for renewal within 12 days. Wait for replies before applying.",
      "Phone customers whose renewal dates are approaching.","Which customers come up for renewal next quarter?",
      "I would list the two customers due for renewal on Friday first."
    ])assert(output.includes(phrase),phrase);
  }
  assert.deepEqual(a,before);
  for(const source of [
    "联系即将到期的客户，检查发票。","联系即将到期的客户。另行处理员工续签。","给会员卡即将到期的客户发送续签提醒。",
    "核对劳动合同即将到期的客户，跟进续签。","联系订阅即将到期的客户，询问续费。"
  ])assert.equal(renewalCopy(r,source),r);
  for(const [zh,en] of [
    ["到期的客户","The form says “expiring customers”."],["到期的客户","Print 'expiring clients'."],
    ["原文提到“到期客户”。","Call expiring customers."],["到期客户的折扣券","Customers have coupons due to expire in 2 days."],
    ["到期客户","No renewal has been agreed."],["联系新客户","Call expiring customers."]
  ]){
    const sample={...view,headline:bi(zh,en)};
    assert.equal(renewalCopy(sample,raw),sample);
  }
  const stale=structuredClone(view);
  stale.depth.deliverables[0]={...t,quote:"无关的依据"};
  assert.equal(renewalCopy(stale,raw),stale);
  const discount=bi("新客户的优惠周五到期，不可续期。","Discounts for new customers expire on Friday and cannot be renewed.");
  const mixed="给即将到期的客户发送续签提醒。"+discount.zh;
  const customer=bi("名单中七家客户下月到期，询问续费。","Seven customers on the list expire next month. Ask about renewal.");
  const expected=bi(customer.zh,"Seven customers on the list come up for renewal next month. Ask about renewal.");
  const conditions=[discount,customer,
    bi("老客户的权益明天到期。","Benefits for existing customers expire tomorrow."),
    bi("客户会籍将在五月到期。","Memberships of clients expire in May."),
    bi("客户的合同明天到期。","Contracts for customers on the list expire tomorrow."),
    bi("发给客户的链接即将到期。","Links for customers due to expire tomorrow must be replaced."),
    bi("客户的确认链接今天到期。","The link for a customer expires today."),
    bi("两家客户下月到期，不能续费。","Two clients expire next month and cannot renew."),
    bi("两家客户下月到期。","Two clients expire next month and are not eligible for renewal."),
    bi("两家客户下月到期。","Two clients expire next month and won't be able to renew."),
    bi("到期的客户暂不可续签。","Notify expiring customers."),
    bi("名单上没有本月到期的客户。","No customers on the list expire this month.")
  ];
  const result={...view,conditions,role:bi(mixed,"Notify expiring customers. "+discount.en)};
  const fixed=renewalCopy(result,mixed);
  assert.deepEqual(fixed.conditions,[discount,expected,...conditions.slice(2)]);
  assert.deepEqual(fixed.role,bi(mixed,"Notify customers whose renewal dates are approaching. "+discount.en));
  console.log(JSON.stringify({renewalDates:true,unchangedSource:true,renewalScreenAndExport:true}));
}
