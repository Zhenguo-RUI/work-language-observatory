# 当「沟通」成为任职要求 · When Communication Becomes a Job Requirement

[中文](https://work-language-observatory.org/?lang=zh&page=research) · [English](https://work-language-observatory.org/?lang=en&page=research) · [中文 PDF](../../public/research/communication-2026-12/article-zh.pdf) · [English PDF](../../public/research/communication-2026-12/article-en.pdf) · [Data and code](../../public/research/communication-2026-12/data-and-code.zip)

这期研究追问，招聘广告中的“沟通能力”在多大程度上概括了职责栏中的具体交涉。2,000 份归档广告里，1,497 份可以分栏，163 份在两栏都提到“沟通”。分栏比较及配对检验各自的样本限制见正文和下载包。研究只涉及广告用语，无法据此判断员工实际如何工作。

The unit of analysis is the advertisement. The public archive contains counts, rules, scripts, design notes and verification records. The opening examples were written for the article. The archive excludes job descriptions, individual annotations, employer identities and reader submissions. The checks below test arithmetic and correspondence between files. They do not validate how individual passages were classified.

## Verify the web edition

Run from the repository root with Python 3.12 or later. No third-party packages are required.

```sh
python3 -B research/communication-2026-12/render.py --check
```

The renderer reads the published ZIP, checks its internal file digests and regenerates the two chapter components in memory. To edit the text, change `render.py` and run the command without `--check`. This writes `components/communication/{zh,en}.tsx`. The PDFs are separate print editions and must be checked against the article before any new release.

## Recalculate the published quantities

Extract `data-and-code.zip` into a separate folder. In that folder run the following command.

```sh
python3 -B research/scripts/verify_public.py --files
```

The bilingual guide in the archive explains which quantities can be recovered from aggregate tables and which require the private source material. The [November study](https://work-language-observatory.org/?lang=zh&page=research&issue=2026-11) uses a different research design. Its figures and downloads remain associated with that issue.
