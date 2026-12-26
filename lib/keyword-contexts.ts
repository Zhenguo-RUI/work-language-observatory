import type {Bi} from "./observatory-types";

/** AI-reviewed explanations and suggested materials, not additional JD facts.
 * The original archive paraphrases and counts remain in public-study.json.
 */
export type KeywordContextExample = {
  sourceRoleZh: string;
  reviewStatus: "model_draft" | "ai_reviewed" | "author_reviewed" | "revised";
  question?: Bi;
  task: Bi;
  expertTake: Bi;
  scenario: Bi;
  deliverable: Bi;
};
export type KeywordContextEntry = {group: KeywordGroup; short: Bi; examples: KeywordContextExample[]};

/** Navigation groups mirror research/config/terms.yaml; they are not measured senses. */
export const keywordGroups = {
  "品质与工作方式": {zh: "品质与工作方式", en: "Qualities and ways of working"},
  "协作与服务": {zh: "协作与服务", en: "Working with others"},
  "技能与工具": {zh: "技能与工具", en: "Skills and tools"},
  "管理用语": {zh: "管理用语", en: "Management language"},
} satisfies Record<string, Bi>;
export type KeywordGroup = keyof typeof keywordGroups;

export const keywordContexts: Record<string, KeywordContextEntry> = {
  "沟通": {
    "group": "协作与服务",
    "examples": [
      {
        "task": {
          "zh": "交班时说清试过哪些参数",
          "en": "Tell the next shift what you tried"
        },
        "expertTake": {
          "zh": "接手的人得知道，缺陷在哪里，哪个参数已经调过，调完有没有好转。漏一项，他可能就要重试一遍。",
          "en": "The next shift needs to know where the defect appeared, what changed and whether it helped. A missing detail can mean repeating the trial."
        },
        "scenario": {
          "zh": "两次试模，第二次划痕还在。用一张照片标出位置，配上两次的参数，给接班人留三行话。",
          "en": "The same scratch appears in two trials. Mark it on a photo, put the settings from both trials alongside it and write three lines for the next shift."
        },
        "deliverable": {
          "zh": "一张标过缺陷的照片，附两次参数和交接留言。",
          "en": "An annotated photo, both sets of settings and a handover note."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "试模领班"
      },
      {
        "task": {
          "zh": "谈价格，也谈哪天能到货",
          "en": "Negotiate the price and the delivery date"
        },
        "expertTake": {
          "zh": "供应商给了低价，车间还得等料。采购要问到具体到货日，才知道这份报价能不能用。",
          "en": "A cheap quote can still leave the factory waiting for parts. The buyer needs a delivery date to judge the offer."
        },
        "scenario": {
          "zh": "生产线周三要用料。甲便宜一成，周五才能到，乙能赶上周二。写下先跟甲核实的两件事，再把选择交给有权决定的人。",
          "en": "The line needs parts on Wednesday. One quote is 10% cheaper but promises Friday delivery. The other offers Tuesday. Write two questions for the cheaper supplier before presenting the choice."
        },
        "deliverable": {
          "zh": "一页报价对照，标出谁赶不上周三用料，附给甲的两个问题。",
          "en": "A one-page comparison showing which supplier would miss Wednesday’s deadline, plus two questions for the cheaper supplier."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "采购主管"
      },
      {
        "task": {
          "zh": "活动换了场地，谁还没确认收到通知？",
          "en": "Who hasn’t acknowledged the venue change yet?"
        },
        "expertTake": {
          "zh": "来宾要找对门，工作人员要知道去哪儿签到、谁来引路。这两圈人需要的通知不同。",
          "en": "Guests need directions. Staff need to know where to set up registration and who will guide people there."
        },
        "scenario": {
          "zh": "把一场活动从二楼改到五楼。分别写一条给来宾的通知和一条给现场同事的消息，标出哪些人还没回复。",
          "en": "Move an event from the second floor to the fifth. Write separate messages to guests and staff, then list the people who have yet to reply."
        },
        "deliverable": {
          "zh": "两版换场通知和一份待回复名单。",
          "en": "Both venue notices and a list of outstanding replies."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "人力资源实习生"
      }
    ],
    "short": {
      "zh": "同一句“情况有变”，接班人、供应商和来宾各要听到什么？",
      "en": "What changes when the listener is the next shift, a supplier or a guest?"
    }
  },
  "分析": {
    "group": "技能与工具",
    "examples": [
      {
        "task": {
          "zh": "少收的这笔钱对应哪张单？",
          "en": "Which invoice explains the shortfall?"
        },
        "expertTake": {
          "zh": "报表里看见的是总数。要解释差额，得一直查到具体的应收款和回款记录。",
          "en": "The report shows a total. To explain a discrepancy, trace it to individual invoices and payments."
        },
        "scenario": {
          "zh": "列出五笔应收款和四条收款记录。安排一笔分两次到账，试着找出期末还没收齐的钱。",
          "en": "List five invoices and four receipts. Split one payment across two dates and work out which balances remain outstanding."
        },
        "deliverable": {
          "zh": "一张账龄表，能从每笔余额查回发票和收款记录。",
          "en": "An ageing schedule linking each balance to its invoice and receipts."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "会计"
      },
      {
        "task": {
          "zh": "先向哪类客户介绍产品？",
          "en": "Which customers should hear the pitch first?"
        },
        "expertTake": {
          "zh": "产品特点只有放进客户的使用场景里，才看得出哪一点值得在推广时先讲。",
          "en": "A feature becomes a selling point when it solves a problem a particular customer faces."
        },
        "scenario": {
          "zh": "为同一款设备写两段开场白。一家客户担心停机，另一家担心电费。各选一项产品表现，注明还缺哪项证据。",
          "en": "Pitch the same machine to two buyers. One worries about downtime, the other about electricity bills. Pick one feature for each and flag what you still need to verify."
        },
        "deliverable": {
          "zh": "两段给不同客户的介绍，附上选这两个卖点的理由。",
          "en": "Two pitches and a short explanation of the selling points you chose."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "技术销售代表"
      },
      {
        "task": {
          "zh": "对照机械臂的两条运动轨迹",
          "en": "Compare two paths of a robot arm"
        },
        "expertTake": {
          "zh": "比如，机械臂拐弯时偏离目标路径。改一个参数再仿真，看它在同一个弯道能否贴近目标。",
          "en": "A simulated arm might stray from its target path on a bend. Change one parameter and see whether it tracks that bend more closely."
        },
        "scenario": {
          "zh": "取同一动作的目标轨迹和仿真轨迹。标出相差最远的一段，只改一个参数再跑一次，看偏差往哪边变。",
          "en": "Plot the target and simulated paths for one movement. Mark where they diverge most, change one parameter and run the simulation again."
        },
        "deliverable": {
          "zh": "一张轨迹叠图，标出参数变化和最大偏差。",
          "en": "An overlay showing the parameter change and the largest deviation."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "机器人算法工程师"
      }
    ],
    "short": {
      "zh": "会计追一笔差额，销售要挑推广对象，工程师要解释一条轨迹。",
      "en": "An accountant traces a discrepancy, a salesperson chooses a market, an engineer explains a trajectory."
    }
  },
  "数据": {
    "group": "技能与工具",
    "examples": [
      {
        "task": {
          "zh": "记下墨水在什么条件下干得快",
          "en": "Record how drying time varies with test conditions"
        },
        "expertTake": {
          "zh": "同一种墨水换了纸也可能干得更快。测试结果旁边留有纸张和环境信息，两次结果才好比较。",
          "en": "The same ink can dry faster on a different paper. Details of the paper and test conditions help explain a difference between runs."
        },
        "scenario": {
          "zh": "做四条模拟记录，两种墨水各试两种纸。圈出能直接比较的两条，说明你把哪个条件固定了。",
          "en": "Make four sample records for two inks on two papers. Pick two comparable trials and say which condition you held constant."
        },
        "deliverable": {
          "zh": "四条打印测试记录，标明墨水、纸张和干燥时间。",
          "en": "Four test records showing the ink, paper and drying time."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "化学工程师"
      },
      {
        "task": {
          "zh": "候选人在哪一步等得最久？",
          "en": "Where do candidates wait longest?"
        },
        "expertTake": {
          "zh": "从投简历到入职的总天数看不出谁在等谁。把面试通知、面试和决定的日期分开记，延误才有地方查。",
          "en": "Total time to hire hides who is waiting for whom. Separate dates for invitations, interviews and decisions reveal where to investigate."
        },
        "scenario": {
          "zh": "给六位模拟候选人填上各轮日期。算一算约面试和等结果各用了几天，把还没收到结果的人单列出来。",
          "en": "Create timelines for six applicants. Compare time spent scheduling interviews with time spent waiting for decisions. List pending decisions separately."
        },
        "deliverable": {
          "zh": "一张等候时间对照表，区分已结束和还在等的申请。",
          "en": "A waiting-time comparison separating pending and concluded applications."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "招聘主管"
      },
      {
        "task": {
          "zh": "十条投诉里，几条说的是同一个故障？",
          "en": "How many complaints describe the same fault?"
        },
        "expertTake": {
          "zh": "客户描述的是遇到的麻烦，技术同事要知道故障怎么重现。归类时保留几句原话，方便回头查有没有分错。",
          "en": "Customers describe the inconvenience. Engineers need to reproduce the fault. Keeping a few original descriptions makes it possible to revisit a classification."
        },
        "scenario": {
          "zh": "写十条模拟客诉，把“页面没反应”和“付款后订单没更新”分开。挑一条两边都像的，写下还要问客户什么。",
          "en": "Draft ten complaints. Separate a frozen page from an order that fails to update after payment. Find an ambiguous report and write one question for the customer."
        },
        "deliverable": {
          "zh": "一页客诉分类，附一条需要再核实的例子。",
          "en": "A complaint breakdown with one ambiguous case."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "售后客服"
      }
    ],
    "short": {
      "zh": "一行记录可以是一种墨水的测试结果，也可以是一位候选人等了几天。",
      "en": "One row might record how ink dries. Another might show how long an applicant waited."
    }
  },
  "协调": {
    "group": "协作与服务",
    "examples": [
      {
        "task": {
          "zh": "跟车间核实省下的钱怎么算",
          "en": "Check the savings with production"
        },
        "expertTake": {
          "zh": "报价单能算出材料差价。车间知道换料后要多做哪道工序，两边合起来才算得出净节省。",
          "en": "A quote gives the price difference. The factory can tell you whether a change adds a processing step that eats into the savings."
        },
        "scenario": {
          "zh": "做一份模拟报价，每件材料省两元，可能多一道加工。把已经知道的差价和需要车间试算的工时分开写。",
          "en": "Imagine a material saving of two yuan per part and a possible extra operation. Separate the known saving from the labour time the factory still needs to estimate."
        },
        "deliverable": {
          "zh": "一页成本试算，把确定能省的钱和待核实的费用分开。",
          "en": "A cost estimate separating confirmed savings from open questions."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "成本工程师"
      },
      {
        "task": {
          "zh": "设备到货后，谁接着管保养？",
          "en": "Who takes over maintenance after delivery?"
        },
        "expertTake": {
          "zh": "采购时谈好的保养条件，负责登记设备和安排维修的人也得拿得到。少一份记录，维修时就要重新找人问。",
          "en": "The person booking a service needs the maintenance terms agreed at purchase. A missing record can mean chasing the buyer again."
        },
        "scenario": {
          "zh": "为一台新设备做一页交接记录。让另一人只看这一页，试着找到设备编号、下次保养时间和联系人。",
          "en": "Write a one-page handover for a new machine. Ask a colleague to find its serial number, next service date and contact person using the page alone."
        },
        "deliverable": {
          "zh": "一页设备交接单，标出下次保养安排。",
          "en": "A one-page handover with the next service details."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "设备管理岗"
      },
      {
        "task": {
          "zh": "经销商执行新政策时卡在哪一条？",
          "en": "Which rule is giving distributors trouble?"
        },
        "expertTake": {
          "zh": "公司发一份政策，各地碰到的情况可能不同。先问清经销商卡在哪笔业务，才能判断要解释条文还是申请调整。",
          "en": "A policy can affect regions differently. A specific order helps distinguish a misunderstanding from a request for an exception."
        },
        "scenario": {
          "zh": "一笔旧订单在新政策生效后才发货。列出下单日、发货日和有疑问的条文，起草一条给公司核实的消息。",
          "en": "An old order ships after a policy change. Note both dates, identify the relevant clause and draft a request for clarification."
        },
        "deliverable": {
          "zh": "一条附订单日期的政策核实消息。",
          "en": "A policy query with the order dates attached."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "渠道业务经理"
      }
    ],
    "short": {
      "zh": "换材料能省钱，现有工序用得了吗？谈妥方案前，得找谁核实？",
      "en": "A cheaper material looks promising. Who can check whether the current process can use it?"
    }
  },
  "熟练": {
    "group": "技能与工具",
    "examples": [
      {
        "task": {
          "zh": "来宾改了时间，登记表跟着怎么改？",
          "en": "Update the register when a visitor reschedules"
        },
        "expertTake": {
          "zh": "人到了前台，登记表得能回答三个问题。来的是谁，约了谁，现在该往哪儿走？",
          "en": "When a visitor arrives, the register should tell reception whom they are meeting and where to direct them."
        },
        "scenario": {
          "zh": "做一张八人来访表，临时换一名接待同事，再让两位来宾提前半小时到。检查有没有人被安排到同一个空档。",
          "en": "Create a register for eight visitors. Change one host and move two arrivals forward by half an hour. Check for double bookings."
        },
        "deliverable": {
          "zh": "一张改好时间和接待人的来访表。",
          "en": "A revised register showing appointment times and hosts."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "商务前台"
      },
      {
        "task": {
          "zh": "用同一批素材剪出两个版本",
          "en": "Rework a short video for two formats"
        },
        "expertTake": {
          "zh": "会剪第一版只是起点。改了活动时间，字幕、片尾和随视频发布的文字都得跟着改。",
          "en": "Editing continues after the first cut. A changed event time may affect the subtitles, the end card and the accompanying post."
        },
        "scenario": {
          "zh": "用自己拍的素材做一条十五秒的活动预告，再剪成竖版。列出 AI 帮你写的两句文案，回原始通知逐句核实。",
          "en": "Use your own footage to make a 15-second trailer and a vertical cut. Check two lines of AI-generated copy against the event notice."
        },
        "deliverable": {
          "zh": "两个画幅的预告片，附一份文案核对记录。",
          "en": "The trailer in two formats and a record of the copy checks."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "市场公关实习生"
      },
      {
        "task": {
          "zh": "视频里的增幅，能在原表里找到吗？",
          "en": "Can a reviewer verify the growth figure?"
        },
        "expertTake": {
          "zh": "剪掉一句时间范围，季度增幅就容易被听成年增幅。审核的人还得知道数字出自哪页。",
          "en": "Cutting a time reference can make quarterly growth sound annual. Reviewers also need to find the source of each figure."
        },
        "scenario": {
          "zh": "从一页公开财报里选两个数字，做一页演示稿和一段字幕。逐个标出单位、比较时段和来源页码。",
          "en": "Turn two figures from a published report into a slide and a caption. Give the unit, comparison period and page reference for each."
        },
        "deliverable": {
          "zh": "一页带出处的演示稿和对应字幕。",
          "en": "A slide with sources and its matching caption."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "财经视频运营"
      }
    ],
    "short": {
      "zh": "同样写着会用办公软件，前台要登记来宾，视频编辑要核对财报里的数字。",
      "en": "The role might involve logging visitors or checking figures in a financial video. Both ads mention office software."
    }
  },
  "独立": {
    "group": "品质与工作方式",
    "examples": [
      {
        "task": {
          "zh": "量完尺寸，谁决定放行？",
          "en": "Who can release a batch after inspection?"
        },
        "expertTake": {
          "zh": "广告把零件检验交给组长，又写了协助主管管理品质。检验结果由谁签字、谁决定放行，得分开问。",
          "en": "The lead inspects parts and assists a supervisor with quality management. Signing off a measurement and releasing a batch may be separate decisions."
        },
        "scenario": {
          "zh": "给十件零件填上模拟测量值，让两件超出图纸范围。标出批次、偏差和待确认事项，留下处置意见栏给有权限的人。",
          "en": "Record ten sample measurements, including two outside the drawing limits. Mark the batch and deviations. Leave the decision on the batch to the authorised person."
        },
        "deliverable": {
          "zh": "一张检验记录，分开写测量结果和待决定的处置。",
          "en": "An inspection sheet separating measurements from decisions still pending."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "五金品质组长"
      },
      {
        "task": {
          "zh": "自己查出差额，交给谁复核？",
          "en": "Who reviews a discrepancy you find?"
        },
        "expertTake": {
          "zh": "广告要求独立学习和工作，核算、审核和归档却都写着“协助”。哪些步骤需要交回复核？",
          "en": "The ad asks interns to learn and work independently, yet lists accounting, review and filing as tasks they assist with. When does someone else check their work?"
        },
        "scenario": {
          "zh": "准备五张模拟票据，故意放入一个重复编号。对完账，把疑点标在原行旁边，写给复核人看。",
          "en": "Give two of five sample receipts the same number. Reconcile the entries and leave a note beside the affected row for the reviewer."
        },
        "deliverable": {
          "zh": "一张标出重复编号的核对表，附给复核人的留言。",
          "en": "A reconciliation sheet with the duplicate marked and a note for the reviewer."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "财务实习生"
      },
      {
        "task": {
          "zh": "案件分到手后，哪些事自己办？",
          "en": "What can you decide once a case is assigned?"
        },
        "expertTake": {
          "zh": "客户资料由公司分配。接下来要联系谁、还缺什么材料，可以自己梳理。是否接受和解条件，广告没有写。",
          "en": "The firm assigns the accounts. The case manager can identify missing documents and contacts. The ad leaves settlement authority open."
        },
        "scenario": {
          "zh": "用一份虚构案卷排出三次联络的时间线，圈出相互矛盾的两处记录，列明下一次沟通前需要谁确认什么。",
          "en": "Build a timeline of three contacts from a fictional file. Flag two conflicting entries and identify who could resolve each before the next call."
        },
        "deliverable": {
          "zh": "一页案件时间线，列出证据冲突和待补材料。",
          "en": "A case timeline with conflicting evidence and missing documents marked."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "法务经理"
      }
    ],
    "short": {
      "zh": "零件可以自己检。检出不合格，谁能决定这批货怎么处理？",
      "en": "You can inspect the parts yourself. Who decides what happens to a batch that fails?"
    }
  },
  "协作": {
    "group": "协作与服务",
    "examples": [
      {
        "task": {
          "zh": "看完新工艺说明，现场能照着做吗？",
          "en": "Can operators follow the revised instructions?"
        },
        "expertTake": {
          "zh": "工程师改了工艺文件，操作员最先知道哪一步照着做有困难。培训时收回来的问题，能帮工程师把说明补全。",
          "en": "An operator trying a revised process can spot gaps the engineer missed. Questions raised in training can guide the next revision."
        },
        "scenario": {
          "zh": "把一道熟悉的工序写成五步，请没做过的人只读说明，标出需要猜的地方。按他的疑问改第二版。",
          "en": "Write five steps for a familiar process. Ask a new reader to mark anything that requires guesswork, then revise those passages."
        },
        "deliverable": {
          "zh": "两版工序说明，保留试读者的问题。",
          "en": "Two versions of the instructions with the reader’s questions."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "工艺工程师"
      },
      {
        "task": {
          "zh": "答应客户前，先找谁核实？",
          "en": "Check the promise with the delivery team"
        },
        "expertTake": {
          "zh": "销售人员知道客户想拿到什么，实施团队知道现场还缺什么。两边对“交付完成”的意思可能不同。",
          "en": "Sales knows what the customer expects. The installation team knows what the site still needs. They may disagree about when delivery is complete."
        },
        "scenario": {
          "zh": "客户说下周要用设备，报价单上只有预计到货日。把送达、安装、试运行拆开，分别写出该向谁确认。",
          "en": "A customer needs the machine next week. The quote gives only the expected arrival date. Identify who can confirm delivery, installation and the first test run."
        },
        "deliverable": {
          "zh": "一份交付时间表，注明各日期由谁确认。",
          "en": "A delivery schedule naming who can confirm each date."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "机器人销售经理"
      },
      {
        "task": {
          "zh": "跟用人团队确认该找哪种人",
          "en": "Agree on whom to approach"
        },
        "expertTake": {
          "zh": "同一个岗位名下可能有几种工作。用人团队说清第一项任务，招聘人员才知道往哪些团队去找人。",
          "en": "The same title can cover different work. Knowing the first assignment helps the recruiter decide which teams to search."
        },
        "scenario": {
          "zh": "找三份模拟简历，分别选出最像和最不像岗位要求的一份。写出判断依据，再列一条需要用人经理决定的分歧。",
          "en": "Compare three fictional CVs. Identify the strongest and weakest matches, explain why and flag one criterion for the hiring manager to settle."
        },
        "deliverable": {
          "zh": "三份简历的比较笔记，附一项有分歧的筛选条件。",
          "en": "A comparison of three CVs and one disputed criterion."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "招聘专家"
      }
    ],
    "short": {
      "zh": "销售和客户谈过的交期，实施团队来得及吗？谁在承诺前核实？",
      "en": "Can the delivery team meet the date sales discussed with the customer? Who checks before a commitment is made?"
    }
  },
  "抗压": {
    "group": "品质与工作方式",
    "examples": [
      {
        "task": {
          "zh": "观众在等答复，下一件样品还没到",
          "en": "Answer a viewer while the next sample is missing"
        },
        "expertTake": {
          "zh": "直播没有暂停键。观众要听答复，主播也在等样品。压力有多大，跟现场有没有人能分头处理有关。",
          "en": "Viewers want an answer while the host waits for a sample. The workload depends partly on who else is available to help."
        },
        "scenario": {
          "zh": "模拟三十秒直播。有人问尺寸，下一件样品又找不到。写一句给观众的答复和一句给主播的提示，别猜商品信息。",
          "en": "Rehearse 30 seconds on air. A viewer asks about sizing and the next sample is missing. Draft a reply and a cue for the host without guessing the size."
        },
        "deliverable": {
          "zh": "一段模拟直播录音，附给主播的简短提示。",
          "en": "A short rehearsal recording and a cue for the host."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "直播助播"
      },
      {
        "task": {
          "zh": "急着补人，面试官临时改期",
          "en": "Reschedule an interview for an urgent vacancy"
        },
        "expertTake": {
          "zh": "面试改期后，谁能重新安排面试，谁能把到岗日期往后推？这两个决定可能要找不同的人。",
          "en": "Who can reschedule the interview and who can move the target start date? These decisions may rest with different people."
        },
        "scenario": {
          "zh": "还有两周要补人，最后一轮面试推迟了三天。重排余下的步骤，标出哪一天再晚就会影响入职。",
          "en": "There are two weeks to fill a vacancy. The final interview slips by three days. Redraw the timeline and mark the first delay that would affect the start date."
        },
        "deliverable": {
          "zh": "两版面试日程，圈出可能推迟入职的那一步。",
          "en": "Two interview schedules with the likely delay marked."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "技术招聘负责人"
      },
      {
        "task": {
          "zh": "投标前加班，哪部分工作在等人答复？",
          "en": "What is still waiting for an answer before the bid?"
        },
        "expertTake": {
          "zh": "这里明确写了投标加班。评审还有几项没定、研发能否及时答复，都会影响你怎么安排那几天。",
          "en": "The ad specifies overtime during bids. Outstanding review decisions and replies from developers can shape those days."
        },
        "scenario": {
          "zh": "离交标还有两天，三项需求中有一项研发还没确认。标出可以先写的材料、必须等的答复和最迟确认时间。",
          "en": "Two days before submission, developers have confirmed two of three requirements. List what you can draft now, which reply you need before you can proceed and when you need it by."
        },
        "deliverable": {
          "zh": "一份倒排日程，标出还缺的答复和负责人。",
          "en": "A countdown to submission with pending replies and their owners."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "人力数字化需求分析师"
      }
    ],
    "short": {
      "zh": "直播要兼顾观众和主播，招聘要赶补员期限，需求分析师的广告明写了投标加班。",
      "en": "Livestream assistants juggle viewers’ questions and the host’s needs. Recruiters face urgent vacancies. The HR systems analyst ad explicitly mentions overtime on bids."
    }
  },
  "责任心": {
    "group": "品质与工作方式",
    "examples": [
      {
        "task": {
          "zh": "交班前还有哪件货没对上？",
          "en": "Which item is still unaccounted for?"
        },
        "expertTake": {
          "zh": "盘点没对上，下一班要知道已经查过哪些地方。只留下一个差额，接手的人还得重新数。",
          "en": "The next shift needs to know what has already been checked. A discrepancy with no explanation can mean counting everything again."
        },
        "scenario": {
          "zh": "系统显示某款外套有五件，货架上只见四件。写张交接条，分开记下你数到的、查过的和还得问的。",
          "en": "The system lists five coats. You count four on display. Write a handover note separating the count, the checks already made and the open questions."
        },
        "deliverable": {
          "zh": "一张交接条，写清少了哪一件、哪些地方已查过。",
          "en": "A shift note naming the missing item and the checks made."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "服装门店兼职"
      },
      {
        "task": {
          "zh": "上线前核对两处活动时间",
          "en": "Compare the event dates before publication"
        },
        "expertTake": {
          "zh": "活动文案和页面设置可能分两次改。只读文案，容易漏掉按钮实际开放的时间。",
          "en": "The copy and page settings may be revised separately. Reading the announcement alone can miss when the button actually becomes available."
        },
        "scenario": {
          "zh": "文案写周五晚上八点开始，测试页七点就能报名。截两张图，注明复现时间和需要谁确认。",
          "en": "The announcement says 8 pm on Friday. A test page accepts entries at 7. Capture both screens and note the time and the person who can confirm the intended start."
        },
        "deliverable": {
          "zh": "两张带时间的截图，附一条给审核人的说明。",
          "en": "Two timestamped screenshots and a note for the reviewer."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "频道运营实习生"
      },
      {
        "task": {
          "zh": "经销商收到政策后做了什么？",
          "en": "What changed after distributors received the policy?"
        },
        "expertTake": {
          "zh": "发出通知可以查发送记录。要知道政策有没有执行，还要看经销商怎么处理到手的订单。",
          "en": "A sent-message log shows that the notice went out. To check whether the distributor applied the policy, look at how they processed an order."
        },
        "scenario": {
          "zh": "同一条折扣政策，两家经销商算出不同的价格。把两种算法并排写下来，指出从哪个条件开始算岔了。",
          "en": "Two distributors calculate different prices under one discount rule. Put their calculations side by side and identify the first point of disagreement."
        },
        "deliverable": {
          "zh": "两笔折扣试算，标出第一处算法差异。",
          "en": "Two discount calculations with the first difference marked."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "区域渠道经理",
        "question": {
          "zh": "区域策略中哪些事项可以自行调整，哪些需要确认？",
          "en": "Which parts of the regional strategy can this role adjust, and which require confirmation?"
        }
      }
    ],
    "short": {
      "zh": "货架少一件衣服，活动页写错一个日期。谁来查，又查到哪一步？",
      "en": "A garment is missing. An event page shows the wrong date. Who follows up, and how far?"
    }
  },
  "适应": {
    "group": "品质与工作方式",
    "examples": [
      {
        "task": {
          "zh": "到现场后，测量和验收怎么排？",
          "en": "Plan the order of site checks"
        },
        "expertTake": {
          "zh": "广告把测量、材料验收和工序交接放在工地环境里。想知道一天怎么过，可以从最早到场和最晚交接的时间问起。",
          "en": "The ad places surveying, material checks and handovers on site. Arrival and handover times give a clearer sense of the working day."
        },
        "scenario": {
          "zh": "在纸上排一张半天的工作表。材料晚到一小时，圈出哪些检查必须等、哪些事项要通知下一班。",
          "en": "Sketch half a day on site. A delivery is an hour late. Mark the checks that must wait and what the next shift needs to know."
        },
        "deliverable": {
          "zh": "一张标出延误影响的半天作业安排。",
          "en": "A half-day plan showing which checks the delay affects."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "工程施工员"
      },
      {
        "task": {
          "zh": "两个部门同时催，先办哪一件？",
          "en": "Prioritise competing requests from two teams"
        },
        "expertTake": {
          "zh": "临时需求一多，原有安排就要让出时间。谁有权决定哪件事往后挪，会影响你每天怎么排工作。",
          "en": "A new request displaces work already scheduled. It matters who can decide which commitment to postpone."
        },
        "scenario": {
          "zh": "上午要交人员计划，另一个团队临时约你参加面试。给两个负责人各写一条消息，把改期会耽误的事情说具体。",
          "en": "A staffing plan is due this morning when another team requests an interview. Draft a message to each lead explaining what would be delayed."
        },
        "deliverable": {
          "zh": "两条改期消息，注明各自影响的工作。",
          "en": "Two rescheduling messages showing the consequences of each choice."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "人力业务伙伴"
      },
      {
        "task": {
          "zh": "跑几个城市，怎么留出回款跟进时间？",
          "en": "Fit payment follow-ups around travel"
        },
        "expertTake": {
          "zh": "广告点明频繁出差。一次外出要跑哪些城市，回来后有没有时间处理回款，比单问出不出差更有用。",
          "en": "The ad specifies frequent travel. Ask how many cities a trip covers and when payment follow-ups fit into the week."
        },
        "scenario": {
          "zh": "用两个城市、三次拜访和一笔到期款排一周行程。临时取消一次见面，再标出哪些事仍能按期完成。",
          "en": "Plan a week with two cities, three visits and one payment due. Cancel a meeting and identify which commitments you can still keep."
        },
        "deliverable": {
          "zh": "一份有备选时间的行程，标出回款跟进安排。",
          "en": "An itinerary with alternative dates and a payment follow-up."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "医疗器械销售代表"
      }
    ],
    "short": {
      "zh": "工地环境、每天变动的优先顺序、频繁出差，哪一项会改变你的日常安排？",
      "en": "A construction site, shifting priorities or frequent travel can each change the working day in a different way."
    }
  },
  "目标": {
    "group": "管理用语",
    "examples": [
      {
        "task": {
          "zh": "做完护理，还要卖出多少产品？",
          "en": "How do product sales count alongside care?"
        },
        "expertTake": {
          "zh": "这份广告明确要求推荐产品、完成销售目标。服务做得好能否抵消销量不足，现有文字回答不了。",
          "en": "The ad sets a sales target alongside client care. It leaves open how good service is weighed against a shortfall in sales."
        },
        "scenario": {
          "zh": "排一周模拟班表，分别记录服务人次和产品销售。挑出服务最多、销量却最低的一天，写下想问店长的一个问题。",
          "en": "Build a sample week with separate counts for appointments and products sold. Pick the busiest day with the fewest sales and draft a question for the manager."
        },
        "deliverable": {
          "zh": "一张分列服务人次和产品销量的周表。",
          "en": "A week of appointments alongside product sales."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "足疗技师"
      },
      {
        "task": {
          "zh": "新店和老店用同一把尺子吗？",
          "en": "How are new and established stores compared?"
        },
        "expertTake": {
          "zh": "有的门店已经在卖货，有的还在筹备。建店、培训花掉的时间怎么算，会影响你怎么安排跑店。",
          "en": "Some stores are trading while others are preparing to open. How the company credits training and setup affects how you spend time across sites."
        },
        "scenario": {
          "zh": "给一家新店和两家老店排三天走访。写清每家店这周要解决的事，以及下周回来能看哪一项变化。",
          "en": "Plan three days of visits to one new store and two established ones. For each, write down a problem and one change you could check next week."
        },
        "deliverable": {
          "zh": "三家店的走访计划，写明下次各要查什么。",
          "en": "A visit plan with one follow-up check for each of three stores."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "体验店运营代表"
      },
      {
        "task": {
          "zh": "见到厂商和办成一笔业务，各算什么？",
          "en": "Which stage of a financing deal counts?"
        },
        "expertTake": {
          "zh": "从联系厂商到客户办完融资，中间有好几步。广告写了目标导向，没把哪一步算作个人业绩讲清楚。",
          "en": "Finding a manufacturer and completing a customer’s financing are separate milestones. The ad leaves individual credit for those stages unclear."
        },
        "scenario": {
          "zh": "把五条模拟线索分别放到初次联系、材料准备和办理中三个阶段。列出每条线索下一步在等谁。",
          "en": "Sort five sample leads into first contact, document preparation and processing. Identify whose response each case needs next."
        },
        "deliverable": {
          "zh": "一张业务进度表，区分已做完的事和等人答复的事。",
          "en": "A list of financing cases with completed steps and pending replies."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "融资渠道经理",
        "question": {
          "zh": "融资办理中哪些进度由我负责，审批和风险判断由谁负责？",
          "en": "Which financing steps would I own, and who handles approval and risk assessment?"
        }
      }
    ],
    "short": {
      "zh": "有的广告写明要卖产品，有的只写“目标导向”。到底哪一步算业绩？",
      "en": "One ad specifies product sales. Another asks for a results focus. What will the employer actually count?"
    }
  },
  "服务": {
    "group": "协作与服务",
    "examples": [
      {
        "task": {
          "zh": "车间看图有疑问，怎么说明？",
          "en": "Answer a question from the shop floor"
        },
        "expertTake": {
          "zh": "图纸上的一个标注，可能决定车间接下来怎样理解装配要求。问清对方看的版本，才好解释具体位置。",
          "en": "A single annotation can change how someone reads an assembly instruction. First establish which drawing revision the workshop has."
        },
        "scenario": {
          "zh": "拿同一张示意图做两个版本，在一处改动旁加标记。给现场同事写三句话，说明要看哪张图、哪一处，还需要确认什么。",
          "en": "Mark a change between two versions of a diagram. Write three sentences telling a colleague which revision to use, where to look and what still needs confirmation."
        },
        "deliverable": {
          "zh": "两张带版本号的示意图，附给车间的说明。",
          "en": "Two numbered diagrams and a note for the workshop."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "结构工程师"
      },
      {
        "task": {
          "zh": "带新店员练一次接待",
          "en": "Coach a new employee through a visit"
        },
        "expertTake": {
          "zh": "副店长还得把自己的接待经验讲给别人听。观察新人怎样开口、什么时候追问，比说态度要好更容易练习。",
          "en": "A deputy manager has to teach the work. An opening question and the timing of a follow-up are skills a trainee can practise."
        },
        "scenario": {
          "zh": "来宾说“我先随便看看”。试两种回应，请同伴扮演顾客，说说哪一种给他留了自己体验产品的空间。",
          "en": "A visitor says, ‘I’m just looking.’ Try two replies. Ask a colleague playing the customer which one left room to explore."
        },
        "deliverable": {
          "zh": "两段接待对话，附同伴扮演顾客后的反馈。",
          "en": "Two short dialogues with feedback from the person playing the customer."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "体验店副店长"
      },
      {
        "task": {
          "zh": "排障结束，客户能正常用了吗？",
          "en": "Check what the customer can do after a fix"
        },
        "expertTake": {
          "zh": "故障记录和满意度回答的是两个问题。功能可能恢复了，客户却还在为多次转接耽误的时间不满。",
          "en": "A fault report and a satisfaction rating capture different things. A feature can work again while a customer remains unhappy about repeated transfers."
        },
        "scenario": {
          "zh": "写一条模拟记录，故障修好了，客户只给两分。分两行交代修复结果和低分原因，指出后续各要找谁。",
          "en": "Write up a resolved fault with a two-star rating. Record the technical outcome and the reason for the rating separately. Name the next contact for each."
        },
        "deliverable": {
          "zh": "一条处理记录，分开写故障结果和客户评价。",
          "en": "A support note with separate entries for the fix and the customer’s rating."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "售后技术支持"
      }
    ],
    "short": {
      "zh": "结构工程师服务的是制造现场，副店长要教店员接待顾客。谁最先用到你的工作？",
      "en": "An engineer supports the factory floor. A deputy manager coaches shop staff. Who uses your work first?"
    }
  },
  "逻辑": {
    "group": "技能与工具",
    "examples": [
      {
        "task": {
          "zh": "两笔出口订单，哪一笔还缺退税凭据？",
          "en": "Which export order is missing evidence for a tax rebate?"
        },
        "expertTake": {
          "zh": "同一条退税规则，要在每张单据里找证据。缺了凭据，能说的是哪一项还没查清。",
          "en": "Try to match each condition for a tax rebate to a record. If a document is missing, say which condition you still need to check."
        },
        "scenario": {
          "zh": "练习时约定一条规则：订单号一致、金额相符，两项都要有记录。做两笔模拟出口订单，一笔少一张单据，逐项写出判断依据。",
          "en": "Use a made-up rule that requires a matching order number and amount. Prepare two sample export orders and leave one document out. Show the evidence for each check."
        },
        "deliverable": {
          "zh": "一张退税条件核对表，注明依据和缺件。",
          "en": "A rebate checklist showing the evidence and any missing documents."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "外贸会计"
      },
      {
        "task": {
          "zh": "表单在什么情况下提交失败？",
          "en": "Find the input that breaks a form"
        },
        "expertTake": {
          "zh": "同一项功能遇到空值、重复输入或正常输入，结果可能不同。代码里的分支需要能解释这些差别。",
          "en": "A missing value, a duplicate and a valid entry may each produce a different outcome. Trace each one through the program."
        },
        "scenario": {
          "zh": "做一个只有邮箱地址的报名表。给它空白地址、重复地址和新地址，先写下预期结果，再逐项试。",
          "en": "Build a one-field sign-up form. Predict what will happen with a blank, a duplicate and a new email address, then try all three."
        },
        "deliverable": {
          "zh": "三条测试用例，逐条写出预期和实际结果。",
          "en": "Three test cases with expected and observed results."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "软件开发工程师",
        "question": {
          "zh": "开发前需要提交哪些流程或接口说明，由谁评审？",
          "en": "Which flow or interface descriptions are needed before development, and who reviews them?"
        }
      },
      {
        "task": {
          "zh": "客户没少，收入怎么降了？",
          "en": "Explain a drop in revenue with a steady customer count"
        },
        "expertTake": {
          "zh": "客户数不变，人均购买次数和每次购买金额仍可能变化。先把两种解释拆开，再看哪一种有记录支持。",
          "en": "With a stable customer count, purchase frequency and spend per order can still move. Check which change the records support."
        },
        "scenario": {
          "zh": "给同样十位客户做两个月的模拟订单。先让下单次数减少，再试着只改每单金额，比较两次收入变化。",
          "en": "Create two months of orders for the same ten customers. Reduce order frequency in one version and vary only order value in a second. Compare the revenue effects."
        },
        "deliverable": {
          "zh": "两组模拟订单，标出收入变化分别来自哪里。",
          "en": "Two sets of orders showing different sources of revenue change."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "运营分析专员",
        "question": {
          "zh": "解释营收变化前，需要核对哪些统计定义和计算方法？",
          "en": "Which statistical definitions and calculation methods need checking before explaining a revenue change?"
        }
      }
    ],
    "short": {
      "zh": "一笔账怎么算，一段程序怎么走，营收为什么变。哪一步最容易被人追问？",
      "en": "Which step would someone challenge in a calculation, a piece of code or an explanation for falling revenue?"
    }
  },
  "学习": {
    "group": "品质与工作方式",
    "examples": [
      {
        "task": {
          "zh": "跟着学工序，哪一步开始自己做？",
          "en": "Which step will you first handle on your own after training?"
        },
        "expertTake": {
          "zh": "学习技术和辅助生产写在同一份职责里。看看带教安排里有没有时间让你试做、提问、再做一遍。",
          "en": "The role combines training with production support. Find out when a supervisor can demonstrate a task, watch you try it and answer questions."
        },
        "scenario": {
          "zh": "选一道熟悉的装配步骤，画出操作顺序。圈出第一次接触时最容易弄错的地方，列一条要请带教人示范的问题。",
          "en": "Sketch the sequence of a familiar assembly task. Mark the step a newcomer might misread and write one request for a demonstration."
        },
        "deliverable": {
          "zh": "一张带疑问标记的工序图。",
          "en": "A process sketch with questions marked at the relevant steps."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "生产实习生"
      },
      {
        "task": {
          "zh": "新方法让两版设计差在哪里？",
          "en": "Show what a new design method changed"
        },
        "expertTake": {
          "zh": "广告要求持续改进工作方法。拿同一品牌的两版作品比较，别人就能看出你改了哪个决定。",
          "en": "The employer asks for improvements in working methods. Two versions of a design for the same brand can show which decision changed."
        },
        "scenario": {
          "zh": "挑一张海报和一张手机封面，用同一套字体层级重做。把前后两版并排放，指出读者先看到的信息变了没有。",
          "en": "Redesign a poster and a mobile cover with the same type hierarchy. Put the versions side by side and check which information gets read first."
        },
        "deliverable": {
          "zh": "同一组素材修改前后的样稿，附一段设计说明。",
          "en": "Before-and-after layouts with a short design rationale."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "品牌设计经理"
      },
      {
        "task": {
          "zh": "学懂业务，再给候选人讲清第一项任务",
          "en": "Explain the first assignment to a candidate"
        },
        "expertTake": {
          "zh": "招聘专员要学的是所招团队具体做什么。广告另写了英语口语测试，可以问测试会不会用到实际岗位介绍。",
          "en": "The recruiter needs to understand the hiring team’s work. The ad also mentions a spoken English test. Check whether it includes a role briefing."
        },
        "scenario": {
          "zh": "选一份陌生行业的广告，先列出三个看不懂的词。查清后，用一分钟英语向候选人介绍入职第一周可能接到的任务。",
          "en": "Take a vacancy in an unfamiliar industry. Look up three terms, then give a one-minute briefing in English on a possible first assignment."
        },
        "deliverable": {
          "zh": "一段英文岗位介绍和三条术语笔记。",
          "en": "A short role briefing in English and notes on three terms."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "海外招聘专员"
      }
    ],
    "short": {
      "zh": "实习生学一道工序，设计经理试一种新方法。学完以后，谁能看出变化？",
      "en": "An intern learns a process. A design manager tries a new technique. Who can tell what changed?"
    }
  },
  "统筹": {
    "group": "协作与服务",
    "examples": [
      {
        "task": {
          "zh": "首样定了色，后面哪一步开始偏？",
          "en": "Track a colour change back to a stage in production"
        },
        "expertTake": {
          "zh": "首样定下参照色，后面每道工序都可能出现变化。按先后留下对照，才看得到偏差从哪一步开始。",
          "en": "The approved sample gives a reference colour. A comparison at successive stages can reveal when a shade first began to drift."
        },
        "scenario": {
          "zh": "拿一张标准色卡和三张模拟色样，按工序排开。标出第一处明显差异，列出判断原因前还要回查的记录。",
          "en": "Arrange three sample swatches beside a reference in process order. Mark the first visible difference and list the records needed to investigate it."
        },
        "deliverable": {
          "zh": "一页按工序排列的色样对照。",
          "en": "A sequence of swatches labelled by stage."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "染色工程师"
      },
      {
        "task": {
          "zh": "交付和对外活动撞期，哪件事能挪？",
          "en": "Resolve a clash between delivery and a public event"
        },
        "expertTake": {
          "zh": "项目交付和政企活动共用一个人的时间。要改其中一项，先看外部单位和内部团队各要多久才能重新安排。",
          "en": "Delivery work and external events compete for the manager’s time. Moving either may involve different lead times for partners and internal teams."
        },
        "scenario": {
          "zh": "把一次验收和一场对外活动排在同一天。列出两种改期办法，各写清要等谁回复、会耽误哪件事。",
          "en": "Schedule a handover and an external event for the same day. Draft two alternatives and list the replies and delays each would involve."
        },
        "deliverable": {
          "zh": "两种改期方案，列出受影响的人和事。",
          "en": "Two revised schedules showing who and what each change affects."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "区域项目经理"
      },
      {
        "task": {
          "zh": "两个项目都缺原画师，先给谁排？",
          "en": "Allocate a concept artist between competing projects"
        },
        "expertTake": {
          "zh": "这里要建立分配人手的先后规则。同一名画师被两个项目看中时，负责人得能说明先排谁的理由。",
          "en": "The job includes setting priorities for staffing. When two projects request the same artist, the manager needs a reason for the order chosen."
        },
        "scenario": {
          "zh": "甲项目下周交第一版，乙项目三天后要改稿。用一名内部画师和一家外包团队排一周，注明哪件事推迟会影响别人。",
          "en": "One project needs a first draft next week and another needs revisions in three days. Schedule one artist and one external studio. Mark the work others depend on."
        },
        "deliverable": {
          "zh": "一份美术排期，写清先做哪一件和理由。",
          "en": "An art schedule with a reason for the first booking."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "游戏美术资源经理"
      }
    ],
    "short": {
      "zh": "染色工程师盯的是同一批布的颜色，美术经理要排的是几个项目的人手。",
      "en": "A dyeing engineer tracks colour through production. An art manager allocates people across projects."
    }
  },
  "主动": {
    "group": "品质与工作方式",
    "examples": [
      {
        "task": {
          "zh": "去哪里听到客户没主动说的意见？",
          "en": "Seek out feedback from customers and partners"
        },
        "expertTake": {
          "zh": "广告写了收集意见，没说收到意见后由谁改产品。了解反馈交到谁手里，才看得出这件事做到哪里算完。",
          "en": "The ad asks for feedback. Find out who receives it and who can change the product in response."
        },
        "scenario": {
          "zh": "用同一条客户意见，分别写一条给渠道同事的核实问题和一条给产品团队的说明。把客户说过的话跟自己的猜想分开。",
          "en": "Turn a customer comment into a question for a partner and a note for the product team. Keep the customer’s words separate from your interpretation."
        },
        "deliverable": {
          "zh": "一条原始意见和两段写给不同同事的消息。",
          "en": "One customer comment and two messages for different teams."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "金融渠道经理"
      },
      {
        "task": {
          "zh": "试驾结束，下一通电话问什么？",
          "en": "Plan the call after a test drive"
        },
        "expertTake": {
          "zh": "广告提到了解客户需求、维护客户关系。谁提供名单，卖车后要跟多久，提成算给谁，还得另问。",
          "en": "The ad mentions identifying customers’ needs and staying in touch. It leaves open who supplies leads, how long follow-up lasts after a sale and who earns the commission."
        },
        "scenario": {
          "zh": "一位顾客关心车位够不够宽，另一位在意每月开支。给两人各写一条回访消息，说明准备替他核实什么。",
          "en": "One buyer worries about parking space, another about monthly costs. Draft a follow-up for each, naming the detail you will verify."
        },
        "deliverable": {
          "zh": "两条试驾后的回访消息。",
          "en": "Two follow-up messages after a test drive."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "汽车销售"
      },
      {
        "task": {
          "zh": "订单可能晚发，什么时候报？",
          "en": "Flag a shipment that may run late"
        },
        "expertTake": {
          "zh": "一笔订单从接单到回款，可能在好几个地方停下来。客户问之前看出哪一步晚了，处理的人就多一点时间。",
          "en": "An order can stall between booking and payment. Flagging a missed step early gives the person handling it time to respond."
        },
        "scenario": {
          "zh": "订单周五要发，周四下午还缺一项确认。写三行说明当前进度、可能受影响的时间和你需要谁答复。",
          "en": "An order due to ship on Friday still lacks confirmation on Thursday. Write three lines covering its status, the date at risk and whose answer you need."
        },
        "deliverable": {
          "zh": "一条能让收件人直接答复的订单提醒。",
          "en": "An order alert with a specific request for a reply."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "客户跟单专员"
      }
    ],
    "short": {
      "zh": "销售要先联系客户。跟单员可能已经有订单，要抢在发货出问题前开口。",
      "en": "A salesperson starts a conversation. An order coordinator may need to raise a delay before the customer calls."
    }
  },
  "英语": {
    "group": "技能与工具",
    "examples": [
      {
        "task": {
          "zh": "读懂审核意见，回信说明补哪些材料",
          "en": "Respond to a request for registration documents"
        },
        "expertTake": {
          "zh": "审核机构关心每一条要求能在哪份文件里找到。英文回复写清材料名称和位置，对方才能接着审。",
          "en": "A reviewer needs to match each requirement to a document. A precise title and page reference can save a further exchange."
        },
        "scenario": {
          "zh": "用一份公开的英文材料清单，挑三项写成模拟回信。两项注明附件和页码，另一项说明还差什么。",
          "en": "Choose three items from a public checklist. Draft a reply with file names and page references for two and identify what is missing for the third."
        },
        "deliverable": {
          "zh": "一封模拟英文回信，附材料索引。",
          "en": "A sample reply in English with an index of supporting documents."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "医疗器械海外注册"
      },
      {
        "task": {
          "zh": "用英文写出故障重现步骤",
          "en": "Write steps to reproduce a fault in English"
        },
        "expertTake": {
          "zh": "广告把英语读写和技术文档放在一起。看一位没参加测试的同事能否照说明重现问题，就能检验有没有写清楚。",
          "en": "The role calls for written English alongside technical documentation. A colleague who missed the test should be able to reproduce a problem from the notes."
        },
        "scenario": {
          "zh": "挑一个无敏感信息的软件小故障，用英文写环境、三步操作和实际结果。请同伴试一次，记下他停下来问你的地方。",
          "en": "Document a harmless software glitch in English. Give the environment, three steps and the observed result. Note where a reader needs help."
        },
        "deliverable": {
          "zh": "一份英文复现说明和同伴试用后的修改记录。",
          "en": "Reproduction steps in English with edits from a trial run."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "自动驾驶系统工程师"
      },
      {
        "task": {
          "zh": "谈完价格，写清运费由谁付",
          "en": "Confirm who pays freight after negotiations"
        },
        "expertTake": {
          "zh": "谈价时一句“含运费”，到了对账时还要知道含到哪一站。采购的英语既用来谈条件，也用来留下核对依据。",
          "en": "A price may include freight only as far as a particular destination. The buyer needs a written record clear enough to check against the invoice."
        },
        "scenario": {
          "zh": "拿两份虚构英文报价，一份含运费，一份另计。回一封短邮件，把还要确认的费用和到货日逐项写清。",
          "en": "Compare two fictional quotes, one including freight and one excluding it. Write a short email confirming outstanding charges and the delivery date."
        },
        "deliverable": {
          "zh": "两份报价对照和一封英文询价邮件。",
          "en": "A quote comparison and a pricing enquiry in English."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "海外采购工程师"
      }
    ],
    "short": {
      "zh": "读懂一条法规，写一份故障说明，跟供应商谈交期。你最常做哪一件？",
      "en": "Will you spend most of your time reading regulations, documenting faults or negotiating delivery dates?"
    }
  },
  "严谨": {
    "group": "品质与工作方式",
    "examples": [
      {
        "task": {
          "zh": "下一次试样，能找到上次改的地方吗？",
          "en": "Trace a change between sample runs"
        },
        "expertTake": {
          "zh": "样品编号能把配方、试做条件和结果连起来。只留最后一版，试样失败时就很难判断哪次改动有影响。",
          "en": "Sample IDs connect formulations, conditions and results. Keeping earlier versions helps a colleague investigate why a trial failed."
        },
        "scenario": {
          "zh": "给三次模拟试样编号。第二次只改一项条件，第三次改回去。请同伴从记录找出哪一项变过、对应哪次结果。",
          "en": "Label three mock trials. Change one condition for the second and restore it for the third. Ask a reader to match the change to the results."
        },
        "deliverable": {
          "zh": "三次试样记录，标出唯一改过的条件。",
          "en": "Three trial records with the changed condition marked."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "涂料工艺工程师"
      },
      {
        "task": {
          "zh": "合同改了，采购单里还是旧日期吗？",
          "en": "Check a revised contract against the purchase order"
        },
        "expertTake": {
          "zh": "合同、订单和系统里可能各有一份交货日。有人改了一处，另两处就值得再核一次。",
          "en": "The contract, purchase order and buying system can each hold a delivery date. A change to one calls for a check of the others."
        },
        "scenario": {
          "zh": "做一份模拟合同和一张采购单。供应商改了交期，又发来新版报价。用颜色标出要复核的字段，保留最初那版。",
          "en": "Make a sample contract and order. The supplier changes the date and revises the quote. Keep the first versions and mark the fields that need review."
        },
        "deliverable": {
          "zh": "一份带版本号的合同和采购单对照。",
          "en": "A comparison of the contract and order with revision numbers."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "采购主管"
      },
      {
        "task": {
          "zh": "沿着报表数字找回原始凭据",
          "en": "Trace a reported figure to its supporting records"
        },
        "expertTake": {
          "zh": "审计同事拿到的是合并后的数字。他要能顺着调整记录，找到每一次增减的原因。",
          "en": "An auditor sees the consolidated figure. The adjustment records should explain each change that produced it."
        },
        "scenario": {
          "zh": "做两张模拟成本表，合并时加入一笔调整。从最后的总额往回查，在每一步旁边写下依据和原表行号。",
          "en": "Combine two sample cost sheets with one adjustment. Work back from the total and give the source row and reason for each step."
        },
        "deliverable": {
          "zh": "一张从合计数追到明细行的核对底稿。",
          "en": "A working paper linking the total to individual entries."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "总账会计"
      }
    ],
    "short": {
      "zh": "样品改过配方，合同改过交期，报表调过数字。下一位复核的人能查回去吗？",
      "en": "Can a reviewer trace a changed formula, a revised delivery date or an adjusted figure back to its source?"
    }
  },
  "闭环": {
    "group": "管理用语",
    "examples": [
      {
        "task": {
          "zh": "记下故障后，下一班还遇到了吗？",
          "en": "Check whether the next shift saw the same fault"
        },
        "expertTake": {
          "zh": "记录异常只是第一步。后面谁跟进、拿什么判断改动有没有用，决定班组长要追到什么时候。",
          "en": "Recording an incident starts the work. The person assigned to follow it up needs to know what evidence will count as a resolution."
        },
        "scenario": {
          "zh": "选一项模拟故障，写下第一次发现的时间和现象。下一班没再报错，列出还要查哪些记录才知道机器确实运行过。",
          "en": "Describe a fault and when it appeared. The next shift reports no recurrence. Identify the records that would tell you whether the machine ran."
        },
        "deliverable": {
          "zh": "一条异常记录，附下一班需要核实的事项。",
          "en": "An incident record with checks for the next shift."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "生产班组长"
      },
      {
        "task": {
          "zh": "把一次人工接管讲给模型团队听",
          "en": "Explain a human takeover to the model team"
        },
        "expertTake": {
          "zh": "接管率反映人工介入有多频繁。想找出原因，还得看接管前系统做了什么，接手的人改了哪一步。",
          "en": "The intervention rate shows how often people step in. To investigate a case, compare the system’s last action with what the operator changed."
        },
        "scenario": {
          "zh": "写三条模拟任务记录，其中一条由人接手。标出接手前最后一个动作，再写出改版后要重试的那一步。",
          "en": "Draft three task logs with one human intervention. Mark the last automated action and specify what to retest in the next version."
        },
        "deliverable": {
          "zh": "一份接管前后步骤对照和一条复测用例。",
          "en": "A before-and-after record of the intervention and a test case."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "AI 交付技术运营"
      },
      {
        "task": {
          "zh": "压缩后，还留下了哪些有用的画面？",
          "en": "Check what survives video compression"
        },
        "expertTake": {
          "zh": "这里讲的是自动驾驶数据怎样回到后续处理环节。压缩规格要考虑画面能否用，也要顾及功耗、性能和芯片面积。",
          "en": "The role concerns video in an autonomous driving data pipeline. Useful detail must survive compression within power, performance and silicon area limits."
        },
        "scenario": {
          "zh": "用同一段公开视频做两种压缩。截取同一帧，比较文件大小和细节变化，另列出要用硬件才能验证的指标。",
          "en": "Compress one public clip at two settings. Compare file size and the same frame in each version. List the measures that would require hardware tests."
        },
        "deliverable": {
          "zh": "一组同帧对照，列出文件大小和待测硬件指标。",
          "en": "A pair of matching frames, file sizes and outstanding hardware tests."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "AI 视频压缩算法工程师",
        "question": {
          "zh": "压缩规格和功耗、性能、面积要求分别怎样验收？",
          "en": "How are compression specifications and power, performance and area requirements assessed?"
        }
      }
    ],
    "short": {
      "zh": "车间要追查故障有没有再犯。算法岗关心的是数据怎样回到系统里。",
      "en": "On the shop floor the question is whether a fault recurs. In the algorithm role it concerns how data returns to a system."
    }
  },
  "执行力": {
    "group": "管理用语",
    "examples": [
      {
        "task": {
          "zh": "商户同意活动后，接下来谁做什么？",
          "en": "Plan the work after a merchant agrees to a promotion"
        },
        "expertTake": {
          "zh": "商户说愿意参加，离活动开始还有几件事。先弄清平台和商户各管哪部分，才排得出顺序。",
          "en": "A merchant’s agreement leaves practical work to schedule. Find out which steps belong to the platform and which the merchant handles."
        },
        "scenario": {
          "zh": "一家店下周要做午餐活动。列出三件开卖前要核实的事，分别写明找店主还是平台同事，以及最晚什么时候要答复。",
          "en": "A restaurant plans a lunch offer for next week. List three checks, the person responsible for each and the latest time you need an answer."
        },
        "deliverable": {
          "zh": "一张开卖前的检查单，标明联系人和截止时间。",
          "en": "A launch checklist with a contact and deadline for each step."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "本地生活运营"
      },
      {
        "task": {
          "zh": "故障修好后，机台能稳定跑多久？",
          "en": "Check equipment stability after a repair"
        },
        "expertTake": {
          "zh": "岗位还要求提出预防措施。要知道一次改动有没有用，可以比较前后两段同样长的运行记录。",
          "en": "The role includes proposing ways to prevent repeat faults. Compare equally long operating periods before and after a change to see what happened."
        },
        "scenario": {
          "zh": "做两份各覆盖八小时的模拟运行记录，标出停机时段和重复报错。写出还缺什么证据才能判断改善能否持续。",
          "en": "Create two mock eight-hour logs. Mark downtime and repeat errors. State what else you would need to judge whether the improvement lasts."
        },
        "deliverable": {
          "zh": "两段运行记录，标出重复故障和停机时长。",
          "en": "Two operating logs showing repeat faults and downtime."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "半导体设备工程师"
      },
      {
        "task": {
          "zh": "订单碰上车辆问题，先查哪条流程？",
          "en": "Find the applicable procedure for a vehicle issue"
        },
        "expertTake": {
          "zh": "广告点名了公司的标准操作规程。订单进度和车辆安全同时有问题时，最好分开问清谁负责处理、谁有权决定。",
          "en": "The ad refers to company procedures. Ask separately who handles an order delay and who decides how a vehicle safety concern is resolved."
        },
        "scenario": {
          "zh": "写一条模拟交班记录。一笔订单待交付，车辆同时收到异常报告。列出已知情况和需要主管确认的问题，别替公司填处理规则。",
          "en": "Draft a handover for a pending order and a vehicle fault report. Separate known facts from questions for the supervisor. Leave company policy open."
        },
        "deliverable": {
          "zh": "一份模拟交班记录，标出仍待确认的事项。",
          "en": "A sample shift handover with outstanding questions."
        },
        "reviewStatus": "ai_reviewed",
        "sourceRoleZh": "城市业务主管"
      }
    ],
    "short": {
      "zh": "商户方案要有人去办，机器修完要看会不会再坏。两份工作到哪一步才算做完？",
      "en": "A promotion has to run. A machine has to keep working after a repair. What counts as done in each case?"
    }
  }
};

/** Post-plan exploratory entry; selected archive paraphrases, AI drafts. */
keywordContexts["自驱"] = {
  "group": "品质与工作方式",
  "short": {
    "zh": "是自己找题目，还是目标定了、下一步自己想？",
    "en": "Do you choose the problem or decide how to tackle one someone else has set?"
  },
  "examples": [
    {
      "sourceRoleZh": "客户与渠道工作",
      "reviewStatus": "model_draft",
      "task": {
        "zh": "名单之外，还要自己找客户吗？",
        "en": "Who finds the next customer?"
      },
      "expertTake": {
        "zh": "维护老客户和开拓新渠道都需要主动联系。前一种要拿到已有的记录，后一种得先知道能从哪里找人。",
        "en": "Following up with existing customers takes a contact history. Finding new ones depends on which channels you can use."
      },
      "scenario": {
        "zh": "练习用的名单里有 8 位客户。3 位上周没回信，另外 5 位刚续约。先选两位写下次联系的理由。换成一张空名单，再写出你会先去哪找线索。",
        "en": "Start with eight fictitious accounts. Three customers didn’t reply last week, and the other five just renewed. Pick two to contact and explain why. With an empty list, where would you look for leads?"
      },
      "deliverable": {
        "zh": "一张跟进单，记下上次联系、下次动作和要问清的事。",
        "en": "A sample contact log showing the last exchange, next step and open questions."
      },
      "question": {
        "zh": "需要自己拓展哪些客户，现有名单和渠道由谁提供？",
        "en": "Which customers must I approach myself, and who supplies existing leads and channels?"
      }
    },
    {
      "sourceRoleZh": "产品数据与报告工作",
      "reviewStatus": "model_draft",
      "task": {
        "zh": "分析的问题由谁定？",
        "en": "Who decides what to investigate?"
      },
      "expertTake": {
        "zh": "同事指出注册完成率下降时，你可以追查原因。若只拿到一份使用记录，你会先看哪个变化？",
        "en": "If a colleague flags a fall in the sign-up completion rate, you can investigate why. With only the logs, which change would you examine first?"
      },
      "scenario": {
        "zh": "给一款产品编一张两周的使用表。第一周 100 人开始注册、80 人完成，第二周 120 人开始、84 人完成。写出你会先查的一个问题和还缺的记录。",
        "en": "Make a two-week sign-up table. In week one, 80 of 100 people finished registering. In week two, 84 of 120 did. Write down what you would investigate first and which records you still need."
      },
      "deliverable": {
        "zh": "一页分析笔记，把观察到的变化和还需要核实的解释分开写。",
        "en": "A one-page note separating the change you observed from explanations you still need to test."
      },
      "question": {
        "zh": "分析题目由谁确定，资料和数据是否已经准备好？",
        "en": "Who sets the analytical question, and are the data and source materials already available?"
      }
    },
    {
      "sourceRoleZh": "运营与渠道工作",
      "reviewStatus": "model_draft",
      "task": {
        "zh": "数据变了，能自己改计划吗？",
        "en": "When the numbers shift, who can change the plan?"
      },
      "expertTake": {
        "zh": "发现渠道表现有变、提出调整、实际挪动预算，分属不同的决定。读到“自驱”，可以沿着这三步问清楚。",
        "en": "Spotting a change, proposing a response and reallocating a budget can involve different people. Ask where your responsibility ends."
      },
      "scenario": {
        "zh": "两个渠道各花了 500 元，分别带来 10 条和 25 条咨询。只知道这两个数，你会先查什么？写下调整前还要看的一项结果，以及该找谁确认。",
        "en": "Two channels cost ¥500 each. One brought in 10 enquiries and the other 25. Before proposing a change, name one more result you need and who could confirm it."
      },
      "deliverable": {
        "zh": "一份渠道对照，注明哪些数据已经有了，哪些决定还需要授权。",
        "en": "A channel comparison listing the figures available and any decisions that need approval."
      },
      "question": {
        "zh": "需要主动提出新方案，还是按现有计划持续跟进？",
        "en": "Am I expected to propose new approaches or to follow an existing plan through?"
      }
    }
  ]
};
