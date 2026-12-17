#!/usr/bin/env python3
"""課後學習單「Food for Ankita's Diwali Party」（五年甲班，115.12.28 觀課那一節的回家作業）

  python3 diwali-party/make_worksheet.py           → diwali-party/worksheet.html（網頁：預覽、列印、下載）
  python3 diwali-party/make_worksheet.py --files   → 另外產生 download/ 的 PDF（學生版、解答版）與 Word（可編輯）
                                                   （要 Playwright：NODE_PATH=$(npm root -g)；Word 由 make_worksheet_docx.py 產生）

內容只在這一份：WORDS、各關的題目、答案都寫在下面；網頁、PDF、Word 都由這裡來。
圖都是程式畫的：食物角色用 lunch-box-lab/chars.js（本專案自己畫的黏土風角色），其他（飯碗、奶油杯、燈籠、
油燈、大拇指、派對桌、餐盤）在這個檔案裡畫。校徽用 lunch-box-lab/crest.webp。
學習單不放學生姓名、老師姓名；題目對應教案的目標一～六與回家任務（7-Ⅲ-3）。
"""
import base64, html, io, json, math, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
LAB = os.path.join(HERE, '..', 'lunch-box-lab')
OUT = os.path.join(HERE, 'worksheet.html')
VERSION = '2026.12.17'

# ---------------------------------------------------------------- content
# 第 1 關：單字偵探（目標一）。★ 格依編號排出 HAPPY → Happy Diwali!
T1_BANK = ['rice', 'egg', 'apple', 'fish', 'naan', 'curry', 'samosa', 'dumpling', 'cake', 'noodle']
T1_ITEMS = [  # (畫, 答案, ★ 在第幾個字母, ★ 編號)
    ('rice', 'rice', 0, 0), ('fish', 'fish', 4, 1),
    ('egg', 'egg', 0, 0), ('apple', 'apple', 2, 3),
    ('naan', 'naan', 2, 2), ('samosa', 'samosa', 0, 0),
    ('curry', 'curry', 5, 5), ('dumplings', 'dumpling', 4, 4),
]
T1_SECRET = 'HAPPY'
# 第 2 關：Can you count it?（目標二）
T2_WORDS = [('egg', 'egg'), ('cake', 'cake'), ('hamburger', 'hamburger'), ('cream', 'cream'),
            ('noodles', 'noodle'), ('chicken', 'chicken'), ('samosa', 'samosa'), ('fish', 'fish')]
T2_YES = ['eggs', 'hamburgers', 'noodles', 'samosas']
T2_NO = ['cake', 'cream', 'chicken', 'fish']
# 第 3 關：量詞魔法（和上課簡報第 5 頁同一套）
T3_BANK = ['bowl', 'bowls', 'cup', 'piece']
T3_ITEMS = [('ricebowl', 'a', 'bowl', 'rice', '一碗飯'), ('cake', 'a', 'piece', 'cake', '一塊蛋糕'),
            ('creamcup', 'a', 'cup', 'cream', '一杯奶油'), ('curry2', 'two', 'bowls', 'curry', '兩碗咖哩（s 加在量詞上）')]
# 第 4 關：抓出內鬼（目標四；和 Impostor 一樣，只考 -s）
T4_ITEMS = [('apple', 'I want some apple.', False, 'I want some apples.'),
            ('curry', 'I want some curry.', True, ''),
            ('rice', 'I want some rices.', False, 'I want some rice.'),
            ('dumplings', 'I want some dumplings.', True, '')]
# 第 6 關：比一比（目標六）
T6_ROWS = [('diya', 'lantern', '都會點亮燈火', 'same'),
           ('samosa', 'tangyuan', '節慶的食物', 'different'),
           ('family', 'family', '和家人一起過節', 'same')]
MISSIONS = ['單字偵探', '數一數', '量詞魔法', '抓內鬼', '我的菜單', '比一比', '晚餐任務']

# ---------------------------------------------------------------- characters
def load_chars():
    js = ("global.window={};require(%s);const o={};for(const c of window.CHARS)o[c]=window.CHAR(c,{size:400});"
          "process.stdout.write(JSON.stringify(o))") % json.dumps(os.path.join(LAB, 'chars.js'))
    return json.loads(subprocess.check_output(['node', '-e', js]))

CH = {}

def inner(name):
    s = CH[name]
    return s[s.index('>') + 1:s.rindex('</svg>')]

def char_svg(name, cls='ch', extra=''):
    """一個角色，畫成可以縮放的 SVG（寬高由 CSS 決定）"""
    if name in CUSTOM:
        body = CUSTOM[name]
    else:
        body = inner(name)
    return f'<svg class="{cls}" viewBox="-20 -20 440 440" aria-hidden="true"{extra}>{body}</svg>'

def nest(name, x, y, w):
    """把角色放進另一張圖（派對桌）"""
    body = CUSTOM[name] if name in CUSTOM else inner(name)
    return f'<svg x="{x}" y="{y}" width="{w}" height="{w}" viewBox="0 0 400 400" overflow="visible">{body}</svg>'

# ---- 自己畫的圖（和 chars.js 同一種黏土風：漸層、亮面、腳下的影子）
def face(cx, cy, s=1.0):
    e = 9 * s
    return (f'<g><ellipse cx="{cx-28*s}" cy="{cy}" rx="{e}" ry="{e*1.15}" fill="#2A1A12"/>'
            f'<ellipse cx="{cx+28*s}" cy="{cy}" rx="{e}" ry="{e*1.15}" fill="#2A1A12"/>'
            f'<circle cx="{cx-25*s}" cy="{cy-4*s}" r="{3.4*s}" fill="#fff"/><circle cx="{cx+31*s}" cy="{cy-4*s}" r="{3.4*s}" fill="#fff"/>'
            f'<ellipse cx="{cx-46*s}" cy="{cy+14*s}" rx="{11*s}" ry="{6*s}" fill="#FF8FA3" opacity=".55"/>'
            f'<ellipse cx="{cx+46*s}" cy="{cy+14*s}" rx="{11*s}" ry="{6*s}" fill="#FF8FA3" opacity=".55"/>'
            f'<path d="M{cx-11*s} {cy+12*s} Q{cx} {cy+24*s} {cx+11*s} {cy+12*s}" fill="none" stroke="#2A1A12" stroke-width="{4.2*s}" stroke-linecap="round"/></g>')

def shadow(cy=352, rx=120):
    return f'<ellipse cx="200" cy="{cy}" rx="{rx}" ry="16" fill="#2A1A12" opacity=".14"/>'

def rice_bowl():
    grains = ''.join(
        f'<ellipse cx="{x}" cy="{y}" rx="9" ry="4.6" transform="rotate({r} {x} {y})" fill="#fff" stroke="#D9D3C4" stroke-width="1.6"/>'
        for x, y, r in [(130, 170, -20), (165, 150, 15), (205, 138, -5), (245, 152, 25), (275, 175, -30), (110, 200, 40),
                        (150, 190, -35), (190, 175, 10), (230, 185, -15), (265, 205, 30), (300, 205, -10), (175, 210, 20),
                        (215, 212, -25), (250, 230, 5), (135, 228, 15), (100, 225, -10), (290, 232, 35)])
    return (shadow() +
            '<path d="M60 232 Q70 345 200 348 Q330 345 340 232 Z" fill="url(#wsPorc)"/>'
            '<path d="M76 290 Q200 318 324 290" fill="none" stroke="#3E6FB8" stroke-width="7" opacity=".85"/>'
            '<path d="M84 308 Q200 334 316 308" fill="none" stroke="#3E6FB8" stroke-width="3" opacity=".6"/>'
            '<path d="M66 234 Q80 120 200 112 Q320 120 334 234 Z" fill="url(#wsRice)"/>' + grains +
            '<ellipse cx="200" cy="234" rx="140" ry="20" fill="none" stroke="#C7D9EE" stroke-width="7"/>'
            '<ellipse cx="128" cy="258" rx="26" ry="9" fill="#fff" opacity=".7" transform="rotate(-12 128 258)"/>' +
            face(200, 262, .72))

def cream_cup():
    return (shadow(354, 100) +
            '<path d="M110 190 L130 338 Q200 356 270 338 L290 190 Z" fill="url(#wsCup)" stroke="#E7A9C2" stroke-width="5"/>'
            '<path d="M104 186 Q200 206 296 186 Q290 150 255 146 Q262 108 225 100 Q215 62 190 70 Q160 70 158 104 Q120 108 128 146 Q100 152 104 186 Z" fill="url(#wsCream)" stroke="#EADFD0" stroke-width="4"/>'
            '<path d="M140 150 Q190 168 250 140" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".8"/>'
            '<circle cx="205" cy="76" r="14" fill="#E4324F"/><circle cx="200" cy="71" r="4" fill="#fff" opacity=".8"/>'
            '<path d="M205 62 Q210 40 228 34" fill="none" stroke="#4A8F3A" stroke-width="4" stroke-linecap="round"/>'
            '<rect x="142" y="210" width="16" height="110" rx="8" fill="#fff" opacity=".55"/>' + face(212, 262, .72))

