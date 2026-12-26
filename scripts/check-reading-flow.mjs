import assert from 'node:assert/strict';
import {checkReadingScope} from "./check-reading-scope.mjs";
import {checkRenewalCopy} from "./check-renewal-copy.mjs";
import {readFileSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve,dirname} from 'node:path';
const root=process.cwd(),runtime=process.env.WLO_CHECK_RUNTIME||root,require=createRequire(runtime+'/package.json'),ts=require('typescript'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),cache=new Map();
function local(path){path=resolve(root,path);if(cache.has(path))return cache.get(path).exports;const m={exports:{}};cache.set(path,m);const js=ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;const dep=p=>{if(p.endsWith('.css'))return{};if(p.endsWith('design-symbols'))return{WloIllustration:()=>null};if(p.startsWith('.')||p.startsWith('@/')){const base=p.startsWith('@/')?resolve(root,p.slice(2)):resolve(dirname(path),p);for(const s of ['', '.ts','.tsx'])if(existsSync(base+s))return local(base+s);throw Error(p)}return require(p)};new Function('require','module','exports',js)(dep,m,m.exports);return m.exports}
const {HandoffReading}=local('components/handoff-reading.tsx'),bi=(zh,en=zh)=>({zh,en}),noop=()=>{},text='这项工作要求记录测试结果，并解释哪些规则需要调整。';
const fixture=()=>({id:'test',title:'Role',company:'',raw_text:'必须会SQL；英语优先；可练习Excel',engine:'model',result:{headline:bi('整理测试结果','Organize test results'),role:bi('记录并解释测试数据。','Record and explain test data.'),terms:[],sociology:bi(text,'Record the evidence before interpreting it.'),questions:[bi('哪些规则可以调整？','Which rules may change?')],conditions:[],comparisons:[],gaps:[],depth:{deliverables:[{task:bi('整理测试'),quote:'必须会SQL',output:bi('测试表'),check:bi('能查到来源')}],workMap:{object:bi('答案'),tools:bi('表格'),partners:bi('团队'),authority:bi('确认'),quotes:[]},example:null,sociologyQuotes:[],preparation:{competencies:[{level:'required',skill:bi('SQL'),application:bi('核对数据'),quote:'必须会SQL'},{level:'preferred',skill:bi('英语','English'),application:bi('读资料'),quote:'英语优先'},{level:'suggested',skill:bi('Excel'),application:bi('练习'),quote:''}],materials:[],practice:[]},questionTests:[{questionIndex:0,quote:'必须会SQL',answerA:bi('可提出调整'),answerB:bi('按现行标准执行'),difference:bi('可修改的事项不同')}]}}});
const render=(a,lang='zh')=>renderToStaticMarkup(React.createElement(HandoffReading,{analysis:a,lang,title:'Role',selectedQuote:'',onEvidence:noop,onTerm:noop,sourcePanel:null,companyPanel:null,feedbackPanel:null}));
const section=html=>html.split('id="understand"')[1]?.split('</section>')[0]||'';
for(const lang of ['zh','en']){const a=fixture(),html=section(render(a,lang));assert.equal(html.split(a.result.sociology[lang]).length-1,1);assert(!html.includes('<details'));}
for(const prefixSummary of [false,true]){const a=fixture();a.result.sociology=bi('处理记录需要保留具体条件。'.repeat(30),'Full long paragraph. '.repeat(60));if(prefixSummary)a.result.depth.sociologySummary=bi(a.result.sociology.zh.slice(0,20));const html=section(render(a));assert.equal(html.split(a.result.sociology.zh).length-1,1);assert(!html.match(/<summary>[^<]*处理记录/));}
{const a=fixture(),html=render(a),quick=html.split('class="handoff-quick-read"')[1]?.split('</dl>')[0];assert(quick);assert(quick.includes('SQL'));assert(!quick.includes('Excel'));assert(!quick.includes('英语'));assert(!html.includes('class="handoff-task-body" open'));assert(!html.includes('class="question-tests" open'));assert(!html.includes('class="handoff-module" open'));a.result.depth.preparation.competencies=[{level:'required',skill:bi('虚构工具'),application:bi(''),quote:'原文不存在'}];const incomplete=render(a).split('class="handoff-quick-read"')[1].split('</dl>')[0];assert(!incomplete.includes('虚构工具'));assert(incomplete.includes('未提取到明确要求'));
a.result.depth.preparation.competencies=[{level:'required',skill:bi('英语','English'),application:bi(''),quote:'英语优先'}];
const mislabeled=render(a).split('class="handoff-quick-read"')[1].split('</dl>')[0];assert(!mislabeled.includes('英语'));assert(mislabeled.includes('未提取到明确要求'));
delete a.result.depth;assert(render(a,'en').includes('No explicit requirements were extracted'));
}
console.log(JSON.stringify({bilingual_short_sociology:true,long_sociology_not_repeated:true,first_screen_checked:true,passed:true}));

