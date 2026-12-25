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