def lantern():
    ribs = ''.join(f'<path d="M{200+dx} 120 Q{200+dx*1.55} 220 {200+dx} 318" fill="none" stroke="#9E1020" stroke-width="3" opacity=".55"/>'
                   for dx in (-70, -36, 0, 36, 70))
    return ('<ellipse cx="200" cy="220" rx="175" ry="160" fill="url(#wsGlow)"/>' + shadow(372, 80) +
            '<path d="M200 40 L200 92" stroke="#7A4A12" stroke-width="5"/>'
            '<rect x="150" y="90" width="100" height="30" rx="10" fill="url(#wsGoldV)" stroke="#9A6A00" stroke-width="3"/>'
            '<ellipse cx="200" cy="220" rx="122" ry="108" fill="url(#wsRed)" stroke="#9E1020" stroke-width="4"/>' + ribs +
            '<rect x="150" y="314" width="100" height="28" rx="10" fill="url(#wsGoldV)" stroke="#9A6A00" stroke-width="3"/>'
            '<path d="M180 342 L176 386 M200 342 L200 392 M220 342 L224 386" stroke="#E0302A" stroke-width="6" stroke-linecap="round"/>'
            '<ellipse cx="146" cy="170" rx="30" ry="16" fill="#fff" opacity=".35" transform="rotate(-25 146 170)"/>' +
            face(200, 228, .78))

def family():
    """兩個人（大人、小孩）：和家人一起過節"""
    def person(cx, top, s, col, col2):
        return (f'<circle cx="{cx}" cy="{top+44*s}" r="{40*s}" fill="url(#wsSkin)" stroke="#C98A5A" stroke-width="3"/>'
                f'<path d="M{cx-54*s} {top+190*s} Q{cx-50*s} {top+96*s} {cx} {top+94*s} Q{cx+50*s} {top+96*s} {cx+54*s} {top+190*s} Z" fill="{col}" stroke="{col2}" stroke-width="3"/>'
                f'<circle cx="{cx-13*s}" cy="{top+42*s}" r="{5*s}" fill="#2A1A12"/><circle cx="{cx+13*s}" cy="{top+42*s}" r="{5*s}" fill="#2A1A12"/>'
                f'<path d="M{cx-9*s} {top+58*s} Q{cx} {top+66*s} {cx+9*s} {top+58*s}" fill="none" stroke="#2A1A12" stroke-width="{3*s}" stroke-linecap="round"/>')
    return (shadow(352, 150) + person(140, 90, 1.25, '#3E6FB8', '#26467A') + person(270, 176, .9, '#E2550B', '#9A3A08') +
            '<path d="M196 214 q8 -16 22 -4 q14 -12 22 4 q-6 18 -22 26 q-16 -8 -22 -26z" fill="#E4324F"/>')

def curry_two():
    c = inner('curry')
    return (f'<g transform="translate(-40 40) scale(.72)">{c}</g><g transform="translate(150 70) scale(.72)">{c}</g>')

CUSTOM = {}

DEFS = '''<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
<linearGradient id="wsPorc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="#EEF4FB"/><stop offset="1" stop-color="#BFD3EA"/></linearGradient>
<radialGradient id="wsRice" cx=".45" cy=".35" r=".75"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E9E4D6"/></radialGradient>
<linearGradient id="wsCup" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFE3EE"/><stop offset=".45" stop-color="#FFF6FA"/><stop offset="1" stop-color="#F6BCD3"/></linearGradient>
<radialGradient id="wsCream" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#F3E8D8"/></radialGradient>
<radialGradient id="wsRed" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#FF6B5E"/><stop offset=".6" stop-color="#E0302A"/><stop offset="1" stop-color="#A6141E"/></radialGradient>
<radialGradient id="wsGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFE27A" stop-opacity=".55"/><stop offset="1" stop-color="#FFE27A" stop-opacity="0"/></radialGradient>
<linearGradient id="wsGoldV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE7A0"/><stop offset=".5" stop-color="#F4B000"/><stop offset="1" stop-color="#B47A00"/></linearGradient>
<radialGradient id="wsSkin" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#FFE4C6"/><stop offset="1" stop-color="#F2B98A"/></radialGradient>
<radialGradient id="wsClay" cx=".4" cy=".25" r=".9"><stop offset="0" stop-color="#F7A15B"/><stop offset=".6" stop-color="#D2691E"/><stop offset="1" stop-color="#8E3B0E"/></radialGradient>
<linearGradient id="wsOil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE9A8"/><stop offset="1" stop-color="#E8B34A"/></linearGradient>
<linearGradient id="wsHand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE9CF"/><stop offset="1" stop-color="#F6BE86"/></linearGradient>
<linearGradient id="wsSleeve" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9C8CFF"/><stop offset="1" stop-color="#5B48D6"/></linearGradient>
<radialGradient id="wsMari" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFD36A"/><stop offset=".55" stop-color="#FF9A1F"/><stop offset="1" stop-color="#D2600A"/></radialGradient>
<radialGradient id="wsMari2" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFF1A6"/><stop offset=".55" stop-color="#FFC531"/><stop offset="1" stop-color="#C98A00"/></radialGradient>
<linearGradient id="wsCloth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F05A9B"/><stop offset="1" stop-color="#B5175E"/></linearGradient>
<linearGradient id="wsClothSide" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9C1452"/><stop offset="1" stop-color="#6E0C3A"/></linearGradient>
<radialGradient id="wsWarm" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#FFF1C2"/><stop offset=".7" stop-color="#FFE7F0" stop-opacity=".6"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>
<linearGradient id="wsT1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF7EB8"/><stop offset="1" stop-color="#D21A72"/></linearGradient>
<linearGradient id="wsT2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF3B0"/><stop offset=".45" stop-color="#FFC531"/><stop offset="1" stop-color="#F08A00"/></linearGradient>
<radialGradient id="wsPlate" cx=".45" cy=".35" r=".75"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".7" stop-color="#E9ECF3"/><stop offset="1" stop-color="#B9C0D0"/></radialGradient>
<linearGradient id="wsRim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF0B8"/><stop offset=".5" stop-color="#F2B634"/><stop offset="1" stop-color="#A87000"/></linearGradient>
<linearGradient id="wsKatori" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D9DEE8"/><stop offset="1" stop-color="#8F98AD"/></linearGradient>
</defs>
<symbol id="lamp" viewBox="0 0 64 64">
 <ellipse cx="32" cy="58" rx="22" ry="3.6" fill="#2A1A12" opacity=".14"/>
 <path d="M6 38 Q32 33 58 38 Q55 55 32 56 Q9 55 6 38Z" fill="url(#wsClay)" stroke="#7A3A12" stroke-width="1.4"/>
 <path d="M56 37 Q63 35 62 30" fill="none" stroke="#7A3A12" stroke-width="2.4" stroke-linecap="round"/>
 <ellipse cx="32" cy="38" rx="26" ry="5.2" fill="url(#wsOil)" stroke="#7A3A12" stroke-width="1.4"/>
 <circle cx="18" cy="47" r="1.8" fill="#FFD36A"/><circle cx="32" cy="49" r="1.8" fill="#FFD36A"/><circle cx="46" cy="47" r="1.8" fill="#FFD36A"/>
 <path d="M14 44 Q32 50 50 44" fill="none" stroke="#FFD36A" stroke-width="1" opacity=".8"/>
 <path class="flame" d="M32 6 C41 17 41 27 32 33 C23 27 23 17 32 6Z" fill="#fff" stroke="#E07A00" stroke-width="1.5" stroke-dasharray="2.6 1.8"/>
</symbol>
<symbol id="thumb" viewBox="0 0 64 64">
 <rect x="7" y="27" width="15" height="30" rx="4" fill="url(#wsSleeve)" stroke="#1B1440" stroke-width="3.4"/>
 <path d="M26 28 L30 10 Q31 4 37 6 Q42 8 41 15 L39 26 H52 Q58 26 57 32 L54 50 Q53 56 47 56 H26 Z" fill="url(#wsHand)" stroke="#1B1440" stroke-width="3.4" stroke-linejoin="round"/>
 <path d="M42 34 H55 M42 42 H54" stroke="#C98A5A" stroke-width="2" stroke-linecap="round"/>
 <ellipse cx="33" cy="12" rx="2.6" ry="4" fill="#fff" opacity=".7"/>
</symbol>
<symbol id="star" viewBox="0 0 24 24"><path d="M12 1.5 L15 8.6 L22.6 9.2 L16.8 14.2 L18.6 21.8 L12 17.7 L5.4 21.8 L7.2 14.2 L1.4 9.2 L9 8.6Z" fill="url(#wsT2)" stroke="#A86A00" stroke-width="1.3" stroke-linejoin="round"/></symbol>
</svg>'''