{const a=fixture();a.raw_text='抗压能力强，自驱力强。完成销售量指标。';a.result.competenceWords=[{term:'抗压能力强',quote:'抗压能力强，自驱力强。',meaning:bi('这里要持续跟进客户并完成销售量指标。','Here it concerns following up with customers and meeting the advertised sales target.'),evidenceQuotes:['完成销售量指标。'],question:bi('目标没有完成时怎么复盘？','How is a missed target reviewed?')},{term:'自驱力强',quote:'抗压能力强，自驱力强。',meaning:bi('独立安排客户跟进。','Organise customer follow-ups independently.'),evidenceQuotes:['完成销售量指标。'],question:bi('','')}];for(const lang of ['zh','en']){const html=render(a,lang);assert(html.includes('抗压能力强'));assert(html.includes('自驱力强'));assert(html.includes(encodeURIComponent('自驱')));assert(html.includes(encodeURIComponent('抗压')));assert(html.indexOf('handoff-competence-words')<html.indexOf('id="work"'));assert(!html.includes('Company background'));}a.result.sociology=bi('','');assert(!render(a).includes('id="understand"'));const {readingBlocks}=local('lib/reading-export.ts');assert(readingBlocks(a,'zh').some(b=>b.text==='这份 JD 里的能力词'));assert(readingBlocks(a,'en').some(b=>b.text==='Competence words in this JD'));delete a.result.competenceWords;assert(!render(a).includes('handoff-competence-words'));}
console.log(JSON.stringify({competence_ui_and_exports:true,legacy_compatible:true,empty_sections_hidden:true,passed:true}));

// A task keeps one preparation note instead of repeating a badge on every field.
{const a=fixture(),task=a.result.depth.deliverables[0];task.object=bi('测试答案','Test answers');task.action=bi('逐条核对','Check each answer');task.purpose=bi('找出误判','Find incorrect verdicts');task.scenario={text:bi('重看其中3条答案','Review three answers')};
 const {readingBlocks}=local('lib/reading-export.ts');
 for(const lang of ['zh','en']){const html=render(a,lang).split('class="handoff-task"')[1].split('</article>')[0];const note=lang==='zh'?'以下做法、示例与交付供准备时参考。':'The approaches, examples and outputs below are suggestions for preparation.';assert.equal(html.split(note).length-1,1);assert(!html.includes('class="slip"'));assert(html.includes(task.action[lang]));assert(html.includes(task.scenario.text[lang]));const blocks=readingBlocks(a,lang);assert.equal(blocks.filter(b=>b.text===note).length,1);assert(!blocks.some(b=>/（参考做法）|（情境示例）|\(suggested approach\)|\(illustrative scenario\)/.test(b.text)));}
}
console.log(JSON.stringify({one_preparation_note_per_task:true,screen_export_parity:true,passed:true}));

