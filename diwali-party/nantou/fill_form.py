"""把教案填進南投縣「主題式教學設計教案格式」公版原檔（115 學年度課程計畫附件 3）
   DP_DESIGNER=姓名 python3 diwali-party/nantou/fill_form.py 輸出.docx
- 版面直接用縣府原檔 form_115_appendix3.docx（表格、欄寬、標楷體都照原檔），只把內容填進空格。
- 內容讀 nantou_content.json（和 plan.html、Claude 文件三邊一起改）。
- 原檔的「教學單元設計格式（說明版）」是填寫說明，拿掉；附錄(一) 評量標準與評分指引照原表填寫；
  後面另加附錄(二)～(四)：形成性評量規準、教學應變、觀課焦點與兩張觀課表對照。
  （三）課程目標後面接雙向細目表（json 的 spec）。
- 公開倉庫不放老師姓名：沒有 DP_DESIGNER 時設計者欄留白。
"""
import copy, json, os, re, sys
import docx
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt, Cm
from docx.enum.text import WD_BREAK

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'download', 'diwali-plan-nantou.docx')
# DP_CONTENT：另一份內容檔（例如老師自己電腦上、座號後面加了名字的那一份；那一份不進倉庫）
D = json.load(open(os.environ.get('DP_CONTENT') or os.path.join(HERE, 'nantou_content.json'), encoding='utf8'))
NAME = os.environ.get('DP_DESIGNER', '').strip()
FONT = '標楷體'
doc = docx.Document(os.path.join(HERE, 'form_115_appendix3.docx'))
T0, T1, T2, T3 = doc.tables


def clean(s):
    s = re.sub(r'(?<=\d)\s*[–—]\s*(?=\d)', '-', s)
    return s.replace('–', '-').replace('’', "'")


def runs(p, text, size, bold=False):
    """text 裡 **粗體** 變粗體"""
    for i, part in enumerate(re.split(r'\*\*', clean(text))):
        if not part:
            continue
        r = p.add_run(part)
        r.font.size = Pt(size)
        r.font.bold = bold or (i % 2 == 1)
        rpr = r._element.get_or_add_rPr()
        rf = rpr.find(qn('w:rFonts'))
        if rf is None:
            rf = OxmlElement('w:rFonts'); rpr.insert(0, rf)
        for k in ('w:ascii', 'w:hAnsi', 'w:eastAsia', 'w:cs'):
            rf.set(qn(k), FONT)


def fill(cell, lines, size=11, bold=False, center=False):
    if isinstance(lines, str):
        lines = [lines]
    ps = cell.paragraphs
    for p in ps[1:]:
        p._element.getparent().remove(p._element)
    p0 = ps[0]
    for r in list(p0.runs):
        r._element.getparent().remove(r._element)
    old = p0._element.pPr  # 原檔空格的段落格式（置中、固定行高、縮排）不要沿用
    if old is not None:
        p0._element.remove(old)
    for i, line in enumerate(lines):
        p = p0 if i == 0 else cell.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER if center else WD_ALIGN_PARAGRAPH.LEFT
        pf = p.paragraph_format
        pf.space_before = Pt(0); pf.space_after = Pt(1); pf.line_spacing = 1.15; pf.first_line_indent = None
        runs(p, line, size, bold)


def cell(t, r, c):
    return t.rows[r].cells[c]


def new_par(before_el, text='', size=12, bold=False, indent=None, align=None):
    p = doc.add_paragraph()
    before_el.addprevious(p._element)
    if text:
        runs(p, text, size, bold)
    pf = p.paragraph_format
    pf.space_after = Pt(3); pf.line_spacing = 1.3
    if indent is not None:
        pf.first_line_indent = Pt(indent)
    if align == 'center':
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    return p


