#!/usr/bin/env python3
"""課後學習單的 Word 版 → download/diwali-worksheet.docx
內容讀 make_worksheet.py（同一份）；圖讀 make_worksheet_files.js 存下來的 PNG（WS_ASSETS，預設 /tmp/ws-assets）。
每一關的號碼、標題、說明是 Word 的字，可以直接改；題目本身（圖卡、四線格、盤子）是圖。
中文字型標楷體，英文 Century Gothic；A4 兩頁。
"""
import json, os, sys
from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK, WD_TAB_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Mm, Pt, RGBColor

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import make_worksheet as M  # noqa: E402

ASSETS = os.environ.get('WS_ASSETS', '/tmp/ws-assets')
MAN = json.load(open(os.path.join(ASSETS, 'manifest.json'), encoding='utf-8'))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'download', 'diwali-worksheet.docx')
ZH, EN = '標楷體', 'Century Gothic'
INK, MUT = '24190A', '5B4A7A'
W = 186  # content width (mm)

doc = Document()
sec = doc.sections[0]
sec.page_width, sec.page_height = Mm(210), Mm(297)
sec.left_margin = sec.right_margin = Mm(12)
sec.top_margin, sec.bottom_margin = Mm(9), Mm(9)
sec.header_distance = sec.footer_distance = Mm(5)

st = doc.styles['Normal']
st.font.name = EN
st.font.size = Pt(10.5)
st.element.rPr.rFonts.set(qn('w:eastAsia'), ZH)
pf = st.paragraph_format
pf.space_before, pf.space_after, pf.line_spacing = Pt(0), Pt(1), 1.0
# python-docx 內建範本的 zoom 少了 percent，Word 驗證會失敗
z = doc.settings.element.find(qn('w:zoom'))
if z is not None and z.get(qn('w:percent')) is None:
    z.set(qn('w:percent'), '100')


def font(r, size=None, bold=None, color=None, italic=None, en=None):
    if size: r.font.size = Pt(size)
    if bold is not None: r.font.bold = bold
    if italic is not None: r.font.italic = italic
    if color: r.font.color.rgb = RGBColor.from_string(color)
    rpr = r._element.get_or_add_rPr()
    rf = rpr.find(qn('w:rFonts'))
    if rf is None:
        rf = OxmlElement('w:rFonts'); rpr.insert(0, rf)
    for k in ('w:ascii', 'w:hAnsi', 'w:cs'):
        rf.set(qn(k), en or EN)
    rf.set(qn('w:eastAsia'), ZH)
    return r


def add(p, text, **kw):
    return font(p.add_run(text), **kw)


def pic(p, name, w=None, h=None):
    m = MAN[name]
    if w is None and h is not None:
        w = h * m['wmm'] / m['hmm']
    r = p.add_run()
    r.add_picture(m['file'], width=Mm(w or m['wmm']))
    return r


def para(cell_or_doc, align=None, before=0, after=1, first=False):
    if first and hasattr(cell_or_doc, 'paragraphs') and cell_or_doc.paragraphs and not cell_or_doc.paragraphs[0].runs:
        p = cell_or_doc.paragraphs[0]
    else:
        p = cell_or_doc.add_paragraph()
    p.paragraph_format.space_before, p.paragraph_format.space_after = Pt(before), Pt(after)
    if align: p.alignment = align
    return p


