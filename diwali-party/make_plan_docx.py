"""把 plan.html（正式教案）轉成 Word：diwali-party/download/diwali-plan.docx
   python3 diwali-party/make_plan_docx.py [輸出.docx]
內容直接讀 plan.html 的 <header class="top"> 與 <main>（略過只在網頁顯示的 .noprint 附錄），
所以改了 plan.html 之後重跑即可，兩份不會不一樣。
全文標楷體、A4、表格全框線、表頭淺灰。公開倉庫不放老師姓名：
授課教師寫「本校英語教師」；要印上姓名時用  DP_TEACHER=姓名 python3 ... 輸出到別的地方（不要放進倉庫）。
"""
import os, re, sys
from bs4 import BeautifulSoup, NavigableString, Tag
from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor
from docx.enum.text import WD_BREAK

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'download', 'diwali-plan.docx')
FONT = '標楷體'
NAVY = RGBColor(0x1F, 0x3A, 0x5F)

soup = BeautifulSoup(open(os.path.join(HERE, 'plan.html'), encoding='utf8').read(), 'html.parser')
teacher = os.environ.get('DP_TEACHER', '').strip()


def set_font(run, size=None, bold=None, color=None):
    run.font.name = FONT
    rpr = run._element.get_or_add_rPr()
    rf = rpr.find(qn('w:rFonts'))
    if rf is None:
        rf = OxmlElement('w:rFonts'); rpr.insert(0, rf)
    for k in ('w:ascii', 'w:hAnsi', 'w:eastAsia', 'w:cs'):
        rf.set(qn(k), FONT)
    if size: run.font.size = Pt(size)
    if bold is not None: run.font.bold = bold
    if color is not None: run.font.color.rgb = color


def clean(s):
    # 標楷體的「–」是全形長線，數字範圍改成半形連字號；多餘空白收成一格
    s = re.sub(r'(?<=\d)\s*[–—]\s*(?=\d)', '-', s)
    s = s.replace('’', "'")
    return re.sub(r'[ \t\r\n]+', ' ', s)


def add_inline(par, node, size, bold=False):
    """把一個元素裡的文字（含 <b>、<br>）加進段落"""
    for c in node.children:
        if isinstance(c, NavigableString):
            t = clean(str(c))
            if t:
                set_font(par.add_run(t), size, bold)
        elif isinstance(c, Tag):
            if c.name == 'br':
                par.add_run().add_break()
            elif c.get('id') == 'tcell' and teacher:
                set_font(par.add_run(f'{teacher}（本校英語教師，以下稱中師）'), size, bold)
            else:
                add_inline(par, c, size, bold or c.name in ('b', 'strong', 'th'))


def strip_edges(par):
    if par.runs:
        par.runs[0].text = par.runs[0].text.lstrip()
        par.runs[-1].text = par.runs[-1].text.rstrip()


def shade(cell, hexcolor):
    tcPr = cell._element.get_or_add_tcPr()
    sh = OxmlElement('w:shd'); sh.set(qn('w:val'), 'clear'); sh.set(qn('w:color'), 'auto'); sh.set(qn('w:fill'), hexcolor)
    tcPr.append(sh)


def repeat_header(row):
    trPr = row._tr.get_or_add_trPr()
    h = OxmlElement('w:tblHeader'); h.set(qn('w:val'), 'true'); trPr.append(h)


def no_split(row):
    trPr = row._tr.get_or_add_trPr()
    trPr.append(OxmlElement('w:cantSplit'))


doc = Document()
sec = doc.sections[0]
sec.page_width, sec.page_height = Cm(21), Cm(29.7)
sec.left_margin = sec.right_margin = Cm(1.8)
sec.top_margin = sec.bottom_margin = Cm(1.8)
st = doc.styles['Normal']
st.font.name = FONT; st.font.size = Pt(12)
st.element.rPr.rFonts.set(qn('w:eastAsia'), FONT)
st.paragraph_format.space_after = Pt(4)
st.paragraph_format.line_spacing = 1.3

# 頁尾：教案內碼＋第 X 頁，共 Y 頁（內碼讀 plan.html 的 <meta name="plan-code">）
CODE = (soup.find('meta', attrs={'name': 'plan-code'}) or {}).get('content', '').strip()
fp = sec.footer.paragraphs[0]; fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
def field(par, code):
    r = par.add_run()
    for tag, txt in (('begin', None), (None, code), ('end', None)):
        if tag:
            e = OxmlElement('w:fldChar'); e.set(qn('w:fldCharType'), tag); r._r.append(e)
        else:
            e = OxmlElement('w:instrText'); e.set(qn('xml:space'), 'preserve'); e.text = ' %s ' % txt; r._r.append(e)
    set_font(r, 10)
if CODE:
    set_font(fp.add_run('教案內碼 %s　　' % CODE), 10)
set_font(fp.add_run('第 '), 10); field(fp, 'PAGE'); set_font(fp.add_run(' 頁，共 '), 10); field(fp, 'NUMPAGES'); set_font(fp.add_run(' 頁'), 10)

# 標題區
top = soup.select_one('header.top')
for el, size, bold in ((top.select_one('.school'), 12, False), (top.h1, 18, True), (top.select_one('.sub'), 12, False), (top.select_one('.code'), 11, False)):
    if el is None:
        continue
    if el.name == 'h1':
        span = el.span.extract()
        for t, sz in ((el.get_text(), 20), (span.get_text(), 16)):
            p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            set_font(p.add_run(clean(t).strip()), sz, True, NAVY)
    else:
        p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        set_font(p.add_run(clean(el.get_text()).strip()), size, bold)