{
 const {readingBlocks}=local('lib/reading-export.ts');
 const a=fixture();
 const term=(word,quote,value)=>({term:word,quote,meaning:bi('工作里的含义','Meaning'),alternative:bi('也可能的情况','Alternative'),question:bi(value,value)});
 a.result.terms=[term('SQL','必须会SQL','Query example?'),term('Unlisted codeword','英语优先','Translation example?')];
 a.result.conditions=[bi('录用条件的中文概括','A summary of the conditions')];
 a.result.depth.workMap.quotes=['可练习Excel','可练习Excel','not verbatim'];
 for(const lang of ['zh','en']){
  const html=render(a,lang),blocks=readingBlocks(a,lang);
  for(const word of ['Query example?','Translation example?']){
   assert.equal(html.split(word).length-1,1);
   assert.equal(blocks.filter(b=>b.text===word).length,1);
  }
  assert.equal(blocks.filter(b=>b.kind==='quote'&&b.text==='可练习Excel').length,1);
  assert(!html.includes('not verbatim'));
  assert(!html.includes(encodeURIComponent('Unlisted codeword')));
  assert(!blocks.some(b=>b.text.includes('Original condition:')));
  assert(!blocks.some(b=>b.kind==='quote'&&b.text.includes('中文概括')));
 }
 a.engine='rules';
 assert(!render(a,'zh').includes('class="handoff-section handoff-sociology"'));
 const draft=readingBlocks(a,'zh');
 assert.match(draft[1].text,/草稿/);
 assert(!draft.some(b=>b.text===a.result.sociology.zh));
}
console.log(JSON.stringify({term_questions_and_quotes:true,draft_labelling:true,export_sources:true}));

{
 const {readingBlocks}=local("lib/reading-export.ts");
 const a=fixture(),quote="把咨询和投诉分开，投诉交专员。";
 const assigned=bi("分类影响谁看到留言。","The label changes who sees the message.");
 const limit=bi("广告没说谁能修改系统标签。","The ad leaves it open who can change a label.");
 a.raw_text=quote;
 a.result.analysisVersion="work-language-v13";
 a.result.depth.deliverables[0].scenario={text:bi("分一下这三条留言。","Sort these three messages.")};
 for(const lang of ["zh","en"]){
  for(const version of [render(a,lang),readingBlocks(a,lang).map(x=>x.text).join("\n")]){
   for(const label of lang==="zh"?["模拟练习","可以交什么","怎样核对"]:["Practice scenario","One possible output","How to check it"])assert(version.includes(label),label);
  }
 }
 a.result.depth.sociologyQuotes=[quote];
 a.result.depth.sociologyConceptId="classification";
 a.result.sociology=bi(assigned.zh+"\n\n"+limit.zh,assigned.en+"\n\n"+limit.en);
 for(const lang of ["zh","en"]){
  const screen=section(render(a,lang)),paper=readingBlocks(a,lang).map(x=>x.text).join("\n");
  for(const version of [screen,paper]){
   assert(version.indexOf(quote)>=0&&version.indexOf(quote)<version.indexOf(assigned[lang]));
   assert(version.indexOf(assigned[lang])<version.indexOf(limit[lang]));
   assert(version.indexOf(limit[lang])<version.indexOf("Bowker"));
  }
 }
 a.engine="rules";
 const duty=a.result.depth.deliverables[0];
 duty.quote="发现差异先上报，收到确认后才能改。";
 a.raw_text=duty.quote;
 a.result.depth.dutyCoverage=[{quote:duty.quote,deliverableIndexes:[0],mergeReason:bi("")}];
 for(const version of [render(a),readingBlocks(a,"zh").map(x=>x.text).join("\n")]){
  assert(version.includes("先核对这句")&&version.includes(duty.quote));
  assert(!version.includes("社会学分析"));
  assert(!version.includes("工具、协作与决定权"));
 }
}
console.log(JSON.stringify({lens_source_limit_and_reference:true,draft_preserves_decisions:true}));

