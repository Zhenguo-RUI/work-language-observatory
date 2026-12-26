import {incidentalUse, maskTechnicalCompounds} from "./jd-source";

// Keep the existing priority for labels that mention more than one entry.
// Only canonical names may be put into a dictionary URL.
const dictionary: [string, RegExp][] = [
  ["自驱", /自驱|自我驱动|\bself ?(?:driven?|direction|directed|motivated|motivating|motivation|starter)\b/],
  ["沟通", /沟通|\bcommunication\b/],
  ["分析", /分析|\banalysis\b/],
  ["数据", /数据|\bdata\b/],
  ["协调", /协调|\bcoordination\b/],
  ["熟练", /熟练|\b(?:proficiency|proficient)\b/],
  ["独立", /独立|\bindependently\b|\bindependent (?:thinking|work|judge?ment)\b|^independen(?:ce|t)$/],
  ["协作", /协作|团队合作|^合作$|\b(?:collaboration|teamwork)\b/],
  ["抗压", /抗压|\b(?:coping with pressure|under pressure|resilience)\b/],
  ["责任心", /责任心|责任感|\bresponsibility\b/],
  ["适应", /适应|\badaptability\b/],
  ["目标", /目标|\btargets\b/],
  ["服务", /服务|\bservice\b/],
  ["逻辑", /逻辑|\b(?:logic|logical thinking)\b/],
  ["学习", /学习|\blearning\b/],
  ["统筹", /统筹|\borchestration\b/],
  ["主动", /主动|\b(?:initiative|proactive)\b/],
  ["英语", /英语|\benglish\b/],
  ["严谨", /严谨|\brigou?r\b/],
  ["闭环", /闭环|\bclosing the loop\b/],
  ["执行力", /执行力|执行能力|\bexecution\b/]
];

const normalize = (text:string) => text.normalize("NFKC").toLowerCase().replace(/[\s\-‐‑‒–—_]+/gu, " ").trim();

export function dictionaryTerm(term: string, quote?: string): string | null {
  const original = normalize(term);
  const label = maskTechnicalCompounds(original).trim();
  // Some saved readings contain only the first part of a compound in term.
  // The quotation can veto a false match, never supply a new URL parameter.
  const canonical=dictionary.find(([, pattern])=>pattern.test(label))?.[0];
  if(!canonical)return null;
  // Compound labels may still contain a different, genuine skill.
  const selected = label===original ? original : canonical;
  return quote && incidentalUse(normalize(quote),selected) ? null : canonical;
}
