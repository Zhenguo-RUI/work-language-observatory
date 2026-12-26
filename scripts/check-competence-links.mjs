import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {registerHooks} from "node:module";
import {test} from "node:test";
import {displayTerm} from "../lib/localization.ts";
import {advertisedAbilities, incidentalUse} from "../lib/jd-source.ts";

// Resolve the same extensionless TypeScript imports as the application.
const lib = new URL("../lib/",import.meta.url).href;
const hook = registerHooks({
  resolve(name, context, nextResolve) {
    return nextResolve(context.parentURL?.startsWith(lib) && /^\.\/[\w-]+$/.test(name) ? name + ".ts" : name, context);
  }
});
const {dictionaryTerm} = await import("../lib/competence-links.ts");
const {ruleDraft} = await import("../lib/analysis-engine.ts");
const {currentReadingErrors} = await import("../lib/current-reading-contract.ts");
hook.deregister();

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const {keywords} = read("../data/public-study.json");
const {terms} = read("../research/config/terms.yaml");

test("both published names link to each entry's canonical Chinese term", () => {
  for (const {term, english} of keywords) {
    assert.equal(dictionaryTerm(term), term);
    assert.equal(dictionaryTerm(english), term);
    assert.equal(dictionaryTerm(`  ${english.toUpperCase()}  `), term);
    assert.equal(displayTerm(term, "en"), english);
    assert.equal(displayTerm(term, "zh"), term);
  }
  for (const label of ["特种工艺记录", "CPU", "constructor"]) assert.equal(displayTerm(label,"en"),label);
});

test("technical compounds do not point to unrelated personal qualities", () => {
  for (const {exclude_compounds} of terms) {
    for (const compound of exclude_compounds) {
      assert.equal(dictionaryTerm(compound), null, compound);
      assert.equal(dictionaryTerm(`负责${compound}相关工作`), null, compound);
    }
  }
  for (const phrase of [
    "跨境电商独立站运营", "独立工作站", "独立工作空间", "独立法人", "独立核算", "服务器维护", "微服务架构",
    "半监督学习算法", "联邦学习", "学习率调度", "混凝土抗压强度", "抗压测试",
    "machine learning", "Machine‑Learning Engineer", "deep learning models", "reinforcement learning",
    "transfer learning", "self-supervised learning", "learning rate", "independent website",
    "self-driving vehicles", "self-drive cars", "database", "metadata", "microservices", "micro-service",
    "service mesh", "服务网格", "query execution", "execution plan", "协作机器人", "主动脉",
    "闭环控制电路", "自驱动机器人", "适应证", "生物样品的抗压能力", "biological", "unlisted", ""
  ]) assert.equal(dictionaryTerm(phrase), null, phrase);
});

test("old readings, actual ability phrases and common aliases keep their links", () => {
  for (const [expected, variants] of [
    ["自驱", ["自驱力强", "良好的自我驱动力", "自驱意识", "self-driven", "strong self-drive", "Self‑Motivated", "self motivation", "self_starter", "self-directed"]],
    ["沟通", ["较强的沟通协调能力", "跨团队沟通", "Strong communication skills"]],
    ["独立", ["独立思考", "能独立完成任务", "Ability to work independently", "independent thinking"]],
    ["学习", ["学习能力强", "持续学习", "Fast learning"]],
    ["服务", ["客户服务意识", "Customer service"]],
    ["抗压", ["较强的抗压能力", "resilience", "work under pressure"]],
    ["责任心", ["责任感", "a sense of responsibility"]],
    ["协作", ["团队协作", "teamwork"]],
    ["分析", ["数据分析", "data analysis"]],
    ["逻辑", ["逻辑思维", "logical thinking"]],
    ["严谨", ["rigor", "rigour"]]
  ]) {
    for (const phrase of variants) assert.equal(dictionaryTerm(phrase), expected, phrase);
  }
});

