import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";

// Compile this pure helper in memory. No model, fixtures or generated files.
const input=readFileSync(new URL("../lib/jd-count-constraints.ts",import.meta.url),"utf8");
const {outputText}=ts.transpileModule(input,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}});
const {countConflicts}=await import("data:text/javascript;base64,"+Buffer.from(outputText).toString("base64"));
let blocked=0,accepted=0;
function reject(jd,claim,expected){
  const errors=countConflicts(jd,claim,"headline.zh");
  assert.equal(errors.length,1,claim);
  assert.match(errors[0],new RegExp("\\b"+expected+"\\b"),claim);
  blocked++;
}
function allow(jd,...claims){
  for(const claim of claims){
    const [text,path]=Array.isArray(claim)?claim:[claim,"headline.zh"];
    assert.deepEqual(countConflicts(jd,text,path),[],text+" ("+path+")");
    accepted++;
  }
}

const run="每班连续四次出错时通知组长。";
const bad="每班连续三次出错就通知组长。";
reject(run,bad,4);
reject("累计五次就登记。","累计 ３ 次就登记。",5);
reject("连续四件出现气泡时通知组长。","连续五件出现气泡后必须通知组长。",4);
reject("第十一次测量异常时上报主管。","第12次测量异常就上报主管。",11);
reject("Notify the supervisor after four consecutive failures.","Notify the supervisor after 3 consecutive failures.",4);
reject("On the fifth failure, stop the line.","On the 3rd failure, stop the line.",5);
reject("After three consecutive defects, report the batch.","After six consecutive defects, report the batch.",3);
allow(run,run,"每班连续4次出错就通知组长。","每班连续三次迟到就通知组长。","每班连续三次出错就记录原因。",
  "每班连续三次出错就通知经理。","每月连续三次出错就通知组长。","每班连续三次出错就通知组长吗？",
  "例如每班连续三次出错就通知组长。","我会先复查这三次记录。","每班连续三次出错还不足以通知组长。",
  [bad,"depth.preparation.practice[0].approach.zh"],[bad,"depth.questionTests[1].answerA.zh"],[bad,"questions[0].zh"],[bad,"depth.dutyCoverage[0].quote"]);
allow("连续4次出错就登记。累计3次出错就登记。","累计三次出错就登记。");
allow("连续4次出错就登记。连续3次出错就登记。","连续5次出错就登记。");
allow("After three consecutive defects, report the batch.","After two consecutive defects, report the batch?",
  "After two consecutive defects, stop the line.","After two consecutive delays, report the batch.",
  "For example, after two consecutive defects, report the batch.","I would check the first two defects.");

const schedule="每周至少到岗三天，实习至少六个月。";
reject(schedule,"每周只需要到岗一天，实习一个月就行。",3);
reject(schedule,"至少每周到岗4天。",3);
reject(schedule,"每周到岗两天即可。",3);
reject("至少每周到岗 3 天。","You only need to be on site two days a week.",3);
reject("At least three days per week in the office are required.","Two days a week in the office are enough.",3);
reject("You must attend on site four days each week.","每周至少到场三天。",4);
reject("At least three office days per week are required.","Two office days a week are enough.",3);
allow(schedule,"You must attend lectures two days per week.","You must inspect equipment on site two days a week.",
  "每周必须到岗两天半。","每周到岗两天需要额外审批。","每周到岗两天时需要核实报表。","每周至少到岗两天的说法有误。");
allow(schedule,schedule,"每周至少到岗３天。","每周只需到岗两天吗？","比如每周到岗两天就行。","每周只需远程办公两天。",
  "每周到岗四天。","每周到岗四天即可。","每周到岗两天不够。","我能每周到岗两天。","每周至少到岗2-3天。","每周至少到岗2.5天。",
  "每周最少到岗两天不是原文要求。","如果每周只需到岗两天，可以安排晚课。","每周最多到岗两天。","每周至少到岗两天，还是三天？",
  "It is not enough to be on site two days per week.","You don’t need to attend two days per week.","Four days a week in the office are sufficient.",
  ["每周至少到岗一天。","depth.preparation.practice[0].question.zh"],["每周至少到岗一天。","sourceTranslation.zh"]);
allow("全职每周至少到岗四天，兼职每周至少到岗两天。","每周至少到岗三天。");
allow("每周至少到岗三天，考试周只需到岗一天。","考试周每周只需到岗一天。");
allow("每周至少到岗三天。","每周需要出勤三天。每周需要远程两天。");
allow("每周到岗三天优先。","每周至少到岗一天。");
console.log(JSON.stringify({blocked,accepted,paidCalls:0}));
