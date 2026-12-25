import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
import {dictionaryTerm} from "../lib/competence-links.ts";

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const {keywords} = read("../data/public-study.json");
const {terms} = read("../research/config/terms.yaml");

test("both published names link to each entry's canonical Chinese term", () => {
  for (const {term, english} of keywords) {
    assert.equal(dictionaryTerm(term), term);
    assert.equal(dictionaryTerm(english), term);
    assert.equal(dictionaryTerm(`  ${english.toUpperCase()}  `), term);
  }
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
    "service mesh", "biological", "unlisted", ""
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
    ["Deep learning and continuous learning", "学习"]
  ]) assert.equal(dictionaryTerm(phrase), expected, phrase);
});
