// Synthetic regression fixtures and mocked provider only. No network or paid calls.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const out=resolve('.sites-runtime/duty-scope-tests');mkdirSync(out,{recursive:true});writeFileSync(out+'/package.json','{"type":"commonjs"}');
const compiled=spawnSync(process.execPath,['node_modules/typescript/bin/tsc','--target','ES2022','--module','commonjs','--moduleResolution','node','--esModuleInterop','--skipLibCheck','--strict','--outDir',out,'lib/model-reading.ts'],{encoding:'utf8'});assert.equal(compiled.status,0,compiled.stdout+compiled.stderr);
const require=createRequire(import.meta.url),{currentReadingErrors,extractNumberedDuties,MAX_DUTY_GROUPS}=require(out+'/current-reading-contract.js'),{resultSchema,modelOutputSchema,deepEvidenceErrors}=require(out+'/analysis-contract.js'),{runModelReading}=require(out+'/model-reading.js');
const bi=(zh,en='A synthetic description grounded in the quoted duty.')=>({zh,en});
const source=[
 '依据图纸和检验规范，用卡尺检查来料零件的尺寸，记录零件批次和测量结果',
 '按巡检计划检查生产中零件的外观，记录缺陷类型及对应批次',
 '将检验发现的不合格零件放入指定隔离区，向生产负责人说明异常现象',
 '对返工后的零件按原检验规范复检，比较返工前后的结果',
 '核对在用量具的校准有效期和使用记录，将到期或记录缺失的量具报给质量负责人',
 '每周汇总尺寸和外观缺陷数量，区分来料检验、制程巡检及返工复检的数据',
 '整理检验报告及原始记录，标注零件批次和文件版本，交质量负责人复核后归档'
];
const rawFor=clauses=>'岗位职责：\n'+clauses.map((q,i)=>`${i+1}. ${q}`).join('\n');
function fixture(clauses=source){
 const raw=rawFor(clauses),quotes=extractNumberedDuties(raw);
 const result={headline:bi('依据检验规范检查零件并保留记录。'),role:bi('制造业质量检验员'),competenceWords:[],terms:[{term:'检验规范',quote:quotes[0],meaning:bi('确定检查项及判定标准。'),alternative:bi('具体标准以提供的文件为准。'),question:bi('检验规范如何更新？')}],sociology:bi('',''),questions:[],conditions:[],gaps:[],comparisons:[],depth:{protocol:'work-language-v2',basis:'model',workMap:{object:bi('零件、量具及检验记录'),tools:bi('图纸、检验规范和卡尺'),partners:bi('生产负责人和质量负责人'),authority:bi('按原文职责进行检验、报告和归档'),quotes:[quotes[0]]},deliverables:quotes.map(quote=>({task:bi(quote),quote,object:bi('原文列明的工作对象'),action:bi(quote),purpose:bi('保留可核对的检验依据。'),output:bi('附原始依据的工作记录。'),check:bi('记录能对应原始依据。'),scenario:{kind:'hypothetical',text:bi('一条记录需要核对时，查找对应批次和原始依据。')}})),dutyCoverage:quotes.map((quote,index)=>({quote,deliverableIndexes:[index],mergeReason:bi('','')})),preparation:{competencies:[],materials:[],practice:[]},example:null,sociologySummary:bi('',''),sociologyConceptId:null,sociologyQuotes:[],questionTests:[]}};
 return {raw,result};
}
const checks=[];async function check(name,fn){await fn();checks.push(name);}
const seven=fixture();
await check('seven independent source duties parse and pass the generation evidence gate',()=>{assert(resultSchema.safeParse(seven.result).success);assert.deepEqual(deepEvidenceErrors(seven.result,seven.raw,true,true,true),[]);assert.deepEqual(currentReadingErrors(seven.result,seven.raw),[]);});
function mergedSeven(){
 const r=structuredClone(seven.result);
 r.depth.deliverables=[0,1,3,4,5].map(i=>r.depth.deliverables[i]);
 r.depth.deliverables[1].task=bi('巡检外观并隔离不合格件','Inspect appearance and isolate nonconforming parts.');
 r.depth.deliverables[1].action=bi('巡检发现不合格件后隔离并报告。','Isolate and report nonconforming parts found during appearance patrol.');
 r.depth.dutyCoverage.forEach((c,i)=>{c.deliverableIndexes=[[0],[1],[1],[2],[3],[4],[4]][i];c.mergeReason=[1,2].includes(i)?bi('合并隔离，因为不合格件来自巡检发现。','Merge isolation because nonconforming parts come from patrol.'):i>=5?bi('把周汇总与归档合并。','Group weekly counts and archiving.'):bi('','');});
 return r;
}
const narrowed=mergedSeven();
await check('the observed seven-to-five scope-narrowing merger is rejected despite complete coverage',()=>{assert.equal(narrowed.depth.dutyCoverage.length,7);assert(currentReadingErrors(narrowed,seven.raw).some(e=>e.includes('separate groups')));});
await check('a short merger explanation cannot override separate numbered duties',()=>{assert(currentReadingErrors(narrowed,seven.raw).some(e=>e.includes('empty merge reasons')));});
await check('older merged records remain parseable and readable',()=>{assert(resultSchema.safeParse(narrowed).success);assert.deepEqual(deepEvidenceErrors(narrowed,seven.raw),[]);});
await check('duplicate source entries and a shared destination cannot masquerade as complete coverage',()=>{const r=structuredClone(seven.result);r.depth.dutyCoverage.push(structuredClone(r.depth.dutyCoverage[0]));r.depth.dutyCoverage[1].deliverableIndexes=[0];assert(currentReadingErrors(r,seven.raw).some(e=>e.includes('no shared, duplicate or split')));});
await check('swapped output anchors fail even if coverage indexes are complete',()=>{const r=structuredClone(seven.result);[r.depth.deliverables[0].quote,r.depth.deliverables[1].quote]=[r.depth.deliverables[1].quote,r.depth.deliverables[0].quote];assert(currentReadingErrors(r,seven.raw).some(e=>e.includes('own full numbered')));});
await check('splitting one numbered clause across two groups is rejected',()=>{const r=structuredClone(seven.result);r.depth.dutyCoverage[0].deliverableIndexes=[0,1];assert(currentReadingErrors(r,seven.raw).some(e=>e.includes('no shared, duplicate or split')));});
await check('multiple actions originally combined in one numbered clause stay valid together',()=>{const x=fixture([source[0]]);assert.deepEqual(currentReadingErrors(x.result,x.raw),[]);assert(x.result.depth.deliverables[0].quote.includes('检查')&&x.result.depth.deliverables[0].quote.includes('记录'));});
await check('eight groups and index seven fit both stored and model schemas',()=>{const x=fixture([...source,'检查图纸版本并登记更新日期']);assert.equal(MAX_DUTY_GROUPS,8);assert(resultSchema.safeParse(x.result).success);assert.deepEqual(currentReadingErrors(x.result,x.raw),[]);const d=modelOutputSchema.properties.depth.properties;assert.equal(d.deliverables.maxItems,8);assert.equal(d.dutyCoverage.items.properties.deliverableIndexes.items.maximum,7);});
await check('long lists can still group distinct source clauses without losing coverage',()=>{const x=fixture([...source,'检查图纸版本并登记更新日期','核对图纸编号并记录修改项']);x.result.depth.deliverables.pop();x.result.depth.dutyCoverage[8].deliverableIndexes=[7];assert(currentReadingErrors(x.result,x.raw).some(e=>e.includes('counts differ')));for(const i of [7,8])x.result.depth.dutyCoverage[i].mergeReason=bi('图纸版本和编号放在同一展示组，两个动作分别保留。','The display group includes drawing versions and identifiers, with both actions retained.');assert.deepEqual(currentReadingErrors(x.result,x.raw),[]);assert(resultSchema.safeParse(x.result).success);});
await check('nine independent output groups exceed the bounded schema',()=>{const x=fixture([...source,'检查图纸版本','检查图纸编号']);assert(!resultSchema.safeParse(x.result).success);});
function withUnstatedHold(){const r=structuredClone(seven.result);r.depth.deliverables[4].check=bi('待处理量具没有被放回可用位置。','Gauges awaiting action have not been returned to the usable position.');return r;}
await check('the observed extra gauge hold procedure fails in both languages',()=>{const errors=currentReadingErrors(withUnstatedHold(),seven.raw);assert(errors.some(e=>e.includes('.check.zh:')&&e.includes('extra required procedure')));assert(errors.some(e=>e.includes('.check.en:')&&e.includes('extra required procedure')));});
await check('a hypothetical label does not authorize an asserted company control procedure',()=>{const r=structuredClone(seven.result);r.depth.deliverables[4].scenario.text=bi('按公司规定停用量具。','Under company policy, remove gauges from service.');assert(currentReadingErrors(r,seven.raw).some(e=>e.includes('.scenario.')));});
await check('example wording and a defect condition do not authorize a new mandatory procedure',()=>{for(const text of [bi('例如，检验员必须停用到期量具。','For example, the inspector must stop using expired gauges.'),bi('如果量具过期，检验员必须停用量具。','If a gauge is expired, the inspector must stop using it.'),bi('检验员不应放回使用位置。','The inspector must not return the gauge to the usable position.')]){const r=structuredClone(seven.result);r.depth.deliverables[4].scenario.text=text;const errors=currentReadingErrors(r,seven.raw);assert(errors.some(e=>e.includes('.scenario.zh:')));assert(errors.some(e=>e.includes('.scenario.en:')));}});
await check('a local permission-dependent proposed method remains allowed',()=>{const r=withUnstatedHold();r.depth.deliverables[4].check=bi('如果已约定的流程允许停用量具，记录应写明采用的处理方式。','If the agreed procedure permits removing gauges from service, record the handling decision.');assert.deepEqual(currentReadingErrors(r,seven.raw),[]);});
await check('an explicitly advertised control action remains valid',()=>{const clauses=[...source];clauses[4]='核对量具记录，停用到期量具并向质量负责人报告';const x=fixture(clauses);x.result.depth.deliverables[4].check=bi('到期量具已停用并记录。','Expired gauges have been removed from service and recorded.');assert.deepEqual(currentReadingErrors(x.result,x.raw),[]);});
await check('a different numbered duty cannot lend stop-use authority to this duty',()=>{const clauses=[...source];clauses[0]+='，停用到期卡尺';const x=fixture(clauses);x.result.depth.deliverables[4].check=withUnstatedHold().depth.deliverables[4].check;assert(currentReadingErrors(x.result,x.raw).some(e=>e.includes('deliverables[4].check')));});
await check('a control mentioned in records or denied authority does not grant it',()=>{for(const clause of ['核对停用量具的台账','检查量具记录，无权停工']){const clauses=[...source];clauses[4]=clause;const x=fixture(clauses);x.result.depth.deliverables[4].check=clause.includes('无权')?bi('检验员叫停生产。','The inspector stops production.'):withUnstatedHold().depth.deliverables[4].check;assert(currentReadingErrors(x.result,x.raw).some(e=>e.includes('deliverables[4].check')));}});
await check('record checking or expiry uncertainty cannot excuse a subsequent control action',()=>{for(const action of [bi('检查量具校准记录并停用到期量具。','Check calibration records and stop using expired gauges.'),bi('检查量具是否到期，立即停用过期量具。','Check whether gauges have expired and stop using expired gauges.')]){const r=structuredClone(seven.result);r.depth.deliverables[4].action=action;const errors=currentReadingErrors(r,seven.raw);assert(errors.some(e=>e.includes('.action.zh:')));assert(errors.some(e=>e.includes('.action.en:')));}});
await check('an explicitly combined record-check and control action permits its bilingual paraphrase',()=>{const clauses=[...source];clauses[4]='检查量具记录并停用到期量具';const x=fixture(clauses);x.result.depth.deliverables[4].action=bi('停用到期量具。','Stop using expired gauges.');assert.deepEqual(currentReadingErrors(x.result,x.raw),[]);});
await check('disabling a rule in an advertised ablation is not equipment-control authority',()=>{const raw='岗位职责：通过消融实验迭代判定逻辑',r={competenceWords:[],depth:{deliverables:[{task:bi('比较判定规则'),action:bi('停用一条判定规则，比较前后结果。','Disable one judgment rule and compare the results.')}],dutyCoverage:[]}};assert.deepEqual(currentReadingErrors(r,raw),[]);});
await check('advice against unilateral stoppage preserves the stated reporting duty',()=>{const r=structuredClone(seven.result);r.depth.deliverables[4].action=bi('不要自行停工，应上报。','Do not halt production yourself; report the issue.');assert.deepEqual(currentReadingErrors(r,seven.raw),[]);});
await check('negative unilateral advice does not assert equipment withholding or disposal',()=>{for(const action of [bi('不要自行停用量具，先询问质量负责人。','Do not remove gauges from service on your own; ask the quality lead first.'),bi('勿擅自报废零件。','Do not scrap parts yourself.')]){const r=structuredClone(seven.result);r.depth.deliverables[4].action=action;assert.deepEqual(currentReadingErrors(r,seven.raw),[]);}});
await check('prohibiting ordinary equipment use is still an unsupported hold rule',()=>{const r=structuredClone(seven.result);r.depth.deliverables[4].action=bi('不得使用量具。','Do not use the gauges.');const errors=currentReadingErrors(r,seven.raw);assert(errors.some(e=>e.includes('.action.zh:')));assert(errors.some(e=>e.includes('.action.en:')));});
await check('an explicit source use prohibition supports a bilingual hold instruction',()=>{const clauses=[...source];clauses[4]='核对量具记录，不得使用到期量具';const x=fixture(clauses);x.result.depth.deliverables[4].action=bi('停用到期量具。','Do not use expired gauges.');assert.deepEqual(currentReadingErrors(x.result,x.raw),[]);});
await check('an unsupported claim of missing disposal decision rights remains a policy claim',()=>{const r=structuredClone(seven.result);r.depth.deliverables[4].action=bi('你没有报废决定权。','You have no authority to scrap the gauges.');const errors=currentReadingErrors(r,seven.raw);assert(errors.some(e=>e.includes('.action.zh:')));assert(errors.some(e=>e.includes('.action.en:')));});
await check('an explicit source authority denial permits its paraphrase but never grants the control',()=>{const clauses=[...source];clauses[4]='核对量具记录，检验员没有报废决定权';const x=fixture(clauses);x.result.depth.deliverables[4].action=bi('你没有报废决定权。','You have no authority to scrap the gauges.');assert.deepEqual(currentReadingErrors(x.result,x.raw),[]);x.result.depth.deliverables[4].action=bi('报废量具。','Scrap the gauges.');const errors=currentReadingErrors(x.result,x.raw);assert(errors.some(e=>e.includes('.action.zh:')));assert(errors.some(e=>e.includes('.action.en:')));});
await check('uncertainty about disposal rights can lead to a clarification',()=>{const r=structuredClone(seven.result);r.depth.deliverables[4].action=bi('原文未说明报废决定权，先确认谁决定。','The JD does not state who may scrap gauges; first confirm who decides.');assert.deepEqual(currentReadingErrors(r,seven.raw),[]);});
await check('negative advice cannot excuse a following affirmative control action',()=>{const r=structuredClone(seven.result);r.depth.deliverables[4].action=bi('不要自行停工，停用量具。','Do not halt production yourself and stop using the gauges.');const errors=currentReadingErrors(r,seven.raw);assert(errors.some(e=>e.includes('.action.zh:')));assert(errors.some(e=>e.includes('.action.en:')));});
await check('company-policy framing is not harmless unilateral-action advice',()=>{const r=structuredClone(seven.result);r.depth.deliverables[4].action=bi('公司规定不要自行停工。','Company policy says do not halt production yourself.');const errors=currentReadingErrors(r,seven.raw);assert(errors.some(e=>e.includes('.action.zh:')));assert(errors.some(e=>e.includes('.action.en:')));});
const response=result=>Response.json({output:[{content:[{type:'output_text',text:JSON.stringify(result)}]}]});
const options={apiKey:'synthetic-not-live',model:'mock-model',raw:seven.raw,title:'Synthetic seven-duty role',comparators:[],methodNote:''};
await check('a narrowed merger receives one bounded repair with the original seven source duties',async()=>{let calls=0;const bodies=[];const result=await runModelReading({...options,request:async(_url,init)=>{bodies.push(JSON.parse(init.body));return response(++calls===1?narrowed:seven.result);}});assert.equal(calls,2);assert.equal(result.result.depth.deliverables.length,7);const repair=JSON.parse(bodies[1].input);assert.equal(repair.sourceDuties.length,7);assert(repair.repairRequirements.some(e=>e.includes('separate groups')));});
await check('an ungrounded procedure receives the same bounded repair',async()=>{let calls=0;const result=await runModelReading({...options,request:async()=>response(++calls===1?withUnstatedHold():seven.result)});assert.equal(calls,2);assert.equal(result.result.depth.deliverables.length,7);});
await check('repeated scope failure stops after two mocked provider calls',async()=>{let calls=0;await assert.rejects(()=>runModelReading({...options,request:async()=>{calls++;return response(narrowed);}}),/after_one_repair/);assert.equal(calls,2);});
await check('provider output cannot claim the server-owned contract revision',async()=>{const r={...seven.result,analysisContractRevision:'untrusted-revision'};const result=await runModelReading({...options,request:async()=>response(r)});assert.equal(result.result.analysisContractRevision,undefined);assert(!('analysisContractRevision' in modelOutputSchema.properties));});
// A numbered duty may span multiple sentences. Render the ID only after
// checking it against the position; an unrelated substring is insufficient.
const numbered=fixture([source[0]+ "。发现异常不得跳过记录。",source[1]]);
const refs=numbered.result.depth.deliverables.map((d,i)=>({id:"D"+(i+1),text:d.quote}));
function flatDuties(){
 const {headline,role,terms,depth:d}=numbered.result;
 const duties=d.deliverables.map(({scenario,...item},i)=>({...item,quote:refs[i].id,scenario:scenario.text}));
 return {headline,role,terms,duties,workMap:d.workMap,conditions:[],competenceWords:[],...d.preparation,lens:null,
  followUps:[{question:bi("记录交给谁？","Who receives the log?"),quote:refs[0].text,
   answerA:bi("班长","The shift lead"),answerB:bi("检验员","An inspector"),difference:bi("交接对象不同。","The handover goes to a different person.")}]};
}
const runIndexed=async(respond,requests)=>runModelReading({...options,provider:"deepseek",raw:numbered.raw,request:async(_url,init)=>{
 const body=JSON.parse(init.body);
 requests.push({system:body.messages[0].content,input:JSON.parse(body.messages[1].content)});
 return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(respond(requests.length))}}]});
}});
await check('IDs include entire duties and are only expanded on numbered duty references',async()=>{
 const requests=[];
 const {result}=await runIndexed(flatDuties,requests);
 assert.equal(requests.length,1);
 assert.deepEqual(requests[0].input.sourceDuties,refs);
 assert(requests[0].system.includes('"enum":["D1","D2"]'));
 assert.deepEqual(result.depth.deliverables.map(d=>d.quote),refs.map(x=>x.text));
 assert.deepEqual(result.depth.dutyCoverage,numbered.result.depth.dutyCoverage);
});
await check('partial source gets a flat, field-specific repair without a synthetic coverage map',async()=>{
 const requests=[];
 const {result}=await runIndexed(n=>{const r=flatDuties();if(n===1)r.duties[0].quote=source[0];return r},requests);
 assert.equal(requests.length,2);
 const fixes=requests[1].input.repairRequirements.join('\n');
 assert(fixes.includes('duties[0].quote="D1"')&&fixes.includes('duties[1].quote="D2"'));
 assert(!fixes.includes('depth.dutyCoverage'));
 assert.equal(result.depth.deliverables[0].quote,refs[0].text);
});
for(const [name,change] of [
 ["swapped",r=>{r.duties.reverse()}],
 ["duplicate",r=>{r.duties[1].quote="D1"}],
 ["unrelated",r=>{r.duties[0].quote=source[1]}],
 ["truncated",r=>{r.duties[0].quote=source[0]}],
 ["non-duty",r=>{r.followUps[0].quote="D1"}]
]){
 await check(name+' references still fail after the single retry',async()=>{
  const requests=[];
  await assert.rejects(()=>runIndexed(()=>{const r=flatDuties();change(r);return r},requests),/after_one_repair/);
  assert.equal(requests.length,2);
 });
}
writeFileSync('duty-scope-checks.json',JSON.stringify({passed:true,count:checks.length,checks,paid_calls:0},null,2)+'\n');console.log(JSON.stringify({passed:true,duty_scope_checks:checks.length,paid_calls:0}));
