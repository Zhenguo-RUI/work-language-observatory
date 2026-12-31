import study from "../data/public-study.json";
import {previousIssue} from "./communication-issue";

type Query = {
  lang: "zh"|"en";
  page?: "history"|"keywords"|"research"|"sample";
  issue?: string;
  term?: string;
};

// Only these fixed combinations can be rendered ahead of time. In particular,
// there is no way to add a reader's ID, search text or cookie to the HTML.
export const publicEntries = (["zh","en"] as const).flatMap(lang => {
  const entry = (name:string, query:Omit<Query, "lang">) => ({
    entry: lang + "-" + name, query: {lang,...query},
  });
  return [
    entry("home",{}), entry("history",{page:"history"}), entry("sample",{page:"sample"}),
    entry("research",{page:"research"}), entry("archive",{page:"research",issue:previousIssue}),
    entry("keywords",{page:"keywords"}),
    ...study.keywords.map(({term},i)=>entry("term-"+(i+1),{page:"keywords",term})),
  ];
});

// Keep the original query-string links. Language defaults to Chinese on the
// server. The existing client still honours a saved preference when omitted.
export function entryRewrites() {
  const match = (key:string, value?:string) => ({
    type:"query" as const, key, ...(value ? {value} : {}),
  });
  return publicEntries.map(({entry,query})=>{
    const has:ReturnType<typeof match>[] = [], missing = [match("analysis")];
    (query.lang==="en" ? has : missing).push(match("lang","en"));
    for (const key of ["page","issue","term"] as const) {
      const value = query[key];
      if (value) has.push(match(key, value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
      else missing.push(match(key));
    }
    // Reading-only routes defer account loading for guests. Session-bearing
    // requests, including chunked Auth.js cookies, keep the authenticated UI.
    const cookies = query.page==="keywords" || query.page==="research"
      ? ["authjs.session-token","__Secure-authjs.session-token"].flatMap(
          key=>[key,key+".0"].map(key=>({type:"cookie" as const,key})))
      : [];
    const destination = query.page==="sample" ? "/reader/sample/"+query.lang : "/reader/"+entry;
    return {source:"/",destination,has,missing:[...missing,...cookies]};
  });
}