def thumb(kind, label=None):
    rot = {'up': '', 'side': ' transform="rotate(-90 32 32)"', 'down': ' transform="rotate(180 32 32)"'}[kind]
    return f'<svg class="thumb {kind}" viewBox="0 0 64 64" aria-hidden="true"><g{rot}><use href="#thumb"/></g></svg>'

# ---------------------------------------------------------------- writing lines (四線格)
LINE, MID, BASE = '#8E98BA', '#B9C1DA', '#E2557A'

def fourlines(w, h, y0=0):
    a, b, c, d = y0, y0 + h / 3, y0 + 2 * h / 3, y0 + h
    return (f'<line x1="0" y1="{a:.2f}" x2="{w}" y2="{a:.2f}" stroke="{LINE}" stroke-width=".25"/>'
            f'<line x1="0" y1="{b:.2f}" x2="{w}" y2="{b:.2f}" stroke="{MID}" stroke-width=".22" stroke-dasharray="1.2 .8"/>'
            f'<line x1="0" y1="{c:.2f}" x2="{w}" y2="{c:.2f}" stroke="{BASE}" stroke-width=".3"/>'
            f'<line x1="0" y1="{d:.2f}" x2="{w}" y2="{d:.2f}" stroke="{LINE}" stroke-width=".25"/>')

def esc(s):
    return html.escape(s, quote=True)

def strip(w, h=9.0, pre='', ans='', suf='', example=False, cls='strip', fs=None, png=None):
    """一條四線格：pre（印好的字）＋留白寫字（解答版用紅字）＋suf"""
    fs = fs or h * 0.5
    base = 2 * h / 3
    t = ''
    if pre or ans:
        col = '#6B6890' if example else '#1E1636'
        t = (f'<text x="1.6" y="{base:.2f}" font-size="{fs:.2f}" fill="{col}">{esc(pre)}'
             + (f'<tspan class="{"ex" if example else "ans"}" dx="{1.2 if pre else 0}">{esc(ans)}</tspan>' if ans else '') + '</text>')
    if suf:
        t += f'<text x="{w-1.6}" y="{base:.2f}" font-size="{fs:.2f}" text-anchor="end" fill="#1E1636">{esc(suf)}</text>'
    tag = f' data-png="{png}"' if png else ''
    return (f'<svg class="{cls}"{tag} viewBox="0 0 {w} {h+0.4}" style="width:{w}mm;height:{h+0.4}mm" '
            f'role="img" aria-label="{esc((pre + " ____ " + suf).strip() or "書寫格")}">'
            f'<g transform="translate(0 .2)">{fourlines(w, h)}{t}</g></svg>')

def letter_cells(word, star_at=0, star_no=0, cw=7.2, h=9.0, gap=.9, show=True, png=None):
    n = len(word)
    w = n * cw + (n - 1) * gap
    top = 3.4
    parts = []
    for i, ch in enumerate(word):
        x = i * (cw + gap)
        is_star = star_at == i + 1
        fill = '#FFF4C7' if is_star else '#FFFFFF'
        stroke = '#E0A100' if is_star else '#A7B0CC'
        sw = '.6' if is_star else '.3'
        parts.append(f'<rect x="{x:.2f}" y="{top}" width="{cw}" height="{h}" rx=".9" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>')
        parts.append(f'<line x1="{x+.4:.2f}" y1="{top+h/3:.2f}" x2="{x+cw-.4:.2f}" y2="{top+h/3:.2f}" stroke="{MID}" stroke-width=".2" stroke-dasharray="1 .7"/>')
        parts.append(f'<line x1="{x+.4:.2f}" y1="{top+2*h/3:.2f}" x2="{x+cw-.4:.2f}" y2="{top+2*h/3:.2f}" stroke="{BASE}" stroke-width=".28"/>')
        if show:
            parts.append(f'<text class="ans" x="{x+cw/2:.2f}" y="{top+2*h/3:.2f}" font-size="{h*.62:.2f}" text-anchor="middle">{esc(ch)}</text>')
        if is_star:
            sx = x + cw - 2.4
            parts.append(f'<use href="#star" x="{sx-1.2:.2f}" y="0" width="6" height="6"/>'
                         f'<text x="{sx+1.8:.2f}" y="4.15" font-size="2.6" text-anchor="middle" class="starno">{star_no}</text>')
    tag = f' data-png="{png}"' if png else ''
    return (f'<svg class="cells"{tag} viewBox="0 0 {w:.2f} {top+h+.4:.2f}" style="width:{w:.2f}mm;height:{top+h+.4:.2f}mm" '
            f'role="img" aria-label="{n} 個字母的格子">{"".join(parts)}</svg>')

# ---------------------------------------------------------------- big pictures
def party_scene():
    """抬頭右邊的派對桌：金盞花花環、桌上的咖哩、咖哩角、烤餅，前面一排油燈"""
    p0, p1, p2 = (-12, 22), (160, 78), (332, 22)
    balls = []
    for i in range(15):
        t = (i + .5) / 15
        x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0]
        y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]
        g = 'wsMari' if i % 2 else 'wsMari2'
        balls.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="8.2" fill="url(#{g})" stroke="#B35400" stroke-width=".8"/>'
                     f'<circle cx="{x-2.4:.1f}" cy="{y-2.6:.1f}" r="2.2" fill="#fff" opacity=".55"/>'
                     f'<circle cx="{x+1.8:.1f}" cy="{y+1.6:.1f}" r="1.3" fill="#B35400" opacity=".45"/>')
    sparks = ''.join(f'<path d="M{x} {y-s} L{x+s*.3} {y-s*.3} L{x+s} {y} L{x+s*.3} {y+s*.3} L{x} {y+s} L{x-s*.3} {y+s*.3} L{x-s} {y} L{x-s*.3} {y-s*.3}Z" fill="#FFC531"/>'
                     for x, y, s in [(28, 62, 6), (292, 58, 7), (250, 96, 4), (76, 100, 4.5), (158, 104, 3.5)])
    dots = ''.join(f'<circle cx="{160 + 118 * math.cos(a):.1f}" cy="{168 + 22 * math.sin(a):.1f}" r="2" fill="#FFE27A" opacity=".9"/>'
                   for a in [k * math.pi / 16 for k in range(32)])
    fringe = ''.join(f'<path d="M{x} 183 l6 9 l6 -9z" fill="#FFC531" stroke="#B47A00" stroke-width=".6"/>'
                     for x in range(16, 300, 14))
    return (f'<svg class="scene" viewBox="0 0 320 214" role="img" aria-label="排燈節派對桌：金盞花花環、咖哩、咖哩角、烤餅和油燈">'
            '<ellipse cx="160" cy="120" rx="170" ry="120" fill="url(#wsWarm)"/>'
            '<path d="M-12 22 Q160 134 332 22" fill="none" stroke="#2E7D50" stroke-width="1.6"/>' + ''.join(balls) + sparks +
            '<path d="M10 168 L10 183 A150 30 0 0 0 310 183 L310 168Z" fill="url(#wsClothSide)"/>'
            '<ellipse cx="160" cy="168" rx="150" ry="30" fill="url(#wsCloth)" stroke="#FFC531" stroke-width="2.2"/>' + fringe + dots +
            '<ellipse cx="160" cy="168" rx="70" ry="12" fill="none" stroke="#FFE27A" stroke-width="1.4" stroke-dasharray="3 3" opacity=".9"/>' +
            nest('curry', 16, 96, 86) + nest('samosa', 112, 70, 96) + nest('naan', 214, 98, 84) +
            nest('diya', 20, 152, 46) + nest('diya', 137, 160, 46) + nest('diya', 254, 152, 46) +
            '</svg>')

def title_svg():
    """立體字：白色描邊、往右下疊的深色厚度、正面兩段色（上亮下深）。
    不用漸層填字：有些 PDF 檢視器畫不出「漸層填在字上」，整塊會變成色塊。"""
    def t3d(txt, x, y, fs, top, face, back, depth, cid):
        layers = ''.join(f'<text x="{x+i*.55:.2f}" y="{y+i*.65:.2f}" font-size="{fs}" fill="#fff" stroke="#fff" stroke-width="7" stroke-linejoin="round">{txt}</text>'
                         for i in range(depth + 2))
        layers += ''.join(f'<text x="{x+i*.55:.2f}" y="{y+i*.65:.2f}" font-size="{fs}" fill="{back}">{txt}</text>' for i in range(depth, 0, -1))
        layers += f'<text x="{x}" y="{y}" font-size="{fs}" fill="{face}" stroke="{back}" stroke-width=".9">{txt}</text>'
        layers += (f'<clipPath id="{cid}"><rect x="0" y="{y-fs*.8:.1f}" width="330" height="{fs*.42:.1f}"/></clipPath>'
                   f'<text x="{x}" y="{y}" font-size="{fs}" fill="{top}" clip-path="url(#{cid})">{txt}</text>')
        return layers
    return ('<svg class="title" viewBox="0 0 330 104" role="img" aria-label="Food for Ankita\'s Diwali Party"><g class="ttl">' +
            t3d("Food for Ankita&#8217;s", 4, 34, 30, '#FF8CC0', '#D81B78', '#7A0B3E', 6, 'ttc1') +
            t3d('Diwali Party', 2, 90, 58, '#FFE16B', '#F5A000', '#8A3B00', 8, 'ttc2') + '</g></svg>')

