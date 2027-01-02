#!/usr/bin/env python3
"""課後學習單「小猴子的派對任務」（五年甲班，115.12.28 觀課那一節的回家作業）— 115.12.26 晚上依音樂影片與 Wordwall 重做

  python3 diwali-party/make_worksheet.py           → diwali-party/worksheet.html（網頁：預覽、列印、下載）
  python3 diwali-party/make_worksheet.py --files   → 另外產生 download/ 的 PDF（學生版、解答版）與 Word
                                                   （要 Playwright：NODE_PATH=$(npm root -g)）

管理者 115.12.26：「學習單要根據上面的資料有趣的重新製作過」＝她做的音樂影片 Boxy The Lost Lunch Box（3D 版）和 Wordwall 的 10 個字。
五關：影片裡蓋子下的食物（影片畫面）→ Wordwall 配對 → 第一個字母拼出 SHARE → 迷宮 Don't give up → 我的派對菜單。
只練單字和 I want some ___.（不教可數不可數、不提加不加 s）；字要大、彩色。115.12.27 管理者：「要有創意、學生看了很想寫的彩色版、沒有著作權疑慮、自行專業設計」→ 不再用影片畫面，所有圖都由這支程式畫。
內容只在這一份：WORDS、各關的題目、答案都寫在下面；網頁、PDF、Word 都由這裡來。
食物角色用 lunch-box-lab/chars.js（本專案自己畫的角色），校徽用 lunch-box-lab/crest.webp；小猴子、Boxy、五個場景、油燈、彩旗都是下面的函式畫的（原創，沒有用照片或別人的圖）。
學習單不放學生姓名、老師姓名（列印全班時名字從這台電腦的設定帶入，不在檔案裡）。
"""
import base64, html, io, json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
LAB = os.path.join(HERE, '..', 'lunch-box-lab')
OUT = os.path.join(HERE, 'worksheet.html')
VERSION = '2026.12.27'

# ---------------------------------------------------------------- content
# 115.12.26 晚上重做：依管理者做的音樂影片 Boxy The Lost Lunch Box 和課堂上的 Wordwall（英語護照 10 個字）。
# (chars.js 的圖名, 英文, 中文)：Wordwall「Matching Pairs」的 10 組，順序和寫法照 Wordwall
WW = [('rice', 'rice', '米飯'), ('cream', 'ice cream', '冰淇淋'), ('egg', 'egg', '蛋'), ('hamburger', 'hamburger', '漢堡'), ('cake', 'cake', '蛋糕'),
      ('apple', 'apple', '蘋果'), ('noodles', 'noodles', '麵'), ('fish', 'fish', '魚'), ('dumplings', 'dumplings', '水餃'), ('chicken', 'chicken', '雞肉')]
WW_BANK = ['noodles', 'egg', 'chicken', 'rice', 'fish', 'cake', 'hamburger', 'dumplings', 'cream', 'apple']   # 中文那一排的順序（號碼 1-10）
# 第 1 關：影片裡小猴子掀開的五個蓋子（照歌的順序）。(圖檔, 地方, 圖名, 句子裡的寫法)
SCENES = [('雪山', '雪山', 'rice', 'rice'), ('草地', '草地', 'egg', 'eggs'), ('海邊', '海邊', 'cake', 'cake'),
          ('派對', '派對', 'noodles', 'noodles'), ('派對夜', '派對', 'samosa', 'samosas')]
SCENE_BANK = ['cake', 'egg', 'rice', 'noodles', 'samosa']
SAY = {'rice': 'rice', 'egg': 'eggs', 'cake': 'cake', 'noodles': 'noodles', 'samosa': 'samosas', 'naan': 'naan', 'curry': 'curry'}
# 第 3 關：每樣食物的第一個字母 → SHARE（影片最後 Boxy 和小猴子一起分享食物）
SECRET = [('samosa', 'samosas'), ('hamburger', 'hamburger'), ('apple', 'apple'), ('rice', 'rice'), ('egg', 'eggs')]
# 第 4 關：迷宮。正確的路上有三樣食物，死路裡有另外三樣
MAZE_ON = ['dumplings', 'chicken', 'naan']
MAZE_OFF = ['cream', 'curry', 'hamburger']
MAZE_LIST = ['dumplings', 'cream', 'chicken', 'curry', 'naan', 'hamburger']
MAZE_COLS, MAZE_ROWS, MAZE_SEED = 14, 6, None     # None＝第一次執行時挑一個合適的迷宮，挑到的號碼會印出來
# (中文, English, 說明) — Word 版的標題和說明也讀這裡
TASKS = [('蓋子裡是什麼？', 'What does Monkey want?', '影片裡，小猴子每到一個地方就掀開一個蓋子。看泡泡裡的影子猜一猜：蓋子裡是什麼？從右下角選字，寫在線上。忘記了，就掃第 2 頁的 QR code 再看一次。第 1 題是範例。'),
         ('Wordwall 配對', 'Match up', '和課堂上的 Wordwall 一樣。每個英文字是哪一樣食物？把號碼寫在圈圈裡。'),
         ('Boxy 的祕密', "Boxy's secret word", '把每樣食物的第一個字母寫進格子裡，就知道 Boxy 最後說了什麼。'),
         ('迷宮：別放棄！', "Don't give up!", '幫小猴子走到 Boxy 那裡。路上會遇到三樣食物，在下面把它們打勾。'),
         ('我的派對菜單', 'My party menu', '把你想帶去派對的三樣食物畫進便當盒，第 3 格要是印度食物（naan、curry、samosas）。寫好以後，唸給家人聽。')]
SONG_URL = 'https://imacipadtw-lang.github.io/teachers/diwali-party/song.html'
# ---------------------------------------------------------------- 自己畫的圖（115.12.27：全部原創繪製，不用照片、不用影片畫面）
INKC = '#24190A'
_sid = [0]
MONKEY = ('<circle cx="34" cy="112" r="27" fill="#8A5A2B" stroke="{k}" stroke-width="5"/><circle cx="34" cy="112" r="14" fill="#F7C9A3"/>'
          '<circle cx="166" cy="112" r="27" fill="#8A5A2B" stroke="{k}" stroke-width="5"/><circle cx="166" cy="112" r="14" fill="#F7C9A3"/>'
          '<circle cx="100" cy="116" r="66" fill="#A06A35" stroke="{k}" stroke-width="5"/>'
          '<circle cx="79" cy="108" r="31" fill="#FBDDB9"/><circle cx="121" cy="108" r="31" fill="#FBDDB9"/><ellipse cx="100" cy="140" rx="41" ry="30" fill="#FBDDB9"/>'
          '<circle cx="78" cy="110" r="9" fill="{k}"/><circle cx="122" cy="110" r="9" fill="{k}"/><circle cx="81" cy="107" r="3" fill="#fff"/><circle cx="125" cy="107" r="3" fill="#fff"/>'
          '<ellipse cx="100" cy="130" rx="6" ry="4" fill="#7A4A22"/><path d="M80 142q20 20 40 0" fill="none" stroke="{k}" stroke-width="5" stroke-linecap="round"/>'
          '<circle cx="60" cy="136" r="9" fill="#FF9DBB" opacity=".8"/><circle cx="140" cy="136" r="9" fill="#FF9DBB" opacity=".8"/>'
          '<path d="M68 60 100 8l32 52z" fill="#FF5FA2" stroke="{k}" stroke-width="5" stroke-linejoin="round"/><path d="M84 38h32M76 50h48" stroke="#FFE27A" stroke-width="5"/>'
          '<circle cx="100" cy="10" r="9" fill="#FFC531" stroke="{k}" stroke-width="4"/>').format(k=INKC)
