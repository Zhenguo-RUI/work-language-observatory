"""Produce the two web texts from the public, aggregate-only replication files.

Run with --check to compare the checked-in React chapters with this edition.
No application database, model calls or private records are used.
"""
from pathlib import Path
from zipfile import ZipFile
import argparse, hashlib, json, math, re
from html import escape as e

ROOT = Path(__file__).resolve().parents[2]
ISSUE = Path(__file__).resolve().parent.name
with ZipFile(ROOT / 'public' / 'research' / ISSUE / 'data-and-code.zip') as archive:
    for entry in archive.read('checksums.sha256').decode().splitlines():
        digest, name = entry.split('  ', 1)
        if hashlib.sha256(archive.read(name)).hexdigest() != digest:
            raise ValueError(f'Invalid digest for {name}')
    S, QA, X, locations = (
        json.loads(archive.read(f'research/aggregates/{key}.json'))
        for key in ('stats', 'qualification', 'windows', 'position')
    )
V=X['otherVerbs']
M=S['meta']; W=M['counts']; A=S['main']; F=A['a']; B=A['b']
P=S['permutations']['main']; R=S['roles']['main']
Z=P['base']['stratum']; Y=R['full']['stratum']
def f(x):return f'{x:,.0f}'
def dec(x):return f'{x:,.2f}'.replace('-','−')
def limits(x):return f'{x[0]}–{x[1]}'
def interval(x):return f'[{dec(x[0])}, {dec(x[1])}]'
def addr(url,title):return f'<a target="_blank" rel="noopener noreferrer" href="{url}">{title}</a>'
refs={
'chang':('Chang & Wu','2026','Chang, Fa-Hsiang, and Yijia Wu.','The Importance of Social Skills: Evidence from Chinese Labor Market.','<i>Comparative Economic Studies</i> 68, article 14.','https://link.springer.com/article/10.1057/s41294-026-00280-w'),
'daly':('Daly et al.','2025','Daly, Moira, Fane Groes, and Mathias Fjællegaard Jensen.','Skill Demand versus Skill Use: Comparing Job Posts with Individual Skill Use on the Job.','<i>Labour Economics</i> 92, 102661.','https://doi.org/10.1016/j.labeco.2024.102661'),
'bolla':('de Bolla et al.','2019','de Bolla, Peter, Ewan Jones, Paul Nulty, Gabriel Recchia, and John Regan.','Distributional Concept Analysis: A Computational Model for History of Concepts.','<i>Contributions to the History of Concepts</i> 14 (1), 66–92.','https://doi.org/10.3167/choc.2019.140104'),
'deming':('Deming & Kahn','2018','Deming, David, and Lisa B. Kahn.','Skill Requirements across Firms and Labor Markets: Evidence from Job Postings for Professionals.','<i>Journal of Labor Economics</i> 36 (S1), S337–S369.','https://doi.org/10.1086/694106'),
'gal':('Gal & Irvine','2019','Gal, Susan, and Judith T. Irvine.','<i>Signs of Difference: Language and Ideology in Social Life.</i>','Cambridge University Press. Introduction, pp. 1–26.','https://doi.org/10.1017/9781108649209.001'),
'u':('Urciuoli','2008','Urciuoli, Bonnie.','Skills and Selves in the New Workplace.','<i>American Ethnologist</i> 35 (2), 211–228.','https://doi.org/10.1111/j.1548-1425.2008.00031.x'),
'w':('Williams','1983','Williams, Raymond.','<i>Keywords: A Vocabulary of Culture and Society.</i>','Revised edition. Oxford University Press. Introduction.','https://urbanpolicy.net/wp-content/uploads/2015/06/Williams_19831976_Keywords.pdf#page=12')}
def ref(k,txt=''):
    a,b,*rest=refs[k]
    return addr(rest[-1],txt or f'{a} ({b})')
def table(head,rows,cls='',desc=''):
    def cell(v,tag='td',attrs=''):return f'<{tag}{attrs}>'+str(v)+f'</{tag}>'
    return '<table class="evidence '+cls+'">'+(f'<caption>{desc}</caption>' if desc else '')+'<thead><tr>'+''.join(cell(s,'th',' scope="col"')for s in head)+'</tr></thead><tbody>'+''.join('<tr>'+cell(row[0],'th',' scope="row"')+''.join(cell(s)for s in row[1:])+'</tr>'for row in rows)+'</tbody></table>'
def numbered(k,lab,txt):return f'<div class="thesis"><span>{k}</span><div><h3>{lab}</h3><p>{txt}</p></div></div>'
def controls(k, title, values):
    buttons = ''.join(
        f'<button type="button" data-option="{i}" aria-pressed={{choice.{k} === {i}}} '
        f'onClick={{() => select("{k}", {i})}}>{label}</button>' for i, label in enumerate(values)
    )
    return f'<div class="switches" role="group" aria-label="{title}" data-set="{k}">{buttons}</div>'

def panels(k, values):
    items = ''.join(
        f'<div data-panel="{k}" data-index="{i}" hidden={{choice.{k} !== {i}}}>{content}</div>'
        for i, content in enumerate(values)
    )
    return f'<div class="lookup" aria-live="polite" aria-atomic="true">{items}</div>'

def plate(asset):
    loading = 'eager' if asset == 'pair' else 'lazy'
    return f'<span aria-hidden="true" class="slot illustration-{asset}"><WloIllustration name="{asset}" width={{160}} loading="{loading}" /></span>'