// Two source duties can be grouped for reading without pooling authority.
{
 const {readingBlocks}=local("lib/reading-export.ts");
 const a=fixture(),q1="核对退款金额。",q2="超额退款须交主管审核。";
 const reason=bi("两步都要核对退款。","Both steps involve checking refunds.");
 a.raw_text=q1+"\n"+q2;
 a.result.depth.deliverables[0].quote=q1;
 a.result.depth.dutyCoverage=[q1,q2].map((quote,i)=>({quote,deliverableIndexes:[0],mergeReason:i?reason:bi("","")}));
 a.result.depth.dutyCoverage.push({quote:"主管批准所有申请。",deliverableIndexes:[0],mergeReason:bi("不应显示","Do not show")});
 for(const lang of ["zh","en"]){
  const screen=render(a,lang).split('class="handoff-coverage"')[1].split("</details>")[0];
  const paper=readingBlocks(a,lang).map(x=>x.text).join("\n").split(lang==="zh"?"职责合并与拆分说明":"How source duties were grouped")[1].split("\n1. ")[0];
  for(const view of [screen,paper]){
   assert(view.includes(q1)&&view.includes(q2)&&view.includes(reason[lang]));
   assert(!view.includes("主管批准所有申请"));
   assert.equal(view.split(lang==="zh"?"对应拆解第 1 项":"Reading item 1").length,3);
  }
 }
}
console.log(JSON.stringify({bilingual_grouping_and_restrictions:true}));

// Saved rule drafts can follow an attempted generation. Their job on screen
// and on paper is to show evidence, not to guess whether a call was made.
{
 const {readingBlocks}=local("lib/reading-export.ts");
 const {readingSections}=local("lib/reading-sections.ts");
 const a=fixture(),quote="每周汇总报名人数，交给活动专员。";
 a.engine="rules";
 a.raw_text="1. "+quote+"\n每周到岗三天。接受无经验者。";
 const incomplete='This source condition needs a full translation. Additional source details still require translation.';
 a.result.gaps=[bi("当前为规则辅助草稿，未运行深度模型，也未检索团队资料；英文仍需复核。","This rule-assisted draft has not used a deep model or retrieved team materials; its English needs review."),bi("请核对日期。","Check the date.")];
 a.result.conditions=[bi("1. "+quote.slice(0,-1),incomplete),bi("每周到岗三天",incomplete),bi("接受无经验者",incomplete)];
 a.result.depth.deliverables=[{task:bi("职责","Duty"),quote,output:bi("原文","Source"),check:bi("未生成","Unavailable")}];
 a.result.depth.dutyCoverage=[{quote,deliverableIndexes:[0],mergeReason:bi("")}];
 const before=JSON.stringify(a),visible=readingSections(a);
 assert.deepEqual(visible.displayConditions.map(c=>c.en),["每周到岗三天","接受无经验者"]);
 for(const lang of ["zh","en"]){
   const screen=render(a,lang),paper=readingBlocks(a,lang).map(x=>x.text).join("\n");
   for(const output of [screen,paper]){
     assert(!/未运行深度模型|has not used a deep model|needs a full translation|still require translation/.test(output));
     assert(output.includes(quote)&&output.includes("每周到岗三天")&&output.includes("接受无经验者"));
     assert(output.includes(lang==="zh"?"请核对日期。":"Check the date."));
   }
   assert(!screen.split('class="handoff-quick-read"')[1].split('</dl>')[0].includes('汇总报名人数'));
 }
 assert.equal(JSON.stringify(a),before);
 a.engine="model";
 assert.deepEqual(readingSections(a).displayConditions,a.result.conditions);
}
console.log(JSON.stringify({legacy_draft_source_and_export:true}));

