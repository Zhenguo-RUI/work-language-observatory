import {ArrowDownToLine} from "lucide-react";
import {trackUsage} from "@/lib/usage-client";

export type Language = "zh" | "en";
export type Choice = Record<"subset" | "setting" | "span", number>;
export type ReadingProps = {
  choice: Choice;
  select: (group: keyof Choice, index: number) => void;
};

const root = "/research/communication-2026-12";

export function Downloads({lang}: {lang: Language}) {
  const zh = lang === "zh";
  return (
    <div className="note-tools">
      <a className="pdf-link" href={`${root}/article-${lang}.pdf`}
         download={zh ? "沟通与工作关系.pdf" : "Communication-and-work.pdf"}
         onClick={() => trackUsage("export_download", {view:"research", format:"pdf"})}>
        <span>{zh ? "下载 PDF" : "Download PDF"}</span>
        <ArrowDownToLine aria-hidden="true" />
      </a>
      <a className="files-link" href={`${root}/data-and-code.zip`}
         download={zh ? "研究复核材料.zip" : "Communication-data-and-code.zip"}>
        {zh ? "数据与复算脚本" : "Data & code"}
        <ArrowDownToLine aria-hidden="true" />
      </a>
    </div>
  );
}
