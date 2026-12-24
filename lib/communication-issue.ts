export const issueInfo = {
  zh: {
    title: "当「沟通」成为任职要求",
    subtitle: "中文招聘广告中的工作关系与个人能力",
    question: "招聘广告怎样把工作中的交涉写成对个人的要求？",
    site: "工作语言观察站",
  },
  en: {
    title: "When Communication Becomes a Job Requirement",
    subtitle: "Work relations and individual skills in Chinese job advertisements",
    question: "How do job advertisements recast interactions at work as individual qualifications?",
    site: "Work Language Observatory",
  },
} as const;

export const documentTitle = (lang:"zh"|"en",current:boolean) => {
  const {title,site} = issueInfo[lang];
  return current ? `${title} · ${site}` : site;
};

export const previousIssue = "2026-11";
