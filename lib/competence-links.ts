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

export function dictionaryTerm(term: string): string | null {
  // A technical compound can coexist with a real skill in an older label,
  // e.g. 独立负责独立站运营. Remove only the affected occurrence.
  const label = term.normalize("NFKC").toLowerCase().replace(/[\s\-‐‑‒–—_]+/gu, " ")
    .replace(/独立(?:站|工作(?:[站室区台间]|空间|席位|电脑|终端)|公司|法人|董事|核算|账户|悬架|实验室)|微服务|服务[器端]/gu, " ")
    .replace(/(?:机器|深度|强化|迁移|监督|对比|联邦|增量|元)学习|学习率/gu, " ")
    .replace(/抗压(?:试验|检测|测试|强度|性能|参数|等级|指标|系数|设计|值)/gu, " ")
    .replace(/\b(?:(?:machine|deep|reinforcement|transfer|federated|contrastive|(?:un)?supervised|meta) learning|learning rate)\b/gu, " ")
    .replace(/\b(?:self driven? (?:cars?|vehicles?)|micro services?|service (?:mesh|discovery))\b/gu, " ")
    .trim();
  return dictionary.find(([, pattern]) => pattern.test(label))?.[0] ?? null;
}