{
 const {ruleDraft}=local("lib/analysis-engine.ts");
 const {readingSections}=local("lib/reading-sections.ts");
 const {readingBlocks,readingMarkdown}=local("lib/reading-export.ts");
 for(const [title,quote,conditions] of [
  ["图书管理员","整理归还的书籍并放回原书架。","每周到岗三天，周末休息。接受没有经验的应聘者。"],
  ["Labelling assistant","Record the colour of each spool.","Three days per week. No experience required."]
 ]){
  const raw=title+"\n"+quote+"\n"+conditions;
  const a={...fixture(),title,raw_text:raw,engine:"rules",status:"draft",revision:1,result:ruleDraft(raw,title,[])};
  const before=structuredClone(a),task=a.result.depth.deliverables[0];
  const visible=readingSections(a);
  assert.deepEqual(visible.draftQuotes,[quote]);
  assert.equal(visible.tasks.length,0);
  assert(visible.displayConditions.length);
  for(const lang of ["zh","en"]){
   for(const view of [render(a,lang),readingBlocks(a,lang).map(b=>b.text).join("\n"),readingMarkdown(a,lang)]){
    assert(view.includes(quote)&&view.includes(a.result.questions[0][lang]));
    assert(visible.displayConditions.every(c=>view.includes(c[lang])));
    assert(!/工作交付|Deliverable|这项里的行业用语|Industry terms in this task|逐条拆解工作职责|The work, step by step|可以准备的材料|Materials you could prepare/.test(view));
    for(const field of [task.task,task.output,task.check])assert(!view.includes(field[lang]));
   }
  }
  assert.deepEqual(a,before);
  for(const changes of [{revision:2},{status:"published"},{engine:"model"},{engine:"curated"}]){
   assert.equal(readingSections({...a,...changes}).draftQuotes,undefined);
  }
 }
 for(const version of ["work-language-v13","work-language-v14"]){
  const a=fixture();
  a.result.analysisVersion=version;
  a.result.depth.deliverables[0].action=bi("逐项检查","Check each item");
  for(const view of [render(a),readingMarkdown(a,"zh")])assert(view.includes("可以交什么"));
 }
}
console.log(JSON.stringify({rule_placeholders_hidden:true,original_excerpts_retained:true,unchanged_records:true,v13_and_v14:true}));