main = soup.select_one('main')
for n in main.select('.noprint'):
    n.decompose()

USABLE = 21 - 3.6  # cm


def add_table(tbl):
    rows = tbl.find_all('tr')
    grid = []
    for tr in rows:
        cells = []
        for c in tr.find_all(['th', 'td'], recursive=False):
            cells.append((c, int(c.get('colspan', 1))))
        grid.append(cells)
    ncol = max(sum(s for _, s in r) for r in grid)
    t = doc.add_table(rows=len(grid), cols=ncol)
    t.style = 'Table Grid'; t.alignment = WD_TABLE_ALIGNMENT.CENTER
    head = tbl.find('thead') is not None
    # 欄寬：第一欄（項目名稱）窄、其餘平分
    first = 3.0 if ncol > 2 else 3.2
    widths = [first] + [(USABLE - first) / (ncol - 1)] * (ncol - 1) if ncol > 1 else [USABLE]
    for i, cells in enumerate(grid):
        row = t.rows[i]; no_split(row)
        is_head = head and i == 0
        if is_head: repeat_header(row)
        col = 0
        for c, span in cells:
            cell = row.cells[col]
            if span > 1:
                cell = cell.merge(row.cells[col + span - 1])
            cell.width = Cm(sum(widths[col:col + span]))
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(0); p.paragraph_format.line_spacing = 1.15
            add_inline(p, c, 10.5, bold=(c.name == 'th'))
            strip_edges(p)
            if c.name == 'th':
                shade(cell, 'E8ECF2' if is_head else 'F3F1EC')
                if is_head: p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            col += span
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


for el in main.children:
    if not isinstance(el, Tag):
        continue
    if el.name == 'h2':
        p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(12); p.paragraph_format.keep_with_next = True
        set_font(p.add_run(clean(el.get_text()).strip()), 15, True, NAVY)
    elif el.name == 'h3':
        p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(6); p.paragraph_format.keep_with_next = True
        set_font(p.add_run(clean(el.get_text()).strip()), 13, True)
    elif el.name == 'p':
        p = doc.add_paragraph(); p.paragraph_format.first_line_indent = Pt(24)
        add_inline(p, el, 12); strip_edges(p)
    elif el.name == 'figure':
        img = el.find('img'); src = img.get('src', '') if img else ''
        cap = el.find('figcaption')
        if 'architecture' in src:   # 課程架構圖：用 make_architecture.py 轉好的 PNG，轉 90 度、單獨一頁，印出來字才夠大
            png = os.path.join(HERE, 'download', 'architecture-rot.png')
            if os.path.exists(png):
                p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER; p.paragraph_format.page_break_before = True
                p.paragraph_format.keep_with_next = True
                p.add_run().add_picture(png, height=Cm(22.5))
                if cap:
                    c = doc.add_paragraph(); c.alignment = WD_ALIGN_PARAGRAPH.CENTER
                    for n in cap.select('.noprint'): n.decompose()   # 只在網頁顯示的連結不放進 Word
                    set_font(c.add_run(clean(cap.get_text()).strip()), 10.5)
                    c.add_run().add_break(WD_BREAK.PAGE)
        else:   # 其他圖（例如 SEL 融入圖 download/sel.svg → sel.png）：照頁寬放
            png = os.path.join(HERE, src.rsplit('.', 1)[0] + '.png')
            if os.path.exists(png):
                p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER; p.paragraph_format.keep_with_next = True
                p.add_run().add_picture(png, width=Cm(16))
                if cap:
                    c = doc.add_paragraph(); c.alignment = WD_ALIGN_PARAGRAPH.CENTER
                    set_font(c.add_run(clean(cap.get_text()).strip()), 10.5)
    elif el.name == 'div' and el.find('table'):
        add_table(el.find('table'))
    elif el.name in ('ol', 'ul'):
        refs = 'refs' in (el.get('class') or [])
        for k, li in enumerate(el.find_all('li', recursive=False), 1):
            p = doc.add_paragraph()
            if refs:  # 參考文獻：凸排
                p.paragraph_format.left_indent = Pt(24); p.paragraph_format.first_line_indent = Pt(-24)
            else:
                p.paragraph_format.left_indent = Pt(24); p.paragraph_format.first_line_indent = Pt(-18)
                set_font(p.add_run(f'{k}. ' if el.name == 'ol' else '• '), 12)
            add_inline(p, li, 12); strip_edges(p)

# python-docx 內建範本的 <w:zoom> 少了 percent，Word 嚴格檢查會報錯
for z in doc.settings.element.findall(qn('w:zoom')):
    z.set(qn('w:percent'), '100')

# 文件屬性：內建範本的作者、備註是套件的名稱，不帶到成品（115.12.27）
import datetime
cp = doc.core_properties
cp.author = os.environ.get('DP_TEACHER', ''); cp.last_modified_by = cp.author; cp.comments = ''; cp.keywords = ''
cp.title = "Food for Ankita's Diwali Party 教學設計"; cp.subject = ''; cp.category = ''
cp.created = cp.modified = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None, microsecond=0); cp.revision = 1

os.makedirs(os.path.dirname(OUT), exist_ok=True)
doc.save(OUT)
print('written', OUT)
