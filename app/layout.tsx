import type {Metadata} from "next";
import {startupGuard} from "./startup-guard";
import "./globals.css";
import "./reader-design.css";
import "./type/interface.css";
import "./handoff-design.css";
// Keep reader styles in the document. WebKit can paint a lazy view without
// its stylesheet when the CSS request drops during a tab change. Scripts,
// article data, images and the fonts themselves remain on demand.
import "../components/home-handoff.css";
import "../components/handoff-reading.css";
import "../components/source-translation.css";
import "../components/reading-experience.css";
import "../components/company-lookup.css";
import "../components/history-handoff.css";
import "../components/research-pages.css";
import "../components/keyword-handoff.css";
import "../components/report-handoff.css";
import "../components/research-publication.css";
import "../components/communication/issue.css";

export const metadata:Metadata={title:"工作语言观察站 · Work Language Observatory",description:"让能力词回到具体工作：招聘语言的语境解释、比较档案与可复核交付。",icons:{icon:"/favicon.svg"}};

export default function RootLayout({children}:{children:React.ReactNode}){
 return <html lang="zh-CN">
  <head><script id="wlo-startup" dangerouslySetInnerHTML={{__html:startupGuard}}/></head>
  <body>
   {children}
   <aside hidden data-wlo-recovery="" suppressHydrationWarning role="alert"
    style={{position:"fixed",inset:"12px 12px auto",margin:"auto",maxWidth:460,padding:12,
      zIndex:9999,background:"#fcfcfa",color:"#1a1a1a",border:"1px solid #899b8e",borderRadius:6,fontSize:14}}>
    部分功能未加载。Some files did not load.{" "}
    <button type="button" style={{color:"#32566a",textDecoration:"underline",minHeight:44}}>重试 / Retry</button>
   </aside>
  </body>
 </html>;
}