test("an excluded occurrence does not hide another genuine skill in the same label", () => {
  for (const [phrase, expected] of [
    ["独立负责独立站运营", "独立"],
    ["服务器维护和客户服务", "服务"],
    ["机器学习与自主学习能力", "学习"],
    ["独立站团队协作", "协作"],
    ["Machine learning and teamwork", "协作"],
    ["Deep learning and continuous learning", "学习"],
    ["自驱动设备与自驱力", "自驱"],
    ["机器学习与客户服务", "服务"],
    ["抗压强度和抗压能力", "抗压"],
    ["协作机器人与团队协作", "协作"]
  ]) {
    assert.equal(dictionaryTerm(phrase), expected, phrase);
    assert.equal(dictionaryTerm(phrase,phrase), expected, phrase);
  }
});

test("technical nouns are not applicant requirements in drafts or model validation", () => {
  for (const [duty, fragment] of [
    ["记录构件的抗压强度并生成检测报告", "抗压强"],
    ["检测陶瓷抗压强度并存档", "抗压"],
    ["评估试样抗压能力并记录载荷", "抗压能力"],
    ["调整初始学习率并记录训练曲线", "学习"],
    ["维护自驱动装置并核对运行参数", "自驱"],
    ["安装协作机器人并检查工位", "协作"],
    ["维护团队协作平台并处理报障", "协作"],
    ["调试闭环控制系统并记录结果", "闭环"],
    ["观察学员的沟通能力和责任心", "沟通"],
    ["记录学生的自驱力和主动性", "自驱"]
  ]) {
    const raw = "岗位职责：" + duty + "。任职要求：本科以上学历，有相关行业工作经验。";
    assert.deepEqual(advertisedAbilities(raw), [], duty);
    assert.equal(incidentalUse(duty,fragment),true,duty);
    assert.equal(dictionaryTerm(fragment,duty),null,duty);
    const draft=ruleDraft(raw,"专员",[]);
    assert.ok(!draft.terms.some(t=>t.term===fragment||dictionaryTerm(t.term,t.quote)===dictionaryTerm(fragment)),duty);
    const errors=currentReadingErrors({...draft,competenceWords:[]},raw);
    assert.deepEqual(errors.filter(e=>e.startsWith("competenceWords")),[],duty);
  }
  assert.equal(dictionaryTerm("learning","Tune the machine-learning pipeline."),null);
  assert.equal(dictionaryTerm("service","Maintain the service mesh."),null);
  assert.equal(dictionaryTerm("execution","Review query execution."),null);
  for(const duty of ["校准压力表","监测气缸内部压力","记录设备工作压力"]) {
    const draft=ruleDraft("岗位职责："+duty+"，记录读数并编制检测报告。","检测员",[]);
    assert.ok(!draft.terms.some(t=>t.term==="压力"), duty);
  }
});

test("a genuine requirement retains its own quote alongside a technical use", () => {
  for (const [duty, skill, expected] of [
    ["记录样品抗压强度", "抗压能力强", "抗压"],
    ["核对抗压试验记录", "抗压强", "抗压"],
    ["维护自驱动传感器", "自驱力强", "自驱"],
    ["安装协作机器人", "团队协作能力强", "协作"],
    ["评估学生的沟通能力", "沟通能力强", "沟通"]
  ]) {
    const raw="岗位职责："+duty+"并归档记录。任职要求："+skill+"，有一年相关行业工作经验。";
    assert.deepEqual(advertisedAbilities(raw),[skill],raw);
    assert.equal(dictionaryTerm(skill,raw),expected,raw);
    const draft=ruleDraft(raw,"专员",[]);
    const linked=draft.terms.filter(t=>dictionaryTerm(t.term,t.quote)===expected);
    assert.equal(linked.length,1,raw);
    assert.ok(linked[0].quote.includes(skill),raw);
    assert.ok(!linked[0].quote.includes(duty),raw);
    const missing=currentReadingErrors({...draft,competenceWords:[]},raw).filter(e=>e.startsWith("competenceWords"));
    assert.equal(missing.length,1,raw);
    assert.ok(missing[0].includes(skill),raw);
  }
  assert.deepEqual(advertisedAbilities("调试学习率，要求学习能力强。"),["学习能力强"]);
  assert.equal(dictionaryTerm("learning","Machine learning and continuous learning"),"学习");
  assert.equal(dictionaryTerm("独立","独立负责独立站运营"),"独立");
});