def thali():
    """派對大餐盤：三個小碗留白，給學生畫"""
    katori = [(96, 92, '1'), (204, 92, '2'), (150, 146, '3')]
    k = ''.join(f'<ellipse cx="{x}" cy="{y+5}" rx="47" ry="29" fill="url(#wsKatori)"/>'
                f'<ellipse cx="{x}" cy="{y}" rx="47" ry="29" fill="#fff" stroke="#8F98AD" stroke-width="1.6"/>'
                f'<ellipse cx="{x}" cy="{y}" rx="41" ry="24" fill="#FFFFFF" stroke="#D5DAE6" stroke-width="1"/>'
                f'<circle cx="{x-50}" cy="{y-26}" r="9.5" fill="url(#wsT2)" stroke="#A86A00" stroke-width="1"/>'
                f'<text x="{x-50}" y="{y-22.6}" font-size="11" text-anchor="middle" class="num">{n}</text>'
                for x, y, n in katori)
    dots = ''.join(f'<circle cx="{150 + 140 * math.cos(a):.1f}" cy="{120 + 84 * math.sin(a):.1f}" r="2.4" fill="#FFF3C4"/>'
                   for a in [i * math.pi / 18 for i in range(36)])
    return ('<svg class="thali" viewBox="0 0 300 226" role="img" aria-label="派對大餐盤，有三個小碗可以畫食物">'
            '<ellipse cx="150" cy="208" rx="140" ry="14" fill="#2A1A12" opacity=".14"/>'
            '<ellipse cx="150" cy="128" rx="148" ry="92" fill="#A87000"/>'
            '<ellipse cx="150" cy="120" rx="148" ry="92" fill="url(#wsRim)" stroke="#8A5A00" stroke-width="1.4"/>' + dots +
            '<ellipse cx="150" cy="122" rx="126" ry="76" fill="url(#wsPlate)" stroke="#C99A2E" stroke-width="1.6"/>' + k +
            '<ellipse cx="78" cy="58" rx="30" ry="8" fill="#fff" opacity=".55" transform="rotate(-18 78 58)"/></svg>')

# ---------------------------------------------------------------- page parts
def gem(n):
    return f'<span class="gem" data-png="gem{n}" aria-hidden="true">{n}</span>'

def task_head(n, zh, en, can):
    return (f'<div class="th">{gem(n)}<h2><b>{zh}</b><em>{en}</em></h2>'
            f'<p class="can"><span>我能</span>{can}</p>'
            f'<span class="lit" title="完成後點亮第 {n} 盞燈"><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#lamp"/></svg><small>點亮 {n}</small></span></div>')

def page1():
    t1 = []
    for i, (pic, word, at, no) in enumerate(T1_ITEMS):
        t1.append(f'<div class="wd"><div class="pic" data-png="t1pic{i}">{char_svg(pic)}</div>{letter_cells(word, at, no, png=f"t1cells{i}")}</div>')
    secret = ''.join(
        f'<span class="sc"><svg viewBox="0 0 24 24" class="st" aria-hidden="true"><use href="#star"/></svg><i>{i+1}</i><b class="ans">{c}</b></span>'
        for i, c in enumerate(T1_SECRET))
    chips2 = ''.join(f'<span class="chip">{char_svg(p, "mini")}<b>{w}</b></span>' for p, w in T2_WORDS)
    def tray(kind):
        yes = kind == 'yes'
        lines = strip(74, 7.8, ans=('apple → apples' if yes else 'rice → rice'), example=True)
        for k, a in enumerate(T2_YES if yes else T2_NO):
            lines += strip(74, 7.8, ans=a, png=('strip_tray' if yes and k == 0 else None))
        head = ('<b>YES！數得出來</b><span class="rule">要加 <i>s</i></span>' if yes else
                '<b>NO！數不出來</b><span class="rule">不加 <i>s</i></span>')
        return (f'<div class="tray {kind}"><div class="trh"><span data-png="tray_{kind}">{thumb("up" if yes else "down")}</span>{head}</div>'
                f'<div class="trb">{lines}</div></div>')
    lamps = ''.join(
        f'<li><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#lamp"/></svg><span class="no">{i+1}</span><span class="nm">{m}</span></li>'
        for i, m in enumerate(MISSIONS))
    return f'''
<section class="page p1" aria-label="學習單第 1 頁">
 <header class="hd" data-png="header">
  <div class="crest"><img src="{CREST}" alt="土城國小校徽"></div>
  <div class="ttlbox">
   <p class="school">南投縣草屯鎮土城國民小學　五年級英語　課後學習單</p>
   {title_svg()}
   <p class="sub">排燈節派對美食任務　<span>回家挑戰</span></p>
  </div>
  <div class="scenebox">{party_scene()}</div>
 </header>
 <div class="info">
  <span class="cls">五年甲班</span>
  <label>座號<i class="blank s" data-f="seat"></i></label>
  <label>姓名<i class="blank l" data-f="name"></i></label>
  <label>完成日期<i class="blank s"></i>月<i class="blank s"></i>日</label>
 </div>
 <div class="map" data-png="map">
  <p class="maph"><b>點亮派對燈</b>每完成一關，就把那一盞油燈的火焰塗上顏色。七盞都亮了，派對就開始了！</p>
  <ol class="lamps">{lamps}<li class="go"><span>Happy<br>Diwali!</span></li></ol>
 </div>
 <section class="task t1" aria-label="第 1 關">
  {task_head(1, '單字偵探', 'Word Detective', '看圖寫出食物的英文。')}
  <p class="how">看圖，從 Word Bank 選字，一格寫一個字母。<b>★ 格</b>的字母照編號寫到最下面，就能解開派對密語！</p>
  <p class="bank"><b>Word Bank</b>{"".join(f"<span>{w}</span>" for w in T1_BANK)}</p>
  <div class="wgrid">{"".join(t1)}</div>
  <div class="secret" data-png="secret"><b>派對密語</b>{secret}<span class="dw">Diwali!</span></div>
 </section>
 <section class="task t2" aria-label="第 2 關">
  {task_head(2, '數得出來嗎？', 'Can you count it?', '判斷食物要不要加 s。')}
  <p class="how">每一種食物先問自己 <span class="en">Can you count it?</span> 再寫進對的盤子：數得出來的要加 <span class="en">s</span>，數不出來的不加。</p>
  <div class="chips">{chips2}</div>
  <div class="trays">{tray("yes")}{tray("no")}</div>
 </section>
 <p class="turn">背面還有 5 關 →</p>
</section>'''