def under(word):return f'<span class="under">{word}<svg aria-hidden="true" class="inkline" viewBox="0 0 240 9" preserveAspectRatio="none"><path d="M2 6C19 1 31 3 52 5S96 6 119 4S165 1 187 4S221 8 238 4" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" fill="none"></path></svg></span>'
def article(lang,icons):
    zh=lang=='zh'
    def l(c,en):return c if zh else en
    nav=l(['数据观察','研究问题','材料与方法','栏目差异','配对检验','角色复现','讨论','复核与文献'],['Observation','Questions','Methods','Section patterns','Pairing test','Shared roles','Discussion','Sources'])
    def more(name,content,cl=''):
        return f'<details class="study-more {cl}"><summary>{name}{icons["chevron-down"]}</summary><div class="open-note">{content}</div></details>'
    def tools():
        return f'<Downloads lang="{lang}" />'
    def sheet(i,heading,body):
        h=(f'<h2 id="h{lang}-{i}">{heading}</h2>' if i>1 else '')
        return f'''<section class="sheet p{i}" tabIndex={{-1}} id="{lang}-{i}" aria-labelledby="h{lang}-{i}"><div class="folio"><b>WLO</b><span>{l("工作语言观察站","Work Language Observatory")}</span><span>{l("研究观察","Research Notes")} · 2026.12</span></div>
        <div class="pad"><div class="kicker"><b>{i:02d}</b> {nav[i-1]}<i></i></div>{h}{body}</div>
        <div class="folio-end"><span>{l("当「沟通」成为任职要求","When Communication Becomes a Job Requirement")}</span><span>{i:02d} / {len(nav):02d}</span></div></section>'''
    def tagged(k,txt):return f'<div class="result-note"><b>{k}</b><p>{txt}</p></div>'
    def title(s,asset=None):return f'<h3 class="measure-h">{s}'+(plate(asset) if asset else '')+'</h3>'
    # Intro. Counts use the full sectioned set, with unmatched texts outside the denominator.
    def first_plot():
        bars=[(l('仅任职要求','Requirements only'),W['qOnly']),(l('仅工作职责','Duties only'),W['dOnly']),(l('两栏都有','Both sections'),W['both']),(l('两栏均无','Neither section'),W['neither'])]
        lines=''
        for i,(lab,n) in enumerate(bars):
            lines+=f'<div class="report-line count-{i}"><span>{lab}</span><i><b style="width:{100*n/W["qOnly"]:.4f}%"></b></i><strong>{f(n)}</strong></div>'
        return f'''<figure class="barplot" aria-labelledby="legend-{lang}"><figcaption id="legend-{lang}">{l("图 1　「沟通」在两栏中的分布","Fig. 1　Where 沟通 appears")}<small>{l("广告数","Ads")} · n = {f(M["split"])}</small></figcaption>{lines}</figure>'''
    name=l('<span class="verb-line">当「沟通」成为</span>'+under('任职要求'),'When Communication Becomes&nbsp;a '+under('Job Requirement'))
    deck=l('中文招聘广告中的工作关系与个人能力','Work relations and individual skills in Chinese job advertisements')
    hero=f'<div class="hero"><h1 id="h{lang}-1">{name}</h1>{plate("pair")}</div><div class="entry"><p>{deck}</p>{tools()}</div>'
    abstract=l(f'''<p>招聘广告列出的“沟通能力”，在多大程度上概括了同一岗位的具体交涉？在 {f(M["raw"])} 份中文招聘广告中，有 {f(M["split"])} 份能区分职责和要求，其中 {W["both"]} 份两栏都写到“沟通”。在这组广告中，{F["q"]} 份在要求栏使用“沟通能力”等短语，只有 {F["d"]} 份在职责栏这样写。职责点明沟通对象、要求同时列出能力短语的有 {Z["observed"]} 份。在同平台、同职位大类内随机互换要求栏，预期为 {dec(Z["expected"])} 份。两栏出现同一角色称谓的却有 {Y["observed"]} 份，重排预期为 {dec(Y["expected"])} 份。在能力短语所在句复现称谓的 {locations["sentence"]["observed"]} 份中，{locations["sentence"]["observed"]-locations["clause"]["observed"]} 份的称谓与短语之间隔着逗号或顿号。同一句话可以列出几项独立的资格。研究者若仅凭词语相邻就判定沟通对象，容易把雇主对个人的另一项评价当成工作关系的证据。</p>''',
    f'''<p>What can a requirement for communication skills tell us about the interactions a job entails? Of {f(M["raw"])} Chinese job advertisements, {f(M["split"])} distinguish duties from requirements. In {W["both"]} of these, both sections mention 沟通 (<i>gōutōng</i>, communication). A phrase denoting communication skills occurs in {F["q"]} statements of requirements and in just one description of duties. In {Z["observed"]} advertisements, the duties name a counterpart and the requirements specify the skill. Random reassignment within strata defined by platform and occupation gives an expected count of {dec(Z["expected"])}. The two sections share at least one role term in {Y["observed"]} advertisements, against an expectation of {dec(Y["expected"])}. In {locations["sentence"]["observed"]} cases a term from the duties recurs in the sentence specifying the skill. In all but one, punctuation separates the two expressions. Where employers list several qualifications together, lexical proximity can make a second criterion of selection look like evidence of a working relationship.</p>''')

    summary=more(l('摘要','Abstract'),abstract,'study-abstract')
    first=hero+summary+l(f'''<p class="lead-study">“与客户沟通交期”写明了同谁谈、谈什么。“具备良好的沟通能力”给出了筛选应聘者的标准。两句话同见于一份广告，是否就足以说明后一项要求概括了前一项工作？</p>
    <p class="e-note">两句为说明用法而拟写。下文按中文原文计数。</p>
    <p>{ref('deming','Deming 与 Kahn（2018）')}用招聘广告中的关键词衡量技能需求。{ref('chang','Chang 与 Wu（2026）')}研究前程无忧的广告时，分别为沟通和协作等技能设立指标。以整份广告为单位，研究者可以比较各类岗位提到“沟通”的比例。若只记录这个词的有无，开篇两句就会得到同一个标记。谁和谁交涉，谁又因此受到评价，这一区别在计数时消失了。</p>
    <p>两份归档共有 {f(M["raw"])} 份广告，其中 {f(M["body"])} 份正文出现“沟通”。另按栏目标题筛选，无论正文用词如何，共有 {f(M["split"])} 份能分出工作职责与任职要求。图 1 以这 {f(M["split"])} 份为分母。</p>''',f'''<p class="lead-study">Suppose a job advertisement lists ‘discussing delivery dates with customers’ among the duties and ‘good communication skills’ among the requirements. What evidence would justify reading the qualification as a summary of that particular task?</p>
    <p class="e-note">The examples are constructed. Both use 沟通 in Chinese, as shown in Section 3.</p>
    <p>{ref('deming','Deming and Kahn (2018)')} use keywords in job advertisements to measure the demand for skills. In their study of the Chinese recruitment platform 51job, {ref('chang','Chang and Wu (2026)')} construct separate indicators for communication and collaboration. A document-level indicator for 沟通 (<i>gōutōng</i>, communication) would assign the same value to both examples. One describes a relation between parties to a transaction. The other specifies a quality of the applicant.</p>
    <p>Of the {f(M["raw"])} advertisements in two archives, {f(M["body"])} contain 沟通. Figure 1 covers all {f(M["split"])} advertisements in which duties and requirements can be distinguished, whether or not the word occurs.</p>''')+first_plot()
    first+=l(f'''<p>“沟通”只见于要求栏的有 {W["qOnly"]} 份，只见于职责栏的有 {W["dOnly"]} 份。前一组看似只有要求、没有相应的任务。然而其中 {V["other"]} 份的职责栏出现了“回访”“协商”“对接”等动词，{V["otherAndRole"]} 份还在同一短分句中提到了“客户”等称谓。职责中的交往有时可以用比“沟通”更具体的动作来表达。</p>
    <p>下文把问题收窄到<strong>两栏都出现“沟通”的 {W["both"]} 份广告</strong>。用词相同的情况下，要求栏保留了多少职责中提到的工作关系？</p>''',
    f'''<p>In {W["qOnly"]} advertisements, 沟通 occurs only in the requirements. In {W["dOnly"]}, it occurs only in the duties. The first group might seem to specify a skill without a corresponding task. Yet {V["other"]} of those advertisements use verbs such as 回访 (follow up) or 协商 (negotiate) in the duties. In {V["otherAndRole"]}, one of the verbs occurs in the same short segment as a role term such as 客户 (customer). The duties can specify an interaction without using the general term.</p>
    <p>I restrict the comparison to the <strong>{W["both"]} advertisements that use 沟通 in both sections</strong>. Once the word is held constant, how much of the relationship described in the duties is recoverable from the requirements?</p>''')
    pages=[sheet(1,name,first)]

    second=l(f'''<p>采购员同供应商商定交期，客服向顾客解释延期，两个岗位都可以要求“沟通能力”。区别在于，采购员可能有权更改日期，客服或许只能转述别人作出的决定。雇主要求同一种能力，却未必授予员工同样的权限。</p>
    <p>{ref("w","威廉斯（1983）")}在《关键词》导言中提出，理解日常词语的分歧，须回到使用这些词的社会关系。{ref("u","Urciuoli（2008）")}进一步指出，技能用语让共同完成的活动成为可以归于个人、供人评价的属性。对招聘广告而言，两种解释有必要区分。任职要求可能概括了本岗位特有的交涉，也可能沿用许多岗位通用的甄选标准。前一种解释需要在同一份广告的两栏之间找到联系。</p>''',
    f'''<p>A purchasing officer may negotiate a delivery date with a supplier. A customer service representative may have to explain a delay without being able to alter the date. Both positions can call for ‘good communication skills’. Yet the authority to make a commitment on the firm’s behalf may belong to one position alone.</p>
    <p>In the introduction to <i>Keywords</i>, {ref("w","Williams (1983)")} locates questions of meaning in the social relations in which words are used. {ref("u")} describes how the language of skills makes a joint activity available for assessment as an attribute of an individual. On this account, a selection criterion might condense the particulars of an exchange. The same criterion could also be standard across quite different jobs. The first interpretation calls for evidence linking the two sections of the same advertisement.</p>''')
    second+=numbered('RQ1',l('同一个词在两栏中分别怎样使用？','How does the use of 沟通 vary by section?'),
       l('<b>H1　栏目分工。</b>若要求侧重评价人选、职责侧重说明工作，表示能力的短语应更常见于要求栏，点明沟通对象的句式应更常见于职责栏。两项预期分别检验。',
       '<b>H1.</b> If the sections distinguish the attributes of applicants from the tasks of a post, skill phrases should occur more often in the requirements. Constructions naming the other party to an exchange should occur more often in the duties. I examine each prediction in turn.'))
    second+=numbered('RQ2',l('职责写明同谁沟通时，要求栏是否更常列出沟通能力？','Is a reference to communication skills more likely when the duties name a counterpart?'),
       l('<b>H2　任务与要求的对应。</b>若能力短语经常概括职责中写明的交涉，这两种写法在原广告中同时出现的次数，应当高于在同类岗位间随机交换要求栏后的预期。仅凭栏目分工，推不出这一结果。',
       '<b>H2.</b> If the skill phrase regularly summarises an exchange with a specified party, the two constructions should co-occur more often in the original advertisements than we would expect if requirements were randomly reassigned among comparable posts. H1 alone makes no such prediction.'))
    second+=numbered('RQ3',l('职责中出现的角色称谓，能在要求栏中找到吗？','Do terms for participants recur across sections?'),
       l('<b>H3　角色称谓的复现。</b>若两栏保留了有关本岗位交往对象的信息，“客户”“供应商”等称谓在两栏中重复出现的广告数应高于随机互换后的预期。这一预期可以独立于 H2 成立。',
       '<b>H3.</b> If both sections retain information about the parties involved, terms such as ‘customer’ or ‘supplier’ should recur across sections in more advertisements than expected under random reassignment. This prediction can hold even if H2 receives little support.'))
    second+=l('''<p class="scope-line">这是一项探索性研究。早期计数已显示栏目差异。看到两种写法的同现数后，本文引入重排检验，随后才提出角色复现的假设。三项判断均在原样本上考察。</p>''',
    '''<p class="scope-line">The analysis is exploratory. Initial counts had already revealed the difference between sections. I introduced the permutation comparison after observing the joint frequency of the two constructions. The result of that comparison prompted H3. None of the hypotheses has been tested on a fresh sample.</p>''')
    pages.append(sheet(2,l('工作关系如何被写成个人属性？','From interaction to individual attribute'),second))


    # Data and definitions.
    sources=M['sources']
    source_rows=[[lab,f(sources[site]['all']),f(sources[site]['split']),f(sources[site]['both'])]for site,lab in [('51job',l('前程无忧','51job')),('boss',l('BOSS 直聘','BOSS Zhipin')),('liepin',l('猎聘','Liepin'))]]
    source_rows.append([l('合计','Total'),f(M['raw']),f(M['split']),f(W['both'])])
    third=l(f'''<p>两份二手归档覆盖三个招聘平台。样本须能依次识别出一栏职责和一栏要求，且两栏各有至少十个汉字。{M["omitted"]} 份未入选，最常见的情形是缺少可识别的标题。下文的观察单位是一份广告。同一写法在一栏内重复出现，只计一次。</p>''',
    f'''<p>The two archives draw on three Chinese recruitment platforms. I retain advertisements with a single heading for duties followed by a single heading for requirements. Each section must contain at least ten Chinese characters. The procedure excludes {M["omitted"]} advertisements, most often for lack of a recognisable heading. Within each section I record the presence of a construction, irrespective of how often it occurs.</p>''')
    third+=table(l(['来源','归档','可分栏','两栏均有词'],['Platform','Archived','Parsed','Both¹']),source_rows,'intake',l('表 1　样本的形成 · 单位为广告','Table 1　Selection of advertisements'))
    third+=l(f'''<p class="e-note">末列限两栏都写到“沟通”的广告。按职位名称归为销售与客户类的有 {S["customer"]["n"]} 份。本文考察的岗位跨越多个行业。</p>''',
    f'''<p class="e-note">¹ Both sections contain 沟通. The sample spans several industries. Of the {W["both"]} paired advertisements, {S["customer"]["n"]} fall into the sales and customer service category on the basis of their job titles.</p>''')
    t=X['excluded'];h=X['flow']
    third+=more(l('分栏筛选与计数差异','Exclusions and denominators'),l(f'''<p>缺少可识别标题 {t["missing"]} 份，出现多组标题 {t["multiple"]} 份，要求在职责之前 {t["reverse"]} 份，栏目过短 {t["short"]} 份。无法分栏的广告中有 {h["unparsed_with_g"]} 份正文含“沟通”。</p><p>在可分栏的广告中，{h["parsed_with_g"]} 份正文含有这个词，其中 {h["outside_both_only"]} 份只出现在两栏以外。图 1 统计的是栏内用词。</p>''',
    f'''<p>Exclusions comprise {t["missing"]} records with a missing or unrecognised heading, {t["multiple"]} with multiple headings of the same type, {t["reverse"]} with the sections in reverse order and {t["short"]} with too little text. Of the excluded advertisements, {h["unparsed_with_g"]} contain 沟通.</p><p>Of the {h["parsed_with_g"]} parsed advertisements containing 沟通, {h["outside_both_only"]} use it only outside the two sections. Figure 1 counts advertisements according to whether each section contains the word.</p>'''),'screen-only')
    third+=title(l('怎样识别两种写法','Two constructions'),'scale-empty')
    third+=f'''<div class="syntax-row">
    <div class="syntax-card"><small>{l("能力短语","Skill phrase")}</small><div lang="zh-CN">具备良好的<mark>沟通能力</mark></div><p>{l("“沟通”后接“能力”。中间可有“协调”“表达”“交流”或“谈判”中的一个词。","‘Good communication skills.’ 能力 (ability) follows 沟通 directly or with one intervening term from a list of four.")}</p></div>
    <div class="syntax-card"><small>{l("点明沟通对象的句式","Explicit counterpart")}</small><div lang="zh-CN">与<mark>客户</mark>沟通交期</div><p>{l("用“与”“跟”等介词引出角色称谓，再接“沟通”。允许“保持”“及时”等修饰语。","‘Discuss delivery dates with a customer.’ A preposition introduces the other party before the verb 沟通. A limited set of intervening modifiers is permitted.")}</p></div></div>'''
    third+=l(f'''<p>两项规则可以同时命中。角色词表共 {M["roleCount"]} 项。“客户需求”中虽有“客户”，却不能据此认定客户是交谈对象。检验 H2 时要看称谓和动词的先后位置。检验 H3 时只查同一称谓是否在两栏复现。</p>
    <p>{ref("gal","Gal 与 Irvine（2019）")}指出，研究者选择比较的尺度，也就决定了哪些差异会显现。以“与客户沟通的能力”为例，多了一个“的”，它就只符合对象规则。将“的”也纳入能力短语，要求栏的计数从 {F["q"]} 份升至 {A["optionDe"]["q"]} 份。</p>''',
    f'''<p>The two rules can apply to the same text. The list of roles comprises {M["roleCount"]} terms. The expression 客户需求 (‘customer needs’) mentions customers without identifying anyone as the addressee. H2 therefore requires a particular word order. H3 requires only that the term recur across sections.</p>
    <p>{ref("gal","Gal and Irvine (2019)")} draw attention to the distinctions that analysts themselves make salient. Consider 与客户沟通的能力 (‘the ability to communicate with customers’). The particle 的 interrupts the sequence that defines a skill phrase, so only the rule for an explicit counterpart applies. Allowing for 的 raises the count of requirements sections with a skill phrase from {F["q"]} to {A["optionDe"]["q"]}.</p>''')
    third+=more(l('词表与断句规则','Word lists and punctuation'),f'''<p lang="zh-CN">{'、'.join(S["definitions"]["role"])}。</p><p>{l("能力短语允许插入的词为“协调”“表达”“交流”“谈判”。对象规则中的介词有","The skill rule admits 协调, 表达, 交流 and 谈判. The prepositions in the counterpart rule are ")}{'、'.join(S["definitions"]["prep"])}{l("。统一全角和半角以后，在句号、问号、叹号、分号和换行处断句，再按逗号、顿号切分短分句。首节另查交往动词，只要求动词与称谓落在同一短分句内。",". I normalise the text using Unicode NFKC and split it at full stops, question marks, exclamation marks, semicolons and line breaks. Commas and enumeration commas further divide these units into short segments. In the opening comparison a verb and a role term need only occur in the same segment.")}</p><p>{l("首节的动词表包括","The additional verbs in the opening comparison are ")}联系、联络、对接、答复、回复、回访、协商、接听、致电、解答、洽谈、谈判、答疑、交涉、约访、面谈{l("。“联系方式”等固定搭配排除在外。"," (excluding uses such as 联系方式, ‘contact details’).")}</p>''','screen-only')
    pages.append(sheet(3,l('同一份广告内的配对','Pairing sections within advertisements'),third))

    def margins_block(a,b):
        return table(l(['句式','仅职责','仅要求','两栏','均无'],['Form','D only','R only','Both','Neither']),
            [[lab,val['dOnly'],val['qOnly'],val['both'],val['neither']] for lab,val in [(l('能力短语','Skill'),a),(l('写明对象','Party'),b)]],'margin-table',l(f'表 2　两种写法在同一份广告中的位置 · n = {a["n"]}',f'Table 2　Duties (D) and requirements (R) · n = {a["n"]}'))
    def ci_txt(a,b):
        acc=interval([-a["interval"][1],-a["interval"][0]])
        return l(f'能力短语在要求栏的出现率比职责栏高 {dec(-a["pp"])} 个百分点，95% 重抽区间为 {acc}。点明对象的句式在职责栏多 {dec(b["pp"])} 个百分点，区间为 {interval(b["interval"])}。',f'The proportion of sections containing a skill phrase is {dec(-a["pp"])} percentage points higher for requirements than for duties (95% bootstrap interval {acc}). The proportion identifying a counterpart is {dec(b["pp"])} points higher for duties (95% interval {interval(b["interval"])}).')
    fourth=l(f'''<p class="lead-study">在两栏都写了“沟通”的 {W["both"]} 份广告中，{F["q"]} 份在任职要求里使用能力短语，只有 {F["d"]} 份在职责中这样写。点明沟通对象的句式则在职责栏更常见，分别为 {B["d"]} 份和 {B["q"]} 份。</p>''',
    f'''<p class="lead-study">Of the {W["both"]} advertisements that use 沟通 in both sections, {F["q"]} refer to it as a skill in the requirements and only one does so in the duties. A counterpart is specified in the duties of {B["d"]} advertisements and in the requirements of {B["q"]}.</p>''')
    fourth+=controls('subset',l('样本限制','Sample restriction'),l(['配对样本','每栏仅一次','去重复栏'],['All pairs','Once each','Unique sections']))
    fourth+=panels('subset',[margins_block(s['a'],s['b'])+f'''<p class="e-note">{desc}</p><p>{ci_txt(s['a'],s['b'])}</p>'''for s,desc in [
        (A,l('每行统计一种写法，行内四项合计为配对样本数。','For each construction the four counts sum to the number of paired advertisements.')),
        (S['once'],l('只看职责和要求各写一次“沟通”的广告。','Each section contains exactly one occurrence of 沟通.')),
        (S['unique'],l('剔除任一栏与其他可分栏广告的对应栏完全相同的记录。比较前统一字符，移除标点和空格。','The comparison excludes any advertisement whose normalised duties or requirements duplicate the corresponding section of another parsed advertisement.'))]])
    fourth+=l(f'''<p>在这 {F["q"]} 份任职要求中，{A["degree"]["q"]} 份用“良好”“较强”等词修饰沟通能力。招聘方可以为一项能力规定程度，而不必在同一句里说明应聘者将同谁交涉。</p>
    <p>也有例外。{B["q"]} 份在要求栏点明沟通对象的广告中，{A["base"]["aAndBinQ"]} 份还在另一短分句里列出了沟通能力。同一栏可以同时描述一段关系和一种品质。</p>''',
    f'''<p>In {A["degree"]["q"]} of the {F["q"]} requirements sections, the skill phrase carries a modifier such as 良好 (‘good’) or 较强 (‘fairly strong’). These expressions set a standard of proficiency without necessarily identifying the other party to the exchange.</p>
    <p>The distinction between sections is imperfect. Of the {B["q"]} advertisements that specify a counterpart in the requirements, {A["base"]["aAndBinQ"]} refer to communication skills elsewhere in that section. Even a single list of qualifications can describe both a relationship and a personal quality.</p>''')
    fourth+=title(l('这种差异是否为“沟通”所独有？','Does the pattern extend to coordination?'))
    co=S['separate'];coo=co['coordination'];once=S['once']
    fourth+=l(f'''<p>另取两栏都出现“协调”的广告，排除把“沟通”和“协调”连写的情况，余下 {co["n"]} 份。其中 {coo["q"]} 份在要求栏写了“协调能力”，{coo["d"]} 份在职责栏这样写。</p>''',
    f'''<p>A separate comparison concerns 协调 (coordination). I exclude advertisements that combine 沟通 and 协调 in either order. Of the remainder, {co["n"]} use 协调 in both sections. Among them, {coo["q"]} refer to 协调能力 in the requirements and one does so in the duties.</p>''')
    fourth+=tagged('H1',l('两项预期均获支持。“协调”的对照提示，将活动写成个人能力可能是任职要求的一种写作惯例。','Both predictions hold in this sample. The parallel with coordination suggests a convention of writing requirements that extends beyond communication.'))
    pages.append(sheet(4,l('能力短语集中在任职要求中','Where communication figures as a skill'),fourth))


    def histogram(item,label):
        dist=item['distribution'];top=max(dist);lo,hi=item['bounds'];obs=item['observed']
        ff=l('份',' ads')
        bars=''
        for j,height in enumerate(dist):
            cn='observed-bar' if j==obs else 'interval-bar' if lo<=j<=hi else 'tail-bar'
            freq=f'{height*100:.2f}%' if height*100>=.01 else '&lt;0.01%'
            bars+=f'''<div class="bucket {cn}" title="{j}{ff} · {freq}"><span>{l("原配","Observed") if j==obs else ""}</span><i style="--bar-height:{height/top*100:.3f}%"></i><small>{j}</small></div>'''
        return f'''<figure class="dist-plot"><figcaption>{l("图 2　重排后两种写法同现的广告数","Fig. 2　Advertisements with both markers after permutation")}</figcaption>
        <div class="plot-key">{label}</div>
        <div class="bucket-field" aria-hidden="true">{bars}</div>
        <div class="stats-ribbon"><span>{l("原配","Observed")} <b>{obs}</b></span><span>{l("重排均值","Mean")} <b>{dec(item["expected"])}</b></span><span>{l("参照范围","Range")} <b>{limits(item["bounds"])}</b></span></div></figure>'''
    d13,z13,r13,n13=Z['four']; nrest=Z["n"]-Z["row"]; pp=P['base'];alt=P['clause']['stratum'];ln=P['sent']['stratum']
    fifth=l(f'''<p>在职责点明沟通对象的 {Z["row"]} 份广告中，{d13} 份把沟通能力列入任职要求。在其余 {nrest} 份里，有 {r13} 份这样写。两组中列出能力短语的比例分别为 {d13/Z["row"]*100:.1f}% 和 {r13/nrest*100:.1f}%。</p>
    <p>如果把相似岗位的任职要求对调，能否得到同样多的配对？本文固定职责栏，在同一平台、同一职位大类内随机调换整栏要求。每组中两种写法各自的出现次数保持不变。若一份广告里的两种写法存在正关联，实测的重合数就应靠近重排分布的右端。</p>''',
    f'''<p>Of the {Z["row"]} advertisements that identify a counterpart in the duties, {d13} specify communication skills in the requirements. The proportion ({d13/Z["row"]*100:.1f}%) is close to that in the remaining advertisements ({r13} of {nrest}, or {r13/nrest*100:.1f}%).</p>
    <p>Would assigning these requirements to comparable vacancies yield as many matches? I hold the duties fixed and randomly reassign entire requirements sections within groups defined by platform and occupation. This preserves the frequency of each construction in each group. A positive association would place the observed count towards the upper end of this distribution.</p>''')
    fifth+=controls('setting',l('重排范围','Permute within'),l(['同平台与职位大类','同平台','不限分组'],['Platform × job group','Platform','All ads']))
    fifth+=panels('setting',[histogram(pp[k],label)for k,label in [
        ('stratum',l('同平台、同职位大类内重排','Within platform and occupational group')),
        ('source',l('同平台内重排，允许跨职位大类','Within platform, across job groups')),
        ('all',l('全部配对广告之间重排','Across all paired advertisements'))]])
    fifth+=l(f'''<p class="e-note">柱高表示重排后出现各个重合数的概率。蓝柱标出原配数，参照范围取第 2.5 和 97.5 百分位。</p>
    <p>实测的 {d13} 份接近分组重排的均值 {dec(Z["expected"])} 份。将对象规则放宽到角色词与“沟通”出现在同一短分句，原配增至 {alt["observed"]} 份，重排均值也升至 {dec(alt["expected"])} 份。</p><p>按平台和职位大类分成的 {Z["cells"]} 组里，只有 {Z["variableCells"]} 组共 {Z["variableAds"]} 份广告能改变重合总数。其余组中，至少有一种写法在组内没有变化，重新配对不会改变结果。</p>''',
    f'''<p class="e-note">Bar heights give exact probabilities. The blue bar marks the observed count. The range spans the 2.5th to 97.5th percentiles of the permutation distribution.</p>
    <p>The observed count of {d13} lies close to the stratified mean of {dec(Z["expected"])}. Relaxing the word-order rule to admit any role term in the same short segment as 沟通 raises the observed count to {alt["observed"]}. The corresponding mean rises to {dec(alt["expected"])}.</p><p>Only {Z["variableCells"]} of the {Z["cells"]} strata, accounting for {Z["variableAds"]} advertisements, allow the count to vary. In the remaining strata at least one construction is either universal or absent. This limits the sensitivity of the test.</p>''')
    fifth+=tagged('H2',l('现有计数不支持 H2。检验限于两种句式，其他措辞仍可能把任务和要求联系起来。','The comparison offers little support for H2. Other expressions may still link particular duties to the qualifications sought.'))
    subset_rows=[(l('两栏都写沟通','Both'), 'main'),(l('每栏一次','Once each'),'once'),(l('严格分栏','Strict parsing'),'strict'),(l('剔除重复栏','No duplicates'),'unique'),(l('雇主名可用','Named firm'),'named'),(l('要求写沟通','Any mention in R'),'anyQ'),(l('全部可分栏','All parsed'),'allSections')]
    extra=table(l(['样本','份数','原配','均值','范围¹'],['Sample','Ads','Obs.','Mean','Ref.¹']),[[tag,f(x['n']),x['observed'],dec(x['expected']),limits(x['bounds'])]for tag,k in subset_rows for x in [S['permutations'][k]['base']['stratum']]],'checks',l('平台和职位大类内重排','Permutations within platform and occupation'))
    extra+=l(f'''<p class="e-note">¹ 参照范围。严格分栏另加标题边界限制。剔除重复栏不能排除近似模板。最后两行放宽了入选条件，仍按同一对句式计数。</p>''',
    f'''<p class="e-note">¹ Reference range. Strict parsing imposes additional conditions on heading boundaries. Near-duplicates may remain. The last two rows relax the selection criterion and retain the same pair of constructions.</p>''')
    fifth+=more(l('改变入选条件后的结果','Alternative samples'),extra,'screen-only')
    pages.append(sheet(5,l('同一份广告中，两种写法是否更常并存？','Does the pairing of duties and requirements matter?'),fifth))

    def role_block(k,name):
        v=R[k]['stratum']; vmax=math.ceil(max(max(x['stratum']['bounds'][1],x['stratum']['observed']) for x in R.values())/5)*5
        def pct(x):return f'{100*x/vmax:.4f}%'
        lo,hi=v['bounds']
        return f'''<figure class="range-plot">
        <figcaption>{l("图 3　两栏复现同一称谓的广告数","Fig. 3　Advertisements sharing a role term")}<small>n = {f(v["n"])}</small></figcaption>
        <div class="plot-key">{name}</div>
        <div class="scale-line" aria-hidden="true">
        <i class="cloud" style="left:{pct(lo)};width:{pct(hi-lo)}"></i>
        <i class="centre" style="left:{pct(v["expected"])}"></i>
        <i class="given" style="left:{pct(v["observed"])}"></i>
        <span>0</span><span>{vmax}</span>
        </div>
        <div class="stats-ribbon"><span>{l("原配","Observed")} <b>{v["observed"]}</b></span><span>{l("重排均值","Mean")} <b>{dec(v["expected"])}</b></span><span>{l("参照范围","Range")} <b>{limits(v["bounds"])}</b></span></div></figure>'''
    reduced=R['drop']['stratum']; local=R['clause']['stratum']; broad=R['sentence']['stratum']; bothroles=S['roles']['rolesOnly']['full']['stratum']
    sixth=l(f'''<p>职责与要求还可能通过其他措辞相连。例如，两栏都出现“供应商”这个称谓，即使它并未紧挨着“沟通”。</p>
    <p>在同一批 {W["both"]} 份广告中，{Y["observed"]} 份的两栏至少共享一个角色称谓。按平台和职位大类重排，预期只有 {dec(Y["expected"])} 份。从词表中删去“客户”，仍有 {reduced["observed"]} 份，重排预期为 {dec(reduced["expected"])} 份。</p><p>若仅在两栏都有称谓的 {bothroles["n"]} 份广告中重排，原配仍有 {bothroles["observed"]} 份，重排均值却升到 {dec(bothroles["expected"])} 份。可见，样本中哪些广告有机会复现称谓，也会影响结果。</p>''',
    f'''<p>Both sections might mention suppliers, for example, even at some distance from 沟通.</p>
    <p>In {Y["observed"]} of the {W["both"]} paired advertisements, at least one role term recurs across sections. Permutation within platform and occupational group yields a mean of {dec(Y["expected"])}. Excluding 客户 (customer) leaves {reduced["observed"]} observed pairs against a mean of {dec(reduced["expected"])}.</p><p>Only {bothroles["n"]} advertisements contain role terms in both sections. Reassigning requirements among these alone retains all {bothroles["observed"]} matches but raises the expected count to {dec(bothroles["expected"])}.</p>''')
    sixth+=controls('span',l('角色词的查找范围','Location of the role term'),l(['整栏','去掉客户','同句','同分句'],['Section','Omit 客户','Sentence','Segment']))
    sixth+=panels('span',[role_block(k,lab) for k,lab in [
        ('full',l('分别查找两栏中的全部角色词','Anywhere in the two sections')),
        ('drop',l('查整栏，两个词表都去掉“客户”','Across sections, excluding 客户 from both lists')),
        ('sentence',l('两栏都只看含“沟通”的整句','Only sentences containing 沟通 in each section')),
        ('clause',l('两栏都只看含“沟通”的短分句','Only short segments containing 沟通 in each section'))]])
    sixth+=l('''<p class="e-note">蓝点表示原配数，竖线表示重排均值，灰绿色带为重排的第 2.5 至 97.5 百分位范围。每份广告最多计一次。</p>''','''<p class="e-note">The dot marks the observed count. The line marks the permutation mean and the band spans the 2.5th to 97.5th percentiles. Each advertisement counts at most once.</p>''')
    sixth+=title(l('这个称谓离“沟通能力”有多近？','How close is the role term to the skill phrase?'),'scale-stone')
    ws=X['windows'];wide0=ws['section'];sent0=ws['sentence'];narrow0=ws['clause']
    sixth+=l(f'''<p>{ref("bolla","de Bolla 等（2019）")}考察词语的关联怎样随距离变化。这里用标点划定范围。固定要求栏写有能力短语的 {F["q"]} 份广告，职责仍读整栏，只缩小要求栏的阅读范围。</p>''',
    f'''<p>{ref("bolla","de Bolla et al. (2019)")} examine how lexical associations vary with distance. Here I narrow the span around the skill phrase in the requirements, retaining the duties in full.</p>''')
    sixth+=table(l(['要求栏范围','有称谓','两栏复现','重排均值'],['Text read','Any role¹','Shared','Mean']),[[n,r['requirements_with_roles'],r['observed'],dec(r['expected'])]for n,r in zip(l(['整栏','短语所在句','所在短分句'],['Section','Sentence','Segment']),[wide0,sent0,narrow0])],'windows',l(f'表 3　以能力短语为中心 · n = {F["q"]}',f'Table 3　Text surrounding the skill phrase · n = {F["q"]}'))
    sixth+=l(f'''<p class="e-note">“有称谓”指在要求栏的指定范围内出现词表中的任一称谓。“两栏复现”另要求职责中也有该称谓。短分句在逗号、顿号处再切分。</p>
    <p>表 3 在广告之间调换要求栏。另一种比较保留原配。在每份广告的要求栏中，有几句写了沟通能力，就随机抽几句。这样平均有 {dec(locations["sentence"]["uniform"]["expected"])} 份复现称谓，实测为 {sent0["observed"]} 份。改按短分句抽取，平均为 {dec(locations["clause"]["uniform"]["expected"])} 份，实测仅 {narrow0["observed"]} 份。</p>''',
    f'''<p class="e-note">¹ Any term from the list within the indicated span of the requirements. A shared term must also appear in the duties. Short segments split sentences at commas and enumeration commas.</p>
    <p>Table 3 reassigns requirements across advertisements. A second comparison keeps each advertisement intact. Where <i>k</i> sentences specify the skill, I sample <i>k</i> sentences at random from that section. The mean is {dec(locations["sentence"]["uniform"]["expected"])} matches, against {sent0["observed"]} observed. For short segments the corresponding counts are {dec(locations["clause"]["uniform"]["expected"])} and {narrow0["observed"]}.</p>''')
    sixth+=tagged('H3',l('职责中的称谓在同一广告的要求栏更常复现。它们也集中在列出沟通能力的句子中，但常与能力短语分属不同分句。','Role terms recur disproportionately in the same advertisement, often in the sentence specifying the skill. They seldom occur in the same segment as the phrase itself.'))
    rows=[]
    for k,lab in zip(('sentence','clause'),l(['整句','短分句'],['Sentence','Segment'])):
        step=locations[k]
        for kind,desc in zip(('uniform','within_length'),l(['等概率','按长短'],['Uniform','By length'])):
            base=step[kind]
            rows.append([lab,desc,step['observed'],dec(base['expected']),limits(base['bounds'])])
    tab_position=table(l(['单位','取法','实测','均值','范围'],['Unit','Draw','Obs.','Mean','Range']),rows,'position',l('在每份要求栏内更换阅读位置','Varying the location within each advertisement'))
    ps=locations['sentence'];pc=locations['clause']
    position_copy=l(f"""<p>表 3 的重排保留了能力短语在要求栏中的位置，考察原配的两栏是否更常复现相同的称谓。表中最短一行无论怎样重排都只有 1 份，不能用来判定关联。</p>
    <p>缩小范围，本就会少读到一些字。为此，另一项比较固定原广告，问这些称谓在任职要求的什么位置出现。如果某份要求共五句、有两句列出能力短语，就从这五句里等概率抽两句，不重复抽取。只要其中一句复现了职责栏的称谓，就记该广告一次。下表按所有可能的取法计算。</p>""",
    f"""<p>Table 3 fixes the location of the phrase and varies the pairing of the sections. For the shortest span every permitted pairing yields one match. This row cannot distinguish competing accounts.</p>
    <p>A narrower span necessarily covers less text. The second comparison varies the location within each advertisement. Suppose two of five sentences in the requirements contain a skill phrase. Draw two of the five without replacement. Count the advertisement once if either sentence repeats a term from its duties. The calculations below cover all such selections.</p>""")
    foot_position=l(f"""<p class="e-note">{F["q"]} 份广告的要求栏有 {ps["units"]} 句，含能力短语的有 {ps["selected"]} 句。按短分句计，{f(pc["units"])} 段中有 {pc["selected"]} 段含短语。“按长短”先按每份要求中字数的中位数分成两组，再在各组抽取与实际相同的数量。范围为第 2.5 至 97.5 百分位，按整句等概率抽取时，仅 {ps["uniform"]["variableAds"]} 份广告的取法能够改变总数。两项比较各有参照，无法直接检验整句和分句之间的差异。</p>""",
    f"""<p class="e-note">Of {ps["units"]} sentences in the {F["q"]} requirements sections, {ps["selected"]} contain a skill phrase. The corresponding count for segments is {pc["selected"]} of {f(pc["units"])}. The length check preserves the number selected on either side of the median character count within each section, assigning ties to the shorter group. Ranges run from the 2.5th to the 97.5th percentile. Only {ps["uniform"]["variableAds"]} advertisements can change the total under uniform sentence sampling. These calculations do not test the difference between the two units.</p>""")
    sixth+=more(l('句子的位置与长度如何影响计数？','Does the location within the advertisement matter?'),position_copy+tab_position+foot_position,'screen-only')
    sixth+=more(l('限制两栏都有称谓，或都紧邻“沟通”','Alternative restrictions on both sections'),l(f'''<p>若先要求两栏各有角色词，只剩 {bothroles["n"]} 份。原配为 {bothroles["observed"]} 份，重排均值升到 {dec(bothroles["expected"])} 份，参照范围为 {limits(bothroles["bounds"])} 份。其中 {bothroles["variableAds"]} 份所在的组能改变重合数。这表明，原先的差距可能部分来自两栏是否都写了角色称谓。</p><p>另在 {W["both"]} 份中，同时缩小两栏的阅读范围。限含“沟通”的整句，两栏复现同一称谓的有 {broad["observed"]} 份，参照范围 {limits(broad["bounds"])} 份。缩至短分句有 {local["observed"]} 份，正好在参照范围 {limits(local["bounds"])} 份的上界。与表 3 的区别在于，此处查找的是“沟通”，不限于能力短语。</p>''',
    f'''<p>Among the {bothroles["n"]} advertisements with at least one role term in each section, the observed count remains {bothroles["observed"]}. The mean rises to {dec(bothroles["expected"])} (range {limits(bothroles["bounds"])}). Only {bothroles["variableAds"]} advertisements fall in strata where the count can vary. Part of the original difference may reflect whether both sections mention any participants at all.</p><p>A second check narrows the span in both sections of all {W["both"]} advertisements. Restricting both to sentences containing 沟通 yields {broad["observed"]} advertisements with a shared term (range {limits(broad["bounds"])}). For shorter segments, the count of {local["observed"]} lies at the upper endpoint of the range ({limits(local["bounds"])}). This comparison takes any occurrence of 沟通 as its starting point. Table 3 requires a skill phrase.</p>'''),'screen-only')
    pages.append(sheet(6,l('同一岗位的两栏怎样彼此联系？','The recurrence of role terms'),sixth))

    QG=QA['all']['core']; WB=QA['all']['broad']; extra=QA['expanded_only']
    fm=extra['team_forms']; tm=extra['terms']['团队']; dept=extra['terms']['部门']
    seventh=l(f'''<p class="lead-study">任职要求把“沟通”归给应聘者个人。至于这一能力用在何种交涉中，线索往往留在短语之外。</p>
    <p>回到交期的例子。向客户解释延期，要讲清一个已经作出的决定。同客户商定新的交期，则要参与决定。两个岗位都可以要求应聘者说得清楚，却可能只允许其中一个人作出承诺。</p>
    <p>{ref("u","Urciuoli（2008）")}关于技能的论述引出一个问题。一项共同完成的活动被写成个人属性后，原来的工作关系还剩下多少？两栏用词的差异支持 H1。但职责写明交谈对象时，能力短语没有比重排预期更常出现（H2）。仅凭栏目差异，无法断言撰写者把某项职责改写成了选人标准。</p>
    <p>同一份广告的两栏更常复现相同称谓（H3）。不过，在能力短语所在句复现称谓的 {sent0["observed"]} 份广告中，{sent0["observed"]-narrow0["observed"]} 份要跨过逗号或顿号才能建立这层联系。把整句当作一个单位，很容易把并列的要求读成对同一项工作的说明。</p>
    <h3>“团队”在句中指什么？</h3>
    <p>仍读这 {F["q"]} 份广告的短分句，将词表从 {QA["term_counts"][0]} 项扩大到 {QA["term_counts"][1]} 项。称谓与能力短语出现在同一短分句的广告从 {QG["roles"]} 份增至 {WB["roles"]} 份。新增的 {extra["n"]} 份中，{dept} 份写到“部门”，{tm} 份写到“团队”。这 {tm} 份都有“团队协作”“团队合作”“团队意识”或“团队精神”这样的搭配。“与团队沟通”把团队写成交谈对象。“团队协作”同“沟通能力”并列时，写下的往往是雇主对人选的又一项要求。</p>
    <p>{ref("daly","Daly、Groes 与 Jensen（2025）")}把丹麦招聘广告与劳动者报告的技能相匹配，发现广告有助于判断一类技能是否用于工作。本文追问的是，同一技能标签下的工作究竟有何不同。若只留下“沟通”这个标签，解释延期与协商改期就很难再区分。保留动词、对象和所在栏目，研究者才有可能重新比较这两种职责。</p>
    <p>要区分按职责拟定要求和沿用模板两种解释，可以追踪同一岗位从“解释延期”改为“协商改期”时，任职要求是否随之修改。至于谁实际有权承诺改期，还须有劳动者一侧的记录。</p>''',
    f'''<p class="lead-study">The requirement for ‘good communication skills’ locates competence in the applicant. Evidence of the relationship in which that competence is to be exercised often lies outside the phrase itself.</p>
    <p>To explain a delay to a customer is to convey a decision already taken. To negotiate a new delivery date is to have a part in making it. Both jobs might call for clarity of expression. Only one might carry the authority to make a commitment.</p>
    <p>{ref("u")} invites us to consider what remains of a joint activity when it figures as an attribute of an individual. The contrast between duties and requirements (H1) is consistent with such a shift. Yet duties that specify a counterpart are paired with a skill phrase about as often as one would expect under reassignment (H2). The difference between sections alone gives us little reason to infer that a writer derived a criterion of selection from a particular duty.</p>
    <p>Role terms do recur across sections more often than expected (H3). Of the {sent0["observed"]} advertisements in which the term recurs in a sentence specifying the skill, {sent0["observed"]-narrow0["observed"]} place a comma or an enumeration comma between the two expressions. A single sentence may list several qualifications.</p>
    <h3>When does ‘team’ name a counterpart?</h3>
    <p>Holding the {F["q"]} advertisements and the segment boundaries constant, I expanded the list of role terms from {QA["term_counts"][0]} to {QA["term_counts"][1]}. The number of advertisements with a role term in the same short segment as the skill phrase rose from {QG["roles"]} to {WB["roles"]}. Of the {extra["n"]} additional matches, {dept} involved 部门 (department) and {tm} involved 团队 (team). In all {tm} cases, 团队 occurred in an expression denoting teamwork, team spirit or awareness of the team. In 与团队沟通 (‘communicate with the team’), the team is the addressee. In 团队协作 (‘teamwork’), it forms part of a second criterion of selection.</p>
    <p>Matching Danish advertisements to workers’ accounts of their main skills, {ref("daly","Daly, Groes and Jensen (2025)")} find that the mention of a skill is informative about its use at work. That finding leaves open how much the activities grouped under a single heading have in common. A single indicator for communication would obscure the distinction between explaining a delay and renegotiating a deadline. Retaining the verb, its complement and the section in which they occur preserves that distinction for analysis.</p>
    <p>Successive drafts of a vacancy notice could help distinguish a requirement derived from the duties from one retained by convention. If a job comes to involve renegotiating delivery dates, does the wording of the requirement change? Establishing who could actually promise a new date would require evidence from the people doing the work.</p>''')
    team_rows=[(w,en,fm[w])for w,en in [('团队协作','Team collaboration'),('团队合作','Teamwork'),('团队意识','Team awareness'),('团队精神','Team spirit')]]
    seventh+=more(l('扩展词表后的逐项计数','Counts for the additional terms'),table(l(['搭配','广告数'],['Form','Gloss','Ads']),[[w,v] if zh else [w,en,v]for w,en,v in team_rows],'team',l('在新增的广告中，“团队”参与了哪些搭配？','Compounds containing 团队 in the additional matches'))+l(f'''<p class="e-note">本项回查由表 3 的结果引出，只改变词表，不要求职责栏中也复现该词。扩展表另含“部门”“团队”“人员”“机构”等宽泛称谓。即使只看能力短语恰好出现一次的 {QA["once"]["core"]["n"]} 份，扩表前后的计数仍是 {QA["once"]["core"]["roles"]} 份和 {QA["once"]["broad"]["roles"]} 份。上表为字面搭配计数，未给整句指定唯一释义。</p>''',f'''<p class="e-note">This supplementary check followed the results in Table 3. It varies the lexicon alone and does not require the term to recur in the duties. Additions include generic references to departments, teams, personnel and institutions. Among the {QA["once"]["core"]["n"]} advertisements with exactly one skill phrase in the requirements the corresponding counts remain {QA["once"]["core"]["roles"]} and {QA["once"]["broad"]["roles"]}. The table records strings, allowing for other readings of each sentence.</p>'''),'screen-only')
    pages.append(sheet(7,l('从一项交涉到一项资格','What a skill requirement leaves open'),seventh))

    dep=S['dependence']
    hf=addr("https://huggingface.co/datasets/Shifat2110724169/job-market-intel-corpus","Job Market Intel Corpus")
    hub=addr("https://github.com/zeitvex/JobResearchHub","JobResearchHub")
    audit=l(f'''<p>{hf} 的 {f(sources["51job"]["all"])} 份前程无忧广告有发布日期，缺雇主名。{hub} 的 BOSS 直聘与猎聘广告各 {f(sources["boss"]["all"])} 份，有雇主名，缺发布日期，科技企业较集中。两份归档的取样方式不同，无法由此推断平台差异或劳动力市场的总体比例。</p>
    <p>正文虽经去重，多份广告仍可能对应同一个职位空缺。职位按标题规则归类，配对样本中 {W["both"]-S["classified"]["n"]} 份无法归类的广告按平台分别成组。H1 按雇主名整组重抽 {f(M["draws"])} 次，{A["missing"]} 份缺名记录各自成组，合计 {A["clusterCount"]} 组。H2 根据各组的超几何分布精确计算。H3 枚举组内可能配对计算均值，另重排 {f(Y["draws"])} 次估计分位数。每次重排都允许要求栏留在原位。</p>
    <p>词表识别字样。同一称谓可能指不同的人，近义词可能漏计。两栏是否复现称谓，不能代替对语义的判断。复核材料提供规则、汇总数据和脚本，未收录原始广告。</p>''',
    f'''<p>{hf} supplies {f(sources["51job"]["all"])} 51job advertisements with dates but no employer names. {hub} supplies {f(sources["boss"]["all"])} each from BOSS Zhipin and Liepin, with employer names but no posting dates. Technology firms are prominent in the latter archive. Differences in selection preclude estimates of platform effects or market prevalence.</p>
    <p>Distinct texts can describe the same vacancy. I classify posts by title and retain the {W["both"]-S["classified"]["n"]} unclassified cases in separate strata by platform. For H1, I draw {f(M["draws"])} bootstrap samples from {A["clusterCount"]} employer clusters, treating each of the {A["missing"]} unnamed records as a singleton. For H2, I convolve the hypergeometric distributions of the strata. For H3, I compute the mean over all possible pairings within strata and estimate quantiles from {f(Y["draws"])} permutations. A section may return to its original position.</p>
    <p>The rules match strings. A recurring term can denote different people, and synonyms can escape detection. The accompanying files include aggregate data, rules and code. The archive texts are not redistributed.</p>''')
    supplement=l(f'''<p>重排的参照范围回答的是，保留分组和各栏措辞，重新配对会得到多少份。重抽区间则反映，若整组抽取同名雇主，估计会怎样变化。配对样本中 {A["missing"]} 份缺雇主名，可能低估同一家企业重复用语的影响。</p>
    <p>每次重抽都按新的分组构成重算参照均值。将原配数减去参照均值，再除以当次广告数，H2 的差值为 {dec(dep["pp"][0])} 个百分点，95% 区间为 {interval(dep["bounds"][0])}。H3 按整栏计，差值为 {dec(dep["pp"][1])} 个百分点，区间为 {interval(dep["bounds"][1])}。两项检验使用的指标不同，差值大小不能用来衡量两种机制孰强孰弱。</p>
    <p>在 {Z["cells"]} 个分组中，H2 有 {Z["variableCells"]} 组、H3 有 {Y["variableCells"]} 组能在重排时改变计数。组内重排保留了职业和来源的构成，未固定企业模板。重抽区间不包括分栏误差、称谓误判和档案选择造成的不确定性。</p>''',
    f'''<p>Permutation varies which requirements go with which duties, holding the texts and the strata fixed. The bootstrap varies the set of employers represented. The {A["missing"]} anonymous records may conceal further dependence within firms.</p>
    <p>For each resample I subtract the new permutation mean from the observed count and divide by the number of advertisements in the resample. The estimated difference is {dec(dep["pp"][0])} percentage points for H2 (95% interval {interval(dep["bounds"][0])}) and {dec(dep["pp"][1])} points for section-wide H3 (95% interval {interval(dep["bounds"][1])}). These contrasts concern different outcomes. Their magnitudes cannot establish the relative strength of the mechanisms.</p>
    <p>Of {Z["cells"]} strata, {Z["variableCells"]} permit variation in the H2 count and {Y["variableCells"]} in the H3 count. The permutations preserve occupational and platform composition without conditioning on firms’ templates. The intervals omit uncertainty from selection, parsing and classification.</p>''')
    audit+=more(l('重抽区间与重排范围的区别','Resampling and permutation'),supplement,'screen-only')
    audit+=more(l('归档来源与版本','Archive versions and selection'),l(f'''<p>2026 年 10 月 26 日的本地研究样本。前程无忧记录按固定哈希顺序选取，所载发布日期为 2026 年 10 月 4 日至 22 日。其余两组按来源及职类配额选取。归档的抓取日期不作为招聘发布日期。没有逐一回访招聘原页，语料的选取和处理见复核材料。</p>''',f'''<p>The local sample dates from 26 October 2026. The 51job subset was selected by deterministic hash order. Its recorded posting dates range from 4 to 22 October 2026. The other two subsets follow source and job-group quotas. Collection dates are not treated as posting dates. Original vacancy pages have not been individually rechecked. The accompanying files document selection and processing.</p>'''),'screen-only')


    audit+=f'<h3 class="refs-label">{l("参考文献","References")}</h3><ol class="bibliography">'
    for k,(_,yr,auth,v,loc,url)in refs.items():
        audit+=f'<li lang="en">{auth} {yr}. {addr(url,v)} {loc}</li>'
    audit+='</ol>'
    audit+='<div class="article-close">'+tools()+f'<a href="#{lang}-1">{l("返回篇首","Back to the article")}{icons["arrow-up"]}</a></div>'
    pages.append(sheet(8,l('资料范围与复核','Data, inference and sources'),audit))
    return nav, pages

