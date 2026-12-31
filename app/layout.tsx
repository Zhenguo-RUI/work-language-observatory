import type {Metadata} from "next";
import {startupGuard} from "./startup-guard";
import "./globals.css";
import "./reader-design.css";
import "./type/interface.css";
import "./handoff-design.css";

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