{
 const {unpackReading}=local("lib/jd-wire.ts");
 const {resultSchema,deepEvidenceErrors}=local("lib/analysis-contract.ts");
 const {planEnglishRepair,applyEnglishRepair}=local("lib/english-field-repair.ts");
 const {lensSections}=local("lib/reading-sections.ts");
 const {readingBlocks,readingMarkdown}=local("lib/reading-export.ts");
 const quote="整理访客留言，按咨询或投诉分类，投诉转给专员。";
 const reading=bi("同一句留言可以有两种读法。\n\n分类影响谁看到它。","One message can be read two ways.\n\nIts label affects who sees it.");
 const point=bi("广告没说谁能改标签。\n\n如果只能由主管改，前台能纠正的情况就少了。","The ad is silent on who can change labels.\n\nA supervisor-only rule would limit corrections by reception staff.");
 const task=bi("整理访客留言","Sort visitor messages"),unknown=bi("原文未写明","Not specified");
 const question=bi("谁能改标签？","Who can change labels?");
 const wire={
  headline:task,role:bi("投诉转给专员。","Complaints go to a specialist."),conditions:[],competenceWords:[],
  terms:[{term:"分类",quote,meaning:task,alternative:unknown,question}],
  workMap:{object:bi("留言","Messages"),tools:unknown,partners:bi("专员","Specialist"),authority:unknown,quotes:[quote]},
  duties:[{quote,task,object:task,action:task,purpose:task,scenario:task,output:task,check:task}],
  competencies:[],materials:[],practice:[],
  followUps:[{question,quote,answerA:bi("前台","Reception"),answerB:bi("主管","Supervisor"),difference:bi("纠正速度不同。","Corrections can take longer.")}],
  lens:{conceptId:"classification",quotes:[quote],summary:bi("分类影响去向。","Labels affect routing."),reading,openPoint:point}
 };
 const unpack=lens=>resultSchema.parse({...unpackReading({...wire,lens},quote,[],false),analysisVersion:"work-language-v13"});
 const errors=result=>deepEvidenceErrors(result,quote,true,true,true);
 const show=result=>{
  const a={...fixture(),raw_text:quote,result};
  for(const lang of ["zh","en"]){
   const first=lang==="zh"?"一种读法":"One interpretation",second=lang==="zh"?"还缺哪条信息":"What the ad leaves open";
   assert.deepEqual(lensSections(a,lang),{reading:reading[lang],limit:point[lang]});
   const blocks=readingBlocks(a,lang),start=blocks.findIndex(b=>b.text===first);
   assert.deepEqual(blocks.slice(start,start+4).map(b=>[b.kind,b.text]),[
    ["subheading",first],["body",reading[lang]],["subheading",second],["body",point[lang]]
   ]);
   for(const view of [section(render(a,lang)),readingMarkdown(a,lang)]){
    assert(view.includes(reading[lang])&&view.includes(point[lang]));
    assert(view.indexOf(first)>=0&&view.indexOf(first)<view.indexOf(reading[lang]));
    assert(view.indexOf(reading[lang])<view.indexOf(second)&&view.indexOf(second)<view.indexOf(point[lang]));
   }
  }
 };
 const clean=unpack(wire.lens);
 assert.deepEqual(errors(clean),[]);
 show(JSON.parse(JSON.stringify(clean)));
 assert.equal(unpack(null).depth.sociologyOpenPointAt,undefined);
 // Unstructured v13 long lists, earlier readings, and stale offsets from edits
 // all keep their full prose. Paragraph breaks alone have no analytical meaning.
 for(const version of [undefined,"work-language-v12","work-language-v13","edited"]){
  const a={...fixture(),raw_text:quote,result:structuredClone(clean)};
  if(version==="edited")a.result.sociology.zh="新增说明。"+a.result.sociology.zh;
  else {a.result.analysisVersion=version;delete a.result.depth.sociologyOpenPointAt;}
  const prose=a.result.sociology.zh;
  assert.deepEqual(lensSections(a,"zh"),{reading:prose,limit:""});
  for(const view of [section(render(a)),readingMarkdown(a,"zh")]){
   assert(view.includes(prose)&&!view.includes("还缺哪条信息"));
  }
 }
 for(const keys of [["reading"],["openPoint"],["reading","openPoint"]]){
  const lens=structuredClone(wire.lens);
  for(const key of keys)lens[key].en=key==="reading"?"这句解读待译":"信息缺口尚未翻译";
  const result=unpack(lens),before=structuredClone(result);
  const plan=planEnglishRepair(result,errors(result),null);
  assert(plan,`No English repair for ${keys.join(", ")}`);
  assert.deepEqual(plan.targets.map(t=>t.path),keys.map(key=>"lens."+key+".en"));
  for(const [i,key] of keys.entries())assert.equal(plan.targets[i].zh,wire.lens[key].zh);
  assert.equal(applyEnglishRepair(plan,{translations:[{path:"sociology.en",en:"Ambiguous replacement"}]}),undefined);
  const patch={translations:keys.map(key=>({path:"lens."+key+".en",en:wire.lens[key].en})).reverse()};
  const repaired=applyEnglishRepair(plan,patch);
  assert.deepEqual(result,before);
  assert.deepEqual(resultSchema.parse(repaired),clean);
  assert.deepEqual(errors(repaired),[]);
  show(repaired);
 }
}
console.log(JSON.stringify({explicit_lens_boundaries:true,multiline_screen_and_exports:true,independent_english_lens_repairs:true}));

checkReadingScope({local,bi,fixture,render});
checkRenewalCopy({local,bi,fixture,render});
