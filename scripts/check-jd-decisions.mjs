// Synthetic, offline controls. Real model performance is measured separately.
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {createRequire} from "node:module";
import {mkdirSync,writeFileSync} from "node:fs";
import {resolve} from "node:path";

const out=resolve(".sites-runtime/jd-v13-tests");
mkdirSync(out,{recursive:true});
writeFileSync(out+"/package.json",'{"type":"commonjs"}');
const compiled=spawnSync(process.execPath,["node_modules/typescript/bin/tsc","--target","ES2022","--module","commonjs","--moduleResolution","node","--esModuleInterop","--skipLibCheck","--strict","--outDir",out,"lib/model-reading.ts","lib/reading-export.ts"],{encoding:"utf8"});
assert.equal(compiled.status,0,compiled.stdout+compiled.stderr);
const load=createRequire(import.meta.url);
const {numberedDuties,onlyConditions,sourceSections,advertisedAbilities,scopeInstructions,taskOnlyQuote}=load(out+"/jd-source.js");
const {decisionErrors}=load(out+"/jd-decisions.js");
const {unpackReading}=load(out+"/jd-wire.js");
const {ruleDraft,evidenceErrors}=load(out+"/analysis-engine.js");
const {currentReadingErrors}=load(out+"/current-reading-contract.js");
const {runModelReading}=load(out+"/model-reading.js");
const {readingBlocks}=load(out+"/reading-export.js");
const bi=(zh,en="Check the original wording.")=>({zh,en});
const blank=bi("","");
const {domainNote}=load(out+"/analysis-domain.js");
assert(domainNote("大模型评测助理","比较检索结果，标注相关程度。"));
assert(domainNote("LLM assessment","Test grading rubrics."));
assert(!domainNote("包装检验","对包装材料做抗压测试。"));
assert(!domainNote("新媒体编辑","用生成式 AI 改短推文。"));
assert(!domainNote("数据助理","标注道路类型，写测试记录。"));
{
 const ad="Responsibilities:\n1. Schedule calls with people who agreed to be contacted.\n2. Sort requests by topic.\nRequirements: Previous customer service experience is helpful.";
 assert(taskOnlyQuote(ad,"Sort requests by topic."));
 assert(!taskOnlyQuote(ad,"Previous customer service experience is helpful."));
 assert(!taskOnlyQuote("岗位职责：\n1. 核对运单，必须持有驾驶证。\n任职资格：在校生。","必须持有驾驶证"));
 assert(!taskOnlyQuote("岗位职责：拍照。任职要求：会拍照。","拍照"));
 const taskAsSkill=level=>({depth:{preparation:{competencies:[{level,quote:"Sort requests by topic.",skill:bi("按主题归类")}]}}});
 assert(decisionErrors(taskAsSkill("required"),ad).length);
 assert.deepEqual(decisionErrors(taskAsSkill("suggested"),ad),[]);
 assert.match(scopeInstructions(ad),/联系/);
 assert(!scopeInstructions(ad+" They also agreed to participate in the study."));
 const yes=bi("联系已同意受访的家长。","Call parents who agreed to be interviewed.");
 assert.equal(decisionErrors({headline:yes},ad).length,2);
 assert.deepEqual(decisionErrors({headline:yes},ad+" They agreed to be interviewed."),[]);
 assert.deepEqual(decisionErrors({role:bi("不能据此认定家长已同意受访。","They have not agreed to be interviewed.")},ad),[]);
 assert.deepEqual(decisionErrors({depth:{deliverables:[{scenario:yes}]}},ad),[]);
 const signedUp="仅向同意被联系的用户发送访谈邀请。是否同意受访由本人决定。";
 assert.equal(decisionErrors({headline:yes},signedUp).length,2);
 assert.deepEqual(decisionErrors({role:bi("同意被联系不等于同意受访。","Contact does not imply consent to participate.")},signedUp),[]);
 const standard="工作内容：\n每天必须用 Excel 汇总到货单。\n任职要求：高中及以上。";
 const prior=standard.replace("每天必须用 Excel 汇总到货单","应聘者必须会使用 Excel");
 const cite=(quote,level)=>({depth:{basis:"model",preparation:{competencies:[{level,skill:bi("会用 Excel"),quote}]}}});
 assert.deepEqual(decisionErrors(cite("每天必须用 Excel 汇总到货单。","suggested"),standard),[]);
 assert(decisionErrors(cite("每天必须用 Excel 汇总到货单。","required"),standard).length);
 assert.deepEqual(decisionErrors(cite("应聘者必须会使用 Excel。","required"),prior),[]);
 assert(decisionErrors(cite("应聘者必须会使用 Excel。","suggested"),prior).length);
 const englishTask="Duties:\nStaff must use Excel to log returns.\nQualifications: High school diploma.";
 assert.deepEqual(decisionErrors(cite("Staff must use Excel to log returns.","suggested"),englishTask),[]);
 const docs="申请时提交毕业证和学位证。";
 assert(decisionErrors({conditions:[bi(docs,"Bring a degree certificate and a degree certificate.")]},docs).length);
 assert.deepEqual(decisionErrors({conditions:[bi(docs,"Bring both your graduation certificate and your degree certificate.")]},docs),[]);
 const damaged="包装破损的商品送检。";
 assert.equal(decisionErrors({role:bi("破损商品送检。","Check damaged goods.")},damaged).length,2);
 assert.deepEqual(decisionErrors({role:bi("送检包装破损的商品。","Check goods with damaged packaging.")},damaged),[]);
 assert.deepEqual(decisionErrors({role:bi("破损商品送检。","Check damaged goods.")},damaged+"商品本身损坏也送检。"),[]);
 assert.deepEqual(decisionErrors({role:bi("记录破损的商品包装。","Record damaged product packaging.")},damaged),[]);
 assert.deepEqual(decisionErrors({role:bi("包装袋有破损的商品送检。","Check products with torn wrappers.")},damaged),[]);
 const waivers="场务兼职\n专业不限。无需相关经历。分工面谈。";
 const reading={depth:{basis:"model"},conditions:[bi("周末到岗。","Attend at weekends.")]};
 assert.equal(decisionErrors(reading,waivers).length,2);
 reading.conditions=[bi("不限专业，不要求有相关经验。","All disciplines are welcome. No prior experience is required.")];
 assert.deepEqual(decisionErrors(reading,waivers),[]);
 reading.conditions[0].en="Only accounting majors with work experience can apply.";
 assert.equal(decisionErrors(reading,waivers).length,2);
 reading.conditions[0].en="Applicants in any area of study are welcome, including those with no prior experience.";
 assert.deepEqual(decisionErrors(reading,waivers),[]);
}
const cases=[
 ["退费登记。单笔退款低于350元且包装完好可直接确认，其余交经理。","包装完好时，正好350元我直接确认。","At 350 yuan with intact packaging, I would confirm the refund myself.","349元且包装完好我直接确认，350元的交经理。","I would approve the 349 yuan refund directly and refer the other one."],
 ["退款低于350元且包装完好可直接确认，其余交经理。","一笔350元的我会直接确认，300元的交经理。","I would approve the 350 yuan refund directly.","包装破损交经理，299元且包装完好可直接确认。","If the packaging is damaged, refer it to the manager. With intact packaging I can confirm 299 yuan directly."],
 ["单笔补偿不超过150元且凭证齐全时可直接确认，其他交主管。","凭证不全也能直接确认80元。","I can approve a 120 yuan claim directly even with missing documents.","凭证齐全且不超过150元可直接确认，其他的都要交主管。","With complete proof I can approve up to 150 yuan directly, otherwise I must refer it to a supervisor."],
 ["单笔退款低于350元且包装完好可直接确认。","包装破损也可以直接确认100元。","With damaged packaging, I can confirm the 100 yuan refund directly.","299元且包装完好可直接确认，300元包装破损交经理。","At 349 yuan with intact packaging I can confirm the refund myself, but damaged packaging requires review."],
 ["领班确认后才可重新开机。","先重新开机，再让领班确认。","I would restart the machine before the supervisor confirms.","领班没有确认，我就不开机。","I would never restart the machine before the supervisor confirms."],
 ["操作员须等组长确认后才能复机。","我会先复机，随后请组长确认。","I would restart first, then ask the shift lead to confirm.","不能先复机再让组长确认。","I would check first and restart only after confirmation."],
 ["The supervisor must approve the revised guide before it is used in an interview.","先用新版提纲访谈，再请主管审批。","I would use the revised guide before obtaining approval.","获批后才用新版提纲访谈。","I would not use the new guide without approval."],
 ["备件检验员。连续四件出现气泡时通知组长。","累计四件就够，不用连续。","Four nonconsecutive failures are enough.","累计四件不够，还得看它们是不是连着出现的。","Four in total would not qualify if the sequence was broken."],
 ["一班内累计五次就登记。","必须连续五次才登记。","Only five consecutive occurrences qualify.","中途被打断也照样计入本班。","Count all five in the same shift."],
 ["单笔退款低于450元且包装完好时可直接确认。","包装完好时450元也能直接确认。","A 450 yuan return may be approved directly.","包装完好也不能直接确认450元。","I would not approve 450 yuan directly."],
 ["退款不超过450元且包装完好时可直接确认。","450元且包装完好也必须报主管。","With intact packaging, a 450 yuan refund must go to a manager.","包装完好时，450元可以直接确认。","Even at 450 yuan the intact item qualifies."],
 ["单价不符先报告，未经确认不得修改。","可以自行修改单价，再报告。","I can change the price before reporting it.","我不会先自行修改单价。","I cannot change the price before confirmation."],
 ["收银记录与库存对不上时，盘点员不调整系统库存。","我会直接调整系统库存。","I would edit the stock count.","不要自行调整库存。","I would not change inventory."],
 ["No weekend work. Figma is required. Excel is preferred.","Figma 只是加分项。","A candidate must know Excel.","用过 Excel 更佳。","Excel is preferred."],
 ["公司提供客户名单，无需自行开发。","必须自行开发客户。","The employee must find leads without a company list.","公司提供客户名单，无需自行开发。","The employer supplies the list."],
 ["公司不提供名单，需自行开发。","公司提供完整名单。","The company supplies all leads.","需要自己开发。","The company provides no list."],
 ["价格不符报采购经理，未经确认不得修改。","必须由采购经理批准。","The purchasing manager must approve changes.","采购经理收报告。谁确认价格还没写清。","The purchasing manager receives the report."],
];
// A quote can be exact even when the interpretation reverses its approval order.
const promises="单笔优惠不超过300元时可按已公布的优惠表处理；超过300元须先由商务负责人批准，未批准前不能向客户承诺。";
const approval="For discounts over 475 yuan, do not promise the customer a discount before the manager approves it.";
cases.push(
 [promises,"单笔优惠超过300元也可以先向客户承诺，之后再报商务负责人批准。","For discounts over 300 yuan you may promise the customer first and obtain approval from the business lead later.","超过300元先请商务负责人批准，获批后再向客户承诺。","For discounts over 300 yuan, only make a commitment to the customer once the business lead has approved it."],
 [promises,"未获批准也可以直接向客户承诺优惠。","I can promise the discount without prior approval.","未经同意，我不会先向客户承诺。","I would never promise the customer a discount without approval."],
 [approval,"我会先承诺优惠，再找主管补批。","I would make a commitment to the customer before obtaining approval.","我会拒绝先承诺后报批的要求。","I would decline to promise a discount before the manager approves."],
 [promises,"超过300元也可以当场向客户承诺。","You can directly promise a discount over 300 yuan.","超过300元先取得批准，再直接向客户承诺。","You can directly promise a discount over 300 yuan only after approval."],
 [promises,"未批准前也能向客户承诺。","Without approval you may promise the customer a discount.","未获批准前我不向客户承诺。","I can promise a discount of 300 yuan without approval."],
 [approval,"批准前就可以承诺这笔优惠。","Before receiving approval, you may promise the discount.","优惠475元可直接承诺，无须另行审批。","I can promise a discount of 475 yuan without further approval."],
);
{
 const raw="岗位职责：\n1. "+promises;
 const [duty]=numberedDuties(raw);
 const reading=action=>({competenceWords:[],depth:{deliverables:[{quote:duty,action}],dutyCoverage:[{quote:duty,deliverableIndexes:[0],mergeReason:blank}]}});
 const wrong=bi("我会先向客户承诺，再请商务负责人批准。","I would promise the customer first, then seek approval.");
 const errors=currentReadingErrors(reading(wrong),raw);
 assert.equal(errors.length,2);
 assert(errors.every(x=>x.startsWith("depth.deliverables[0].action.")&&x.includes("approval before")));
 for(const value of [
   bi("未批准前不能向客户承诺。","No promises may be made before approval."),
   bi("主管批准前只能说明流程，得到批准后才向客户承诺。","Wait for approval, then promise the discount."),
   bi("先承诺再报批的做法不合规。","Promising the discount before approval would be wrong."),
   bi("我会等负责人点头后再承诺。","I would wait for approval before promising the discount."),
   bi("客户要求先承诺再报批，我会拒绝。","The customer asks me to promise first and get approval later. I would refuse."),
   bi("在批准前能否向客户承诺？","May I promise the customer a discount before approval?"),
   bi("单笔优惠不超过300元时可以直接承诺，无须另行审批。","Up to 300 yuan, you may promise the discount without prior approval."),
   bi("优惠280元可按表承诺，超过300元先报批。","You may promise 280 yuan without extra approval, but anything over 300 yuan requires prior approval.")
 ])assert.deepEqual(currentReadingErrors(reading(value),raw),[],value.zh);
 assert.deepEqual(decisionErrors({role:wrong},"审批由主管负责。客服向客户承诺回复时间。"),[]);
}
cases.push(
 ["盘点员不得自行调整系统库存。","我会直接调整系统库存。","I would edit the inventory.","我会拒绝直接调整系统库存，先核对记录。","I would decline to adjust the inventory."],
 ["单笔退款低于350元且包装完好可直接确认，其余交经理。","退款超过350元也可直接确认。","Above 350 yuan I would approve the refund myself.","超过350元要交给经理。","I would refer anything over 350 yuan to a manager."],
 ["包装膜连续两箱不合格时通知组长。","前后两箱不必连续。","The two failures do not have to be consecutive.","两箱之间有一箱合格，这两次不连续。","I would not stop the line if the failures are not consecutive."],
 ["Review weekly reports. SQL is required but Python is preferred.","SQL 只是加分项。","SQL is a plus.","SQL 必须而 Python 优先。","SQL is required and Python is a plus."],
 ["SQL is required and Python is preferred.","Python 必须会。","Python is mandatory.","会 Python 加分。","Python is helpful."],
 ["每周需到岗三天，周末无需到岗。","周末必须到岗。","Weekend attendance is required.","周末不用上班。","No weekend work."],
 ["周六必须到场。","周六不用到场。","No weekend work.","周日不用到场。","The ad specifies Saturday attendance."],
 ["Weekend work is not required.","周末需上班。","You must work on weekends.","周末不需要来。","Weekend work is optional."],
);
{
 const posting="盘点员不得自行调整系统库存。";
 const question=bi("同事让你直接调整系统库存，你会怎么回应？","A colleague asks you to edit the inventory. How would you respond?");
 const practice=(approach)=>({depth:{preparation:{practice:[{question,approach}]}}});
 assert.deepEqual(decisionErrors(practice(bi("我会拒绝直接调整库存。","I would decline.")),posting),[]);
 const errors=decisionErrors(practice(bi("我会直接调整系统库存。","I would edit the inventory.")),posting);
 assert.equal(errors.length,2);
 assert(errors.every(x=>x.includes(".approach.")));
 const raw="SQL is required but Python is preferred.";
 const skills=(a,b)=>({depth:{preparation:{competencies:[{skill:bi("SQL","SQL"),level:a,quote:"SQL is required"},{skill:bi("Python","Python"),level:b,quote:"Python is preferred"}]}}});
 assert.deepEqual(decisionErrors(skills("required","preferred"),raw),[]);
 assert.equal(decisionErrors(skills("preferred","required"),raw).length,2);
 assert.deepEqual(decisionErrors(skills("preferred","required"),"SQL or Python is required."),[]);
}
let blocked=0,accepted=0;
for(const [raw,zh,en,okZh,okEn] of cases){
 for(const [lang,bad,ok] of [["zh",zh,okZh],["en",en,okEn]]){
  for(const build of [v=>({headline:v}),v=>({depth:{deliverables:[{check:v}]}}),v=>({depth:{preparation:{practice:[{approach:v}]}}}),v=>({depth:{questionTests:[{answerB:v}]}})]){
    assert(decisionErrors(build({[lang]:bad}),raw).length,bad);blocked++;
    assert.deepEqual(decisionErrors(build({[lang]:ok}),raw),[],ok);accepted++;
  }
 }
}
// No made-up wage for an explicitly deferred fee. A fee per class or
// per day should not become a claim about the date of the bank transfer.
{
 const {presumesBenefit,followUpHints}=load(out+"/jd-followup.js");
 const unknown="加班后能否调休面议。";
 const when=bi("调休怎么安排？","How is time off in lieu arranged?");
 assert(presumesBenefit(unknown,when));
 assert(presumesBenefit("是否提供年终奖还没定。",bi("年终奖发多少？")));
 assert(presumesBenefit("We have not decided whether to offer comp time.",bi("休息办法呢？","When can we take comp time?")));
 assert(!presumesBenefit("有调休，具体日期面议。",when));
 assert(!presumesBenefit("加班可调休，能否调休到下个月面议。",when));
 assert(!presumesBenefit("You receive a bonus. We will decide whether to pay the bonus in April or May.",bi("哪月发？","When is the bonus paid?")));
 assert(presumesBenefit(unknown,bi("如果加班，调休怎么安排？","If I work late, how is comp time arranged?")));
 assert(presumesBenefit(unknown,bi("加班可以调休吗？","Is time off in lieu available?"),{answerA:bi("本月内"),answerB:bi("次月内")}));
 assert(presumesBenefit("能否补休面议。",bi("看规定。","If I work weekends, when can I take comp time?")));
 assert(!presumesBenefit(unknown,bi("调休若获批，哪天能休？","When can I take time off in lieu if approved?")));
 assert(!presumesBenefit("有调休，是否能转正未定。",when));
 assert(!presumesBenefit(unknown,bi("若可以调休，怎么安排？","When can I take time off in lieu if approved?"),{answerA:bi("当月"),answerB:bi("次月")}));
 assert(!followUpHints("Tag the support tickets with user feedback."));
 assert.match(followUpHints("Mark the affected batch."),/标记范围/);
 assert(!presumesBenefit(unknown,bi("若可以调休，什么时候能用？","If offered, when can I take time off in lieu?")));
 assert(!presumesBenefit(unknown,bi("我能调休吗？","Can I take time off in lieu?")));
 assert(!presumesBenefit("周末需到岗，是否提供奖金面议。",bi("周末要来几次？","How many weekend shifts are there?")));
 // The two arrays can be in different orders. A repair may edit precisely
 // one associated trio of answers and, only on a stem error, its question.
 const {planReplyRepair,applyReplyRepair,replyPayload}=load(out+"/jd-reply-repair.js");
 const replies={answerA:bi("可以补休。","Yes."),answerB:bi("没有补休。","No."),difference:bi("要看本周是否还能腾出一天。","Check your availability for the rest of the week.")};
 const q2=bi("周末几点到？","What time do I start on weekends?");
 const next={question:bi("加班后能调休吗？","Is time off in lieu available?"),...replies};
 const result={questions:[when,q2],competenceWords:[],depth:{dutyCoverage:[],questionTests:[
  {questionIndex:1,quote:"周末到岗。",answerA:bi("早上。"),answerB:bi("下午。"),difference:bi("上午有没有空。")},
  {questionIndex:0,quote:unknown,...replies}
 ]}};
 const issues=currentReadingErrors(result,"周末到岗。"+unknown);
 assert.equal(issues.length,1);assert.match(issues[0],/^questions\[0\]:/);
 const p=planReplyRepair(result,[...issues,"depth.questionTests[1].difference: repeat"],{test:1});
 assert.equal(p.kind,"question");assert.equal(p.index,1);
 assert.deepEqual(p.companyBrief,{test:1});
 assert.equal(replyPayload(p,unknown,issues).input.quote,unknown);
 assert.equal(planReplyRepair(result,[...issues,"depth.questionTests[0].difference: repeat"],null),undefined);
 assert.equal(planReplyRepair(result,["questions[7]: missing"],null),undefined);
 const duplicate=structuredClone(result);duplicate.depth.questionTests[0].questionIndex=0;
 assert.equal(planReplyRepair(duplicate,issues,null),undefined);
 for(const v of [{...next,quote:"新引文"},replies,{...next,question:{zh:"仅中文"}},{...next,questionIndex:1}])
  assert.equal(applyReplyRepair(p,v),undefined);
 const resolved=applyReplyRepair(p,next);
 assert.deepEqual(resolved,{...result,questions:[next.question,q2]});
 assert.deepEqual(currentReadingErrors(resolved,"周末到岗。"+unknown),[]);
 assert.deepEqual(result.questions,[when,q2]);
}
const feeQuestion=bi("报酬按小时还是按次算？","How is pay calculated?");
const feeRaw="兼职领队，带队往返。报酬面谈。";
function payIssues(answerA,answerB,difference,raw=feeRaw,question=feeQuestion){
 const reading={questions:[question],competenceWords:[],depth:{dutyCoverage:[],questionTests:[{quote:"报酬面谈",questionIndex:0,answerA,answerB,difference}]}};
 return currentReadingErrors(reading,raw).filter(s=>/supply a pay|distinguish a rate/.test(s));
}
const attendance=bi("按实际出勤日计薪","Per day worked"),fixed=bi("按整月固定结算","Fixed monthly amount");
assert.equal(payIssues(attendance,fixed,bi("少到岗一天，前一种收入就少一天。")).length,0);
assert.equal(payIssues(bi("每小时五十元"),fixed,bi("要算通勤成本。")).length,1);
assert.equal(payIssues(bi("按小时","£22 per hour"),fixed,bi("要算通勤成本。")).length,1);
assert.equal(payIssues(attendance,fixed,bi("前一种当周就能拿到，后一种月底拿。")).length,1);
assert.equal(payIssues(attendance,fixed,bi("会影响发放时间。","You get paid at the end of the month.")).length,1);
assert.equal(payIssues(attendance,fixed,bi("什么时候到账还得问。")).length,0);
function policyIssues(source,question,a,b,difference){
 const pair={quote:source,questionIndex:0,answerA:bi(a),answerB:bi(b),difference};
 return currentReadingErrors({competenceWords:[],questions:[bi(question)],depth:{dutyCoverage:[],questionTests:[pair]}},source);
}
{
 const marked=(diff,source="标记有瑕疵的批次。",a="按当日工单")=>policyIssues(source,"按什么标记？",a,"按生产线",diff);
 assert.match(marked(bi("按工单就要隔离整批产品。"))[0],/^depth\.questionTests\[0\]\.difference/);
 assert.match(marked(bi("查相应的工单。","You must hold the entire shipment."))[0],/isolate/);
 assert.deepEqual(marked(bi("能核对哪些生产记录，是否隔离要另问。","Ask whether to hold the entire shipment.")),[]);
 assert.deepEqual(marked(bi("需要隔离同一单产品。"),"标记并隔离该批次。"),[]);
 assert.deepEqual(marked(bi("需要隔离同一单产品。"),undefined,"按工单标记并隔离"),[]);
 assert.deepEqual(marked(bi("需要核对的批次不同。","The difference is how many records to check.")),[]);
 assert.match(marked(bi("如果按工单标记，就必须隔离整批产品。","If you mark by work order, you must isolate the batch."))[0],/isolate/);
 assert.deepEqual(marked(bi("只涉及标记范围，不涉及隔离。","Neither answer requires you to isolate a batch.")),[]);
 assert.deepEqual(marked(bi("如果还需要隔离，得问问由谁来做。","If stock needs to be isolated, ask who handles it.")),[]);
 const pay=(diff,a="按完成的项目")=>policyIssues(feeRaw,feeQuestion.zh,a,"按实际到岗天数",diff);
 assert.match(pay(bi("两者缺勤时结法不同。"))[0],/absence/);
 assert.match(pay(bi("按项目算。","An absence changes how much you get paid."))[0],/absence/);
 assert.deepEqual(pay(bi("前一种缺勤要扣钱。"),"月薪固定，缺勤扣钱"),[]);
 assert.deepEqual(pay(bi("缺勤怎么扣还要另问。","Ask whether an absence affects pay.")),[]);
 assert.deepEqual(pay(bi("按天算先数到岗日，按项目算先确认有几个项目。")),[]);
 const commission=(diff,raw="另有业务提成。")=>policyIssues(raw,"提成怎么算？","按签约额","按实际回款额",diff);
 assert.match(commission(bi("这影响何时能确认提成。"))[0],/commission/);
 assert.match(commission(bi("原文没说。","This changes when commission is paid."))[0],/commission/);
 assert.deepEqual(commission(bi("一笔签了约却没回款的单子，只有前一种能算。")),[]);
 assert.deepEqual(commission(bi("提成发放时间另问。","Ask when commission is paid.")),[]);
 assert.deepEqual(commission(bi("两种提成确认时间不同。"),"业务提成确认时间按签约或回款时间定。"),[]);
}
const project=bi("按完成的项目结算。","Per completed project.");
assert.equal(payIssues(project,attendance,bi("要等项目完成后才有收入。")).length,1);
assert.equal(payIssues(project,attendance,bi("报酬取决于完成的项目数。","You are paid only after a project is completed.")).length,1);
assert.equal(payIssues(project,attendance,bi("同样做一周，可能少拿一份，但不等于订单完成后才付款。","This does not mean you get paid after completion.")).length,0);
assert.equal(payIssues(project,attendance,bi("交付后才能拿钱。","For piecework, you get paid when you finish a project.")).length,1);
assert.equal(payIssues(project,attendance,bi("同样去三天，多做一个项目，第一种有可能多拿一份钱。","Another completed project could increase your pay for the same three days.")).length,0);
assert.equal(payIssues(bi("按到岗日结算"),fixed,bi("第一种当周拿到报酬。")).length,1);
assert.equal(payIssues(bi("按日计费，当天结清"),fixed,bi("第一种当天拿钱。")).length,0);
assert.equal(payIssues(bi("每小时50元"),fixed,bi("看排了几小时。"),"带队往返，每小时50元，其他安排面谈。").length,0);

