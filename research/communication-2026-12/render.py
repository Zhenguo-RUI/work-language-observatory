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
    S, QA, X, locations, reading = (
        json.loads(archive.read(f'research/aggregates/{key}.json'))
        for key in ('stats', 'qualification', 'windows', 'position', 'reading')
    )
V=X['otherVerbs']
M=S['meta']; W=M['counts']; A=S['main']; F=A['a']; B=A['b']
P=S['permutations']['main']; R=S['roles']['main']
Z=P['base']['stratum']
exact=reading['counts']
Y=exact['full']; both=exact['both']; eligible=exact['opportunity']; skill_both=exact['skillBoth']
follow=reading['follow']; with_phrase=follow['withSkill']; without_phrase=follow['withoutSkill']
assert (with_phrase['n'],without_phrase['n']) == tuple(Z['four'][:2])
assert with_phrase['same']==0 and follow['cues']['sharedShort']==1
assert both['observed']==Y['observed']==both['attainable'][1]
assert both['atMaximum']==both['variableCells'] and skill_both['observed']==X['windows']['section']['observed']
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
'gar':('Garzone','2018','Garzone, Giuliana Elena.','Job Advertisements on LinkedIn. Generic Integrity and Evolution.','<i>Lingue e Linguaggi</i> 26, 197–218.','https://doi.org/10.1285/i22390359v26p197'),
'gs':('Grimmer & Stewart','2013','Grimmer, Justin, and Brandon M. Stewart.','Text as Data: The Promise and Pitfalls of Automatic Content Analysis Methods for Political Texts.','<i>Political Analysis</i> 21 (3), 267–297.','https://doi.org/10.1093/pan/mps028'),
'mo':('Mo et al.','2026','Mo, Yiqing, Anqi Wang, and Lixing Li.','人工智能技术重塑劳动技能需求——基于在线招聘数据的发现.','<i>China Economic Quarterly</i> 26 (3), 811–830.','https://nsd.pku.edu.cn/docs/2026-07/35bbe61dfd924c63a677e50c7f90f375.pdf#page=7'),
'nel':('Nelson','2020','Nelson, Laura K.','Computational Grounded Theory: A Methodological Framework.','<i>Sociological Methods &amp; Research</i> 49 (1), 3–42.','https://doi.org/10.1177/0049124117729703'),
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
    abstract=l(f'''<p>招聘广告要求的“沟通能力”，概括了职责里写的哪一项交涉？在 {f(M["raw"])} 份中文招聘广告中，{f(M["split"])} 份能分出职责和要求，{W["both"]} 份两栏都写到“沟通”。其中，能力短语出现在 {F["q"]} 份要求栏和 {F["d"]} 份职责栏。职责符合点名对象句式的 {B["d"]} 份里，{Z["observed"]} 份在要求中列出能力短语，与同类岗位间互换要求栏的预期（{dec(Z["expected"])} 份）接近。这 {Z["observed"]} 份要求都没有复用该对象的称谓。放宽到整栏，{Y["observed"]} 份广告两栏写到同一称谓。只在两栏各有称谓的 {both["n"]} 份中重排，均值已达 {dec(both["expected"])} 份。称谓的复现与两栏共享的业务背景相容。要判断这项能力指向谁，还得看称谓在句中同哪个动作相连。</p>''',
    f'''<p>Which of the exchanges described in a job advertisement does a requirement for communication skills summarise? Of {f(M["raw"])} Chinese advertisements, {f(M["split"])} distinguish duties from requirements and {W["both"]} mention 沟通 (<i>gōutōng</i>, communication) in both. A skill phrase occurs in {F["q"]} requirements sections and in one description of duties. Of {B["d"]} advertisements in which the duties name a counterpart under a word-order rule, {Z["observed"]} specify the skill, close to the {dec(Z["expected"])} expected under stratified reassignment. None of those {Z["observed"]} repeats the term for that counterpart in the requirements. A broader search finds a shared role term in {Y["observed"]} advertisements. Restricting reassignment to the {both["n"]} with a role term on each side raises the expected count to {dec(both["expected"])}. A common setting may account for shared vocabulary. Identifying an interlocutor requires evidence of how the term figures in the action described.</p>''')

    summary=more(l('摘要','Abstract'),abstract,'study-abstract')
    first=hero+summary+l(f'''<p class="lead-study">一份广告让应聘者跟客户确认服务需求，要求栏列了沟通能力，还提到项目经理。谁需要这项能力，又要同谁沟通？</p>
    <p class="e-note">此例及第 5、7 节的个案据归档文字释义。第 3 节用拟写例句说明计数规则。</p>
    <p>{ref('deming','Deming 与 Kahn（2018）')}用招聘广告里的关键词比较企业对技能的需求。{ref('chang','Chang 与 Wu（2026）')}研究前程无忧的广告时，将沟通和协作分别计数。这种区分回答了哪些岗位提到哪类技能。若想知道一个岗位要求的沟通能力究竟用在何处，还须在同一份广告里找到把能力和任务联系起来的文字。</p>
    <p>两份归档共有 {f(M["raw"])} 份广告，其中 {f(M["body"])} 份正文出现“沟通”。另按栏目标题筛选，无论正文用词如何，共有 {f(M["split"])} 份能分出工作职责与任职要求。图 1 以这 {f(M["split"])} 份为分母。</p>''',f'''<p class="lead-study">One advertisement asks the successful applicant to establish what services a client needs. Its requirements mention communication skills and refer to a project manager. Which of these people is to exercise the skill, and with whom?</p>
    <p class="e-note">The opening case and the readings in Sections 5 and 7 paraphrase archived advertisements. Section 3 uses constructed examples to illustrate the rules.</p>
    <p>{ref('deming','Deming and Kahn (2018)')} use keywords in job advertisements to compare skill demand across firms. Studying advertisements on the Chinese recruitment platform 51job, {ref('chang','Chang and Wu (2026)')} distinguish communication from collaboration. These measures allow a comparison of the skills advertised for different jobs. To identify the task to which a particular qualification refers, we need evidence linking passages within a single advertisement.</p>
    <p>Of the {f(M["raw"])} advertisements in two archives, {f(M["body"])} contain 沟通. Figure 1 covers all {f(M["split"])} advertisements in which duties and requirements can be distinguished, whether or not the word occurs.</p>''')+first_plot()
    first+=l(f'''<p>“沟通”只见于要求栏的有 {W["qOnly"]} 份，只见于职责栏的有 {W["dOnly"]} 份。前一组看似只有要求、没有相应的任务。然而其中 {V["other"]} 份的职责栏出现了“回访”“协商”“对接”等动词，{V["otherAndRole"]} 份还在同一短分句中提到了“客户”等称谓。职责中的交往有时可以用比“沟通”更具体的动作来表达。</p>
    <p>下文把问题收窄到<strong>两栏都出现“沟通”的 {W["both"]} 份广告</strong>。用词相同的情况下，要求栏保留了多少职责中提到的工作关系？</p>''',
    f'''<p>In {W["qOnly"]} advertisements, 沟通 occurs only in the requirements. In {W["dOnly"]}, it occurs only in the duties. The first group might seem to specify a skill without a corresponding task. Yet {V["other"]} of those advertisements use verbs such as 回访 (follow up) or 协商 (negotiate) in the duties. In {V["otherAndRole"]}, one of the verbs occurs in the same short segment as a role term such as 客户 (customer). The duties can specify an interaction without using the general term.</p>
    <p>I restrict the comparison to the <strong>{W["both"]} advertisements that use 沟通 in both sections</strong>. Once the word is held constant, how much of the relationship described in the duties is recoverable from the requirements?</p>''')
    pages=[sheet(1,name,first)]

    second=l(f'''<p>{ref("w","威廉斯（1983）")}在《关键词》导言中把词义的分歧放回人们使用这些词的社会关系中。“沟通”在招聘广告里有一个特别之处。客户和员工要共同完成的事，在录用时却由求职者一人证明自己擅长。{ref("u","Urciuoli（2008）")}指出，技能词可以把人与人之间的交往归到个人名下，而这个人究竟要做什么，仍有很大的解释余地。</p>
    <p>还有一种更简单的解释。{ref("gar","Garzone（2018，第 203–204 页）")}在分析网上招聘广告时，区分了说明岗位职能和勾勒人选形象两种写作任务。即使许多岗位沿用相同的要求，两栏也会有显著的措辞差别。要说某一项要求概括了本岗位的交涉，就要看它同原配职责的联系，能否超过它同其他相似岗位的联系。</p>''',
    f'''<p>In the introduction to <i>Keywords</i>, {ref("w","Williams (1983)")} locates disagreements over meaning in the social relations in which words are used. Recruitment poses a particular puzzle. An exchange takes at least two parties, yet only the applicant has to demonstrate a capacity for it. As {ref("u")} argues, the language of skills can make social conduct an attribute of a person while leaving considerable latitude as to what that person does.</p>
    <p>The form of the advertisement offers a rival explanation. {ref("gar","Garzone (2018, pp. 203–204)")} distinguishes specifying the function of a post from outlining the profile of a candidate. The vocabulary of the two sections could differ even if an employer used identical selection criteria for many posts. A stronger claim, that a criterion summarises a particular exchange, calls for a comparison with the criteria attached to similar jobs.</p>''')
    second+=numbered('RQ1',l('同一个词在两栏中分别怎样使用？','How does the use of 沟通 vary by section?'),
       l('<b>H1　栏目分工。</b>若要求侧重评价人选、职责侧重说明工作，表示能力的短语应更常见于要求栏，点明沟通对象的句式应更常见于职责栏。两项预期分别检验。',
       '<b>H1.</b> If the sections distinguish the attributes of applicants from the tasks of a post, skill phrases should occur more often in the requirements. Constructions naming the other party to an exchange should occur more often in the duties. I examine each prediction in turn.'))
    second+=numbered('RQ2',l('职责写明同谁沟通时，要求栏是否更常列出沟通能力？','Is a reference to communication skills more likely when the duties name a counterpart?'),
       l('<b>H2　任务与要求的对应。</b>若能力短语经常概括职责中写明的交涉，这两种写法在原广告中同时出现的次数，应当高于在同类岗位间随机交换要求栏后的预期。仅凭栏目分工，推不出这一结果。',
       '<b>H2.</b> If the skill phrase regularly summarises an exchange with a specified party, the two constructions should co-occur more often in the original advertisements than we would expect if requirements were randomly reassigned among comparable posts. H1 alone makes no such prediction.'))
    second+=numbered('RQ3',l('两栏是否倾向于提到同一种人？','Do the two sections tend to name the same kinds of participants?'),
       l('<b>H3　称谓复现。</b>同一份广告的两栏应比重新配对的两栏更常用到同一称谓。随后再追问，若两栏本来就各有称谓，这个差距还剩多少？',
       '<b>H3.</b> The original pairs should share a role term more often than reassigned pairs. A subsequent check asks how much of the contrast remains when each section already contains a role term.'))
    second+=l('''<p class="scope-line">这是一项探索性研究。早期计数已显示栏目差异。看到两种写法的同现数后，本文引入重排检验，随后才提出角色复现的假设。三项判断均在原样本上考察。</p>''',
    '''<p class="scope-line">The analysis is exploratory. Initial counts had already revealed the difference between sections. I introduced the permutation comparison after observing the joint frequency of the two constructions. The result of that comparison prompted H3. None of the hypotheses has been tested on a fresh sample.</p>''')
    pages.append(sheet(2,l('何以认定一项要求概括了具体工作？','When does a qualification summarise a task?'),second))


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
    <div class="syntax-card"><small>{l("点明沟通对象的句式","Explicit counterpart")}</small><div lang="zh-CN">与<mark>客户</mark>沟通交期</div><p>{l("用“与”“跟”等介词引出角色称谓，后面出现“沟通”。允许“保持”“及时”等修饰语。","‘Discuss delivery dates with a customer.’ A preposition introduces the other party before the string 沟通. A limited set of intervening modifiers is permitted.")}</p></div></div>'''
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

        def ci(v):return f'[{v[0]:.1f}, {v[1]:.1f}]'
        acc=ci([-a["interval"][1],-a["interval"][0]])
        return l(f'能力短语在要求栏的出现率比职责栏高 {-a["pp"]:.1f} 个百分点，95% 重抽区间为 {acc}。点明对象的句式在职责栏多 {b["pp"]:.1f} 个百分点，区间为 {ci(b["interval"])}。',f'The skill phrase is {-a["pp"]:.1f} percentage points more frequent in requirements (95% bootstrap interval {acc}). The counterpart construction is {b["pp"]:.1f} points more frequent in duties (95% interval {ci(b["interval"])}).')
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
    fifth=l(f'''<p>职责栏符合对象句式的 {Z["row"]} 份广告中，{d13} 份在要求栏列出能力短语。其余 {nrest} 份中有 {r13} 份这样写。两组的比例很接近，分别为 {d13/Z["row"]*100:.1f}% 和 {r13/nrest*100:.1f}%。</p>
    <p>如果把相似岗位的任职要求对调，能否得到同样多的配对？本文固定职责栏，在同一平台、同一职位大类内随机调换整栏要求。每组中两种写法各自的出现次数保持不变。</p>''',
    f'''<p>Of the {Z["row"]} advertisements whose duties match the counterpart construction, {d13} specify communication skills in the requirements ({d13/Z["row"]*100:.1f}%). The proportion is similar in the remaining advertisements ({r13} of {nrest}, or {r13/nrest*100:.1f}%).</p>
    <p>Would assigning these requirements to comparable posts yield as many matches? I hold the duties fixed and randomly reassign entire requirements sections within strata defined by platform and occupational group. This preserves the frequency of each construction in each stratum.</p>''')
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
    fifth+=title(l('职责里的沟通对象，在要求栏里怎样出现？','Who recurs in the requirements?'))
    fifth+=l(f'''<p>在这 {B["d"]} 份广告中，职责栏每份只命中一次对象句式。{with_phrase["customer"]+without_phrase["customer"]} 份写客户，另两份分别写供应商和设计师。我逐份查找要求栏是否沿用这一称谓，再看它在句中指谁。依照 {ref("nel","Nelson（2020）")} 的区分，回看同一批材料可以修正解释，确认发现还需要独立的证据。</p>''',
    f'''<p>Each of the {B["d"]} advertisements contains one qualifying construction in the duties. It names 客户 (a client or customer) in {with_phrase["customer"]+without_phrase["customer"]} cases, 供应商 (a supplier) in one and 设计师 (a designer) in one. I traced each term into the requirements and examined its use there. In {ref("nel","Nelson’s (2020)")} terms, returning to the same texts can refine the interpretation. Confirmation would require independent evidence.</p>''')
    fifth+=table(l(['能力短语','份数','原称谓','仅其他称谓','均无'],['Skill phrase','Ads','Same','Other only','None']),
        [[label,g['n'],g['same'],g['differentOnly'],g['none']] for label,g in zip(l(['有','无'],['Present','Absent']),[with_phrase,without_phrase])],
        'follow',l('细读　要求栏是否沿用这一称谓？','Close reading　Does the term recur in the requirements?'))
    fifth+=l(f'''<p class="e-note">“均无”指要求栏没有词表中的任何称谓。下文按原文释义，保留用于辨义的短词。</p>
    <p>列出能力短语的 {with_phrase["n"]} 份广告，要求栏都没有沿用原称谓。其中两份出现了别的称谓，写的都是“项目经理”。开篇那份广告要应聘者跟客户确认需求，又问他是否做过项目经理、能否独立担任这一职务。另一份也在职责里写客户，在要求里写项目经理的资格和经历。两份要求说的都是应聘者本人。</p>
    <p>称谓消失了，有时仍能从别处认出这项工作。一份广告的职责是通过电话给客户提供咨询，要求栏优先考虑有电话客服或销售经验的人。两栏反复出现的是“电话”。这里延续下来的是联系客户的方式。</p>
    <p>没有列出能力短语的 {without_phrase["n"]} 份中有 {without_phrase["same"]} 份沿用“客户”，用法各异。跟进订单的那份要求能同客户口头交流，动词换了，交谈双方仍在。另一份要求熟悉开发新客户的流程，“客户”是开发的对象。物流岗位要求同客户和团队合作，合作还可以包括交谈以外的工作。只查“客户”，这三份会得到相同的结果。</p>''',
    f'''<p class="e-note">“None” means that no listed term occurs anywhere in the requirements. The readings paraphrase the advertisements, retaining individual words where the distinction turns on them.</p>
    <p>None of the {with_phrase["n"]} advertisements specifying the skill repeats the original term in the requirements. The only other term to appear there is 项目经理 (project manager), in two advertisements. The opening case asks whether the applicant has managed projects and could do so independently. The second also mentions a client in the duties and specifies a project manager’s credentials and experience in the requirements. In both cases the project manager is the applicant.</p>
    <p>A task can leave a trace even when the term disappears. One advertisement describes advising customers by phone and gives preference to applicants with experience in telephone support or sales. What recurs is the medium of contact, 电话 (telephone).</p>
    <p>Of the {without_phrase["n"]} advertisements without a skill phrase, {without_phrase["same"]} repeat 客户 in the requirements. One post involves following up orders. It calls for someone who can converse fluently with customers. The verb changes to 交流 (converse), but the interlocutor is still explicit. In another, candidates must know how to acquire new clients. In a logistics post, they must cooperate with clients and a team. A count of 客户 treats these uses alike.</p>''')
    fifth+=more(l('其余广告与句式的边界','The other cases and the limits of the rule'),l(f'''<p><b>其余 {with_phrase["none"]-1} 份有能力短语、要求栏无称谓的广告。</b>一份职责写收集客户对产品和服务的反馈，要求把沟通协调和团队合作并列。另一份职责点名设计师，要求列出沟通协调能力。还有两份把客户需求转为产品需求，要求都提到沟通能力。两份职责最长的相同片段有 {follow["commonRun"]} 个连续字符，可能沿用了相同表述。</p>
    <p>余下一份的职责栏用“擅长”评价同客户通电话的本领。这条命中说明，栏目标题只能标出文字摆放的位置。评价人选的话也可能出现在职责里。</p>
    <p><b>没有命中能力短语，亦未复用原称谓的 {without_phrase["n"]-without_phrase["same"]} 份。</b>一份写跟进线上咨询，要求提到服务意识。另一份写协助员工接触潜在客户，要求中的“领导”指领导能力。最后一份写维护同供应商的沟通渠道。“沟通”在这里修饰“渠道”，整句要求维护一种联系。词序规则把它和一次具体交谈计在了一起。</p>''',
    f'''<p><b>The other {with_phrase["none"]-1} cases with a skill phrase and no listed role in the requirements.</b> One describes gathering client feedback on goods and services. Its requirements couple communication and coordination with teamwork. Another names a designer in the duties and specifies communication and coordination skills in the requirements. Two others describe translating client needs into product requirements. Their duties share a run of {follow["commonRun"]} characters, suggesting possible reuse of wording.</p>
    <p>The remaining case uses 擅长 (be good at) to assess proficiency in speaking to clients by phone. The evaluation appears under duties. A heading locates a passage but cannot settle what the passage does.</p>
    <p><b>The remaining {without_phrase["n"]-without_phrase["same"]} cases without a match on either criterion.</b> One pairs online enquiries with a service orientation. Another concerns helping staff approach prospective clients. The term 领导 in the requirements denotes leadership ability. In the last, 沟通 modifies 渠道 (channel). The duty is to maintain a channel of communication with a supplier. The rule counts maintaining this channel just as it would count a conversation.</p>'''),'case-notes')
    pages.append(sheet(5,l('同一份广告中，两种写法是否更常并存？','Do the two constructions co-occur more often than expected?'),fifth))

    def role_block(k,name):
        v=exact[k]
        vmax=math.ceil(max(max(t['bounds'][1],t['observed']) for tag,t in exact.items() if tag!='opportunity')/5)*5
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
    reduced=exact['drop']; fixed=exact['fixedDrop']; fresh=exact['freshDrop']
    sixth=l(f'''<p class="lead-study">“客户”可以指交谈对象，也可以出现在开发客户的要求中。H3 先放下这个区别，只问两栏有没有用到同一个称谓。在 {W["both"]} 份广告中，{Y["observed"]} 份有，按平台和职位大类重排的均值为 {dec(Y["expected"])} 份。</p>
    <p>这里有两层问题。两栏各有称谓，才有重合的可能。暂且不管两栏写的是谁，满足这个前提的原配有 {eligible["observed"]} 份，多于重排预期的 {dec(eligible["expected"])} 份。先固定这个前提，原配是否仍然更常用到同一个称谓？</p>
    <p><strong>只在这 {both["n"]} 份广告内分组交换要求栏，{both["observed"]} 份原配重合所对应的均值升到 {dec(both["expected"])} 份，参照范围为 {limits(both["bounds"])} 份。</strong>这一次原配比均值多约 {round(both["observed"]-both["expected"])} 份。两次重排允许交换的广告不同，不能把均值的变化折算成某个原因所占的比例。</p>''',
    f'''<p class="lead-study">A job may involve speaking to existing clients or winning new ones. H3 sets that distinction aside. In {Y["observed"]} of the {W["both"]} advertisements, the two sections share at least one role term. Reassigning requirements within platform and occupational group gives a mean of {dec(Y["expected"])}.</p>
    <p>Two features of an advertisement enter this comparison. A match is possible only if each section mentions someone. Even allowing the terms to differ, {eligible["observed"]} original pairs meet this condition, against {dec(eligible["expected"])} expected. Among those pairs we can then ask whether the particular terms coincide.</p>
    <p><strong>Restricting reassignment to those {both["n"]} advertisements leaves {both["observed"]} observed matches against a mean of {dec(both["expected"])} and a reference range of {limits(both["bounds"])}.</strong> The excess is now about {round(both["observed"]-both["expected"])} advertisements. The restriction changes which sections can be paired. The difference between the two means therefore cannot tell us how much of the original excess arose from either feature.</p>''')
    sixth+=controls('span',l('改变样本或查找范围','Sample or search span'),
        l(['全部','两栏有称谓','另有能力短语','去掉客户','同句','同分句'],
          ['All pairs','Both name roles','Plus skill phrase','Omit 客户','Sentence','Segment']))
    sixth+=panels('span',[role_block(k,lab) for k,lab in [
        ('full',l('配对样本，查两栏全文','All paired advertisements, entire sections')),
        ('both',l('仅在两栏各有称谓的广告中重排','At least one term in each section, whether or not the terms agree')),
        ('skillBoth',l('两栏各有称谓，且要求栏另有能力短语','A term in each section and a skill phrase in the requirements')),
        ('drop',l('回到全部配对广告，从两栏词表中去掉“客户”','All pairs, omitting 客户 from both inventories')),
        ('sentence',l('全部配对广告，两栏都只查含“沟通”的句子','All pairs, sentences containing 沟通 in each section')),
        ('clause',l('全部配对广告，两栏都只查含“沟通”的短分句','All pairs, short segments containing 沟通 in each section'))]])
    sixth+=l(f'''<p class="e-note">蓝点为原配数，竖线为重排均值，色带标出重排分布的第 2.5 至 97.5 百分位。每份广告至多计一次。</p>
    <p>约 {round(both["observed"]-both["expected"])} 份的差距在这批材料中有多大？{both["cells"]} 组里，{both["cells"]-both["variableCells"]} 组无论怎样调换，合计都贡献 {both["fixedHits"]} 份。其余 {both["variableCells"]} 组共 {both["variableAds"]} 份广告，每一组的原配数都达到了该组可能的最大值。因而 {both["observed"]} 只比参照范围上沿多一份，也是这些条件下能达到的上限。</p>
    <p>如果再限定要求栏须列出能力短语，就只剩 {skill_both["n"]} 份。此时 {skill_both["observed"]} 份重合，均值为 {dec(skill_both["expected"])} 份，参照范围为 {limits(skill_both["bounds"])} 份。仅 {skill_both["variableCells"]} 组、{skill_both["variableAds"]} 份广告容许计数变化。越接近关于沟通能力的问题，可供比较的材料越少。</p>''',
    f'''<p class="e-note">The dot marks the observed count, the line the permutation mean and the band the 2.5th to 97.5th percentiles. Each advertisement counts at most once.</p>
    <p>How much room is there for an excess of four? Of the {both["cells"]} strata, {both["cells"]-both["variableCells"]} together contribute {both["fixedHits"]} matches under every permissible reassignment. The other {both["variableCells"]} strata contain {both["variableAds"]} advertisements. The original pairing attains the maximum in every one of them. A count of {both["observed"]} is just one above the upper reference quantile and also the largest possible count under these constraints.</p>
    <p>Requiring a skill phrase as well leaves {skill_both["n"]} advertisements. Their {skill_both["observed"]} matches fall within the range of {limits(skill_both["bounds"])} around a mean of {dec(skill_both["expected"])}. Only {skill_both["variableCells"]} strata, containing {skill_both["variableAds"]} advertisements, allow any variation. The comparison most pertinent to the skill claim has little scope to discriminate between pairings.</p>''')
    sixth+=tagged('H3',l('整栏比较支持称谓复现。缩到两栏各有称谓且要求栏列出能力短语的广告，重合数落在重排的参照范围内。单靠称谓复现，无法判断应聘者需要同谁沟通。','H3 finds support for lexical recurrence across whole sections. Among advertisements with a term in each section and a skill phrase in the requirements, the count falls within the reference range. A shared term alone cannot identify an interlocutor.'))
    sixth+=more(l('去掉“客户”后重选样本，结果怎样？','What changes if 客户 is excluded?'),l(
        f'''<p>从词表删去“客户”，保留全部 {reduced["n"]} 份广告时，原配 {reduced["observed"]} 份，均值 {dec(reduced["expected"])} 份。保留先前的 {fixed["n"]} 份时，原配仍为 {fixed["observed"]} 份，均值 {dec(fixed["expected"])} 份。若删词后重新筛选，两栏各有其他称谓的只有 {fresh["n"]} 份，原配 {fresh["observed"]} 份，均值 {dec(fresh["expected"])} 份，范围 {limits(fresh["bounds"])} 份。此时只有 {fresh["variableCells"]} 组、{fresh["variableAds"]} 份广告能改变计数。</p>
        <p>保留原词表，在 {both["n"]} 份中轮流去掉一个计数可变的组。余下各组的原配数始终高于各自合计的重排均值，差距为 {limits(list(map(dec,both["leaveOneVariableGap"])))} 份。该检查只问差距是否集中于某一组。</p>''',
        f'''<p>Omitting 客户 yields {reduced["observed"]} matches against a mean of {dec(reduced["expected"])} across all {reduced["n"]} pairs. Keeping the earlier {fixed["n"]} gives the same {fixed["observed"]} matches against {dec(fixed["expected"])}. Selecting afresh leaves {fresh["n"]} advertisements with other terms in both sections. The count is still {fresh["observed"]}, against {dec(fresh["expected"])} (range {limits(fresh["bounds"])}). Only {fresh["variableCells"]} strata containing {fresh["variableAds"]} advertisements permit variation.</p>
        <p>With the original list and the {both["n"]} eligible pairs, I also omit each variable stratum in turn. The remaining observed count exceeds its own permutation mean by {limits(list(map(dec,both["leaveOneVariableGap"])))} advertisements. This checks dependence on any one stratum.</p>'''),'term-sensitivity')
    sixth+=title(l('这个称谓离“沟通能力”有多近？','How close is the role term to the skill phrase?'),'scale-stone')
    ws=X['windows'];wide0=ws['section'];sent0=ws['sentence'];narrow0=ws['clause']
    sixth+=l(f'''<p>{ref("bolla","de Bolla 等（2019）")}考察词语的关联怎样随距离变化。这里用标点划定范围。回到要求栏写有能力短语的全部 {F["q"]} 份广告。职责读整栏，任一称谓都计入。要求栏先读整栏，再缩到写有能力短语的句子和短分句。</p>''',
    f'''<p>Following {ref("bolla","de Bolla et al. (2019)")} in asking how an association varies with distance, I return to all {F["q"]} advertisements specifying the skill. I retain the duties in full and restrict the search in the requirements first to sentences and then to short segments containing the phrase.</p>''')
    sixth+=table(l(['要求栏范围','有称谓','两栏复现','重排均值'],['Text read','Any role¹','Shared','Mean']),[[n,r['requirements_with_roles'],r['observed'],dec(r['expected'])]for n,r in zip(l(['整栏','短语所在句','所在短分句'],['Section','Sentence','Segment']),[wide0,sent0,narrow0])],'windows',l(f'表 3　以能力短语为中心 · n = {F["q"]}',f'Table 3　Text surrounding the skill phrase · n = {F["q"]}'))
    sixth+=l(f'''<p class="e-note">“有称谓”指在要求栏的指定范围内出现词表中的任一称谓。“两栏复现”另要求职责中也有该称谓。短分句在逗号、顿号处再切分。</p>
    <p>表 3 首行仍是那 {wide0["observed"]} 份重合。这次在 {F["q"]} 份中分组重排，没有称谓的栏目也参与交换，均值从 {dec(skill_both["expected"])} 降至 {dec(wide0["expected"])} 份。换个问法，若保留原配，只在要求栏里随机抽取同样多的句子，平均有 {dec(locations["sentence"]["uniform"]["expected"])} 份复现，实测为 {sent0["observed"]} 份。按短分句抽取，平均为 {dec(locations["clause"]["uniform"]["expected"])} 份，实测为 {narrow0["observed"]} 份。</p>''',
    f'''<p class="e-note">¹ Any term from the list within the indicated span of the requirements. A shared term must also appear in the duties. Short segments split sentences at commas and enumeration commas.</p>
    <p>The first row counts the same {wide0["observed"]} matches as before. The comparison now includes all {F["q"]} advertisements, even those with no listed term in one section. The permutation mean falls from {dec(skill_both["expected"])} to {dec(wide0["expected"])}. What if the pairs stay intact? For each advertisement I count the sentences containing the phrase and draw that many at random from the requirements. The mean is {dec(locations["sentence"]["uniform"]["expected"])} matches, against {sent0["observed"]} observed. For short segments the counts are {dec(locations["clause"]["uniform"]["expected"])} and {narrow0["observed"]}.</p>''')
    sixth+=l(f'''<p>从整句缩到短分句，{sent0["observed"]} 份中的 {sent0["observed"]-narrow0["observed"]} 份不再重合。余下的一份值得单独读。要求栏以“与”并列两项条件，一项是沟通能力，另一项是客户服务意识。“客户”修饰后一项。回到职责栏，客户确实是沟通对象，但“清晰”插在称谓和“沟通”之间，超出了对象规则允许的修饰语。这同一份广告让宽松的规则多读出了一层关系，也让严格的规则漏掉了一个对象。</p>''',
    f'''<p>Splitting at commas removes {sent0["observed"]-narrow0["observed"]} of the {sent0["observed"]} matches. In the remaining case, 与 (‘and’) joins two qualifications, communication skills and a commitment to customer service. 客户 modifies the second. In the duties, the client really is the interlocutor, but 清晰 (‘clearly’) intervenes before 沟通. It falls outside the rule’s list of modifiers. Proximity invites a false inference in one section of this advertisement. The stricter rule misses an explicit relation in the other.</p>''')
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

    pages.append(sheet(6,l('同一岗位的两栏怎样彼此联系？','The recurrence of role terms'),sixth))

    QG=QA['all']['core']; WB=QA['all']['broad']; extra=QA['expanded_only']
    fm=extra['team_forms']; tm=extra['terms']['团队']; dept=extra['terms']['部门']
    seventh=l(f'''<p class="lead-study">一份广告要求应聘者能同客户交谈，另一份要求应聘者有客户服务意识。前者交代了谁同谁说话。后者即使删去“沟通能力”这一并列项，仍然是一条完整的人选标准。两处“客户”相同，它们给“沟通”提供的信息却不同。</p>
    <p>这一区别对技能研究有什么影响？{ref("mo","莫怡青、王安琪与李力行（2026，第 817–818 页）")}用关键词和短语为招聘广告标记技能，表 1 在“社会能力”下区分社交能力、顾客服务能力和管理能力。将同一份广告同时归入社交能力和顾客服务能力，足以记录两项要求。若据此断定雇主要求同顾客沟通，就把这两项要求连成了一项任务。原句的“与”只说明两项都要。</p>
    <p>{ref("gs","Grimmer 与 Stewart（2013）")}主张按照研究问题检验文本指标。要把“客户”标为交谈对象，至少须回到句子里，看哪个动词支配这个称谓。扩大词表能补足这种信息吗？</p>
    <h3>“团队”在句中指什么？</h3>
    <p>仍读这 {F["q"]} 份广告的短分句，将词表从 {QA["term_counts"][0]} 项扩大到 {QA["term_counts"][1]} 项。称谓与能力短语出现在同一短分句的广告从 {QG["roles"]} 份增至 {WB["roles"]} 份。新增的 {extra["n"]} 份中，{dept} 份写到“部门”，{tm} 份写到“团队”。这 {tm} 份都有“团队协作”“团队合作”“团队意识”或“团队精神”这样的搭配。“与团队沟通”把团队写成交谈对象。“团队协作”同“沟通能力”并列时，写下的往往是雇主对人选的又一项要求。</p>
    <h3>谁在接受评价？</h3>
    <p>回到开篇。能否确认服务需求，既取决于应聘者怎样问，也取决于客户能说清多少。写成“沟通能力”，招聘者就可以只评价其中一方。{ref("u","Urciuoli（2008）")}讨论了技能语言如何把工作中的关系写成个人品质。这里，广告可以清楚交代谁将接受评价，同时省去他将同谁交谈。</p>
    <p>这种写法在要求栏里很常见（第 4 节）。但在这批广告里，职责点明对象时，要求栏并没有比重排预期更常列出能力短语（第 5 节）。两栏共用的称谓也可能来自相同的业务背景（第 6 节）。因此，栏目之间的措辞差异，仍不足以说明招聘者怎样从某项工作提炼出一项资格。</p>
    <p>{ref("daly","Daly、Groes 与 Jensen（2025）")}将丹麦招聘广告与劳动者自报的主要技能比较，发现广告中列出的技能有助于判断工作中会用到哪些技能。这里留下的问题更窄。即使知道一份工作用得到沟通能力，我们能否从要求推回具体交涉？要区分岗位特有的要求和沿用的模板，可以追踪同一岗位的历次广告，观察交涉对象改变时，要求栏中相应的措辞是否随之改变。</p>''',
    f'''<p class="lead-study">One advertisement requires an applicant to converse with clients. Another calls for a commitment to customer service. In the first, the customer is a party to the conversation. In the second, the criterion would remain intelligible if the neighbouring reference to communication skills were deleted. The same noun supplies different evidence about the exchange.</p>
    <p>Consider the implications for measuring skill demand. {ref("mo","Mo, Wang and Li (2026, pp. 817–818)")} code Chinese advertisements using keywords and phrases. Their Table 1 distinguishes interpersonal, customer service and managerial skills within a broader category of social skills. Assigning the first two codes to a single advertisement records two demands. Reading them as a requirement to communicate with customers introduces a relation between them. The conjunction 与 tells us only that both qualities are sought.</p>
    <p>{ref("gs","Grimmer and Stewart (2013)")} argue for validation specific to the question being asked. Identifying customers as interlocutors requires evidence about the verb governing 客户. How far can a more inclusive list of role terms supply that evidence?</p>
    <h3>When does ‘team’ name a counterpart?</h3>
    <p>Holding the {F["q"]} advertisements and the segment boundaries constant, I expanded the list of role terms from {QA["term_counts"][0]} to {QA["term_counts"][1]}. The number of advertisements with a role term in the same short segment as the skill phrase rose from {QG["roles"]} to {WB["roles"]}. Of the {extra["n"]} additional matches, {dept} involved 部门 (department) and {tm} involved 团队 (team). In all {tm} cases, 团队 occurred in an expression denoting teamwork, team spirit or awareness of the team. In 与团队沟通 (‘communicate with the team’), the team is the addressee. In 团队协作 (‘teamwork’), it forms part of a second criterion of selection.</p>
    <h3>Who is being assessed?</h3>
    <p>In the opening case, establishing a client’s needs depends both on what the applicant asks and on what the client can explain. A requirement for communication skills allows an employer to assess just one party to that exchange. {ref("u")} examines how the language of skills attributes features of working relations to individuals. Here the criterion can be quite precise about who is to be judged while leaving the other party unspecified.</p>
    <p>The contrast between sections is pronounced (Section 4). Yet where the duties name a counterpart, skill phrases in the requirements are no more frequent than expected under reassignment (Section 5). A common business setting could also account for shared vocabulary (Section 6). The distribution of expressions across sections tells us little about how a particular duty came to figure in the selection criteria.</p>
    <p>Comparing Danish job advertisements with workers’ reports of the skills they use, {ref("daly","Daly, Groes and Jensen (2025)")} find that advertised skills are informative about skill use. A narrower question remains. Given that a job involves communication, how far can we recover the particular exchange from the qualification? Successive advertisements for the same post could help distinguish a criterion specific to its duties from a standing formula. When the parties to the exchange change, does the requirement change with them?</p>''')
    team_rows=[(w,en,fm[w])for w,en in [('团队协作','Team collaboration'),('团队合作','Teamwork'),('团队意识','Team awareness'),('团队精神','Team spirit')]]
    seventh+=more(l('扩展词表后的逐项计数','Counts for the additional terms'),table(l(['搭配','广告数'],['Form','Gloss','Ads']),[[w,v] if zh else [w,en,v]for w,en,v in team_rows],'team',l('在新增的广告中，“团队”参与了哪些搭配？','Compounds containing 团队 in the additional matches'))+l(f'''<p class="e-note">本项回查由表 3 的结果引出，只改变词表，不要求职责栏中也复现该词。扩展表另含“部门”“团队”“人员”“机构”等宽泛称谓。即使只看能力短语恰好出现一次的 {QA["once"]["core"]["n"]} 份，扩表前后的计数仍是 {QA["once"]["core"]["roles"]} 份和 {QA["once"]["broad"]["roles"]} 份。上表为字面搭配计数，未给整句指定唯一释义。</p>''',f'''<p class="e-note">This supplementary check followed the results in Table 3. It varies the lexicon alone and does not require the term to recur in the duties. Additions include generic references to departments, teams, personnel and institutions. Among the {QA["once"]["core"]["n"]} advertisements with exactly one skill phrase in the requirements the corresponding counts remain {QA["once"]["core"]["roles"]} and {QA["once"]["broad"]["roles"]}. The table records strings, allowing for other readings of each sentence.</p>'''),'screen-only')
    pages.append(sheet(7,l('从一项交涉到一项资格','What a skill requirement leaves open'),seventh))

    dep=S['dependence']
    hf=addr("https://huggingface.co/datasets/Shifat2110724169/job-market-intel-corpus","Job Market Intel Corpus")
    hub=addr("https://github.com/zeitvex/JobResearchHub","JobResearchHub")
    audit=l(f'''<p>{hf} 的 {f(sources["51job"]["all"])} 份前程无忧广告有发布日期，缺雇主名。{hub} 的 BOSS 直聘与猎聘广告各 {f(sources["boss"]["all"])} 份，有雇主名，缺发布日期，科技企业较集中。两份归档的取样方式不同，无法由此推断平台差异或劳动力市场的总体比例。</p>
    <p>正文虽经去重，多份广告仍可能对应同一个职位空缺。职位按标题规则归类，配对样本中 {W["both"]-S["classified"]["n"]} 份无法归类的广告按平台分别成组。H1 按雇主名整组重抽 {f(M["draws"])} 次，{A["missing"]} 份缺名记录各自成组，合计 {A["clusterCount"]} 组。H2 根据各组的超几何分布精确计算。图 3 及条件比较按组计算所有排列下的重合数分布，再合成总数的精确分布。每次重排都允许要求栏留在原位。</p>
    <p>尚未确认这两份二手归档所收录的广告可否再分发。公开包只提供规则、匿名汇总、复算程序和研究记录。细读以本地归档为据，结合上下文释义。公开计数可复算，释义未经独立人工编码验证。读者上传的招聘材料未用于本研究。</p>''',
    f'''<p>{hf} supplies {f(sources["51job"]["all"])} 51job advertisements with dates but no employer names. {hub} supplies {f(sources["boss"]["all"])} each from BOSS Zhipin and Liepin, with employer names but no posting dates. Technology firms are prominent in the latter archive. Differences in selection preclude estimates of platform effects or market prevalence.</p>
    <p>Distinct texts can describe the same vacancy. I classify posts by title and retain the {W["both"]-S["classified"]["n"]} unclassified cases in separate strata by platform. For H1, I draw {f(M["draws"])} bootstrap samples from {A["clusterCount"]} employer clusters, treating each of the {A["missing"]} unnamed records as a singleton. For H2, I convolve the hypergeometric distributions of the strata. For Figure 3 and the conditional comparisons, I count assignments within each stratum and combine the resulting distributions to obtain exact quantiles. A section may return to its original position.</p>
    <p>Rights to redistribute the underlying advertisements have not been established. The public archive supplies rules, anonymous counts, code and research notes. The readings paraphrase the archived material. The arithmetic can be checked from the released tables. The interpretations have not been independently validated by human coding. No reader submissions entered the study.</p>''')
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