def page2():
    t3 = ''.join(
        f'<div class="mw"><div class="pic" data-png="t3pic{i}">{char_svg(p)}</div>'
        f'<p class="en">{a} <span class="blank"><span class="ans">{ans}</span></span> of {food}</p><small>{zh}</small></div>'
        for i, (p, a, ans, food, zh) in enumerate(T3_ITEMS))
    t4 = ''
    for i, (p, sent, ok, fix) in enumerate(T4_ITEMS):
        t4 += (f'<div class="imp"><div class="pic" data-png="t4pic{i}">{char_svg(p)}</div>'
               f'<div class="bub"><p class="en">{esc(sent)}</p>'
               f'<div class="tf"><span class="tb{" ring" if ok else ""}"{' data-png="tb_up"' if i == 2 else ''}>{thumb("up")}<small>對</small></span>'
               f'<span class="tb{"" if ok else " ring"}"{' data-png="tb_down"' if i == 1 else ''}>{thumb("down")}<small>錯</small></span></div></div>'
               f'<div class="fix"><small>改寫：</small>{strip(80, 7.6, ans=fix, png=("strip_fix" if i == 2 else None))}</div></div>')
    t5 = ''.join(f'<div class="ln"><span class="n">{i+1}</span>{strip(116, 8.2, pre="I want some", suf=".")}</div>'
                 for i in range(3))
    t6 = ''.join(
        f'<tr><td class="ic" data-png="t6a{i}">{char_svg(a)}</td><td class="ic" data-png="t6b{i}">{char_svg(b)}</td><th>{zh}</th>'
        f'<td class="sd"><span class="{"ring" if ans == "same" else ""}">same</span><span class="{"ring" if ans == "different" else ""}">different</span></td></tr>'
        for i, (a, b, zh, ans) in enumerate(T6_ROWS))
    selfc = ''.join(
        f'<div class="sc3"><p><i>{k}</i><b>{zh}</b><span class="en">{en}</span></p>'
        f'<div class="ths"{' data-png="ths"' if k == '聽' else ''}><span>{thumb("up")}<small>會了</small></span><span>{thumb("side")}<small>有點熟</small></span><span>{thumb("down")}<small>還不熟</small></span></div></div>'
        for k, zh, en in [('聽', '聽得出是哪一種食物', 'LISTEN'), ('說', '會說 I want some ___.', 'SAY'), ('想', '會問 Can you count it?', 'THINK')])
    return f'''
<section class="page p2" aria-label="學習單第 2 頁">
 <header class="hd2">
  <div class="crest sm" data-png="crest_sm"><img src="{CREST}" alt="土城國小校徽"></div>
  <p><b>Food for Ankita&#8217;s Diwali Party</b>　課後學習單 ②</p>
  <label>座號<i class="blank s" data-f="seat"></i></label><label>姓名<i class="blank l" data-f="name"></i></label>
 </header>
 <section class="task t3" aria-label="第 3 關">
  {task_head(3, '量詞魔法', 'Magic Words', '用量詞說出數不出來的食物。')}
  <div class="how"><span>數不出來的食物，裝進碗、杯，或切成塊，就能數了！選字填進去：</span><p class="bank"><b>選一選</b>{"".join(f"<span>{w}</span>" for w in T3_BANK)}</p></div>
  <div class="mws">{t3}</div>
 </section>
 <section class="task t4" aria-label="第 4 關">
  {task_head(4, '抓出內鬼', 'Find the Impostor', '找出用錯的字並改正。')}
  <p class="how">派對上有兩句話說錯了！對的圈 <b>大拇指朝上</b>，錯的圈 <b>大拇指朝下</b>，再把錯的句子改寫在四線格上。</p>
  <div class="imps">{t4}</div>
 </section>
 <section class="task t5" aria-label="第 5 關">
  {task_head(5, '我的派對菜單', 'My Party Menu', '說出並寫出 I want some ___.')}
  <p class="how">選 3 種食物畫進小碗（寫英文也可以），<b>至少 1 種印度食物</b>：<span class="india">{char_svg("naan", "mini")}<span class="en">naan</span>{char_svg("curry", "mini")}<span class="en">curry</span>{char_svg("samosa", "mini")}<span class="en">samosa</span></span>。再寫 3 句。</p>
  <div class="menu">
   <div class="plate" data-png="thali">{thali()}</div>
   <div class="mright">
    {t5}
    <p class="check"><span>□ 3 種食物</span><span>□ 至少 1 種印度食物</span><span>□ 每一句都問過 <span class="en">Can you count it?</span></span></p>
   </div>
  </div>
 </section>
 <div class="pair">
  <section class="task t6" aria-label="第 6 關">
   {task_head(6, '比一比', 'Same or Different?', '比較排燈節和元宵節。')}
   <p class="how">排燈節和元宵節，一樣圈 <span class="en">same</span>，不一樣圈 <span class="en">different</span>。</p>
   <table class="cmp"><thead><tr><th scope="col">排燈節</th><th scope="col">元宵節</th><th scope="col"><span class="sr">比什麼</span></th><th scope="col"><span class="sr">圈一個</span></th></tr></thead><tbody>{t6}</tbody></table>
  </section>
  <section class="task t7" aria-label="第 7 關">
   {task_head(7, '晚餐任務', 'Dinner Mission', '在家用英語說一句。')}
   <p class="how">晚餐時用英語跟家人說一句，請家人回答 <span class="en">Here you are!</span></p>
   <div class="dinner">
    <div class="me"><span class="who">我</span>{strip(64, 9, pre="I want some", suf=".", fs=4.4)}</div>
    <div class="fam"><span class="who">家人</span><p class="en">Here you are!</p></div>
   </div>
   <p class="sign"><span>□ 我說了！</span><label>家人簽名<i class="blank l"></i></label></p>
   <p class="sign"><label>家人想對我說<i class="blank xl"></i></label></p>
  </section>
 </div>
 <section class="selfc" aria-label="自評">
  <h2><b>我會了嗎？</b><em>Check yourself</em><span>每一張卡圈一個大拇指</span><span class="want">我最想再練習的字：<i class="blank l"></i></span></h2>
  <div class="sc3s">{selfc}</div>
 </section>
 <footer class="cp">© 2026 土城國小英語課　本學習單文字與圖案皆為原創繪製，僅供本校教學使用，未經同意請勿轉載或改作。</footer>
</section>'''