def shade(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr()
    for old in tcPr.findall(qn('w:shd')):
        tcPr.remove(old)
    sh = OxmlElement('w:shd'); sh.set(qn('w:val'), 'clear'); sh.set(qn('w:color'), 'auto'); sh.set(qn('w:fill'), fill)
    tcPr.append(sh)


def borders(cell, color=None, sz=8, sides=('top', 'left', 'bottom', 'right')):
    tcPr = cell._tc.get_or_add_tcPr()
    for old in tcPr.findall(qn('w:tcBorders')):
        tcPr.remove(old)
    b = OxmlElement('w:tcBorders'); tcPr.append(b)
    for s in ('top', 'left', 'bottom', 'right'):
        e = OxmlElement(f'w:{s}')
        if color and s in sides:
            e.set(qn('w:val'), 'single'); e.set(qn('w:sz'), str(sz)); e.set(qn('w:color'), color)
        else:
            e.set(qn('w:val'), 'nil')
        b.append(e)


def margins(cell, t=1.2, l=2.2, b=1.2, r=2.2):
    tcPr = cell._tc.get_or_add_tcPr()
    for old in tcPr.findall(qn('w:tcMar')):
        tcPr.remove(old)
    m = OxmlElement('w:tcMar')
    for s, v in (('top', t), ('left', l), ('bottom', b), ('right', r)):
        e = OxmlElement(f'w:{s}'); e.set(qn('w:w'), str(int(v * 56.7))); e.set(qn('w:type'), 'dxa'); m.append(e)
    tcPr.append(m)


def table(parent, rows, widths, border=None):
    t = parent.add_table(rows=rows, cols=len(widths))
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.autofit = False
    tblPr = t._tbl.tblPr
    if tblPr.find(qn('w:tblLayout')) is None:
        lay = OxmlElement('w:tblLayout'); lay.set(qn('w:type'), 'fixed'); tblPr.append(lay)
    tw = tblPr.find(qn('w:tblW'))
    if tw is None:
        tw = OxmlElement('w:tblW'); tblPr.append(tw)
    tw.set(qn('w:w'), str(int(sum(widths) * 56.7))); tw.set(qn('w:type'), 'dxa')
    grid = t._tbl.tblGrid
    for gc, wmm in zip(grid.findall(qn('w:gridCol')), widths):
        gc.set(qn('w:w'), str(int(wmm * 56.7)))
    for row in t.rows:
        for c, wmm in zip(row.cells, widths):
            c.width = Mm(wmm)
            borders(c, border)
            margins(c, 0.6, 1, 0.6, 1)
    return t


def panel(after=2.0, fill='FFFDF8', line='F1D9A6'):
    t = table(doc, 1, [W])
    c = t.cell(0, 0)
    shade(c, fill); borders(c, line, 10); margins(c, 1.6, 3, 1.8, 3)
    gap = doc.add_paragraph(); gap.paragraph_format.space_after = Pt(0)
    gap.paragraph_format.line_spacing = Pt(after * 2.83)
    font(gap.add_run(''), size=2)
    return c


FILL = ['FFF8DC', 'E9FBF7', 'F1EBFF', 'FFEFF6', 'FFF8DC']
NO = ['FFC531', '5FE6D2', 'B9A2FF', 'FF8AC0', 'FFC531']


def task(cell, n, body, w):
    """一關：號碼＋標題＋說明是 Word 的字（可以改），題目本身是圖"""
    zh, en, tip = M.TASKS[n - 1]
    p = para(cell, first=True, after=1)
    add(p, f' {n} ', size=16, bold=True, color=INK)
    rpr = p.runs[-1]._element.get_or_add_rPr()
    sh = OxmlElement('w:shd'); sh.set(qn('w:val'), 'clear'); sh.set(qn('w:color'), 'auto'); sh.set(qn('w:fill'), NO[n - 1]); rpr.append(sh)
    add(p, f'  {zh}  ', size=17, bold=True, color=INK)
    add(p, en, size=13, bold=True, color='6B3FE0')
    p = para(cell, after=3)
    add(p, tip, size=12, color='3B2F5C')
    pic(para(cell, align=WD_ALIGN_PARAGRAPH.CENTER, after=0), body, w=w)


# ================================================================ page 1
p = para(doc, align=WD_ALIGN_PARAGRAPH.CENTER, after=2)
pic(p, 'top', w=W)
p = para(doc, after=3)
add(p, '五年甲班　座號 ＿＿＿　姓名 ＿＿＿＿＿＿＿＿　　做完就塗上顏色 ① ② ③ ④ ⑤', size=12.5, bold=True, color=INK)
for n in (1, 2):
    c = panel(fill=FILL[n - 1], line=INK, after=2.4)
    task(c, n, f'b{n}', W - 8)

# ================================================================ page 2
doc.paragraphs[-1].add_run().add_break(WD_BREAK.PAGE)
for n in (3, 4):
    c = panel(fill=FILL[n - 1], line=INK, after=2.4)
    task(c, n, f'b{n}', W - 8)
pair = table(doc, 1, [118, 4, 64])
L, R = pair.cell(0, 0), pair.cell(0, 2)
shade(L, FILL[4]); borders(L, INK, 10); margins(L, 1.6, 3, 1.8, 3)
task(L, 5, 'b5', 106)
margins(R, 0, 0, 0, 0)
pic(para(R, first=True, after=3, align=WD_ALIGN_PARAGRAPH.CENTER), 'self', w=62)
pic(para(R, after=0, align=WD_ALIGN_PARAGRAPH.CENTER), 'song', w=62)

# footer
fp = sec.footer.paragraphs[0]
fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
add(fp, '© 2026 土城國小英語課　本學習單的文字與圖案皆為原創繪製。', size=8, color=MUT)

# Word 的結構要照固定順序排，不然有些版本打不開
TCPR = ['cnfStyle', 'tcW', 'gridSpan', 'hMerge', 'vMerge', 'tcBorders', 'shd', 'noWrap', 'tcMar', 'textDirection', 'tcFitText', 'vAlign', 'hideMark']
TBLPR = ['tblStyle', 'tblpPr', 'tblOverlap', 'bidiVisual', 'tblStyleRowBandSize', 'tblStyleColBandSize', 'tblW', 'jc', 'tblCellSpacing', 'tblInd', 'tblBorders', 'shd', 'tblLayout', 'tblCellMar', 'tblLook', 'tblCaption', 'tblDescription']
def reorder(el, order):
    kids = list(el)
    key = lambda k: order.index(k.tag.split('}')[1]) if k.tag.split('}')[1] in order else len(order)
    for k in kids:
        el.remove(k)
    for k in sorted(kids, key=key):
        el.append(k)
body = doc.element.body
for e in body.iter(qn('w:tcPr')):
    reorder(e, TCPR)
for e in body.iter(qn('w:tblPr')):
    reorder(e, TBLPR)

doc.core_properties.title = "Diwali Party 課後學習單"
doc.core_properties.author = '土城國小英語課'
os.makedirs(os.path.dirname(OUT), exist_ok=True)
doc.save(OUT)
print('wrote', os.path.relpath(OUT, os.getcwd()))
