import {documentTitle,issueInfo,previousIssue} from "./communication-issue";
import type {PublicStudy} from "./public-study-types";
import type {Metadata} from "next";
import {databaseConfigured} from "./database";
import {modelRuntime} from "./model-client";
import {resolvePublicPage} from "./page-routes";

export type SearchParams=Promise<Record<string,string|string[]|undefined>>;
export async function generateMetadata({searchParams}:{searchParams:SearchParams}):Promise<Metadata>{
 const query=await searchParams;
 if(query.page==="research"&&query.issue!==previousIssue){
  const lang=query.lang==="en"?"en":"zh";
  return {title:documentTitle(lang,true),description:issueInfo[lang].subtitle};
 }
 return query.lang==="en"
  ? {title:"Work Language Observatory",description:"Read job descriptions in context, compare workplace terms, and explore the research behind them."}
  : {title:"工作语言观察站",description:"把招聘里的词放回具体工作：拆解岗位要求，对照不同用法，查看研究观察。"};
}

export async function initialReaderProps(query:Awaited<SearchParams>){
 const lang=query.lang==="en"?"en":"zh",page=resolvePublicPage(query.page);
 if(!page||page.kind!=="observatory")throw new Error("Invalid public entry");
 const archive=page.view==="research"&&query.issue===previousIssue;
 const study=page.view==="lexicon"||archive?(await import("@/data/public-study.json")).default as PublicStudy:null;
 // A boolean lets the form request analysis before the separate history
 // fetch completes. Never send credentials, the model name or account data.
 // The analysis endpoint still validates the current database setting.
 const runtime=modelRuntime(process.env);
 const initialModelConfigured=databaseConfigured()&&!!runtime.apiKey&&!!runtime.model;
 return {
  initialModelConfigured, initialLanguage:lang, initialView:page.view,
  initialKeyword:typeof query.term==="string"?query.term:"", initialStudy:study, initialArchive:archive
 } as const;
}