BOXY = ('<path d="M70 50q0-28 30-28t30 28" fill="none" stroke="{k}" stroke-width="10" stroke-linecap="round"/><path d="M70 50q0-28 30-28t30 28" fill="none" stroke="#FF8AC0" stroke-width="4" stroke-linecap="round"/>'
        '<rect x="20" y="48" width="160" height="44" rx="16" fill="#2CC7B5" stroke="{k}" stroke-width="5"/><rect x="34" y="58" width="64" height="8" rx="4" fill="#A8F3E9"/>'
        '<rect x="28" y="86" width="144" height="96" rx="20" fill="#FFC531" stroke="{k}" stroke-width="5"/><rect x="40" y="96" width="14" height="40" rx="7" fill="#FFE27A"/>'
        '<rect x="88" y="80" width="24" height="20" rx="5" fill="#fff" stroke="{k}" stroke-width="4"/>'
        '<circle cx="76" cy="128" r="10" fill="{k}"/><circle cx="124" cy="128" r="10" fill="{k}"/><circle cx="79" cy="125" r="3.4" fill="#fff"/><circle cx="127" cy="125" r="3.4" fill="#fff"/>'
        '<path d="M84 148q16 18 32 0z" fill="#FF6B8B" stroke="{k}" stroke-width="5" stroke-linejoin="round"/>'
        '<circle cx="56" cy="148" r="9" fill="#FF9D5C" opacity=".85"/><circle cx="144" cy="148" r="9" fill="#FF9D5C" opacity=".85"/>').format(k=INKC)


def monkey(cls='mk'):
    return '<svg class="%s" viewBox="0 0 200 200" role="img" aria-label="小猴子">%s</svg>' % (cls, MONKEY)


def boxy(cls='bxy'):
    return '<svg class="%s" viewBox="0 0 200 200" role="img" aria-label="午餐盒 Boxy">%s</svg>' % (cls, BOXY)


def diya(n):
    """排燈節的小油燈：火焰留白，完成一關就塗上顏色"""
    return ('<i><svg viewBox="0 0 40 44" aria-hidden="true"><path d="M20 3c6 7 8 11 8 15a8 8 0 0 1-16 0c0-4 2-8 8-15z" fill="#fff" stroke="%s" stroke-width="1.7" stroke-dasharray="2.4 1.8"/>'
            '<path d="M3 27h34q-2 14-17 14T3 27z" fill="#E8833A" stroke="%s" stroke-width="2.2" stroke-linejoin="round"/><path d="M8 31q12 5 24 0" stroke="#FFD27A" stroke-width="1.8" fill="none"/></svg><b>%d</b></i>') % (INKC, INKC, n)


def bunting():
    """頁首的彩旗"""
    cols = ['#FF5FA2', '#FFC531', '#2CC7B5', '#6B3FE0', '#FF8A3D', '#5BB8F5']
    flags = ''.join('<path d="M%d 2 %d 2 %d 15z" fill="%s" stroke="%s" stroke-width=".8" stroke-linejoin="round"/>' % (6 + k * 16, 18 + k * 16, 12 + k * 16, cols[k % 6], INKC) for k in range(25))
    return '<svg class="bunt" viewBox="0 0 400 17" preserveAspectRatio="none" aria-hidden="true"><path d="M0 2H400" stroke="%s" stroke-width="1.2"/>%s</svg>' % (INKC, flags)


SCENE_BG = {
 '雪山': '<rect width="160" height="86" fill="#CDEBFF"/><path d="M-4 70 34 18 72 70z" fill="#8FC3F2"/><path d="M34 18 23 34q5.5 5 11 0 5.5 5 11 0z" fill="#fff"/>'
        '<path d="M52 70 98 8 150 70z" fill="#6FAEE8"/><path d="M98 8 84 28q7 6 14 0 7 6 14 0z" fill="#fff"/><rect y="66" width="160" height="20" fill="#F4FAFF"/>'
        + ''.join('<circle cx="%d" cy="%d" r="1.5" fill="#fff"/>' % p for p in ((12, 14), (58, 30), (76, 12), (150, 60), (20, 48), (104, 56))),
 '草地': '<rect width="160" height="86" fill="#D9F6FF"/><circle cx="78" cy="14" r="9" fill="#FFD84D"/><ellipse cx="34" cy="84" rx="78" ry="30" fill="#8EDB6B"/><ellipse cx="132" cy="90" rx="72" ry="30" fill="#6CCB55"/>'
        + ''.join('<circle cx="%d" cy="%d" r="2.2" fill="%s"/><circle cx="%d" cy="%d" r=".9" fill="#FFE27A"/>' % (x, y, c, x, y) for x, y, c in ((10, 70, '#FF8AC0'), (30, 62, '#fff'), (118, 70, '#FF8AC0'), (146, 76, '#fff'), (132, 64, '#FFC531'))),
 '海邊': '<rect width="160" height="86" fill="#BFEFFF"/><circle cx="76" cy="14" r="9" fill="#FFD84D"/><rect y="36" width="160" height="22" fill="#39B8E0"/>'
        '<path d="M0 42q8-4 16 0t16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0" stroke="#fff" stroke-width="1.6" fill="none"/><rect y="56" width="160" height="30" fill="#FFE2A6"/>'
        '<path d="M140 62 133 56l14-1z" fill="#FF8A3D" stroke="%s" stroke-width="1"/><circle cx="16" cy="66" r="2" fill="#FF8AC0"/>' % INKC,
 '派對': '<rect width="160" height="86" fill="#5B3FD0"/><path d="M0 8q40 14 80 0t80 0" stroke="#fff" stroke-width="1" fill="none"/>'
        + ''.join('<path d="M%d %d l8 0 -4 9z" fill="%s"/>' % (x, y, c) for x, y, c in ((8, 10, '#FFC531'), (26, 13, '#FF5FA2'), (44, 14, '#2CC7B5'), (62, 13, '#FFC531'), (88, 9, '#FF5FA2')))
        + '<circle cx="14" cy="38" r="7" fill="#FF5FA2"/><path d="M14 45v12" stroke="#fff" stroke-width=".8"/><circle cx="30" cy="30" r="7" fill="#FFC531"/><path d="M30 37v14" stroke="#fff" stroke-width=".8"/><rect y="72" width="160" height="14" fill="#FF8AC0"/>',
 '派對夜': '<rect width="160" height="86" fill="#2B1B6B"/>' + ''.join('<circle cx="%d" cy="%d" r="1.3" fill="#FFE27A"/>' % p for p in ((10, 10), (30, 20), (54, 8), (80, 18), (96, 6), (20, 40), (58, 34)))
        + '<path d="M0 6q20 10 40 4t40 2 28-4" stroke="#FFC531" stroke-width=".8" fill="none"/>' + ''.join('<circle cx="%d" cy="%d" r="2.4" fill="%s"/>' % p for p in ((10, 10, '#FF5FA2'), (26, 12, '#FFC531'), (44, 9, '#2CC7B5'), (62, 11, '#FF8A3D'), (82, 12, '#FF5FA2')))
        + '<rect y="72" width="160" height="14" fill="#FFB300"/>' + ''.join('<path d="M%d 66c2 2.4 3 4 3 5.4a3 3 0 0 1-6 0c0-1.4 1-3 3-5.4z" fill="#FFD84D"/><path d="M%d 74h10q-1 5-5 5t-5-5z" fill="#E8833A" stroke="%s" stroke-width=".8"/>' % (x, x - 5, INKC) for x in (20, 138)),
}