CSS = r'''
:root{--ink:#1E1636;--mut:#5C5780;--saf:#E2550B;--gold:#F4B000;--mag:#D21A72;--teal:#0F7F86;--line:#F1D9A6;--paper:#FFFDF8;
 --zh:"LXGW WenKai TC","標楷體","DFKai-SB","BiauKai","Kaiti TC",serif;--en:"Andika","Century Gothic","Comic Sans MS",sans-serif;--disp:"Baloo 2","Andika",sans-serif}
*{box-sizing:border-box}
html{background:#ECE7F7}
body{margin:0;color:var(--ink);font:400 15px/1.5 var(--zh)}
.en{font-family:var(--en)}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
svg text{font-family:var(--en)}
svg .starno,svg .num{font-family:var(--disp);font-weight:800;fill:#5A3300}
svg .ttl text{font-family:var(--disp);font-weight:800}
.ans,svg .ans{visibility:hidden}
svg .ans{fill:#D3122F}
svg .ex{fill:#7A7598;font-style:italic}
body.key .ans,body.key svg .ans{visibility:visible}
.ring{position:relative}
body.key .ring::after{content:"";position:absolute;inset:-1.1mm -1.4mm;border:.55mm solid #D3122F;border-radius:999px}

/* ---------- 工具列（不列印） ---------- */
.bar{position:sticky;top:0;z-index:5;background:#2B1F6B;color:#fff;padding:10px max(16px,env(safe-area-inset-left,0px)) 10px max(16px,env(safe-area-inset-right,0px))}
.bar .in{max-width:1100px;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px}
.bar h1{margin:0 auto 0 0;font:700 19px/1.3 var(--zh)}
.bar h1 small{display:block;font:400 13px/1.3 var(--zh);color:#D9D2FF}
.bar a,.bar button{display:inline-flex;align-items:center;gap:6px;min-height:42px;padding:0 15px;border-radius:999px;border:2px solid #fff;background:#fff;color:#2B1F6B;font:700 15px/1 var(--zh);text-decoration:none;cursor:pointer}
.bar .pri{background:#FFC531;border-color:#FFC531}
.bar label{display:inline-flex;align-items:center;gap:6px;font:700 15px/1 var(--zh);cursor:pointer;min-height:42px}
.bar input{width:20px;height:20px;accent-color:#FFC531}
.notes{max-width:1100px;margin:0 auto 40px;padding:0 max(16px,env(safe-area-inset-left,0px)) 0 max(16px,env(safe-area-inset-right,0px));font:400 15px/1.7 var(--zh)}
.notes h2{font:700 20px/1.4 var(--zh);margin:28px 0 8px}
.notes table{border-collapse:collapse;width:100%;background:#fff}
.notes th,.notes td{border:1px solid #CFC6EA;padding:6px 10px;text-align:left;vertical-align:top}
.notes th{background:#F3EFFD}
.notes .tw{overflow-x:auto}
.pages{width:210mm;margin:18px auto}

/* ---------- A4 頁面 ---------- */
@page{size:A4;margin:0}
.page{position:relative;width:210mm;height:297mm;padding:7.5mm 10mm 6mm;background:#fff;overflow:hidden;margin:0 auto 18px;box-shadow:0 6px 24px rgba(43,31,107,.22);display:flex;flex-direction:column;gap:2.6mm}
.p2{gap:2.2mm}
.p2 .task{padding:2mm 3.2mm 2.3mm}
.pair .how{font-size:3.3mm}
.p1::before,.p2::before{content:"";position:absolute;inset:0;pointer-events:none;background:
 radial-gradient(60mm 40mm at 100% 0,rgba(255,197,49,.13),transparent 70%),radial-gradient(70mm 50mm at 0 100%,rgba(210,26,114,.07),transparent 70%)}
.page>*{position:relative}

/* 抬頭 */
.hd{display:grid;grid-template-columns:30mm minmax(0,1fr) 64mm;gap:3mm;align-items:center;height:43mm}
.crest{width:29mm;height:29mm;border-radius:50%;padding:1.5mm;background:conic-gradient(from 200deg,#FFF3B8,#F4B000,#B47A00,#FFE27A,#F4B000,#FFF3B8);
 box-shadow:0 1.1mm 0 #8A5A00,0 2.2mm 3.4mm rgba(60,30,0,.28),inset 0 .5mm 0 rgba(255,255,255,.8)}
.crest img{display:block;width:100%;height:100%;border-radius:50%;object-fit:cover;background:#fff;box-shadow:inset 0 0 0 .4mm #B47A00}
.crest.sm{width:9mm;height:9mm;padding:.6mm;box-shadow:0 .6mm 0 #8A5A00,0 1.2mm 1.8mm rgba(60,30,0,.25)}
.school{margin:0;font:700 3.5mm/1.3 var(--zh);color:var(--teal);letter-spacing:.02em}
.title{display:block;width:100%;height:auto;margin:.6mm 0 0;overflow:visible}
.sub{margin:.6mm 0 0;font:700 4.4mm/1.2 var(--zh);color:var(--saf)}
.sub span{display:inline-block;margin-left:1mm;padding:.5mm 2.2mm;border-radius:99px;background:#2B1F6B;color:#fff;font:700 3mm/1.3 var(--zh);vertical-align:middle}
.scene{display:block;width:64mm;height:auto;overflow:visible}
.info{display:flex;flex-wrap:wrap;align-items:center;gap:2mm 5mm;padding:1.4mm 4mm;border-radius:99px;background:#FFF6DA;border:.4mm solid var(--line);box-shadow:0 .8mm 0 var(--line);font:700 4.1mm/1 var(--zh)}
.info .cls{padding:1mm 3mm;border-radius:99px;background:var(--mag);color:#fff}
.blank{display:inline-block;height:5mm;border-bottom:.35mm solid #5C5780;vertical-align:-1mm;margin:0 1mm}
.blank.s{width:11mm}.blank.l{width:36mm}.blank.xl{width:64mm}
label{white-space:nowrap}

/* 點亮派對燈 */
.map{display:grid;grid-template-columns:42mm minmax(0,1fr);gap:3mm;align-items:center;padding:1.2mm 3mm;border-radius:4mm;background:linear-gradient(90deg,#2B1F6B,#4A2F9C);color:#fff;box-shadow:0 1mm 0 #170F45}
.maph{margin:0;font:400 3.1mm/1.4 var(--zh);color:#E7E1FF}
.maph b{display:block;font:700 4.4mm/1.3 var(--zh);color:#FFC531}
.lamps{display:flex;justify-content:space-between;align-items:flex-end;margin:0;padding:0;list-style:none;position:relative}
.lamps::before{content:"";position:absolute;left:4mm;right:12mm;top:6.5mm;border-top:.4mm dashed rgba(255,214,110,.7)}
.lamps li{position:relative;display:flex;flex-direction:column;align-items:center;width:15mm}
.lamps svg{width:9.6mm;height:9.6mm;filter:drop-shadow(0 .6mm .6mm rgba(0,0,0,.35))}
.lamps .no{position:absolute;top:-.6mm;right:.4mm;width:4.2mm;height:4.2mm;border-radius:50%;background:#FFC531;color:#2B1F6B;font:800 2.9mm/4.3mm var(--disp);text-align:center}
.lamps .nm{font:700 2.9mm/1.2 var(--zh);white-space:nowrap}
.lamps .go span{display:grid;place-items:center;width:15mm;height:11.5mm;border-radius:3mm;background:linear-gradient(#FFE27A,#F4B000);color:#7A2E00;font:800 3.3mm/1.05 var(--disp);text-align:center;box-shadow:0 .7mm 0 #A86A00}

/* 每一關 */
.task{padding:2.4mm 3.4mm 2.8mm;border-radius:4mm;background:var(--paper);border:.4mm solid var(--line);box-shadow:0 1.1mm 0 var(--line),0 1.6mm 2.6mm rgba(120,80,0,.08)}
.th{display:flex;align-items:center;gap:2.2mm;margin:0 0 1mm}
.gem{flex:none;width:8.6mm;height:8.6mm;border-radius:50%;background:radial-gradient(circle at 34% 28%,#FFFFFF 0 7%,#FFB347 26%,#E2550B 70%,#A53A00);color:#fff;font:800 5mm/8.8mm var(--disp);text-align:center;
 text-shadow:0 .35mm 0 #7A2E00;box-shadow:0 .8mm 0 #7A2E00,0 1.4mm 1.8mm rgba(0,0,0,.25),inset 0 -.6mm 0 rgba(0,0,0,.18)}
.th h2{margin:0;display:flex;align-items:baseline;gap:2mm}
.th h2 b{font:700 5.2mm/1.1 var(--zh)}
.th h2 em{font:800 4.2mm/1 var(--disp);font-style:normal;color:var(--mag)}
.can{margin:0 0 0 auto;font:400 3.15mm/1.3 var(--zh);color:var(--mut)}
.can span{display:inline-block;margin-right:1mm;padding:.2mm 1.6mm;border-radius:99px;background:#E4F4F5;color:var(--teal);font-weight:700}
.lit{flex:none;display:flex;flex-direction:column;align-items:center;margin-left:1mm}
.lit svg{width:7.4mm;height:7.4mm}
.lit small{font:700 2.3mm/1 var(--zh);color:var(--saf)}
.pair .th{flex-wrap:wrap;row-gap:.4mm}.pair .can{order:5;flex-basis:100%;margin:0 0 0 10.8mm}.pair .lit{margin-left:auto}
.how{margin:0 0 1.2mm;font:400 3.5mm/1.42 var(--zh)}
.how b{color:var(--saf)}
.bank{display:flex;flex-wrap:wrap;align-items:center;gap:1mm 1.4mm;margin:0 0 1.4mm;padding:.9mm 2.4mm;border-radius:2.4mm;background:#fff;border:.35mm dashed #E0A100}
.bank b{font:800 3.7mm/1 var(--disp);color:#A86A00;margin-right:1mm}
.bank span{font:700 3.9mm/1.2 var(--en);padding:.3mm 1.7mm;border-radius:99px;background:#FFF4C7}
.pic{flex:none;display:grid;place-items:center;border-radius:50%;background:radial-gradient(circle at 45% 40%,#FFFFFF,#FFF0D2 70%,#FFE2B0)}
.pic svg{width:86%;height:86%;overflow:visible}
svg.mini{width:6mm;height:6mm;vertical-align:-1.6mm;overflow:visible}

/* 第 1 關 */
.wgrid{display:grid;grid-template-columns:1fr 1fr;gap:1.2mm 6mm}
.wd{display:flex;align-items:center;gap:3mm}
.wd .pic{width:12.5mm;height:12.5mm}
.secret{display:flex;align-items:center;gap:2.4mm;margin-top:2mm;padding:1.2mm 3mm;border-radius:99px;background:linear-gradient(90deg,#FFF0F7,#FFF9E0)}
.secret>b{font:700 4.2mm/1 var(--zh);color:var(--mag);margin-right:1mm}
.sc{position:relative;display:grid;place-items:center;width:9.5mm;height:10mm;border-radius:1.6mm;background:#fff;border:.45mm solid #E0A100;box-shadow:0 .6mm 0 #E0A100}
.sc .st{position:absolute;top:-2.6mm;left:-2.2mm;width:5.4mm;height:5.4mm}
.sc i{position:absolute;top:-2.05mm;left:-.35mm;font:800 2.5mm/1 var(--disp);font-style:normal;color:#5A3300}
.sc b{font:700 6mm/1 var(--en);color:#D3122F}
.dw{margin-left:1mm;font:800 7mm/1 var(--disp);color:var(--saf);text-shadow:0 .45mm 0 #8A3B00,0 .9mm 0 rgba(138,59,0,.35)}

/* 第 2 關 */
.chips{display:flex;flex-wrap:wrap;gap:1.2mm 1.4mm;margin:0 0 2mm}
.chip{display:inline-flex;align-items:center;gap:.8mm;padding:.3mm 1.8mm .3mm .6mm;border-radius:99px;background:#fff;border:.35mm solid #E8D2A6;box-shadow:0 .5mm 0 #E8D2A6}
.chip b{font:700 3.8mm/1.2 var(--en)}
.chip svg.mini{width:5.8mm;height:5.8mm}
.trays{display:grid;grid-template-columns:1fr 1fr;gap:5mm}
.tray{border-radius:4mm;padding:0 0 2mm;border:1.6mm solid;background:#fff}
.tray.yes{border-color:#2FA36B;box-shadow:inset 0 .5mm 0 rgba(255,255,255,.6),0 1.4mm 0 #1C6E46,0 2.4mm 3mm rgba(0,0,0,.14)}
.tray.no{border-color:#7C6BF2;box-shadow:inset 0 .5mm 0 rgba(255,255,255,.6),0 1.4mm 0 #4A3BB0,0 2.4mm 3mm rgba(0,0,0,.14)}
.trh{display:flex;align-items:center;gap:1.6mm;padding:1mm 2.4mm 1.2mm;color:#fff}
.yes .trh{background:linear-gradient(#45C285,#2FA36B)}.no .trh{background:linear-gradient(#9A8CFF,#7C6BF2)}
.trh b{font:700 4.3mm/1 var(--zh)}
.trh .rule{margin-left:auto;padding:.6mm 2.2mm;border-radius:99px;background:#fff;font:700 3.6mm/1 var(--zh)}
.yes .rule{color:#1C6E46}.no .rule{color:#4A3BB0}
.rule i{font:700 4.6mm/1 var(--en);font-style:normal}
.thumb{width:7mm;height:7mm;flex:none;filter:drop-shadow(0 .4mm 0 rgba(0,0,0,.25))}
.trb{display:grid;gap:.6mm;padding:1.2mm 2.8mm 0}
.trb .strip{width:100%!important;height:auto!important}
.turn{position:absolute;right:10mm;bottom:3mm;margin:0;font:700 3.4mm/1 var(--zh);color:var(--mut)}

/* 第 2 頁抬頭 */
.hd2{display:flex;align-items:center;gap:3mm;padding:.9mm 3mm;border-radius:99px;background:#FFF6DA;border:.4mm solid var(--line);font:700 3.9mm/1 var(--zh)}
.hd2 p{margin:0 auto 0 0;font:700 3.6mm/1 var(--zh)}
.hd2 p b{font:800 4.4mm/1 var(--disp);color:var(--mag)}
.hint{color:var(--teal);font-weight:700}

/* 第 3 關 */
.mws{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm}
.t3 .how{display:flex;flex-wrap:wrap;align-items:center;gap:1mm 3mm}.t3 .how .bank{margin:0;display:inline-flex}
.mw{display:flex;flex-direction:column;align-items:center;text-align:center;padding:1mm 1mm 1.2mm;border-radius:3mm;background:#fff;border:.35mm solid #EADFC8}
.mw .pic{width:11mm;height:11mm}
.mw p{margin:.4mm 0 .1mm;font:700 4.2mm/1.35 var(--en);white-space:nowrap}
.mw .blank{width:15mm;height:5.6mm;position:relative;vertical-align:-1.4mm}
.mw .blank .ans{position:absolute;left:0;right:0;bottom:.3mm;color:#D3122F;font:700 4.4mm/1 var(--en)}
.mw small{font:400 3.2mm/1 var(--zh);color:var(--mut)}

/* 第 4 關 */
.imps{display:grid;grid-template-columns:1fr 1fr;gap:1.6mm 5mm}
.imp{display:grid;grid-template-columns:11mm minmax(0,1fr);gap:.5mm 2mm;align-items:center}
.imp .pic{width:11mm;height:11mm}
.bub{position:relative;display:flex;align-items:center;gap:2mm;padding:.8mm 2.4mm;border-radius:3mm;background:#fff;border:.4mm solid #C9C2E6;box-shadow:0 .6mm 0 #C9C2E6}
.bub::before{content:"";position:absolute;left:-2.1mm;top:50%;width:3.2mm;height:3.2mm;background:#fff;border-left:.4mm solid #C9C2E6;border-bottom:.4mm solid #C9C2E6;transform:translateY(-50%) rotate(45deg)}
.bub p{margin:0;font:700 4.1mm/1.2 var(--en);flex:1}
.tf{display:flex;gap:2.4mm}
.tb{display:flex;flex-direction:column;align-items:center}
.tb .thumb{width:5.8mm;height:5.8mm}
.tb small{font:700 2.6mm/1 var(--zh);color:var(--mut)}
.fix{grid-column:2;display:flex;align-items:center;gap:1.6mm}
.fix small{flex:none;font:700 3mm/1.2 var(--zh);color:var(--mut);width:9mm}
.fix .strip{width:auto!important;flex:1;height:auto!important}

/* 第 5 關 */
.menu{display:grid;grid-template-columns:50mm minmax(0,1fr);gap:4mm;align-items:center}
.thali{display:block;width:50mm;height:auto}
.india{white-space:nowrap}
.india .en{font-weight:700;margin-right:1mm}
.ln{display:flex;align-items:center;gap:2mm;margin:.3mm 0}
.ln .n{flex:none;width:5.6mm;height:5.6mm;border-radius:50%;background:linear-gradient(#FFF3B0,#F4B000);border:.3mm solid #A86A00;font:800 3.4mm/5.4mm var(--disp);text-align:center;color:#5A3300}
.ln .strip{width:auto!important;flex:1;height:auto!important}
.check{display:flex;flex-wrap:wrap;gap:1mm 4mm;margin:1.2mm 0 0;font:700 3.3mm/1.3 var(--zh);color:var(--teal)}

/* 第 6、7 關 */
.pair{display:grid;grid-template-columns:1fr 1fr;gap:4mm}
.cmp{width:100%;border-collapse:separate;border-spacing:0 .8mm}
.cmp thead th{font:700 2.5mm/1.05 var(--zh);color:var(--mag);text-align:center;padding:0;vertical-align:bottom}
.cmp td,.cmp tbody th{background:#fff;padding:.3mm 1mm;border-top:.3mm solid #EFE3C8;border-bottom:.3mm solid #EFE3C8}
.cmp td:first-child{border-left:.3mm solid #EFE3C8;border-radius:2mm 0 0 2mm}
.cmp td:last-child{border-right:.3mm solid #EFE3C8;border-radius:0 2mm 2mm 0}
.cmp .ic{width:10mm;text-align:center}
.cmp .ic svg{width:8.2mm;height:8.2mm;overflow:visible;vertical-align:middle}
.cmp tbody th{font:700 3.2mm/1.3 var(--zh);text-align:left}
.cmp .sd{white-space:nowrap}
.cmp .sd span{display:inline-block;margin:0 1mm;font:700 3.6mm/1.2 var(--en)}
.dinner{display:grid;gap:1.4mm;margin:0 0 1.2mm}
.dinner .me,.dinner .fam{display:flex;align-items:center;gap:1.6mm;padding:1mm 2mm;border-radius:3mm;background:#fff;border:.35mm solid #C9C2E6}
.dinner .fam{margin-left:12mm;background:#FFF4E2;border-color:#F0C98C}
.who{flex:none;padding:.4mm 1.8mm;border-radius:99px;background:var(--teal);color:#fff;font:700 3mm/1.3 var(--zh)}
.fam .who{background:var(--saf)}
.dinner .strip{width:auto!important;flex:1;height:auto!important}
.fam p{margin:0;font:700 4.6mm/1.2 var(--en)}
.sign{display:flex;flex-wrap:wrap;align-items:center;gap:1mm 4mm;margin:.8mm 0 0;font:700 3.4mm/1.4 var(--zh)}
.sign .blank.l{width:30mm}.sign .blank.xl{width:52mm}

/* 自評 */
.selfc{padding:1.6mm 3.4mm 1.8mm;border-radius:4mm;background:linear-gradient(90deg,#F1EDFF,#FFF4E2);border:.4mm solid #D9D0F4;box-shadow:0 1mm 0 #D9D0F4}
.selfc h2{display:flex;align-items:baseline;gap:2mm;margin:0 0 1.2mm}
.selfc h2 b{font:700 5mm/1 var(--zh)}
.selfc h2 em{font:800 4mm/1 var(--disp);font-style:normal;color:var(--mag)}
.selfc h2 span{margin-left:auto;font:400 3.2mm/1 var(--zh);color:var(--mut)}
.sc3s{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm}
.sc3{display:flex;align-items:center;gap:1.5mm;padding:1mm 1.6mm;border-radius:3mm;background:#fff;border:.35mm solid #DDD5F5}
.sc3 p{margin:0;flex:1;display:grid;grid-template-columns:6mm 1fr;align-items:center;column-gap:1.2mm;font:700 3.2mm/1.2 var(--zh)}
.sc3 p i{flex:none;display:grid;place-items:center;width:6mm;height:6mm;border-radius:50%;background:#2B1F6B;color:#FFC531;font:700 3.6mm/1 var(--zh);font-style:normal}
.sc3 p .en{grid-column:2;font:800 2.5mm/1 var(--disp);color:var(--mag)}
.sc3 p i{grid-row:1/3}
.ths{flex:none;display:flex;gap:1mm}
.ths span{display:flex;flex-direction:column;align-items:center;gap:.2mm}
.ths .thumb{width:5.8mm;height:5.8mm}
.ths small{font:700 2.2mm/1 var(--zh);color:var(--mut);white-space:nowrap}
.selfc h2 .want{margin-left:4mm;font:700 3.4mm/1 var(--zh);color:var(--ink)}
.want .blank.l{width:40mm}
.cp{margin-top:auto;font:400 2.6mm/1.3 var(--zh);color:#8A85A8;text-align:center}

/* 黑白（省墨）：只在列印或預覽時把顏色拿掉，線條和字都還在 */
body.bw .page{filter:grayscale(1) contrast(1.08)}
body.bw .map{background:#fff;color:var(--ink);border:.4mm solid #555;box-shadow:none}
body.bw .maph,body.bw .lamps .nm{color:var(--ink)}
body.bw .maph b{color:var(--ink)}

.blank .fill{display:block;text-align:center;white-space:nowrap;font:700 4.3mm/5mm var(--zh);color:var(--ink);margin-top:-.6mm}
.bar #printClass[hidden]{display:none}
.page.cp{display:none}
@media screen and (max-width:900px){.pages{width:auto;margin:12px 0}.page{margin:0 auto 12px}}
@media print{
 html,body{background:#fff}
 .bar,.notes{display:none!important}
 .pages{width:auto;margin:0;zoom:1!important}
 .page{margin:0;box-shadow:none;break-after:page}
 .page:last-child{break-after:auto}
 body.classprint .page.cp{display:block!important}
 *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
}
'''

