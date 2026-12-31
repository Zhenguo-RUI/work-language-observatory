/** Verify the compiled public route map on a local production server only. */
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gzipSync} from "node:zlib";

const port=Number(process.argv[2]||3000);
assert(Number.isInteger(port)&&port>0&&port<65536);
const host="http://127.0.0.1:"+port;
const {keywords}=JSON.parse(readFileSync("data/public-study.json","utf8"));
let checked=0;
const stylePaths=doc=>[...doc.matchAll(/<link\b[^>]*\bhref="(\/_next\/static\/css\/[^"]+\.css)"/g)].map(x=>x[1]);
const mainStyles=stylePaths(readFileSync(".next/server/app/reader/zh-home.html","utf8"));
assert(mainStyles.length>0,"Expected shared reader styles");
async function check(path,entry,headers={}){
 const response=await fetch(host+path,{headers,redirect:"manual"});
 const text=await response.text(),policy=response.headers.get("cache-control")||"";
 assert.equal(response.status,200,path);
 if(!entry){
  assert.match(policy,/\bno-store\b/,path);
  if(!path.startsWith("/api/"))assert.match(policy,/\bprivate\b/,path);
  assert(!response.headers.get("x-nextjs-cache"),path);
 }else{
  assert.equal(response.headers.get("x-nextjs-cache"),"HIT",path);
  assert(!response.headers.get("set-cookie"),path);
  assert.match(policy,/s-maxage/,path);
  const expected=readFileSync(".next/server/app/reader/"+entry+".html","utf8");
  assert(text===expected,"Incorrect document for "+path+" (expected "+entry+")");
  const css=stylePaths(text);
  if(entry.startsWith("sample/")){
   assert(mainStyles.every(url=>css.includes(url)),"Missing shared styles on sample "+entry);
  }else{
   assert.deepEqual(css,mainStyles,"Tab would require an extra stylesheet: "+entry);
  }
  assert(text.includes("wlo-startup")&&!text.includes("SourceHanSansSC-Regular.woff2"));
 }
 checked++;
 return text;
}

await check("/","zh-home");
for(const lang of ["zh","en"]){
 const query="/?lang="+lang;
 await check(query,lang+"-home");
 for(const page of ["keywords","history","research","sample"]){
  const entry=page==="sample"?"sample/"+lang:lang+"-"+page;
  await check(query+"&page="+page,entry);
  await check("/?page="+page+"&lang="+lang,entry);
  if(lang==="zh")await check("/?page="+page,entry);
 }
 await check(query+"&page=research&issue=2026-11",lang+"-archive");
 for(const [i,{term}] of keywords.entries()){
  const doc=await check(query+"&page=keywords&term="+encodeURIComponent(term),lang+"-term-"+(i+1));
  assert(doc.includes('id="atlas-detail-title"'),term);
 }
}
for(const p of ["/?analysis=synthetic-id","/?page=keywords&term=unlisted","/?page=research&analysis=synthetic-id","/?page=unknown","/?page=research&issue=unlisted","/api/bootstrap"]){
 await check(p,null);
}
for(const key of ["authjs.session-token","__Secure-authjs.session-token","__Secure-authjs.session-token.0"]){
 await check("/?page=research",null,{cookie:key+"=test-value"});
}
const files=[...readFileSync(".next/server/app/reader/zh-home.html","utf8").matchAll(/<script [^>]*src="\/_next\/(.*?)"/g)]
 .map(m=>decodeURIComponent(m[1])).filter(p=>!p.includes("polyfills-"));
const compressed=files.reduce((sum,p)=>sum+gzipSync(readFileSync(".next/"+p)).length,0);
assert(compressed<225000,"Unexpected first-load JS growth: "+compressed);
console.log(JSON.stringify({requests:checked,terms:keywords.length,homepageJSgzip:compressed,passed:true}));