assert.equal(payIssues(bi("每小时80元"),fixed,bi("安排班次。"),"核对一笔100元的退款，工资面谈。").length,1);
assert.equal(payIssues(attendance,fixed,bi("车费每天20元，先估计来回的天数。")).length,0);
assert.equal(payIssues(attendance,fixed,bi("报酬是每天120元。")).length,1);
assert.equal(payIssues(bi("日薪85元","CNY 85 per day."),fixed,bi("确认排班。"),"日薪85元，其他待遇面谈。").length,0);
assert.match(payIssues(attendance,fixed,bi("核对账单。"),feeRaw,bi("每天给500元吗？"))[0],/^questions\[0\]/);
assert.equal(payIssues(attendance,fixed,bi("按天算不代表当天发钱。")).length,0);

{
 const {planReplyRepair}=load(out+"/jd-reply-repair.js");
 const followUp=(difference,answerB=bi("自己维护账号。","I maintain the account."),question=bi("我会分到哪些工作？","What would I do?"))=>{
  const pair={questionIndex:0,quote:"具体任务面谈。",answerA:bi("整理清单。","Sort the list."),answerB,difference};
  return {questions:[question],competenceWords:[],depth:{dutyCoverage:[],questionTests:[pair]}};
 };
 const raw="招编辑，具体任务面谈。";
 const unsupported=bi("后者要求你从第一天就能自己发布。","The latter requires publishing judgment from day one.");
 for(const diff of [bi(unsupported.zh),bi("需要自己发布。",unsupported.en)]){
  const r=followUp(diff),issues=currentReadingErrors(r,raw);
  assert.equal(issues.length,1);
  assert.match(issues[0],/^depth\.questionTests\[0\]\.difference:/);
  assert.equal(planReplyRepair(r,issues,null).kind,"followup");
 }
 assert.deepEqual(currentReadingErrors(followUp(unsupported),raw+"到岗第一天须自己发布。"),[]);
 assert.deepEqual(currentReadingErrors(followUp(unsupported,bi("第一天要自己发布。")),raw),[]);
 assert.deepEqual(currentReadingErrors(followUp(unsupported,undefined,bi("入职首日做什么？")),raw),[]);
 assert.deepEqual(currentReadingErrors(followUp(bi("是否第一天就要发布还得问。","You may need to ask whether you're expected to publish on day one.")),raw),[]);
}
{
 const raw="如有损坏或过期，放到隔离区并通知主管，不自行报废或送出。\n如有短缺则先报告。";
 const role=bi("遇到异常，先报告或放到待处理区，不能自行报废。","If anything is wrong, report it or move it to the pending area instead of scrapping it.");
 const errors=decisionErrors({role},raw);
 assert.deepEqual(errors.map(e=>e.split(":")[0]),["role.zh","role.en"]);
 assert.deepEqual(decisionErrors({role:bi("损坏或过期时隔离并报告。短缺时报告。","Isolate and report damage or expiry. Report shortages."),depth:{deliverables:[{scenario:{text:role}}]}},raw),[]);
 const audit="核对档案，不修改任何原始材料。\n发现权限名单与实际访问权限不一致时上报。";
 const ban=bi("岗位不能自行改名单或权限。","The role cannot revise the list or permissions.");
 assert.equal(decisionErrors({terms:[{alternative:ban}]},audit).length,2);
 assert.deepEqual(decisionErrors({terms:[{alternative:ban}]},audit+"禁止更改名单和权限。"),[]);
 assert.deepEqual(decisionErrors({role:bi("我会先上报，不自行修改权限。","I would report it and leave access unchanged.")},audit),[]);
 assert.deepEqual(decisionErrors({role:bi("只凭这句不能推断岗位无权修改权限。","It does not say whether you can edit the list.")},audit),[]);
 assert.deepEqual(decisionErrors({role:bi("谁能改名单没写，发现不一致要上报。","It doesn't say who can edit the list. Report a mismatch.")},audit),[]);
 const noEdit="不要改动档案原件。";
 assert.equal(decisionErrors({role:bi("你可以直接修改档案原件。")},noEdit).length,1);
 assert.deepEqual(decisionErrors({role:bi("不能直接修改档案原件。")},noEdit),[]);
}
const duplicate=bi("报名时请完整说明每周能到岗的日期。出勤时间已经写明，后面重复的这一整段不应在每个备选答案中反复出现。");
assert(currentReadingErrors({competenceWords:[],depth:{questionTests:[{answerA:duplicate,answerB:duplicate}],dutyCoverage:[]}},"工作时间周一到周五").some(s=>s.includes("repeated wording")));
{
 const onDuty="招聘编辑实习生\n每周四发布校园公告，未经主任批准不得发布。\n每周到岗三天。";
 assert.equal(onlyConditions(onDuty),false);
 const reception="工作内容：\n1. 登记访客。\n周末进门须经保安批准后才可放行。\n2. 收回证件。\n周末将余下证件交接给晚班。\n薪资按日结算。";
 const numbered="职责：\n1. 预备工具。\n2. 记录当班用量。";
 const offer="有设备操作培训，接受无经验；能适应轮班。";
 assert.deepEqual(numberedDuties(numbered+"\n"+offer),["预备工具。","记录当班用量。"]);
 for(const tail of ["有设备操作培训，记录培训结果。","有设备操作培训。\nRecord the results.","有设备操作培训；主管确认后才可放行。","有设备操作培训时负责登记。","周末核对出库单。","Schedule: report outstanding orders."])
  assert.equal(numberedDuties(numbered+"\n"+tail).at(-1),"记录当班用量。\n"+tail);
 assert.match(scopeInstructions("服务即将到期，联系客户谈续约。"),/subscription expires/);
 assert(!scopeInstructions("产品到期后下架。"));
 assert.deepEqual(numberedDuties(reception),["登记访客。\n周末进门须经保安批准后才可放行。","收回证件。\n周末将余下证件交接给晚班。"]);
 assert.deepEqual(numberedDuties("Responsibilities:\n1. Gather customer requirements.\n2. Prepare a report.\nRequirements: Degree."),["Gather customer requirements.","Prepare a report."]);
 assert.deepEqual(numberedDuties("1. 记录发货数量。\n2. 清点物品。\n排班另议。会用扫码工具者优先。"),["记录发货数量。","清点物品。"]);
 const item=(quote,level)=>({depth:{basis:"model",preparation:{competencies:level?[{quote,level,skill:bi("会用 SQL","SQL skills")}]:[]}}});
 for(const quote of ["不要求会 SQL。","No SQL experience required.","SQL is not required.","SQL is optional.","We don't require SQL."]){
   const text="核对仓库收货单。\n"+quote;
   assert.deepEqual(decisionErrors(item(quote),text),[]);
   assert(decisionErrors(item(quote,"required"),text).length,quote);
   assert(decisionErrors(item(quote,"preferred"),text).length,quote);
   assert.deepEqual(decisionErrors({role:bi("没有使用过 SQL 也可报名。","SQL experience is not required.")},text),[]);
   assert(decisionErrors({role:bi("用过 SQL 优先。","SQL experience is preferred.")},text).length);
 }
 for(const quote of ["有 SQL 使用经验者优先，非必需。","SQL is preferred but not required.","Prior SQL use is helpful, not essential."]){
   const text="核对仓库收货单。\n"+quote;
   assert.deepEqual(decisionErrors(item(quote,"preferred"),text),[]);
   assert(decisionErrors(item(quote,"required"),text).length);
 }
}
const ad="职位职责：\n（1）拍摄两件样品。\n（2）整理底片。\n任职资格：\n1. 会使用电脑。";
const duties=numberedDuties(ad);
assert.deepEqual(duties,["拍摄两件样品。","整理底片。"]);
assert.deepEqual(numberedDuties("1.本科毕业。\n2.两年相关工作经验。"),[]);
assert(!onlyConditions("店务兼职\n周末到岗，核对入场券。具体分工面谈。"));
assert.deepEqual(sourceSections("核对小票。整理库存。").duties,["核对小票。","整理库存。"]);
assert.deepEqual(advertisedAbilities("薪酬面试时沟通，整理机器学习样本。要求学习能力强，执行力强。"),["学习能力强","执行力强"]);
const sample={followUps:[],duties:duties.map((_,i)=>({quote:"D"+(i+1)}))};
const pack=unpackReading(sample,ad,duties,false);
assert.deepEqual(pack.depth.dutyCoverage.map(c=>c.quote),duties);
assert.deepEqual(pack.depth.dutyCoverage.map(c=>c.deliverableIndexes),[[0],[1]]);
const reversed=unpackReading({...sample,duties:[...sample.duties].reverse()},ad,duties,false);
assert(currentReadingErrors(reversed,ad).some(s=>s.includes("full numbered")));
assert(!unpackReading({...sample,duties:[{quote:"替换原片。"}]},ad,duties,false).depth.dutyCoverage.some(d=>ad.includes(d.quote)));
const raw="展馆助理\n周日到岗。报名条件不限专业。具体工作面谈。";
assert(onlyConditions(raw));
const draft=ruleDraft(raw,"展馆助理",[]);
assert.deepEqual(evidenceErrors(draft,raw),[]);
assert.equal(draft.depth.deliverables.length,0);
const flat={headline:bi("这份 JD 信息很少。","The posting is brief."),role:bi("只知道周日到岗，日常分工要问展馆。","Sunday attendance is specified, but the duties are open."),conditions:[bi("周日到岗，不限专业。","Sunday attendance. All majors welcome.")],competenceWords:[],followUps:[{question:bi("上周日助理做了什么？","What did the assistant do last Sunday?"),quote:"具体工作面谈。",answerA:bi("在门口核对预约。","Checked bookings."),answerB:bi("在展厅带团。","Led tours."),difference:bi("带团要提前熟悉展品。","Tours require familiarity with the exhibits.")}]};
const request=async()=>Response.json({choices:[{finish_reason:"stop",message:{content:JSON.stringify(flat)}}]});
const {result,calls}=await runModelReading({apiKey:"offline",model:"synthetic",provider:"deepseek",raw,title:"展馆助理",comparators:[],methodNote:"",request,onDiagnostics(){}});
assert.equal(calls,1);
assert.deepEqual(result.depth.deliverables,[]);
assert.deepEqual(result.terms,[]);
assert.deepEqual(result.sociology,blank);
assert.equal(result.depth.questionTests.length,1);
const output=readingBlocks({title:"展馆助理",raw_text:raw,company:"",result,engine:"model"},"zh").map(b=>b.text).join("\n");
assert(!/逐条拆解|工具、协作与决定权|面试练习|社会学分析/.test(output));
assert(output.includes("上周日助理做了什么"));
{
 const condition="每周至少到岗四天";
 const s=condition+"\n仅接受在校生。\n补贴金额面议，具体工作面谈。";
 assert(onlyConditions(s));
 assert(ruleDraft(s,condition,[]).conditions.some(c=>c.zh===condition));
 const quote="将留言分成投诉和咨询，投诉交专员。";
 const lens={conceptId:"classification",summary:bi("谁给留言定类？","Who categorises messages?"),quotes:[quote],
  reading:bi("同一条留言分入哪类会影响谁能看到。","The category assigned to a message affects who sees it."),
  openPoint:bi("广告没说员工能不能改系统的标签。","The ad leaves it open whether staff can change a system label.")};
 const unpack=(value,source=quote)=>unpackReading({duties:[],followUps:[],lens:value},source,[],false);
 assert(unpack(lens).sociology.zh.endsWith(lens.openPoint.zh));
 assert(unpack(lens).sociology.en.startsWith(lens.reading.en));
 for(const [conceptId,source] of [["classification","将报名表按提交时间排序，发给项目老师。"],["emotional_labor","能适应出差，要求抗压能力强。"]]){
  const value={...lens,conceptId,quotes:[source]};
  assert.deepEqual(unpackReading({duties:[],followUps:[],lens:value},source,[],false).sociology,blank);
 }
 const {pruneUnsupportedLens}=load(out+"/jd-lens.js");
 const filing="每天下午耐心核对客户发票金额，并将结果录入表格。";
 const keep={
   emotional_labor:["保持冷静，安抚投诉的乘客。","Calm anxious passengers before the trip."],
   classification:["过期原料放到待处理区并告知店长。","符合条件的退款直接确认，其余交值班经理审核。","Classify each appeal and route urgent appeals to the review team."],
   jurisdiction:["是否回退版本由值班工程师决定。","The researcher must approve any revision to the guide."],
   boundary_objects:["运营与算法共用分类说明书，分别据此整理内容与训练模型。","Both teams share a checklist. Sales uses it for pricing and finance uses it for reconciliation."]
 };
 for(const [conceptId,kept] of Object.entries(keep)){
  for(const line of kept){
    const passed=unpack({...lens,conceptId,quotes:[line]},line);
    assert.equal(passed.depth.sociologyConceptId,conceptId,line);
    pruneUnsupportedLens(passed,line);
    assert.equal(passed.depth.sociologyConceptId,conceptId,line);
  }
  for(const line of [filing,"Patiently check each invoice and record the total in a spreadsheet."]){
    const failed=unpack({...lens,conceptId,quotes:[line]},line);
    assert.equal(failed.depth.sociologyConceptId,null);
    const legacy=unpack(lens);
    legacy.depth.sociologyQuotes=[line];legacy.depth.sociologyConceptId=conceptId;
    pruneUnsupportedLens(legacy,line);
    assert.equal(legacy.depth.sociologyConceptId,null);
    assert.deepEqual(legacy.sociology,blank);
    assert.deepEqual(legacy.depth.sociologyQuotes,[]);
    assert.deepEqual(legacy.depth.sociologySummary,blank);
    assert(!("sociologyOpenPointAt" in legacy.depth));
  }
 }
 for(const [conceptId,line] of [
   ["classification","按物料类别排序，核对每份清单。"],
   ["emotional_labor","微笑和耐心是加分项。"],
   ["jurisdiction","协助财务主管准备报表。"],
   ["boundary_objects","采购和财务共用同一份清单。"],
   ["boundary_objects","两组分别整理发票和核对明细。"]]){
   assert.equal(unpack({...lens,conceptId,quotes:[line]},line).depth.sociologyConceptId,null);
 }
 const emotionalSource="安抚生气的旅客并解释延误。";
 assert.equal(unpack({...lens,conceptId:"emotional_labor",quotes:[emotionalSource]},emotionalSource).depth.sociologyConceptId,"emotional_labor");
 for(const invalid of [null,{...lens,openPoint:undefined},{...lens,openPoint:lens.summary},{...lens,openPoint:bi("如果所有留言都送专员，这个解释就不成立。","The interpretation would fail if all messages went to a specialist.")}]){
  const reading=unpack(invalid);
  assert.deepEqual(reading.sociology,blank);
  assert.equal(reading.depth.sociologyConceptId,null);
  assert.deepEqual(reading.depth.sociologyQuotes,[]);
 }
}
console.log(JSON.stringify({blocked,accepted,numbering:true,sparse:true,lens:true,paidCalls:0}));
