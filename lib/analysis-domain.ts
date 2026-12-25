// Keep evaluation-specific advice out of unrelated jobs. A model name
// or a use of AI as an office tool is not evidence of a testing role.
const evaluationNote="AI 与评测领域说明：只在原文明确涉及大模型、生成式AI或模型评测时使用。把问题、实际检索材料、答案中的主张和评分规则分开检查；没有运行记录不能推断模型看过什么。错误可能来自来源、检索、答案、标注或评审规则，也可能暂时无法定位。一致率只表示判断相同，不证明正确。消融只移除或关闭已有组件，同时固定其他条件；替换组件要另称比较。随机输出的比较需固定版本并重复运行，观察波动。类别层级与单选多选不是同一件事。原文同时要求修复产品和校准评测时，两者都保留，不能只改评分标准。工具调用不等于工具开发，实习生参与优化不表示其能独立发布。PE只在大模型内容语境中暂按提示词设计理解，保留缩写未展开的边界。以上是可选方法，不能增加雇主要求。";
export function domainNote(title:string,raw:string){
 const text=title+"\n"+raw;
 const matches=/大模型|生成式\s*AI|\b(?:LLMs?|RAG)\b|模型(?:评测|评估)|机评|提示词|\bAI\s+(?:agent|evaluation)\b/i.test(text);
 const evaluation=/评估|评测|评价|机评|标注|测试|判定|消融|打分|检索|评分|rubric|evaluat|benchmark|assess|ablation|grading/i.test(text);
 return matches&&evaluation?evaluationNote:"";
}