def scene(kind, food, place):
    """第 1 關的一格：場景、蓋著的餐盤、泡泡裡是食物的影子（都是向量圖）"""
    _sid[0] += 1
    u = 's%d' % _sid[0]
    inner = char(food)
    inner = inner[inner.index('>') + 1:inner.rindex('</svg>')]
    return (f'<svg class="scn" viewBox="0 0 160 86" preserveAspectRatio="xMidYMid slice" role="img" aria-label="{place}：小猴子看著蓋住的餐盤，泡泡裡是食物的影子">'
            f'<defs><linearGradient id="{u}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#AEB9CF"/></linearGradient>'
            f'<filter id="{u}f" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 0.22  0 0 0 0 0.12  0 0 0 0 0.5  0 0 0 1 0"/></filter></defs>'
            f'{SCENE_BG[kind]}'
            f'<circle cx="103" cy="50" r="2.6" fill="#fff" stroke="{INKC}" stroke-width="1.2"/><circle cx="109" cy="43" r="4" fill="#fff" stroke="{INKC}" stroke-width="1.4"/>'
            f'<circle cx="130" cy="27" r="21" fill="#fff" stroke="{INKC}" stroke-width="2"/><g filter="url(#{u}f)"><svg x="112" y="9" width="36" height="36" viewBox="-20 -20 440 440">{inner}</svg></g>'
            f'<ellipse cx="74" cy="78" rx="37" ry="5.5" fill="#fff" stroke="{INKC}" stroke-width="2"/><path d="M43 76a31 27 0 0 1 62 0z" fill="url(#{u}g)" stroke="{INKC}" stroke-width="2" stroke-linejoin="round"/>'
            f'<circle cx="74" cy="47" r="4" fill="#E9EEF6" stroke="{INKC}" stroke-width="1.8"/><path d="M52 70a22 19 0 0 1 10-14" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>'
            f'<text x="74" y="73" text-anchor="middle" font-family="Baloo 2,Andika,sans-serif" font-weight="800" font-size="21" fill="#6B3FE0">?</text>'
            f'<svg x="2" y="44" width="40" height="40" viewBox="0 0 200 200">{MONKEY}</svg></svg>')


