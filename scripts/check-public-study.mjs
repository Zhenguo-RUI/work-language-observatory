import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {resolve,dirname,extname} from 'node:path';
import ts from 'typescript';
import {renderToStaticMarkup} from 'react-dom/server';
import React from 'react';
const root=process.cwd(),require=createRequire(import.meta.url),read=f=>JSON.parse(readFileSync(f,'utf8'));
const data=read('data/public-study.json'),statFile=read('research/aggregates/stats.json'),stats=statFile.stats??statFile,counts=read('research/aggregates/term_counts.json'),config=read('research/config/terms.yaml');
const checks=[];function check(name,fn){fn();checks.push({name,passed:true});}
const cache=new Map();
function local(file){
 const path=resolve(root,file);if(cache.has(path))return cache.get(path).exports;
 if(extname(path)==='.json')return read(path);
 const compiledModule={exports:{}};cache.set(path,compiledModule);
 const output=ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
 const dependency=p=>{
  if(p.endsWith('.css'))return {};
  if(p==='@/lib/usage-client')return {trackUsage:()=>{throw new Error('SSR must not send telemetry')}};
  if(p.startsWith('.')||p.startsWith('@/')){
   const stem=p.startsWith('@/')?resolve(root,p.slice(2)):resolve(dirname(path),p);
   for(const suffix of ['', '.ts','.tsx','.json'])if(existsSync(stem+suffix))return local(stem+suffix);
   throw new Error('Unresolved local module '+p);
  }
  return require(p);
 };
 new Function('require','module','exports',output)(dependency,compiledModule,compiledModule.exports);return compiledModule.exports;
}
const {fillStats}=local('lib/research-stats.ts');
const stat=key=>{assert(Object.hasOwn(stats,key),`Missing stat ${key}`);return stats[key]};
function walkBi(value,visit,path='$'){
 if(!value||typeof value!=='object')return;
 if(typeof value.zh==='string'&&typeof value.en==='string')visit(value,path);
 for(const [key,child]of Object.entries(value))if(key!=='zh'&&key!=='en')walkBi(child,visit,`${path}.${key}`);
}
const plain=html=>html.replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#x27;|&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/\s+/g,' ');
const contains=(html,text)=>assert(plain(html).includes(text.replace(/\s+/g,' ')),`Missing rendered content: ${text.slice(0,80)}`);
check('the fixed twenty terms each retain three bilingual AI-reviewed examples',()=>{
 assert.equal(data.keywords.length,stat('corpus.dictionary_terms').value);assert.equal(data.keywords.length,21);assert.equal(data.keywords.find(k=>k.term==='自驱').exploratory,true);assert(data.keywords.every((k,i)=>!i||data.keywords[i-1].documents>=k.documents));assert.deepEqual(new Set(data.keywords.map(k=>k.term)),new Set(config.terms.map(k=>k.term)));
 const {keywordContexts}=local('lib/keyword-contexts.ts');for(const k of data.keywords){assert.equal(k.examples.length,3);assert(!keywordContexts[k.term].summary);assert(keywordContexts[k.term].short.zh.length<=40);assert.equal(keywordContexts[k.term].examples.length,3);for(const e of keywordContexts[k.term].examples)assert.equal(e.reviewStatus,k.exploratory?'model_draft':'ai_reviewed');for(const e of k.examples){assert.equal(e.reviewStatus,k.exploratory?'model_draft':'ai_reviewed');for(const key of ['role','question'])assert(e[key]?.zh&&e[key]?.en,`${k.term}.${key}`);}}
});
check('bilingual copy is complete and renders every numeric placeholder',()=>{
 let fields=0;walkBi(data,(x,path)=>{fields++;assert(x.zh.trim()&&x.en.trim(),path);for(const lang of ['zh','en']){const rendered=fillStats(x[lang],lang);assert(!rendered.includes('{{stat:'),path);if(lang==='en')assert(!/[\u3400-\u9fff]/u.test(rendered),path);}});assert(fields>100);
});
check('corpus and term counts share explicit advertisement denominators',()=>{
 const n=stat('corpus.n').value;assert.equal(n,counts.corpus_ads);assert.equal(data.methods.corpusN,n);assert.equal(Object.values(counts.by_source).reduce((a,b)=>a+b,0),n);
 for(const k of data.keywords){const t=counts.terms.find(t=>t.term===k.term);assert(t);const s=stat(`term.${k.term}.ads`);assert.equal(s.value,t.literal_ads);assert.equal(k.documents,s.value);assert.equal(s.n,n);assert(s.value>=0&&s.value<=n);assert.equal(Object.values(t.by_source).reduce((a,b)=>a+b.literal_ads,0),t.literal_ads);assert(t.candidate_kept_ads<=t.literal_ads);assert.equal(t.candidate_kept_ads+t.excluded_only_ads,t.literal_ads);}
});
check('unreviewed semantics, occupation labels and human precision are not published as measured proportions',()=>{
 for(const [key,s]of Object.entries(stats)){if(/^(?:h[123]\.|sense\.|llm\.)|^term\..*\.(?:precision|k_correct|n_checked)$/.test(key))assert.equal(s.value,null,`Unvalidated estimate ${key}`);}
 for(const k of data.keywords){assert.equal(k.senses?.length??0,0);assert.equal(k.occupations?.length??0,0);assert.equal(k.collocates?.length??0,0);}
 for(const tab of data.report.crossTabs||[]){assert(tab.statKeys?.length,'Cross-tabs need current stat keys');for(const key of tab.statKeys)stat(key);assert.equal(tab.cells.flat().reduce((a,b)=>a+b,0),stat('corpus.n').value);}
});
check('every cited stat has reproducible metadata and derived copies agree',()=>{
 for(const [key,s]of Object.entries(stats)){assert('value'in s&&typeof s.unit==='string'&&typeof s.method==='string'&&typeof s.source==='string'&&typeof s.script==='string',key);assert(!s.source.includes('private/'),key);}
 assert.deepEqual(read('public/research/stats.json'),statFile);
});
check('public content contains no raw records, contact details or private identities',()=>{
 const publicFiles=readdirSync('public/research').filter(f=>/\.(?:json|md)$/.test(f)),serialized=JSON.stringify({data,stats})+'\n'+publicFiles.map(f=>readFileSync('public/research/'+f,'utf8')).join('\n');
 assert(!/51J-\d|GH-BOSS-\d|GH-LIEPIN-\d|sk-[a-z0-9]{20}|[\w.+-]+@[\w.-]+\.[A-Za-z]{2}/i.test(serialized));
 assert(!/"(?:raw_text|body|employer|source_job_id|record_id|phone|email)"\s*:/.test(serialized));
 assert(!/\/Users\//.test(serialized));
});
const {KeywordAtlas}=local('components/keyword-atlas.tsx'),{ResearchReport}=local('components/research-report.tsx');
const researchModule=local('lib/research-observations.ts'),observations=researchModule.researchObservations??data.report.findings,researchTitle=researchModule.researchFraming?.title??data.report.title;
check('all twenty-one keyword pages render their three roles and questions in both languages',()=>{
 for(const lang of ['zh','en'])for(const k of data.keywords){const html=renderToStaticMarkup(React.createElement(KeywordAtlas,{data,lang,initialTerm:k.term}));assert(!html.includes('{{stat:'));for(const e of k.examples){contains(html,fillStats(e.role[lang],lang));contains(html,fillStats(e.question[lang],lang));}assert(!/模型草稿|AI编辑复核|AI editorial review|model draft/i.test(plain(html)));contains(html,lang==='zh'?'归档广告改写':'paraphrase de-identified ads');assert.equal((html.match(/class="atlas-scenario"/g)||[]).length,3);assert.equal((html.match(/class="atlas-voice"/g)||[]).length,6);contains(html,lang==='zh'?'举例':'Example');contains(html,k.exploratory?(lang==='zh'?'共现':'Also in the ad'):(lang==='zh'?'广告改写':'Ad paraphrase'));assert.equal((html.match(/class="atlas-context-detail"/g)||[]).length,3);contains(html,lang==='zh'?'准备与追问':'How to prepare');}
});
check('published copy matches the bilingual dictionary for all 63 cards',()=>{
 assert.deepEqual(read('public/work-language-study-aggregates.json'),data,'Update the aggregate download with the reading copy');
 const {keywordContexts}=local('lib/keyword-contexts.ts');
 const leads=new Set(),activities=new Set();
 for(const k of data.keywords){
   const entry=keywordContexts[k.term];
   assert.deepEqual(k.short,entry.short,k.term);
   assert(!leads.has(k.short.zh));leads.add(k.short.zh);
   for(const [i,item] of entry.examples.entries()){
     const source=k.examples[i];
     assert.equal(item.sourceRoleZh,source.role.zh);
     assert.deepEqual(item.expertTake,source.reading);
     if(item.question)assert.deepEqual(item.question,source.question);
     for(const lang of ['zh','en']){
       for(const field of ['task','expertTake','scenario','deliverable']){
         assert(item[field][lang].trim().length>0,`${k.term}-${i}-${field}-${lang}`);
       }
       assert(!activities.has(item.scenario[lang]));
       activities.add(item.scenario[lang]);
     }
   }
 }
 assert.equal(activities.size,data.keywords.length*3*2);
});
check('the proficiency summary uses advertised tasks and the HR translation preserves multitasking',()=>{
 const proficiency=data.keywords.find(k=>k.term==='熟练').short;
 assert.match(proficiency.zh,/登记来宾/);
 assert.match(proficiency.en,/slides/i);
 assert.doesNotMatch(proficiency.zh,/财报/);
 assert.doesNotMatch(proficiency.en,/checking figures/i);
 const hr=data.keywords.find(k=>k.term==='适应').examples.find(e=>e.role.zh==='人力业务伙伴');
 assert.match(hr.context.zh,/多任务/);
 assert.match(hr.context.en,/multiple tasks|multitask/i);
});
check('aliases, roles and keywords resolve to the expected entry in both languages',()=>{
 const {matchesEntry,lookupEntry,comparisonQuestion,matchesLabel,searchKey}=local('lib/keyword-directory.ts');
 for(const term of ['自驱力','自我驱动',' self‑driven ','Self Motivation','self motivated','self-direction']){
   assert.equal(lookupEntry(data.keywords,term)?.term,'自驱');
   assert.deepEqual(data.keywords.filter(k=>matchesEntry(k,term)).map(k=>k.term),['自驱']);
 }
 for(const k of data.keywords){
   assert(comparisonQuestion[k.term]?.every(s=>s.trim()));
   for (const lang of ['zh','en']){
     assert.equal(lookupEntry(data.keywords,k.english)?.term,k.term);
     for(const e of k.examples)assert(matchesEntry(k,e.role[lang]));
   }
 }
 for(const [name,canonical] of [['团队合作','协作'],['logical thinking','逻辑'],['self-motivating','自驱'],['self-drive','自驱'],['independent judgment','独立']]){
   assert.equal(lookupEntry(data.keywords,name)?.term,canonical);
   assert(matchesEntry(data.keywords.find(k=>k.term===canonical),name));
 }
 for(const [query,match] of [['ＡＩ','闭环'],['ai','闭环'],['PR','熟练']]){
   assert.deepEqual(data.keywords.filter(k=>matchesEntry(k,query)).map(k=>k.term),[match]);
 }
 assert(matchesLabel('AI 视频压缩算法工程师',searchKey(' Ai ')));
 assert(matchesLabel('HR intern',searchKey('HR')));
 for(const [label,abbr] of [['retail','ai'],['waited','ai'],['practice','pr'],['through','hr']])assert(!matchesLabel(label,abbr));
 assert.equal(lookupEntry(data.keywords,'未知词条'),undefined);
 assert.deepEqual(data.keywords.filter(k=>matchesEntry(k,'试模领班')).map(k=>k.term),['沟通']);
});
check('directory search puts exact terms and aliases first, then roles, without changing published ranks',()=>{
 const {matchesEntry,orderMatches}=local('lib/keyword-directory.ts');
 const search=query=>orderMatches(data.keywords.filter(k=>matchesEntry(k,query)),query);
 const original=data.keywords.map(k=>[k.term,k.rank]);
 for(const query of ['客户','customer',' Ｃｕｓｔｏｍｅｒ ']){
   assert.deepEqual(search(query).map(k=>k.term),['主动','自驱','协作']);
 }
 for(const {term,english} of data.keywords){
   for(const label of [term,english])assert.equal(search(label)[0]?.term,term,label);
 }
 for(const [label,term] of [['团队合作','协作'],['self‑starter','自驱'],['under pressure','抗压'],['ＡＩ','闭环']]){
   assert.equal(search(label)[0]?.term,term,label);
 }
 assert.deepEqual(search('  ').map(k=>[k.term,k.rank]),original);
 assert.deepEqual(search('未收录的岗位'),[]);
 assert.deepEqual(data.keywords.map(k=>[k.term,k.rank]),original);
});
check('research SSR renders hypotheses, validation status, references and stat-backed findings',()=>{
 for(const lang of ['zh','en']){const html=renderToStaticMarkup(React.createElement(ResearchReport,{data,lang}));contains(html,fillStats(researchTitle[lang],lang));assert(!html.includes('{{stat:'));assert(!html.includes('作者与分工')&&!html.includes('research-authorship'));for(const h of ['H1','H2','H3'])assert(html.includes(h));for(const ref of data.report.bibliography)contains(html,ref.author);for(const f of observations){const title=f.headline||f.title;if(title)contains(html,fillStats(title[lang],lang));if(f.numbers)contains(html,fillStats(f.numbers[lang],lang));for(const key of f.statKeys||[])stat(key);for(const row of f.rows||[])for(const field of ['rateKey','countKey','denominatorKey'])stat(row[field]);}assert(/pending|not yet|unvalidated|待|尚未/i.test(plain(html)));}
});
check('research summary, permission and citation share recorded sources in both languages',()=>{
 const {researchPublicationCopy,researchPublicationMetadata,researchCitation}=local('lib/research-publication.ts');
 const extension=read('research/logs/self-drive-extension.json'),rule=read('research/config/self-drive-v1.json');
 assert.equal(researchPublicationMetadata.corpusVersion,counts.run_id);
 assert.equal(researchPublicationMetadata.inputSha256,counts.input_sha256);
 assert.equal(researchPublicationMetadata.vocabularyVersion,rule.version);
 const expectedDate=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(extension.generated));
 assert.equal(researchPublicationMetadata.updatedAt,expectedDate);
 for(const lang of ['zh','en']){
  const html=renderToStaticMarkup(React.createElement(ResearchReport,{data,lang})),md=researchModule.researchMarkdown(data,lang);
  for(const field of [researchModule.researchFraming.question,observations[0].title,researchPublicationCopy.unfinished,researchPublicationCopy.license,researchPublicationCopy.methodRecord]){
   const text=fillStats(field[lang],lang);contains(html,text);assert(md.includes(text));
  }
  contains(html,researchCitation(lang));assert(md.includes(researchCitation(lang)));
  assert(html.indexOf('research-quick-summary')<html.indexOf('research-downloads'));
  assert(html.includes('research/source-decision.md'));
  assert(!html.includes('research-authorship'));
 }
});
check('new downloadable Markdown equals the live report exporter without unresolved placeholders',()=>{
 const {researchMarkdown}=local('lib/research-observations.ts'),files=readdirSync('public/research').filter(f=>f.endsWith('.md'));
 for(const lang of ['zh','en']){const md=researchMarkdown(data,lang);assert(!md.includes('{{stat:'));assert(files.some(f=>readFileSync('public/research/'+f,'utf8').trim()===md.trim()),`Missing matching ${lang} Markdown`);for(const f of observations){const title=f.headline||f.title;if(title)assert(md.includes(fillStats(title[lang],lang)));}}
});
check('the two archived reports keep their exact bodies under a single current-edition notice',()=>{
 const expected={zh:'9a3d7390b0d18ae1d77e8d2caf96a6285f6de932b1ca3f3067212f78242e68c2',en:'6c68216f6f002a908c78755f320a11148643528ad2f9e319ab3cb1a0724df219'};
 for(const lang of ['zh','en']){
  const text=readFileSync(`public/work-language-research.${lang}.md`,'utf8'),notice=text.match(/^> [^\n]+\n\n/);
  assert(notice,'Archived report needs exactly one prefixed notice');
  assert(notice[0].includes(`https://work-language-observatory.org/?page=research&lang=${lang}`));
  assert(notice[0].includes(lang==='zh'?'已归档的旧版本':'Archived edition'));
  assert.equal(createHash('sha256').update(text.slice(notice[0].length)).digest('hex'),expected[lang]);
 }
});
writeFileSync('public-study-checks.json',JSON.stringify({checks,count:checks.length,passed:true,independent_human_semantic_review:false,live_api_calls:0},null,2)+'\n');console.log(JSON.stringify({public_study_checks:checks.length,passed:true,independent_human_semantic_review:false,live_api_calls:0}));
