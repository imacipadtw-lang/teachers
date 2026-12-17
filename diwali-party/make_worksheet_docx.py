#!/usr/bin/env python3
"""課後學習單的 Word 版（可編輯）→ download/diwali-worksheet.docx
內容讀 make_worksheet.py（同一份）；圖讀 make_worksheet_files.js 存下來的 PNG（WS_ASSETS，預設 /tmp/ws-assets）。
文字（題目、說明、字詞、句子）都是 Word 的字，可以直接改；角色、四線格、校徽這些是圖。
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
INK, MUT, MAG, SAF, TEAL = '1E1636', '5C5780', 'D21A72', 'E2550B', '0F7F86'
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


def heading(cell, n, zh, en, can, width=W - 6):
    p = para(cell, first=True, after=1)
    p.paragraph_format.tab_stops.add_tab_stop(Mm(width), WD_TAB_ALIGNMENT.RIGHT)
    pic(p, f'gem{n}', w=7)
    add(p, f' {zh} ', size=14, bold=True, color=INK)
    add(p, en, size=11.5, bold=True, color=MAG)
    if can:
        add(p, '\t我能：', size=9, bold=True, color=TEAL)
        add(p, can, size=9, color=MUT)
    return p


def how(cell, *pieces, size=10.5, after=2):
    p = para(cell, after=after)
    for t in pieces:
        if isinstance(t, tuple):
            add(p, t[0], size=size, bold=True, color=t[1] if len(t) > 1 else SAF)
        else:
            add(p, t, size=size, color=INK)
    return p


# ================================================================ page 1
p = para(doc, align=WD_ALIGN_PARAGRAPH.CENTER, after=1)
pic(p, 'header', w=W)

info = table(doc, 1, [W])
c = info.cell(0, 0); shade(c, 'FFF6DA'); borders(c, 'F1D9A6', 10); margins(c, 1.2, 3, 1.2, 3)
p = para(c, first=True, after=0)
add(p, '五年甲班', size=12, bold=True, color=MAG)
add(p, '　　座號：＿＿＿　　姓名：＿＿＿＿＿＿＿＿＿　　完成日期：＿＿月＿＿日', size=12, bold=True, color=INK)
p = para(doc, after=0); font(p.add_run(''), size=3)

p = para(doc, align=WD_ALIGN_PARAGRAPH.CENTER, after=2)
pic(p, 'map', w=W)

# --- 第 1 關
c = panel()
heading(c, 1, '單字偵探', 'Word Detective', '看圖寫出食物的英文。')
how(c, '看圖，從 Word Bank 選字，一格寫一個字母。', ('★ 格',), '的字母照編號寫到最下面，就能解開派對密語！')
p = para(c, after=2)
add(p, 'Word Bank：', size=10.5, bold=True, color='A86A00')
add(p, '　'.join(M.T1_BANK), size=12, bold=True, color=INK)
g = table(c, 4, [15, 75, 15, 75])
for i in range(len(M.T1_ITEMS)):
    r, col = divmod(i, 2)
    a, b = g.cell(r, col * 2), g.cell(r, col * 2 + 1)
    a.vertical_alignment = b.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
    pic(para(a, first=True, after=0), f't1pic{i}', w=12)
    pic(para(b, first=True, after=0), f't1cells{i}', h=MAN[f't1cells{i}']['hmm'] * 0.95)
p = para(c, align=WD_ALIGN_PARAGRAPH.LEFT, before=2, after=0)
pic(p, 'secret', w=150)

# --- 第 2 關
c = panel()
heading(c, 2, '數得出來嗎？', 'Can you count it?', '判斷食物要不要加 s。')
how(c, '每一種食物先問自己 ', ('Can you count it?', MAG), ' 再寫進對的盤子：數得出來的要加 s，數不出來的不加。')
p = para(c, after=3)
add(p, '　·　'.join(w for _, w in M.T2_WORDS), size=12, bold=True, color=INK)
tr = table(c, 2, [88, 4, 88])
for k, (kind, col, dark, title, rule, ex) in enumerate([
        ('yes', '2FA36B', '1C6E46', 'YES！數得出來', '要加 s', 'apple → apples'),
        ('no', '7C6BF2', '4A3BB0', 'NO！數不出來', '不加 s', 'rice → rice')]):
    h, body = tr.cell(0, k * 2), tr.cell(1, k * 2)
    shade(h, col); borders(h, col, 18); borders(body, col, 18); margins(h, 1, 2.4, 1, 2.4); margins(body, 1.4, 2.4, 1.4, 2.4)
    p = para(h, first=True, after=0)
    p.paragraph_format.tab_stops.add_tab_stop(Mm(82), WD_TAB_ALIGNMENT.RIGHT)
    pic(p, f'tray_{kind}', w=6)
    add(p, ' ' + title, size=12, bold=True, color='FFFFFF')
    add(p, '\t' + rule, size=11, bold=True, color='FFFFFF')
    p = para(body, first=True, after=1)
    add(p, '例：' + ex, size=11, italic=True, color='7A7598')
    for _ in range(4):
        pic(para(body, after=1), 'strip_tray', w=82)
p = para(doc, align=WD_ALIGN_PARAGRAPH.RIGHT, after=0)
add(p, '背面還有 5 關 →', size=10, bold=True, color=MUT)

# ================================================================ page 2
p.add_run().add_break(WD_BREAK.PAGE)
hd = table(doc, 1, [12, 110, 64])
for cc in hd.rows[0].cells:
    shade(cc, 'FFF6DA'); cc.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
borders(hd.cell(0, 0), 'F1D9A6', 10, ('top', 'left', 'bottom'))
borders(hd.cell(0, 1), 'F1D9A6', 10, ('top', 'bottom'))
borders(hd.cell(0, 2), 'F1D9A6', 10, ('top', 'bottom', 'right'))
pic(para(hd.cell(0, 0), first=True, after=0), 'crest_sm', w=9)
p = para(hd.cell(0, 1), first=True, after=0)
add(p, 'Food for Ankita\u2019s Diwali Party', size=12, bold=True, color=MAG)
add(p, '　課後學習單 ②', size=11, bold=True, color=INK)
p = para(hd.cell(0, 2), first=True, after=0)
add(p, '座號＿＿＿　姓名＿＿＿＿＿＿＿', size=11, bold=True, color=INK)
p = para(doc, after=0); font(p.add_run(''), size=3)

# --- 第 3 關
c = panel()
heading(c, 3, '量詞魔法', 'Magic Words', '用量詞說出數不出來的食物。')
p = how(c, '數不出來的食物，裝進碗、杯或切成塊，就能數了！選字填空：')
add(p, '　選一選：', size=10.5, bold=True, color='A86A00')
add(p, '　'.join(M.T3_BANK), size=12, bold=True, color=INK)
t3 = table(c, 1, [45, 45, 45, 45])
for i, (pn, a, ans, food, zh) in enumerate(M.T3_ITEMS):
    cc = t3.cell(0, i)
    pic(para(cc, align=WD_ALIGN_PARAGRAPH.CENTER, first=True, after=0), f't3pic{i}', w=11)
    p = para(cc, align=WD_ALIGN_PARAGRAPH.CENTER, after=0)
    add(p, f'{a} ________ of {food}', size=12, bold=True, color=INK)
    p = para(cc, align=WD_ALIGN_PARAGRAPH.CENTER, after=0)
    add(p, zh, size=9, color=MUT)

# --- 第 4 關
c = panel()
heading(c, 4, '抓出內鬼', 'Find the Impostor', '找出用錯的字並改正。')
how(c, '派對上有兩句話說錯了！對的圈 ', ('大拇指朝上',), '，錯的圈 ', ('大拇指朝下',), '，再把錯的句子改寫在四線格上。')
t4 = table(c, 4, [10, 60, 10, 10, 90])
for i, (pn, sent, ok, fix) in enumerate(M.T4_ITEMS):
    r = t4.rows[i]
    for cc in r.cells:
        cc.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
    pic(para(r.cells[0], first=True, after=0), f't4pic{i}', w=8.5)
    add(para(r.cells[1], first=True, after=0), sent, size=12, bold=True, color=INK)
    pic(para(r.cells[2], first=True, after=0, align=WD_ALIGN_PARAGRAPH.CENTER), 'tb_up', h=7)
    pic(para(r.cells[3], first=True, after=0, align=WD_ALIGN_PARAGRAPH.CENTER), 'tb_down', h=7)
    p = para(r.cells[4], first=True, after=0)
    add(p, '改寫：', size=9, bold=True, color=MUT)
    pic(p, 'strip_fix', w=72)

# --- 第 5 關
c = panel()
heading(c, 5, '我的派對菜單', 'My Party Menu', '說出並寫出 I want some ___.')
how(c, '選 3 種食物畫進小碗（寫英文也可以），', ('至少 1 種印度食物',), '：naan、curry、samosa。再寫 3 句。')
t5 = table(c, 1, [52, 128])
cc = t5.cell(0, 0); cc.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
pic(para(cc, first=True, after=0), 'thali', w=48)
cc = t5.cell(0, 1); cc.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
for i in range(3):
    p = para(cc, first=(i == 0), after=5)
    add(p, f'{"①②③"[i]}  I want some ________________________________ .', size=13, bold=True, color=INK)
p = para(cc, after=0)
add(p, '□ 3 種食物　□ 至少 1 種印度食物　□ 每一句都問過 Can you count it?', size=10, bold=True, color=TEAL)

# --- 第 6、7 關：並排
pair = table(doc, 1, [91, 4, 91])
L, R = pair.cell(0, 0), pair.cell(0, 2)
for cc in (L, R):
    shade(cc, 'FFFDF8'); borders(cc, 'F1D9A6', 10); margins(cc, 1.6, 2.6, 1.8, 2.6)
heading(L, 6, '比一比', 'Same or Different?', None, width=84)
p = para(L, after=1); add(p, '我能：', size=9, bold=True, color=TEAL); add(p, '比較排燈節和元宵節。', size=9, color=MUT)
how(L, '排燈節和元宵節，一樣圈 same，不一樣圈 different。', size=10)
t6 = table(L, 4, [10, 10, 30, 34])
for j, h in enumerate(['排燈節', '元宵節']):
    p = para(t6.cell(0, j), align=WD_ALIGN_PARAGRAPH.CENTER, first=True, after=0)
    add(p, h, size=7.5, bold=True, color=MAG)
for i, (a, b, zh, ans) in enumerate(M.T6_ROWS):
    r = t6.rows[i + 1]
    for cc in r.cells:
        cc.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        borders(cc, 'EFE3C8', 4, ('top', 'bottom'))
    pic(para(r.cells[0], align=WD_ALIGN_PARAGRAPH.CENTER, first=True, after=0), f't6a{i}', w=8)
    pic(para(r.cells[1], align=WD_ALIGN_PARAGRAPH.CENTER, first=True, after=0), f't6b{i}', w=8)
    add(para(r.cells[2], first=True, after=0), zh, size=10, bold=True, color=INK)
    add(para(r.cells[3], first=True, after=0), 'same　different', size=10.5, bold=True, color=INK)
heading(R, 7, '晚餐任務', 'Dinner Mission', None, width=84)
p = para(R, after=1); add(p, '我能：', size=9, bold=True, color=TEAL); add(p, '在家用英語說一句。', size=9, color=MUT)
how(R, '晚餐時用英語跟家人說一句，請家人回答 Here you are!', size=10)
p = para(R, before=2, after=3)
add(p, '我：', size=10, bold=True, color=TEAL); add(p, 'I want some ________________ .', size=12.5, bold=True, color=INK)
p = para(R, after=3)
add(p, '　　家人：', size=10, bold=True, color=SAF); add(p, 'Here you are!', size=13, bold=True, color=INK)
p = para(R, after=3)
add(p, '□ 我說了！　家人簽名：＿＿＿＿＿＿＿', size=10.5, bold=True, color=INK)
p = para(R, after=0)
add(p, '家人想對我說：＿＿＿＿＿＿＿＿＿＿＿＿', size=10.5, bold=True, color=INK)
p = para(doc, after=0); font(p.add_run(''), size=3)

# --- 自評
c = panel(fill='F4F0FF', line='D9D0F4', after=1)
p = para(c, first=True, after=1)
p.paragraph_format.tab_stops.add_tab_stop(Mm(W - 6), WD_TAB_ALIGNMENT.RIGHT)
add(p, '我會了嗎？ ', size=13, bold=True, color=INK); add(p, 'Check yourself', size=11, bold=True, color=MAG)
add(p, '　每一張卡圈一個大拇指\t我最想再練習的字：＿＿＿＿＿＿＿', size=9.5, color=MUT)
ts = table(c, 1, [60, 60, 60])
for i, (k, zh, en) in enumerate([('聽', '聽得出是哪一種食物', 'LISTEN'), ('說', '會說 I want some ___.', 'SAY'), ('想', '會問 Can you count it?', 'THINK')]):
    cc = ts.cell(0, i); shade(cc, 'FFFFFF'); borders(cc, 'DDD5F5', 6)
    p = para(cc, first=True, after=0)
    add(p, k + '　', size=11, bold=True, color='2B1F6B'); add(p, zh, size=9.5, bold=True, color=INK)
    p = para(cc, align=WD_ALIGN_PARAGRAPH.CENTER, after=0)
    pic(p, 'ths', h=8)

# footer
fp = sec.footer.paragraphs[0]
fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
add(fp, '© 2026 土城國小英語課　本學習單文字與圖案皆為原創繪製，僅供本校教學使用，未經同意請勿轉載或改作。', size=7.5, color='8A85A8')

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

doc.core_properties.title = "Food for Ankita's Diwali Party 課後學習單"
doc.core_properties.author = '土城國小英語課'
os.makedirs(os.path.dirname(OUT), exist_ok=True)
doc.save(OUT)
print('wrote', os.path.relpath(OUT, os.getcwd()))