def react_style(match):
    # The manuscript only sets percentage lengths for its chart marks.
    values = {}
    for item in match[1].split(';'):
        key, value = item.split(':')
        if key not in ('--bar-height', 'left', 'width') or not re.fullmatch(r'[0-9.]+%', value):
            raise ValueError(item)
        values[key] = value
    return 'style={' + json.dumps(values) + (' as CSSProperties' if '--bar-height' in values else '') + '}'

def render(lang):
    nav, chapters = article(lang, {
        'chevron-down': '<ChevronDown aria-hidden="true" />',
        'arrow-up': '<ArrowUp aria-hidden="true" />',
    })
    body = '\n'.join(chapters).replace(' class="', ' className="')
    body = body.replace('stroke-width=', 'strokeWidth=').replace('stroke-linecap=', 'strokeLinecap=')
    body = re.sub(r'style="([^"]+)"', react_style, body)
    # The PDF uses running folios. The website has its own header and navigation.
    body = re.sub(r'<div className="folio(?:-end)?">.*?</div>', '', body)
    body = re.sub(r'(?=<(?:section|details|summary|figure|p|h[1-3]|div|table|tr|li|ol|button)\b)', '\n    ', body)
    body = '\n'.join(line.rstrip() for line in body.splitlines() if line.strip())
    return """// Generated by research/communication-2026-12/render.py from public aggregates.
import type { CSSProperties } from "react";
import { ArrowUp, ChevronDown } from "lucide-react";
import { WloIllustration } from "../design-symbols";
import { Downloads, type ReadingProps } from "./edition";

export const chapters = """ + json.dumps(nav, ensure_ascii=False) + """ as const;

export function Chapters({choice, select}: ReadingProps) {
  return <>
""" + body + """
  </>;
}
"""

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    for language in ('zh', 'en'):
        target = ROOT / 'components' / 'communication' / f'{language}.tsx'
        text = render(language)
        if check:
            if text != target.read_text(encoding='utf-8'):
                raise SystemExit(f'{target.name} differs from the manuscript and public data')
        else:
            target.write_text(text, encoding='utf-8')
        print(language, 'verified' if check else 'rendered', hashlib.sha256(text.encode()).hexdigest())