NOTES = '''
<section class="notes" aria-label="給老師的說明">
 <h2>給老師：這張學習單怎麼用</h2>
 <p>課後回家寫，約 20 分鐘；建議 A4 雙面列印（彩色或黑白都可以，黑白請勾上方「黑白省墨」再列印）。隔天上課用 3 分鐘對答案：請學生念出第 1 關的派對密語，再請兩三位說出自己菜單上的一句話。</p>
 <div class="tw"><table>
  <thead><tr><th scope="col">關卡</th><th scope="col">學生做什麼</th><th scope="col">對應教案</th></tr></thead>
  <tbody>
   <tr><td>1 單字偵探</td><td>看圖從 Word Bank 選字、一格一個字母；★ 格排出派對密語 HAPPY（Happy Diwali!）</td><td>目標一（字詞），延伸到認讀與拼寫</td></tr>
   <tr><td>2 數得出來嗎？</td><td>問 Can you count it?，把 8 種食物分進加 s／不加 s 兩個盤子</td><td>目標二（說出加 s 的規則並分類）</td></tr>
   <tr><td>3 量詞魔法</td><td>a bowl of rice、a piece of cake、a cup of cream、two bowls of curry</td><td>目標二的延伸（上課簡報第 5 頁的量詞）</td></tr>
   <tr><td>4 抓出內鬼</td><td>四句裡找出兩句用錯的（apple 少了 s、rices 多了 s）並改寫</td><td>目標四（指出用錯的字並說理由）</td></tr>
   <tr><td>5 我的派對菜單</td><td>選 3 種食物（至少 1 種印度食物），寫 3 句 I want some ___.</td><td>目標三（句型）、目標六（印度食物）</td></tr>
   <tr><td>6 比一比</td><td>排燈節和元宵節：燈火、節慶食物、和家人過節，圈 same／different</td><td>目標六（same／different 比較兩個節慶）</td></tr>
   <tr><td>7 晚餐任務</td><td>晚餐時用英語說一句，家人簽名</td><td>回家任務（7-Ⅲ-3，不列入本節課評量）</td></tr>
   <tr><td>我會了嗎？</td><td>聽、說、想三張卡，用大拇指自評（和上課的三種手勢相同）</td><td>課後自評，可和上課前後的自評對照</td></tr>
  </tbody>
 </table></div>
 <p>解答：勾上方「顯示解答」就會用紅字顯示，也可以下載「解答 PDF」。第 5、7 關沒有標準答案，看句子有沒有正確加 s 即可。</p>
 <p>圖案都是本課自行繪製（食物角色、油燈、燈籠、派對桌、餐盤）；字型為開放授權字型（霞鶩文楷 TC、Andika、Baloo 2）。Word 檔的文字可以直接修改，圖可以換。</p>
</section>'''