def set_widths(t, widths):
    """固定欄寬（不然 Word／LibreOffice 會把表格縮成內容寬）"""
    tw = [int(w * 567) for w in widths]
    tblPr = t._tbl.tblPr
    for tag in ('w:tblW', 'w:tblLayout'):
        for e in tblPr.findall(qn(tag)):
            tblPr.remove(e)
    w = OxmlElement('w:tblW'); w.set(qn('w:w'), str(sum(tw))); w.set(qn('w:type'), 'dxa')
    st = tblPr.find(qn('w:tblStyle'))
    (st.addnext(w) if st is not None else tblPr.insert(0, w))  # 結構規定 tblW 在 tblStyle 後面
    lay = OxmlElement('w:tblLayout'); lay.set(qn('w:type'), 'fixed')
    look = tblPr.find(qn('w:tblLook'))
    (look.addprevious(lay) if look is not None else tblPr.append(lay))
    grid = t._tbl.tblGrid
    for gc, v in zip(grid.findall(qn('w:gridCol')), tw):
        gc.set(qn('w:w'), str(v))
    for row in t.rows:
        for c, v in zip(row.cells, tw):
            tcW = c._tc.get_or_add_tcPr().get_or_add_tcW(); tcW.set(qn('w:w'), str(v)); tcW.set(qn('w:type'), 'dxa')


def new_table(before_el, rows, widths, head=True, size=10.5, keep=False):
    t = doc.add_table(rows=len(rows), cols=len(rows[0]))
    t.style = 'Table Grid'
    before_el.addprevious(t._element)
    set_widths(t, widths)
    for i, row in enumerate(rows):
        tr = t.rows[i]
        trPr = tr._tr.get_or_add_trPr(); trPr.append(OxmlElement('w:cantSplit'))
        if head and i == 0:
            h = OxmlElement('w:tblHeader'); h.set(qn('w:val'), 'true'); trPr.append(h)
        for j, txt in enumerate(row):
            c = tr.cells[j]; c.width = Cm(widths[j])
            fill(c, txt, size, bold=(head and i == 0), center=(head and i == 0))
            if head and i == 0:
                sh = OxmlElement('w:shd'); sh.set(qn('w:val'), 'clear'); sh.set(qn('w:color'), 'auto'); sh.set(qn('w:fill'), 'E7E6E6')
                c._tc.get_or_add_tcPr().append(sh)
    if keep:  # 小表格整張留在同一頁：除了最後一列，每一段都「與下段同頁」
        for tr in t.rows[:-1]:
            for c in tr.cells:
                for q in c.paragraphs:
                    q.paragraph_format.keep_with_next = True
    new_par(before_el)  # 表格後空一行
    return t


body = doc.element.body
paras = {p.text.strip(): p for p in doc.paragraphs if p.text.strip()}
designer = f'{NAME}（中師）' if NAME else '　　　　（中師）'

# ── 一、課程設計原則與教學理念說明 ──
anchor = paras['二、主題說明']._element
new_par(anchor, '（一）素養教材編寫原則', 12, True)
new_par(anchor, D['principlesLead'], 12, indent=24)
for i, s in enumerate(D['principles'], 1):
    new_par(anchor, f'{i}. ' + s, 12)
new_par(anchor, '（二）課程架構', 12, True)
new_par(anchor, D['archLead'], 12, indent=24)
_png = os.path.join(HERE, '..', 'download', 'architecture-rot.png')   # 課程架構圖（make_architecture.py）：轉 90 度、單獨一頁，印出來字才夠大
if os.path.exists(_png) and D.get('archFig'):
    _p = new_par(anchor, '', 12, align='center'); _p.paragraph_format.page_break_before = True; _p.paragraph_format.keep_with_next = True
    _p.add_run().add_picture(_png, height=Cm(22.5))
    _c = new_par(anchor, D['archFig'], 10.5, align='center'); _c.add_run().add_break(WD_BREAK.PAGE)
new_table(anchor, [['時間', '學習階段', '學習活動', '教學資源']] + D['arch'], [2.6, 2.8, 7.2, 3.6])
if D.get('terms'):  # 四學與教師導學用語說明（115.12.13 管理者：不熟四學的來賓要看得懂每個詞在哪裡、為什麼這樣用）
    new_par(anchor, D['termsLead'], 12, indent=24).paragraph_format.keep_with_next = True
    new_table(anchor, [['用語', '意思', '在本節課的位置', '為什麼這樣安排']] + D['terms'], [2.3, 5.2, 3.7, 5.0], size=10)
    new_par(anchor, D['termsNote'], 10.5)
