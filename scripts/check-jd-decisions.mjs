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
const {numberedDuties,onlyConditions,sourceSections,advertisedAbilities}=load(out+"/jd-source.js");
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
assert.equal(payIssues(bi("按到岗日结算"),fixed,bi("第一种当周拿到报酬。")).length,1);
assert.equal(payIssues(bi("按日计费，当天结清"),fixed,bi("第一种当天拿钱。")).length,0);
assert.equal(payIssues(bi("每小时50元"),fixed,bi("看排了几小时。"),"带队往返，每小时50元，其他安排面谈。").length,0);

assert.equal(payIssues(bi("每小时80元"),fixed,bi("安排班次。"),"核对一笔100元的退款，工资面谈。").length,1);
assert.equal(payIssues(attendance,fixed,bi("车费每天20元，先估计来回的天数。")).length,0);
assert.equal(payIssues(attendance,fixed,bi("报酬是每天120元。")).length,1);
assert.equal(payIssues(bi("日薪85元","CNY 85 per day."),fixed,bi("确认排班。"),"日薪85元，其他待遇面谈。").length,0);
assert.match(payIssues(attendance,fixed,bi("核对账单。"),feeRaw,bi("每天给500元吗？"))[0],/^questions\[0\]/);
assert.equal(payIssues(attendance,fixed,bi("按天算不代表当天发钱。")).length,0);

const duplicate=bi("报名时请完整说明每周能到岗的日期。出勤时间已经写明，后面重复的这一整段不应在每个备选答案中反复出现。");
assert(currentReadingErrors({competenceWords:[],depth:{questionTests:[{answerA:duplicate,answerB:duplicate}],dutyCoverage:[]}},"工作时间周一到周五").some(s=>s.includes("repeated wording")));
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
const flat={headline:bi("这份 JD 信息很少。","The posting is brief."),role:bi("只知道周日到岗，日常分工要问展馆。","Sunday attendance is specified, but the duties are open."),conditions:[bi("周日到岗。","Sunday attendance.")],competenceWords:[],followUps:[{question:bi("上周日助理做了什么？","What did the assistant do last Sunday?"),quote:"具体工作面谈。",answerA:bi("在门口核对预约。","Checked bookings."),answerB:bi("在展厅带团。","Led tours."),difference:bi("带团要提前熟悉展品。","Tours require familiarity with the exhibits.")}]};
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
console.log(JSON.stringify({blocked,accepted,numbering:true,sparse:true,paidCalls:0}));