PAGE_JS = r'''
<script>
(function(){
 var b=document.body,q=location.search+location.hash;
 function set(cls,on){b.classList.toggle(cls,on);var el=document.getElementById(cls);if(el)el.checked=on;}
 if(/key/.test(q))set('key',true);
 if(/bw/.test(q))set('bw',true);
 ['key','bw'].forEach(function(id){var el=document.getElementById(id);if(el)el.addEventListener('change',function(){b.classList.toggle(id,el.checked);});});
 var pk=document.getElementById('printKey'),ps=document.getElementById('printStu');
 function pr(key){var was=b.classList.contains('key');b.classList.toggle('key',key);
  var back=function(){b.classList.toggle('key',was);window.removeEventListener('afterprint',back);};
  window.addEventListener('afterprint',back);window.print();}
 if(ps)ps.addEventListener('click',function(){pr(false);});
 if(pk)pk.addEventListener('click',function(){pr(true);});
 var pages=document.querySelector('.pages');
 /* 印全班：名字只在這台電腦（Lunch Box Lab「教師工具 → 抽座號」存的 lunchboxlab.names.v1），網頁原始碼裡沒有名字 */
 function names(){try{var o=JSON.parse(localStorage.getItem('lunchboxlab.names.v1')||'{}');return o&&typeof o==='object'?o:{};}catch(e){return {};}}
 function full(o,n){return String(o[n]==null?'':o[n]).replace(/[<>&"'`\\\s,]/g,'').slice(0,6);}
 function seats(){var o=names(),a=[];for(var n=1;n<=6;n++)a.push({n:n,name:full(o,n)});return a.some(function(x){return x.name;})?a:null;}
 function fillIn(root,x){[].slice.call(root.querySelectorAll('[data-f]')).forEach(function(bl){var v=bl.getAttribute('data-f')==='seat'?String(x.n):x.name;if(!v)return;var f=document.createElement('span');f.className='fill';f.textContent=v;bl.appendChild(f);});}
 function clear(){[].slice.call(document.querySelectorAll('.page.cp')).forEach(function(el){el.remove();});[].slice.call(document.querySelectorAll('.blank .fill')).forEach(function(el){el.remove();});b.classList.remove('classprint');}
 /* 第 1 號寫在原本那兩頁上，2-6 號複製兩頁接在後面（只有列印時看得到）；圖案的 id 參照的是原本那兩頁，所以原本的不能藏起來 */
 function prepare(){clear();var list=seats();if(!list)return 0;var src=[].slice.call(document.querySelectorAll('.pages > .page'));
  src.forEach(function(pg){fillIn(pg,list[0]);});
  list.slice(1).forEach(function(x){src.forEach(function(pg){var c=pg.cloneNode(true);c.classList.add('cp');c.removeAttribute('aria-label');c.setAttribute('aria-hidden','true');
   [].slice.call(c.querySelectorAll('.blank .fill')).forEach(function(el){el.remove();});fillIn(c,x);pages.appendChild(c);});});
  b.classList.add('classprint');return list.length;}
 var pc=document.getElementById('printClass');
 if(pc&&seats())pc.hidden=false;
 if(pc)pc.addEventListener('click',function(){if(!prepare())return;var was=b.classList.contains('key');b.classList.remove('key');
  var back=function(){clear();b.classList.toggle('key',was);window.removeEventListener('afterprint',back);};window.addEventListener('afterprint',back);window.print();});
 window.WSClass={prepare:prepare,clear:clear};
 function fit(){if(!pages)return;var w=document.documentElement.clientWidth-16,full=793.7;var z=Math.min(1,w/full);pages.style.zoom=z<1?z:'';}
 fit();addEventListener('resize',fit);
 if(/print/.test(location.hash))(document.fonts?document.fonts.ready:Promise.resolve()).then(function(){setTimeout(function(){window.print();},300);});
})();
</script>'''

def build():
    global CH, CREST
    CH = load_chars()
    CUSTOM.update({'ricebowl': rice_bowl(), 'creamcup': cream_cup(), 'lantern': lantern(), 'family': family(), 'curry2': curry_two()})
    from PIL import Image
    im = Image.open(os.path.join(LAB, 'crest.webp')).convert('RGBA')
    buf = io.BytesIO(); im.save(buf, 'PNG', optimize=True)
    CREST = 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()
    head = f'''<!doctype html>
<!-- 著作權所有 © 2026 imacipadtw-lang，保留一切權利。本檔公開可見不代表授權，見倉庫根目錄 LICENSE。
     這個檔案由 make_worksheet.py 產生，請改那支程式，不要直接改這裡。 -->
<html lang="zh-Hant"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow,noai,noimageai">
<meta name="ws-version" content="{VERSION}">
<title>Diwali Party 課後學習單</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Andika:wght@400;700&family=Baloo+2:wght@700;800&family=LXGW+WenKai+TC:wght@400;700&display=swap">
<style>{CSS}</style></head><body>
{DEFS}
<div class="bar"><div class="in">
 <h1>Diwali Party 課後學習單<small>五年甲班・A4 兩頁（可雙面）・{VERSION}</small></h1>
 <button type="button" class="pri" id="printStu">🖨 列印</button>
 <button type="button" id="printClass" hidden title="名字只存在這台電腦">🖨 印全班 6 份（寫好座號、姓名）</button>
 <button type="button" id="printKey">🖨 列印解答</button>
 <a href="download/diwali-worksheet.docx" download>⬇ Word（可編輯）</a>
 <a href="download/diwali-worksheet.pdf" download>⬇ PDF</a>
 <a href="download/diwali-worksheet-key.pdf" download>⬇ 解答 PDF</a>
 <label><input type="checkbox" id="key">顯示解答</label>
 <label><input type="checkbox" id="bw">黑白省墨</label>
</div></div>
<main class="pages">'''
    doc = head + page1() + page2() + '</main>' + NOTES + PAGE_JS + '</body></html>'
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(doc)
    print('wrote', os.path.relpath(OUT), f'{len(doc)//1024} KB')

if __name__ == '__main__':
    build()
    if '--files' in sys.argv:
        subprocess.check_call(['node', os.path.join(HERE, 'make_worksheet_files.js')])
        subprocess.check_call(['python3', os.path.join(HERE, 'make_worksheet_docx.py')])
