import type { KeywordEntry } from "./public-study-types";

// Shown below the three examples. These are questions to take away, not quotations.
export const comparisonQuestion: Record<string, [string,string]> = {
"沟通":["我把情况说清楚后，对方要接着做哪件事？","What should the other person be able to do next?"],
"分析":["分析做完后，谁会根据结果改哪项决定？","Who uses the findings, and what decision do they inform?"],
"数据":["表里的一行记的是什么？谁要拿它作比较？","What does a row stand for, and who compares the rows?"],
"协调":["两边都说这周排不开，最后谁能改时间？","If both sides are booked, who can move a deadline?"],
"熟练":["第一天上班，哪件事需要自己从头做到尾？","What should I handle unaided on day one?"],
"独立":["哪一步我能自己定，哪一步还得有人复核？","Which steps can I handle on my own, and which need a second check?"],
"协作":["你交出的那份东西，下一位同事怎么用？","What does the next person do with your work?"],
"抗压":["上一次大家最忙的那天，什么事撞在了一起？","What landed at the same time on your last busy day?"],
"责任心":["我把这件事交给同事后，还要跟到哪一步？","After the handover, what do I still own?"],
"适应":["得先习惯的是工作地点、排班，还是临时改计划？","What will take getting used to: the site, shifts or last-minute changes?"],
"目标":["考核看个人还是小组？中途调过几次目标？","Is the target individual or shared, and how often does it move?"],
"服务":["谁来找你？他走的时候需要拿到什么？","Who asks for help, and what do they leave with?"],
"逻辑":["哪一步算错，后面的人会跟着做错决定？","Which mistake could send the next person down the wrong path?"],
"学习":["新同事第一个月，要学会独自做哪件事？","Which task should a new hire master in the first month?"],
"统筹":["几件事要抢同一个人、同一台设备，谁排先后？","Who sets priorities when jobs compete for the same resources?"],
"主动":["上一次有人提前发现问题，自己先做了哪一步？","When a colleague spotted a problem early, what could they do first?"],
"英语":["上周哪一次工作真的用了英语？能讲讲当时的情况吗？","When did someone here last use English on the job?"],
"严谨":["上次有人查出差错，是核对了哪两样东西？","Which two records revealed the last error?"],
"闭环":["做完后，拿什么让接手的人知道问题已经解决？","What would show the next person that the issue is fixed?"],
"执行力":["计划碰上现场变化，哪部分可以自己改？","When a plan meets an unexpected problem, what can I change?"],
"自驱":["能举个最近的例子吗？当时目标是谁定的，哪一步由同事自己决定？","Thinking of a recent project, who chose the goal and what did the person doing the work get to decide?"]
};

// Search aliases affect navigation only. They never change corpus counts.
const variants: Record<string, string[]> = {
  自驱: ["自驱力", "自我驱动", "自我驱动力", "自驱力强", "self-drive", "self-driven", "self-motivation", "self-motivated", "self-motivating", "self-starter", "self-directed"],
  沟通: ["沟通能力", "沟通技巧", "communication skills"],
  抗压: ["抗压能力", "抗压能力强", "抗压力", "resilience", "under pressure"],
  责任心: ["责任感", "sense of responsibility"],
  独立: ["独立工作", "独立性", "独立思考", "independence", "independent", "independently", "independent work", "independent thinking", "independent judgement", "independent judgment"],
  协作: ["合作", "团队协作", "团队合作", "teamwork"],
  主动: ["主动性", "proactive"],
  熟练: ["熟练掌握", "proficient"],
  严谨: ["rigor"],
  统筹: ["统筹能力"],
  执行力: ["执行能力"],
  学习: ["学习能力"],
  逻辑: ["逻辑思维", "logical thinking"]
};
export const searchKey = (s:string) => s.normalize("NFKC").toLowerCase().replace(/[\s\-‐‑‒–—_]+/gu, "");
const names = (entry:KeywordEntry) => [entry.term, entry.english, ...(variants[entry.term] || [])];

export function lookupEntry(entries: KeywordEntry[], value:string) {
  const key=searchKey(value);
  return key ? entries.find(k=>names(k).some(label=>searchKey(label)===key)) : undefined;
}

// The role abbreviations in this index are words. "AI" is not a hit in
// "retail" and "PR" is not a hit in "practice". Apply the same rule when
// choosing a result and when highlighting its matching examples.
const roleCodes = new Set(["ai","hr","pr"]);
export function matchesLabel(label:string, key:string) {
  if(roleCodes.has(key)){
    return label.normalize("NFKC").toLowerCase().split(/[^a-z0-9]+/).includes(key);
  }
  return searchKey(label).includes(key);
}

export function matchesEntry(entry:KeywordEntry, input:string, other: string[] = []) {
  const key=searchKey(input);
  return !key || [...names(entry), entry.short.zh, entry.short.en, entry.group.zh, entry.group.en,
    ...entry.examples.flatMap(example=>[example.role.zh,example.role.en]),...other
  ].some(label=>matchesLabel(label,key));
}

// Enter opens the first result. Keep the published order within each group.
export function orderMatches(matches:KeywordEntry[], input:string) {
  const key=searchKey(input);
  if(!key)return matches;
  const exact=lookupEntry(matches,input);
  const roles:KeywordEntry[]=[], others:KeywordEntry[]=[];
  for(const entry of matches){
    if(entry===exact)continue;
    const roleHit=entry.examples.some(({role})=>matchesLabel(role.zh,key)||matchesLabel(role.en,key));
    if(roleHit)roles.push(entry);
    else others.push(entry);
  }
  return exact?[exact,...roles,...others]:[...roles,...others];
}