new_par(anchor, '（三）課程目標', 12, True)
for s in D['goalsLong']:
    new_par(anchor, s, 12)
new_par(anchor, D['specLead'], 12, indent=24).paragraph_format.keep_with_next = True
def spec_cell(c):  # 「目標三：錄音站錄音、Speed Round、離場句」→ 目標編號一行，評量活動一項一行
    if c.startswith('目標') and '：' in c:
        g, acts = c.split('：', 1)
        return [g] + acts.split('、')
    return c
spec_rows = [[spec_cell(c) for c in r] for r in D['spec']]
new_table(anchor, [['學習內容', '記憶', '了解', '應用', '分析', '評鑑', '創造']] + spec_rows, [2.9, 2.2, 3.2, 2.6, 1.9, 2.1, 1.3], size=10, keep=True)

# ── 二、主題說明（表 0） ──
fill(cell(T0, 0, 2), D['t1']['category'])
fill(cell(T0, 0, 6), [designer, D['designer'][1] + '（協同）'])
fill(cell(T0, 1, 2), D['t1']['grade'])
fill(cell(T0, 1, 6), '共 1 節，40 分鐘')
fill(cell(T0, 2, 2), D['t1']['theme'])
fill(cell(T0, 4, 3), D['general'])
fill(cell(T0, 5, 3), D['domain'])
fill(cell(T0, 6, 3), D['links'])
fill(cell(T0, 7, 3), D['issues'])
fill(cell(T0, 8, 3), D['t1']['issueUnit'])
fill(cell(T0, 9, 3), D['materials'])
fill(cell(T0, 10, 3), D['equipment'])
fill(cell(T0, 13, 0), D['t1']['unit'], center=True)
fill(cell(T0, 13, 4), D['performance'])
fill(cell(T0, 14, 4), D['content'])
fill(cell(T0, 13, 6), D['goalsShort'])
for tr in list(T0.rows)[15:]:  # 本主題只有一個單元：拿掉單元二～四
    tr._tr.getparent().remove(tr._tr)

# ── 教學單元設計：一、教學設計理念 ──
ti = [p for p in doc.paragraphs if p.text.strip() == '二、教學單元設計'][0]._element
for s in D['rationale']:
    if s == '{{SEL}}' and D.get('sel'):   # 社會情緒學習（SEL）融入：說明、圖 2、對照表、研究依據（115.12.17）
        S = D['sel']
        new_par(ti, '社會情緒學習（SEL）融入', 12, True)
        new_par(ti, S['p1'], 12, indent=24)
        if S.get('p1b'): new_par(ti, S['p1b'], 12, indent=24)
        _sel = os.path.join(HERE, '..', 'download', 'sel.png')
        if os.path.exists(_sel):
            _p = new_par(ti, '', 12, align='center'); _p.paragraph_format.keep_with_next = True
            _p.add_run().add_picture(_sel, width=Cm(15.5))
            new_par(ti, S['fig'], 10.5, align='center')
        new_table(ti, [['SEL 五大能力', '在本節課的位置', '學生可觀察的表現', '對應課綱']] + S['rows'], [3.0, 3.8, 6.7, 2.7], size=10)   # 115.12.21 加「對應課綱」一欄
        if S.get('note'): new_par(ti, S['note'], 10.5)
        new_par(ti, S['p2'], 12, indent=24)
        continue
    new_par(ti, s, 12, indent=24)

