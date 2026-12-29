# 当「沟通」成为任职要求 · When Communication Becomes a Job Requirement

[中文](https://work-language-observatory.org/?lang=zh&page=research) · [English](https://work-language-observatory.org/?lang=en&page=research) · [中文 PDF](../../public/research/communication-2026-12/article-zh.pdf) · [English PDF](../../public/research/communication-2026-12/article-en.pdf) · [Data and code](../../public/research/communication-2026-12/data-and-code.zip)

这期研究追问，招聘广告中的“沟通能力”在多大程度上概括了职责栏中的具体交涉。2,000 份归档广告里，1,497 份可以分栏，163 份在两栏都提到“沟通”。分栏比较及配对检验各自的样本限制见正文和下载包。研究只涉及广告用语，无法据此判断员工实际如何工作。

The unit of analysis is the advertisement. The public archive contains counts, rules, scripts, design notes and verification records. The opening case and the close readings paraphrase archived advertisements. The examples in Section 3 are constructed. The archive excludes job descriptions, individual annotations, employer identities and reader submissions. The checks below test arithmetic and correspondence between files. They do not validate how individual passages were classified.

## 本次复查 / Follow-up analysis

第 5 节逐份追踪 14 份职责句式里的称谓，区分同一个称谓、其他称谓和词表中没有称谓。第 6 节将两栏是否都写到角色、角色称谓是否相同、称谓与能力短语是否真的发生联系分开考察。第 7 节比较技能标签与句中关系。新增对照是在已知全样本结果后提出的。归档文字未公开，个案释义没有独立的人工编码验证。

Section 5 follows the term in each of 14 constructions through to the requirements. Section 6 distinguishes the opportunity for a match, lexical recurrence and the evidence for a relation between the term and the skill phrase. Section 7 examines the implications for measuring skill demand. The checks are exploratory. In the downloadable archive, `research/reading-design.md` records the sequence of decisions and `research/aggregates/reading.json` holds the aggregate counts and stratum profiles. The profiles permit exact recalculation of the reassignment distributions without access to the private advertisements.

## Verify the web edition

Run from the repository root with Python 3.12 or later. No third-party packages are required.

```sh
python3 -B research/communication-2026-12/render.py --check
```

The renderer reads the published ZIP, checks its internal file digests and regenerates the two chapter components in memory. To edit the text, change `render.py` and run the command without `--check`. This writes `components/communication/{zh,en}.tsx`. The PDFs are separate print editions. Run the local production site on port 5185 and make Playwright with Chromium available to Node.js 22 as a local tool. No external requests are needed to print.

```sh
node research/communication-2026-12/print.mjs http://127.0.0.1:5185
```

The optional second argument sets an output directory. The print editions separate the close readings and sentence comparisons onto their own pages and show the conditional comparison for the 46 eligible advertisements in Figure 3. The web edition offers six views. Verify both PDFs, including the reference and download links, before publishing.

## Recalculate the published quantities

Extract `data-and-code.zip` into a separate folder. In that folder run the following command.

```sh
python3 -B research/scripts/verify_public.py --files
```

The bilingual guide in the archive explains which quantities can be recovered from aggregate tables and which require the private source material. The [November study](https://work-language-observatory.org/?lang=zh&page=research&issue=2026-11) uses a different research design. Its figures and downloads remain associated with that issue.