def make_maze(cols, rows, seed):
    """→ (通道的集合, 正確的路, 死路的格子)。起點在左邊中間，終點在右邊中間。"""
    import random
    from collections import deque
    rnd = random.Random(seed)
    start, end = (0, rows // 2 - 1), (cols - 1, rows // 2)
    seen, stack, links = {start}, [start], set()
    while stack:
        x, y = stack[-1]
        nb = [(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x + dx < cols and 0 <= y + dy < rows and (x + dx, y + dy) not in seen]
        if not nb:
            stack.pop(); continue
        n = rnd.choice(nb); seen.add(n); links.add(frozenset(((x, y), n))); stack.append(n)
    prev, q = {start: None}, deque([start])
    while q:
        c = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (c[0] + dx, c[1] + dy)
            if frozenset((c, n)) in links and n not in prev:
                prev[n] = c; q.append(n)
    path, c = [], end
    while c:
        path.append(c); c = prev[c]
    path.reverse()
    deg = {}
    for l in links:
        for c in l:
            deg[c] = deg.get(c, 0) + 1
    dead = sorted(c for c, d in deg.items() if d == 1 and c not in path)
    return links, path, dead, start, end


def pick_maze():
    """挑一個路夠長、死路分散的迷宮（固定的號碼，所以每次產生的學習單一樣）"""
    for seed in ([MAZE_SEED] if MAZE_SEED is not None else range(1, 400)):
        links, path, dead, start, end = make_maze(MAZE_COLS, MAZE_ROWS, seed)
        far = [d for d in dead if all(abs(d[0] - p[0]) + abs(d[1] - p[1]) >= 1 for p in (start, end))]
        thirds = [[d for d in far if lo <= d[0] < hi] for lo, hi in ((1, 5), (5, 10), (10, MAZE_COLS))]
        if 26 <= len(path) <= 40 and all(thirds):
            on = [path[round(len(path) * f)] for f in (.26, .5, .74)]
            off = [t[len(t) // 2] for t in thirds]
            if len(set(on + off)) == 6:
                return seed, links, path, on, off, start, end
    raise SystemExit('no maze found')


def esc(s):
    return html.escape(str(s), quote=True)


# ---------------------------------------------------------------- characters
def load_chars():
    js = ("global.window={};require(%s);const o={};for(const c of window.CHARS)o[c]=window.CHAR(c,{size:400});"
          "process.stdout.write(JSON.stringify(o))") % json.dumps(os.path.join(LAB, 'chars.js'))
    return json.loads(subprocess.check_output(['node', '-e', js]))


CH = {}
_uid = [0]


def char(name, cls='ch'):
    """一個角色。同一個角色在頁面上出現很多次，所以每一份的 id 都換成不重複的。"""
    s = CH[name]
    _uid[0] += 1
    u = 'w%d-' % _uid[0]
    body = s[s.index('>') + 1:s.rindex('</svg>')]
    import re
    ids = set(re.findall(r'id="([^"]+)"', body))
    for i in ids:
        body = body.replace('id="%s"' % i, 'id="%s%s"' % (u, i)).replace('url(#%s)' % i, 'url(#%s%s)' % (u, i)).replace('href="#%s"' % i, 'href="#%s%s"' % (u, i))
    return '<svg class="%s" viewBox="-20 -20 440 440" aria-hidden="true">%s</svg>' % (cls, body)


def lines(pre='', ans='', example=False):
    """一條四線格：pre（印好的字）＋留白寫字（解答版用紅字；範例直接印出來）"""
    a = '<b class="%s">%s</b>' % ('ex' if example else 'ans', esc(ans)) if ans else ''
    return '<div class="lines">%s%s</div>' % ('<span class="pre">%s</span>' % esc(pre) if pre else '', a)


def head(n):
    zh, en, tip = TASKS[n - 1]
    return '<header class="th"><i class="no">%d</i><h2>%s<small>%s</small></h2><p>%s</p></header>' % (n, esc(zh), esc(en), esc(tip))


# ---------------------------------------------------------------- pages
def page1():
    cells = ''
    for i, (img, place, k, word) in enumerate(SCENES):
        cells += ('<figure class="sc"><div class="ph">%s<b class="n">%d</b><span class="pl">%s</span></div>%s</figure>'
                  % (scene(img, k, place), i + 1, place, lines(ans=word, example=(i == 0))))
    bank = ''.join('<span class="bk">%s<b>%s</b></span>' % (char(k), esc(SAY[k])) for k in SCENE_BANK)
    cells += '<figure class="sc bankc"><b class="bt">蓋子裡是……</b><div class="bks">%s</div></figure>' % bank
    by = {w[0]: w for w in WW}
    zh = ''.join('<li><i>%d</i>%s<span%s>%s</span></li>' % (j + 1, char(k), ' class="l3"' if len(by[k][2]) > 2 else '', esc(by[k][2])) for j, k in enumerate(WW_BANK))   # 三個字的（冰淇淋）字小一點才放得下
    en = ''.join('<li><b class="w">%s</b><span class="o"><b class="ans">%d</b></span></li>' % (esc(w), WW_BANK.index(k) + 1) for k, w, _ in WW)
    return f"""<section class="page p1" aria-label="第 1 頁">
{bunting()}
<div class="top" data-png="top">
 <img class="crest" src="{CREST}" alt="土城國小校徽">
 <div class="ttl"><p class="k">Boxy The Lost Lunch Box</p><h1>小猴子的派對任務</h1><p class="s">跟著影片唱：<b>I want some ___.</b></p></div>
 <div class="peek" aria-hidden="true">{monkey()}{boxy()}</div>
</div>
<div class="who"><span>五年甲班</span><span>座號 <i class="blank" data-f="seat"></i></span><span>姓名 <i class="blank wide" data-f="name"></i></span><span class="lamps" aria-hidden="true"><em>完成一關，點亮一盞燈</em>{''.join(diya(k + 1) for k in range(len(TASKS)))}</span></div>
<article class="task t1">{head(1)}
 <div class="scenes" data-png="b1">{cells}</div></article>
<article class="task t2">{head(2)}
 <div class="ww" data-png="b2"><ul class="wz">{zh}</ul><ul class="we">{en}</ul></div></article>
<p class="pg">每完成一關，就把上面那盞燈的火焰塗上顏色。五盞燈都亮了，派對就開始！　1 / 2</p>
</section>"""


def maze_html():
    seed, links, path, on, off, start, end = pick_maze()
    C, R, u = MAZE_COLS, MAZE_ROWS, 10          # 一格 10 個單位
    W, H = C * u, R * u
    seg = []
    for y in range(R):
        for x in range(C):
            if x < C - 1 and frozenset(((x, y), (x + 1, y))) not in links:
                seg.append('M%d %dV%d' % ((x + 1) * u, y * u, (y + 1) * u))
            if y < R - 1 and frozenset(((x, y), (x, y + 1))) not in links:
                seg.append('M%d %dH%d' % (x * u, (y + 1) * u, (x + 1) * u))
    # 外框：起點左邊、終點右邊留缺口
    seg.append('M0 0H%dV%d' % (W, end[1] * u)); seg.append('M%d %dV%dH0V%d' % (W, (end[1] + 1) * u, H, (start[1] + 1) * u)); seg.append('M0 %dV0' % (start[1] * u))
    pts = ' '.join('%d,%d' % (x * u + u // 2, y * u + u // 2) for x, y in [(-1, start[1])] + path + [(C, end[1])])
    foods = ''
    for k, (x, y) in list(zip(MAZE_ON, on)) + list(zip(MAZE_OFF, off)):
        foods += '<span class="mf" style="left:%.3f%%;top:%.3f%%">%s</span>' % (x * 100 / C, y * 100 / R, char(k))
    ticks = ''.join('<li><i class="box">%s</i>%s</li>' % ('<b class="ans">✓</b>' if k in MAZE_ON else '', esc({'cream': 'ice cream'}.get(k, SAY.get(k, k)))) for k in MAZE_LIST)
    return seed, f"""<div class="mzw" data-png="b4"><div class="mzrow">
  <div class="mz" style="aspect-ratio:{C}/{R};--mc:{C};--mr:{R}"><div class="mzend a" style="--r:{start[1]}">{monkey('mzc')}<b>Start</b></div><div class="mzend z" style="--r:{end[1]}">{boxy('mzc')}<b>Boxy</b></div><svg viewBox="-1 -1 {W + 2} {H + 2}" preserveAspectRatio="none" aria-hidden="true"><rect x="0" y="0" width="{W}" height="{H}" fill="#fff"/>
   <polyline class="mzkey" points="{pts}"/><path d="{''.join(seg)}"/></svg>{foods}</div></div>
 <ul class="mzlist"><li class="q">路上有：</li>{ticks}</ul></div>"""


def page2():
    tiles = ''.join('<figure class="st"><i>%d</i>%s<figcaption><u>&nbsp;</u>%s</figcaption></figure>' % (j + 1, char(k), esc(w[1:])) for j, (k, w) in enumerate(SECRET))
    boxes = ''.join('<span class="lb"><i>%d</i><b class="ans">%s</b></span>' % (j + 1, esc(w[0].upper())) for j, (k, w) in enumerate(SECRET))
    seed, mz = maze_html()
    rows = ''.join('<div class="mrow%s"><span class="cellb"><i>%d</i><em>%s</em></span><span class="iws">I want some</span>%s</div>'
                   % (' in' if j == 2 else '', j + 1, '★ 印度食物' if j == 2 else '畫在這裡', lines()) for j in range(3))
    print('maze seed', seed)
    return f"""<section class="page p2" aria-label="第 2 頁">
<article class="task t3">{head(3)}
 <div class="secret" data-png="b3"><div class="tiles">{tiles}</div>
  <div class="bubrow">{boxy('bx')}<p class="sb">Let's {boxes} the food!<small>影片最後，Boxy 和小猴子一起做的事。</small></p></div></div></article>
<article class="task t4">{head(4)}
 {mz}</article>
<div class="row2">
 <article class="task t5">{head(5)}
  <div class="dm" data-png="b5"><div class="bento"><b class="lid">{boxy('bl')}Boxy 的便當盒</b>{rows}</div></div></article>
 <aside class="side">
  <div class="self" data-png="self"><b>我學會了嗎？</b><p>把一個圈圈塗上顏色。</p><ul><li><i class="g"></i>我會說了</li><li><i class="y"></i>有點會</li><li><i class="r"></i>還需要幫忙</li></ul><p class="fam"><i class="box"></i>我唸給家人聽了</p><p class="sig">家人簽名<i class="blank"></i></p></div>
  <div class="song" data-png="song"><div id="qr" class="qr"></div><p><b>再看一次影片</b>掃一掃，跟著唱、按答案。</p></div>
 </aside>
</div>
<p class="pg two"><span>座號 <i class="blank sm" data-f="seat"></i>　姓名 <i class="blank sm wide" data-f="name"></i></span><span>© 2026 土城國小英語課　本學習單文字與圖案皆為原創繪製。　2 / 2</span></p>
</section>"""


CSS = r'''
:root{--ink:#24190A;--mut:#5B4A7A;--p:#6B3FE0;--pink:#FF8AC0;--gold:#FFC531;--teal:#5FE6D2;--lav:#B9A2FF;--lime:#9BE36B;--or:#FFB07A;
 --e:"Baloo 2","Andika","Noto Sans TC",system-ui,sans-serif;--w:"Andika","Baloo 2",system-ui,sans-serif;--z:"LXGW WenKai TC","Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif}
*{box-sizing:border-box}
html{background:#EFEAFB}
body{margin:0;color:var(--ink);font:400 12pt/1.4 var(--z);-webkit-print-color-adjust:exact;print-color-adjust:exact}
.bar{position:sticky;top:0;z-index:5;background:#fff;border-bottom:3px solid var(--ink)}
.bar .in{max-width:210mm;margin:0 auto;padding:8px 10px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.bar h1{margin:0 auto 0 0;font:800 17px/1.2 var(--z)}.bar h1 small{display:block;font:400 12px/1.3 var(--z);color:var(--mut)}
.bar button,.bar a{font:700 14px/1 var(--z);padding:9px 14px;border-radius:999px;border:2.5px solid var(--ink);background:#fff;color:var(--ink);text-decoration:none;cursor:pointer}
.bar .pri{background:var(--gold)}.bar label{font:700 13px/1 var(--z);display:inline-flex;gap:4px;align-items:center}
.pages{display:flex;flex-direction:column;align-items:center;gap:14px;padding:14px 8px 30px;transform-origin:top center}
.page{position:relative;width:210mm;height:297mm;padding:8mm 9mm 6mm;background:#FFFDF6;overflow:hidden;display:flex;flex-direction:column;gap:3mm;box-shadow:0 4px 18px rgba(40,20,90,.18)}
.page::before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(60mm 44mm at 100% 0,#FFF0B3 0,transparent 70%),radial-gradient(60mm 50mm at 0 100%,#D9F7F1 0,transparent 70%),radial-gradient(50mm 40mm at 100% 100%,#FFE0EF 0,transparent 70%)}
.page>*{position:relative}
svg.ch{display:block;width:100%;height:100%}
/* 抬頭 */
.top{display:flex;align-items:center;gap:4mm;padding:3mm 4mm;border:1.2mm solid var(--ink);border-radius:7mm;background:linear-gradient(100deg,#FFE27A,#FFB8DA 60%,#C9B6FF);box-shadow:0 1.6mm 0 var(--ink)}
.crest{width:19mm;height:auto;flex:none;filter:drop-shadow(0 .8mm 0 rgba(36,25,10,.35))}
.ttl{flex:1;min-width:0}.ttl .k{margin:0;font:700 12pt/1 var(--e);letter-spacing:.02em;color:#4B1FA6}
.ttl h1{margin:1mm 0 0;font:700 27pt/1.05 var(--z);color:#3A148F;letter-spacing:.06em;text-shadow:.5mm .7mm 0 #fff;white-space:nowrap}
.ttl .s{margin:2mm 0 0;font:700 13pt/1.3 var(--z)}.ttl .s b{font:800 16pt/1 var(--e);background:#fff;border:.7mm solid var(--ink);border-radius:99mm;padding:.9mm 3mm .3mm;margin-left:1mm;white-space:nowrap}
.peek{display:flex;gap:.6mm;flex:none;align-items:flex-end}.peek svg{width:24mm;height:24mm;filter:drop-shadow(0 .8mm 0 rgba(36,25,10,.3))}.peek svg.bxy{width:21mm;height:21mm;transform:rotate(6deg)}
.bunt{position:absolute!important;left:0;top:0;width:100%;height:7.4mm}
.who{display:flex;align-items:center;gap:4mm;white-space:nowrap;font:700 15pt/1 var(--z);padding:0 2mm}
.blank{display:inline-block;width:16mm;height:8mm;border-bottom:.6mm solid var(--ink);vertical-align:bottom;position:relative}.blank.wide{width:44mm}
.blank .fill{position:absolute;left:0;right:0;bottom:.6mm;text-align:center;font:700 15pt/1 var(--z)}
.lamps{margin-left:auto;display:flex;align-items:center;gap:1.2mm}.lamps em{font:700 9.5pt/1 var(--z);font-style:normal;color:var(--mut);margin-right:.6mm}.lamps i{position:relative;width:8.2mm;height:9mm;font-style:normal}.lamps i svg{display:block;width:100%;height:100%}.lamps i b{position:absolute;left:0;right:0;bottom:.3mm;text-align:center;font:800 7.5pt/1 var(--e);color:#fff}
/* 每一關 */
.task{border:1.2mm solid var(--ink);border-radius:7mm;background:var(--bg,#fff);box-shadow:0 1.6mm 0 var(--ink);padding:3mm 4mm 3.4mm;display:flex;flex-direction:column;gap:2.4mm;min-height:0}
.th{display:grid;grid-template-columns:auto 1fr;column-gap:3mm;align-items:center}
.th .no{grid-row:1/3;width:13mm;height:13mm;border-radius:50%;background:var(--c,var(--gold));border:1mm solid var(--ink);display:grid;place-items:center;font:800 22pt/1 var(--e);font-style:normal;padding-top:.6mm}
.th h2{margin:0;font:800 19pt/1.1 var(--z)}.th h2 small{margin-left:3mm;font:700 14pt/1 var(--e);color:var(--p)}
.th p{margin:.4mm 0 0;font:400 12.5pt/1.3 var(--z);color:#3B2F5C}
.t1{--bg:#FFF8DC;--c:#FFC531;flex:1}.t2{--bg:#E9FBF7;--c:#5FE6D2}.t3{--bg:#F1EBFF;--c:#B9A2FF}.t4{--bg:#FFEFF6;--c:#FF8AC0;flex:1}.t5{--bg:#FFF8DC;--c:#FFC531}
/* 1 蓋子裡是什麼：五張影片畫面＋一格字庫 */
.scenes{flex:1;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(2,1fr);gap:2.4mm;min-height:0}
.sc{margin:0;display:flex;flex-direction:column;gap:1.2mm;background:#fff;border:.8mm solid var(--ink);border-radius:4.5mm;padding:1.3mm 1.5mm 1.6mm;min-width:0;min-height:0}
.sc .ph{position:relative;flex:1;min-height:0;border-radius:3mm;overflow:hidden;border:.5mm solid var(--ink)}
.sc .ph svg.scn{display:block;width:100%;height:100%}
.sc .n{position:absolute;left:1mm;top:1mm;width:8.5mm;height:8.5mm;border-radius:50%;background:var(--gold);border:.7mm solid var(--ink);display:grid;place-items:center;font:800 14pt/1 var(--e);padding-top:.4mm}
.sc .pl{position:absolute;left:11mm;top:1.6mm;font:700 11pt/1 var(--z);background:#fff;border:.5mm solid var(--ink);border-radius:99mm;padding:1mm 2.4mm}
.sc .lines{flex:none;height:11.5mm;justify-content:center}.sc .lines b{font-size:19pt;line-height:11.5mm}
.bankc{background:#FFF0B3;align-items:center;justify-content:center;gap:1.6mm}
.bankc .bt{font:800 15pt/1.1 var(--z)}
.bks{display:grid;grid-template-columns:1fr 1fr;gap:1.4mm 1.4mm;align-self:stretch}
.bk{display:flex;align-items:center;gap:.4mm;background:#fff;border:.6mm solid var(--ink);border-radius:99mm;padding:.2mm 1.4mm .2mm .4mm;min-width:0}
.bk:last-child{grid-column:1/3;justify-self:center}
.bk svg{width:6.6mm;height:6.6mm;flex:none}.bk b{font:700 12.5pt/1 var(--w);white-space:nowrap}
/* 2 Wordwall 配對：上面是有號碼的圖和中文，下面的英文字寫號碼 */
.ww{display:grid;gap:2.4mm}
.ww ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(5,1fr);gap:2mm}
.wz li{position:relative;display:flex;align-items:center;gap:1mm;background:#fff;border:.7mm solid var(--ink);border-radius:4mm;padding:.8mm 1.4mm .8mm 6.4mm;min-width:0}
.wz i{position:absolute;left:-1.2mm;top:-1.2mm;width:8mm;height:8mm;border-radius:50%;background:var(--teal);border:.7mm solid var(--ink);display:grid;place-items:center;font:800 12.5pt/1 var(--e);font-style:normal;padding-top:.4mm}
.wz svg{width:12.5mm;height:12.5mm;flex:none}.wz span{font:700 14.5pt/1.1 var(--z);white-space:nowrap}.wz span.l3{font-size:11.5pt;letter-spacing:-.03em}
.we li{display:flex;flex-direction:column;align-items:center;gap:.8mm;background:#FFF8DC;border:.7mm solid var(--ink);border-radius:4mm;padding:1.2mm .6mm 1.3mm;min-width:0}
.we .o{width:9.5mm;height:9.5mm;border-radius:50%;border:.7mm solid var(--ink);background:#fff;flex:none;display:grid;place-items:center}
.we .w{font:700 16pt/1.15 var(--w);white-space:nowrap}
.ans{color:#E0245E;visibility:hidden}body.key .ans{visibility:visible}
.we .ans{font:800 15pt/1 var(--e)}
/* 四線格 */
.lines{position:relative;height:13mm;display:flex;align-items:center;gap:3mm;padding:0 2mm;min-width:0;
 background:linear-gradient(#8E98BA,#8E98BA) 0 14%/100% .25mm no-repeat,linear-gradient(90deg,#B9C1DA 60%,transparent 0) 0 43%/2mm .22mm repeat-x,linear-gradient(#E2557A,#E2557A) 0 72%/100% .3mm no-repeat,linear-gradient(#8E98BA,#8E98BA) 0 100%/100% .25mm no-repeat}
.lines .pre,.lines b{font:700 20pt/13mm var(--w);white-space:nowrap}
.lines b.ex{color:#8A8FA8}
/* 3 Boxy 的祕密：第一個字母 → SHARE */
.secret{display:grid;gap:2.2mm}
.tiles{display:grid;grid-template-columns:repeat(5,1fr);gap:2.4mm}
.st{position:relative;margin:0;display:flex;flex-direction:column;align-items:center;background:#fff;border:.8mm solid var(--ink);border-radius:4.5mm;padding:1mm 1mm 1.4mm;min-width:0}
.st>i{position:absolute;left:-1.2mm;top:-1.2mm;width:8mm;height:8mm;border-radius:50%;background:var(--lav);border:.7mm solid var(--ink);display:grid;place-items:center;font:800 12.5pt/1 var(--e);font-style:normal;padding-top:.4mm}
.st svg{width:13mm;height:13mm}
.st figcaption{font:700 15pt/1.1 var(--w);white-space:nowrap}.st u{display:inline-block;width:5mm;border-bottom:.7mm solid #E0245E;text-decoration:none;margin-right:.4mm}
.bubrow{display:flex;align-items:center;gap:3mm}
.bx{width:17mm;height:17mm;flex:none}
.sb{margin:0;flex:1;display:flex;flex-wrap:wrap;align-items:center;gap:1.6mm;font:800 21pt/1 var(--e);color:#4B1FA6;background:#fff;border:1mm solid var(--ink);border-radius:6mm 6mm 6mm 1mm;padding:1.6mm 4mm 1.2mm;box-shadow:0 1.2mm 0 var(--ink)}
.sb small{flex-basis:100%;font:400 11.5pt/1.2 var(--z);color:var(--mut)}
.lb{position:relative;width:11mm;height:11.5mm;border:.8mm solid var(--ink);border-radius:2.4mm;background:#FFF8DC;display:grid;place-items:center}
.lb i{position:absolute;left:.8mm;top:.5mm;font:700 7.5pt/1 var(--e);font-style:normal;color:var(--mut)}.lb .ans{font:800 20pt/1 var(--e)}
/* 4 迷宮 */
.mzw{display:grid;gap:2mm}
.mzrow{padding:0 16.5mm}
.mz{position:relative;width:100%}
.mz svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.mz path{fill:none;stroke:var(--ink);stroke-width:1.15;stroke-linecap:round;stroke-linejoin:round}
.mzkey{fill:none;stroke:#E0245E;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:.2 3;visibility:hidden}body.key .mzkey{visibility:visible}
.mf{position:absolute;width:calc(100%/var(--mc));height:calc(100%/var(--mr));display:grid;place-items:center}.mf svg{width:84%;height:84%}
.mzend{position:absolute;width:14mm;top:calc(var(--r)*100%/var(--mr) + (100%/var(--mr) - 14mm)/2);text-align:center}.mzend.a{left:-16mm}.mzend.z{right:-16mm}
.mz .mzend svg{position:static;display:block;width:14mm;height:14mm;overflow:hidden}
.mzend b{display:block;margin-top:.6mm;font:800 10.5pt/1 var(--e);color:#4B1FA6}
.mzlist{list-style:none;margin:0;padding:0;display:flex;flex-wrap:nowrap;align-items:center;justify-content:space-between;gap:1.4mm 2mm;font:700 13.5pt/1 var(--w)}
.mzlist li{display:flex;align-items:center;gap:1.1mm;white-space:nowrap}.mzlist .q{font:700 12.5pt/1 var(--z)}.mzlist .box{width:5.8mm;height:5.8mm}
.box{width:6.5mm;height:6.5mm;border:.8mm solid var(--ink);border-radius:1.4mm;background:#fff;flex:none;display:grid;place-items:center;font-style:normal}.box .ans{font:800 13pt/1 var(--e)}
/* 5 我的派對菜單＋自評＋影片 */
.row2{display:grid;grid-template-columns:1fr 62mm;gap:3mm;flex:1;min-height:0}
.dm{flex:1;display:flex;flex-direction:column;gap:1.8mm;justify-content:center}
.bento{position:relative;display:grid;gap:1.4mm;background:#FFC531;border:1.1mm solid var(--ink);border-radius:6mm;padding:6mm 2.2mm 2mm;box-shadow:0 1.2mm 0 var(--ink)}
.lid{position:absolute;left:3mm;top:.5mm;display:flex;align-items:center;gap:1mm;font:800 11.5pt/1 var(--z);color:var(--ink)}.lid svg{width:6.4mm;height:6.4mm}
.mrow{position:relative;display:grid;grid-template-columns:31mm auto 1fr;align-items:center;gap:2.2mm;background:#FFFDF6;border:.7mm solid var(--ink);border-radius:3.6mm;padding:1mm 2mm 1mm 1mm}
.cellb{position:relative;height:13.6mm;border:.6mm dashed #8A7A55;border-radius:2.6mm;background:#fff;display:block}.mrow.in .cellb{background:#FFF3C4;border-color:#C77700}
.cellb i{position:absolute;left:-1.4mm;top:-1.4mm;width:6.6mm;height:6.6mm;border-radius:50%;background:var(--gold);border:.6mm solid var(--ink);display:grid;place-items:center;font:800 10.5pt/1 var(--e);font-style:normal;padding-top:.3mm}
.cellb em{position:absolute;right:1mm;bottom:.6mm;font:400 7.5pt/1 var(--z);font-style:normal;color:#9A8E73}.mrow.in .cellb em{color:#A85B00;font-weight:700}
.iws{font:700 17pt/1 var(--w);white-space:nowrap}
.mrow .lines{height:11.6mm}.mrow .lines::after{content:".";position:absolute;right:.6mm;bottom:2mm;font:700 20pt/1 var(--w)}
.self p.fam{margin:2.2mm 0 0;padding-top:2mm;border-top:.5mm dashed #B9A2FF;display:flex;align-items:center;gap:2mm;font:700 12pt/1 var(--z);color:var(--ink)}.self p.sig{margin:1.6mm 0 0;display:flex;align-items:flex-end;gap:1.6mm;font:700 12pt/1 var(--z);color:var(--ink)}.self p.sig .blank{flex:1;width:auto;height:6.6mm}
.side{display:flex;flex-direction:column;gap:3mm;min-height:0}
.self,.song{border:1.2mm solid var(--ink);border-radius:7mm;box-shadow:0 1.6mm 0 var(--ink);padding:2.6mm 3.4mm}
.self{background:#fff;flex:1;min-height:0}.self b{font:800 15pt/1.1 var(--z)}.self p{margin:.4mm 0 1.4mm;font:400 11.5pt/1.2 var(--z);color:var(--mut)}
.self ul{list-style:none;margin:0;padding:0;display:grid;gap:1.1mm;font:700 13pt/1 var(--z)}.self li{display:flex;align-items:center;gap:2.4mm}
.self li i{width:7.4mm;height:7.4mm;border-radius:50%;border:1mm solid var(--c);background:#fff;flex:none}.self .g{--c:#1F9D55}.self .y{--c:#E0A800}.self .r{--c:#D92D20}
.song{background:#E9FBF7;display:grid;grid-template-columns:20mm 1fr;gap:2.4mm;align-items:center}
.qr{width:20mm;height:20mm;background:#fff;line-height:0}.qr img,.qr canvas{width:100%!important;height:100%!important}
.song p{margin:0;font:400 11pt/1.3 var(--z)}.song b{display:block;font:800 12.5pt/1.2 var(--z)}
.pg{margin:0;text-align:center;font:400 9.5pt/1 var(--z);color:var(--mut)}
.pg.two{display:flex;justify-content:space-between;align-items:flex-end;padding:0 2mm}.pg.two>span:first-child{font:700 11pt/1 var(--z);color:var(--ink)}
.blank.sm{width:11mm;height:5mm}.blank.sm.wide{width:30mm}.blank.sm .fill{font:700 11pt/1 var(--z);bottom:.4mm}
body.bw .page::before{display:none}body.bw .top,body.bw .task,body.bw .bankc,body.bw .we li,body.bw .lb,body.bw .song,body.bw .plate{background:#fff!important}body.bw .sc .ph svg,body.bw .peek svg,body.bw .bx,body.bw .mzend svg,body.bw .bunt,body.bw .lamps svg,body.bw svg.ch{filter:grayscale(1)}body.bw .bento,body.bw .mrow,body.bw .cellb{background:#fff!important}
.notes{max-width:210mm;margin:0 auto;padding:0 12px 40px;font:400 15px/1.7 var(--z)}.notes h2{font:800 18px/1.3 var(--z)}.notes li{margin:2px 0}
@page{size:A4;margin:0}
@media print{html{background:#fff}.bar,.notes{display:none}.pages{padding:0;gap:0;zoom:1!important}.page{box-shadow:none;break-after:page}.page:last-child{break-after:auto}}
'''

NOTES = '''
<section class="notes" aria-label="給老師">
<h2>給老師</h2>
<ul>
 <li>這張學習單跟著課堂上的兩樣東西走：音樂影片 Boxy The Lost Lunch Box，和 Wordwall 的 10 個食物字。句子只有一個：<b>I want some ___.</b></li>
 <li>第 1 關的五格是依影片情節重新繪製的場景：蓋子還沒掀開，泡泡裡是食物的影子；學生看影子、想歌詞，或掃 QR code 再看一次來作答。第 2 關和課堂上的 Wordwall 是同一批字。</li>
 <li>第 3 關的答案是 SHARE（Let's share the food!），第 4 關正確的路上有 dumplings、chicken、naan。第 5 關是學生自己設計的菜單：把三樣食物畫進便當盒、寫成三句，再唸給家人聽。學習單上所有圖案都是原創繪製，沒有使用照片。</li>
 <li>最後的三個圈圈和課堂上的三色鈕一樣：我會說了／有點會／還需要幫忙。結果用來決定下一節怎麼教，不算成績。</li>
 <li>解答：按「顯示解答」或下載解答 PDF。Word 檔裡每一關的標題和說明是文字，可以直接改；題目本身是圖片。</li>
</ul>
</section>'''

PAGE_JS = r'''
<script src="vendor/qrcode.min.js"></script>
<script>
(function(){
 var b=document.body,q=location.search+location.hash;
 try{new QRCode(document.getElementById('qr'),{text:'__SONG__',width:240,height:240,correctLevel:QRCode.CorrectLevel.M});}catch(e){}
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
 /* 印全班：名字只在這台電腦（Lunch Box Lab 存的 lunchboxlab.names.v1），網頁原始碼裡沒有名字 */
 function names(){try{var o=JSON.parse(localStorage.getItem('lunchboxlab.names.v1')||'{}');return o&&typeof o==='object'?o:{};}catch(e){return {};}}
 function full(o,n){return String(o[n]==null?'':o[n]).replace(/[<>&"'`\\\s,]/g,'').slice(0,6);}
 function seats(){var o=names(),a=[];for(var n=1;n<=6;n++)a.push({n:n,name:full(o,n)});return a.some(function(x){return x.name;})?a:null;}
 function fillIn(root,x){[].slice.call(root.querySelectorAll('[data-f]')).forEach(function(bl){var v=bl.getAttribute('data-f')==='seat'?String(x.n):x.name;if(!v)return;var f=document.createElement('span');f.className='fill';f.textContent=v;bl.appendChild(f);});}
 function clear(){[].slice.call(document.querySelectorAll('.page.cp')).forEach(function(el){el.remove();});[].slice.call(document.querySelectorAll('.blank .fill')).forEach(function(el){el.remove();});b.classList.remove('classprint');}
 function prepare(){clear();var list=seats();if(!list)return 0;var src=[].slice.call(document.querySelectorAll('.pages > .page'));
  src.forEach(function(pg){fillIn(pg,list[0]);});
  list.slice(1).forEach(function(x){src.forEach(function(pg){var c=pg.cloneNode(true);c.classList.add('cp');c.removeAttribute('aria-label');c.setAttribute('aria-hidden','true');
   [].slice.call(c.querySelectorAll('.blank .fill')).forEach(function(el){el.remove();});[].slice.call(c.querySelectorAll('[id]')).forEach(function(el){el.removeAttribute('id');});fillIn(c,x);pages.appendChild(c);});});
  b.classList.add('classprint');return list.length;}
 var pc=document.getElementById('printClass');
 if(pc&&seats())pc.hidden=false;
 if(pc)pc.addEventListener('click',function(){if(!prepare())return;var was=b.classList.contains('key');b.classList.remove('key');
  var back=function(){clear();b.classList.toggle('key',was);window.removeEventListener('afterprint',back);};window.addEventListener('afterprint',back);window.print();});
 window.WSClass={prepare:prepare,clear:clear};
 function fit(){if(!pages)return;var w=document.documentElement.clientWidth-16,fullw=793.7;var z=Math.min(1,w/fullw);pages.style.zoom=z<1?z:'';}
 fit();addEventListener('resize',fit);
 if(/print/.test(location.hash))(document.fonts?document.fonts.ready:Promise.resolve()).then(function(){setTimeout(function(){window.print();},300);});
})();
</script>'''.replace('__SONG__', SONG_URL)

CREST = ''


def build():
    global CH, CREST
    CH = load_chars()
    from PIL import Image
    im = Image.open(os.path.join(LAB, 'crest.webp')).convert('RGBA')
    buf = io.BytesIO(); im.save(buf, 'PNG', optimize=True)
    CREST = 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()
    head_ = f'''<!doctype html>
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
<div class="bar"><div class="in">
 <h1>Diwali Party 課後學習單<small>五年甲班・A4 兩頁（可雙面）・{VERSION}</small></h1>
 <button type="button" class="pri" id="printStu">🖨 列印</button>
 <button type="button" id="printClass" hidden title="名字只存在這台電腦">🖨 印全班 6 份（寫好座號、姓名）</button>
 <button type="button" id="printKey">🖨 列印解答</button>
 <a href="download/diwali-worksheet.docx" download>⬇ Word</a>
 <a href="download/diwali-worksheet.pdf" download>⬇ PDF</a>
 <a href="download/diwali-worksheet-key.pdf" download>⬇ 解答 PDF</a>
 <label><input type="checkbox" id="key">顯示解答</label>
 <label><input type="checkbox" id="bw">黑白省墨</label>
</div></div>
<main class="pages">'''
    doc = head_ + page1() + page2() + '</main>' + NOTES + PAGE_JS + '<script src="offlinekit.js"></script><script src=../ihc-mark.js defer></script>\n</body></html>'
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(doc)
    print('wrote', os.path.relpath(OUT), f'{len(doc)//1024} KB')


if __name__ == '__main__':
    build()
    if '--files' in sys.argv:
        subprocess.check_call(['node', os.path.join(HERE, 'make_worksheet_files.js')])
        subprocess.check_call(['python3', os.path.join(HERE, 'make_worksheet_docx.py')])