# ── 二、教學單元設計（表 1） ──
fill(cell(T1, 0, 2), D['t2']['theme'])
fill(cell(T1, 0, 9), [designer, D['designer'][1] + '（協同）'])
fill(cell(T1, 1, 2), D['t1']['grade'])
fill(cell(T1, 1, 9), D['t2']['periods'])
fill(cell(T1, 2, 2), D['t2']['unit'])
fill(cell(T1, 4, 3), D['performance'])
fill(cell(T1, 4, 8), D['general'] + D['domainWithNote'])
fill(cell(T1, 5, 3), D['content'])
fill(cell(T1, 6, 3), D['issueThemes'])
fill(cell(T1, 7, 3), D['issueItems'])
fill(cell(T1, 8, 3), D['links'])
fill(cell(T1, 9, 3), D['materials'])
fill(cell(T1, 10, 3), D['equipment'])
fill(cell(T1, 11, 3), D['students'])
fill(cell(T1, 13, 0), D['goals'])
# 教學活動：原檔只有一列空白，每個活動複製一列
proto = T1.rows[16]._tr
prev = proto
for a in D['activities']:
    tr = copy.deepcopy(proto)
    prev.addnext(tr); prev = tr
    row = docx.table._Row(tr, T1)
    if 'phase' in a:
        fill(row.cells[0], a['phase'], 11, bold=True); fill(row.cells[7], ''); fill(row.cells[10], '')
    else:
        fill(row.cells[0], ['**' + a['title'] + '**'] + a['lines'])
        fill(row.cells[7], a['time'], center=True)
        fill(row.cells[10], a['assess'])
    trPr = tr.get_or_add_trPr()
    for h in trPr.findall(qn('w:trHeight')):  # 原檔這一列固定 4570 高，複製後拿掉，讓列高跟著內容
        trPr.remove(h)
    trPr.append(OxmlElement('w:cantSplit'))
proto.getparent().remove(proto)
ref_row = [r for r in T1.rows if r.cells[0].text.startswith('參考資料')][0]
fill(ref_row.cells[0], ['**參考資料：**'] + D['refs'])
for p in ref_row.cells[0].paragraphs[1:]:  # 每一筆凸排兩個字，同一筆不拆到兩頁
    p.paragraph_format.left_indent = Pt(22)
    p.paragraph_format.first_line_indent = Pt(-22)
    p.paragraph_format.keep_together = True
fb = T1.rows[len(T1.rows) - 1]
fill(fb.cells[0], D['afterClass'], center=True)
fill(fb.cells[4], D['afterClass'], center=True)

# ── 拿掉「教學單元設計格式（說明版）」那一段（填寫說明） ──
els = list(body.iterchildren())
start = next(i for i, e in enumerate(els) if e.tag == qn('w:p') and '說明版' in ''.join(t.text or '' for t in e.iter(qn('w:t'))))
end = els.index(T2._tbl) + 1  # 說明版表格後面那一行「註」也一起拿掉
while els[end].tag == qn('w:p') and '註' in ''.join(t.text or '' for t in els[end].iter(qn('w:t'))):
    end += 1
    break
for e in els[start:end]:
    body.remove(e)
# 附錄(一) 從新的一頁開始
ap = [p for p in doc.paragraphs if p.text.strip().startswith('附錄(一)')][0]
ap.paragraph_format.page_break_before = True

# ── 附錄(一) 評量標準與評分指引（表 3） ──
R = D['summative']
fill(cell(T3, 0, 2), R['goal'])
fill(cell(T3, 3, 0), R['topic'], center=True)
for j, s in enumerate(R['desc']):
    fill(cell(T3, 3, 2 + j), s)
for j, s in enumerate(R['guide']):
    fill(cell(T3, 4, 2 + j), s)
fill(cell(T3, 5, 2), R['tools'])

# ── 附錄(二)～(四) 加在最後 ──
last = [p for p in doc.paragraphs if p.text.strip().startswith('分數轉換')][0]
fill_after = doc.add_paragraph(); last._element.addnext(fill_after._element)
end_el = fill_after._element
new_par(end_el, R['note'], 11)
new_par(end_el, '附錄(二) 形成性評量規準（對應六項認知目標及社會情緒學習目標）', 14, True).paragraph_format.page_break_before = True  # 從新的一頁開始：接在附錄(一) 的浮動表格後面時，LibreOffice 會把這張表壓到頁尾、後面幾列不見
new_par(end_el, D['rubricNotes'][0], 12, indent=24)
new_table(end_el, [['學習目標', '精熟（3 分）', '基礎（2 分）', '待加強（1 分）', '評量方式與證據']] + D['rubric'], [2.0, 3.8, 3.4, 3.2, 3.8])
for s in D['rubricNotes'][1:]:
    new_par(end_el, s, 12)
new_par(end_el, '附錄(三) 教學應變與學生資料保護', 14, True)
for s in D['notes']:
    new_par(end_el, s, 12)
new_par(end_el, '附錄(四) 觀課焦點與議課題綱', 14, True)
new_par(end_el, '（一）觀課焦點', 12, True)
for i, s in enumerate(D['watch'], 1):
    new_par(end_el, f'{i}. {s}', 12)
new_par(end_el, '（二）議課題綱', 12, True)
for i, s in enumerate(D['questions'], 1):
    new_par(end_el, f'{i}. {s}', 12)
new_par(end_el, '（三）觀課紀錄表指標對照', 12, True).paragraph_format.keep_with_next = True
new_table(end_el, [['指標', '本節課的具體表現']] + D['obs1'], [5.2, 11.0])
new_par(end_el, '（四）數位學習觀課表對照', 12, True).paragraph_format.keep_with_next = True
new_table(end_el, [['項目', '本節課的對應']] + D['obs2'], [3.4, 12.8], keep=True)  # 小表格整張同一頁，不要最後一列落單
end_el.getparent().remove(end_el)

# 頁尾：教案內碼＋第 X 頁，共 Y 頁（原檔沒有頁尾；內碼和 plan.html 的 plan-code 一樣）
def _field(par, code):
    r = par.add_run()
    for tag, txt in (('begin', None), (None, code), ('end', None)):
        if tag:
            e = OxmlElement('w:fldChar'); e.set(qn('w:fldCharType'), tag); r._r.append(e)
        else:
            e = OxmlElement('w:instrText'); e.set(qn('xml:space'), 'preserve'); e.text = ' %s ' % txt; r._r.append(e)
    return r
for sec in doc.sections:
    fp = sec.footer.paragraphs[0]
    for r in list(fp.runs):
        r._r.getparent().remove(r._r)
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    parts = []
    if D.get('code'):
        parts.append(fp.add_run('教案內碼 %s　　' % D['code']))
    parts += [fp.add_run('第 '), _field(fp, 'PAGE'), fp.add_run(' 頁，共 '), _field(fp, 'NUMPAGES'), fp.add_run(' 頁')]
    for r in parts:
        r.font.size = Pt(10); r.font.name = FONT
        rpr = r._r.get_or_add_rPr(); rf = rpr.find(qn('w:rFonts'))
        if rf is None:
            rf = OxmlElement('w:rFonts'); rpr.insert(0, rf)
        for a in ('w:ascii', 'w:hAnsi', 'w:eastAsia', 'w:cs'):
            rf.set(qn(a), FONT)

# 原檔的紅字（標題的「課程架構+課程目標」、表頭「主題」、附錄(一) 的分數級距）一律改成黑色（115.12.13 管理者：「都改成黑色好了」）；文字不動
for part in [doc.element] + [x._element for sec in doc.sections for x in (sec.header, sec.footer)]:
    for c in part.iter(qn('w:color')):
        if (c.get(qn('w:val')) or '').upper() == 'FF0000':
            c.getparent().remove(c)

for z in doc.settings.element.findall(qn('w:zoom')):
    if z.get(qn('w:percent')) is None:
        z.set(qn('w:percent'), '100')
cp = doc.core_properties  # 原檔的作者欄是縣府承辦，不帶到成品
cp.author = ''; cp.last_modified_by = ''; cp.title = '南投縣主題式教學設計教案　Food for Ankita\'s Diwali Party'
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
doc.save(OUT)
print('written', OUT)
