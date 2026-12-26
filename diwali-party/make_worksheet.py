#!/usr/bin/env python3
"""課後學習單「Diwali Party 派對任務卡」（五年甲班，115.12.28 觀課那一節的回家作業）— 115.12.26 重做

  python3 diwali-party/make_worksheet.py           → diwali-party/worksheet.html（網頁：預覽、列印、下載）
  python3 diwali-party/make_worksheet.py --files   → 另外產生 download/ 的 PDF（學生版、解答版）與 Word
                                                   （要 Playwright：NODE_PATH=$(npm root -g)）

這一版只練兩件事：11 個食物單字，和 I want some ___. 這個句子（管理者 115.12.26：不教可數不可數、不提加不加 s；
字要大、彩色、小孩看了就喜歡）。單字一律寫成句子裡的寫法（eggs、noodles…），不解釋為什麼。
內容只在這一份：WORDS、各關的題目、答案都寫在下面；網頁、PDF、Word 都由這裡來。
圖都是程式畫的：食物角色用 lunch-box-lab/chars.js（本專案自己畫的角色），校徽用 lunch-box-lab/crest.webp。
學習單不放學生姓名、老師姓名（列印全班時名字從這台電腦的設定帶入，不在檔案裡）。
"""
import base64, html, io, json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
LAB = os.path.join(HERE, '..', 'lunch-box-lab')
OUT = os.path.join(HERE, 'worksheet.html')
VERSION = '2026.12.26'

# ---------------------------------------------------------------- content
# (chars.js 的圖名, 句子裡的寫法, 中文, 是不是 Ankita 帶來的印度食物)
WORDS = [('rice', 'rice', '飯', 0), ('cake', 'cake', '蛋糕', 0), ('egg', 'eggs', '蛋', 0), ('noodles', 'noodles', '麵', 0),
         ('dumplings', 'dumplings', '水餃', 0), ('chicken', 'chicken', '雞肉', 0), ('hamburger', 'hamburgers', '漢堡', 0), ('cream', 'cream', '奶油', 0),
         ('naan', 'naan', '印度烤餅', 1), ('curry', 'curry', '咖哩', 1), ('samosa', 'samosas', '咖哩餃', 1)]
BY = {w[0]: w for w in WORDS}
# 第 2 關：連連看（左邊的圖 → 右邊的字）
MATCH_L = ['dumplings', 'chicken', 'samosa', 'cream', 'hamburger']
MATCH_R = ['cream', 'samosa', 'dumplings', 'hamburger', 'chicken']
# 第 3 關：排一排（第一題是範例）
ORDER = [('rice', ['some', 'I', 'rice', 'want']), ('cake', ['want', 'cake', 'I', 'some']), ('noodles', ['noodles', 'some', 'want', 'I'])]
# (中文, English, 說明) — Word 版的標題和說明也讀這裡
TASKS = [('唸一唸、描一描', 'Read and trace', '指著圖大聲唸，再用鉛筆把灰色的字描一次。黃色框是 Ankita 帶來的印度食物。'),
         ('連連看', 'Match', '把圖和對的字用線連起來。'),
         ('排一排', 'Put the words in order', '把字卡排成對的句子，寫在線上。第一題是範例。'),
         ('我的派對菜單', 'My party menu', '在三個盤子裡畫出你想帶去派對的食物，第 3 盤要畫印度食物。再把字寫在線上。'),
         ('晚餐任務', 'Dinner mission', '今天吃晚餐的時候，用英語說一次。')]
SONG_URL = 'https://imacipadtw-lang.github.io/teachers/diwali-party/song.html'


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
    cells = ''.join('<figure class="wd%s">%s<span class="tr">%s</span><small>%s</small></figure>'
                    % (' in' if w[3] else '', char(w[0]), esc(w[1]), esc(w[2])) for w in WORDS)
    cells += '<figure class="wd say"><div class="bub">I want<br>some <u>___</u>.</div><small>我想要一些 ___。</small></figure>'
    left = ''.join('<li><span class="pic">%s</span><i class="dot"></i></li>' % char(k) for k in MATCH_L)
    right = ''.join('<li><i class="dot"></i><span class="word">%s</span></li>' % esc(BY[k][1]) for k in MATCH_R)
    n = len(MATCH_L)
    key = ''.join('<line x1="0" y1="%.2f" x2="100" y2="%.2f"/>' % ((i + .5) * 100 / n, (MATCH_R.index(k) + .5) * 100 / n) for i, k in enumerate(MATCH_L))
    return f"""<section class="page p1" aria-label="第 1 頁">
<div class="top" data-png="top">
 <img class="crest" src="{CREST}" alt="土城國小校徽">
 <div class="ttl"><p class="k">Food for Ankita's Diwali Party</p><h1>派對任務卡</h1><p class="s">今天學會了 <b>I want some ___.</b></p></div>
 <div class="peek" aria-hidden="true">{char('samosa')}{char('curry')}{char('naan')}</div>
</div>
<div class="who"><span>五年甲班</span><span>座號 <i class="blank" data-f="seat"></i></span><span>姓名 <i class="blank wide" data-f="name"></i></span><span class="lamps" aria-hidden="true">{''.join('<i>%d</i>' % (k + 1) for k in range(len(TASKS)))}</span></div>
<article class="task t1">{head(1)}
 <div class="grid" data-png="b1">{cells}</div></article>
<article class="task t2">{head(2)}
 <div class="match" data-png="b2"><ul class="ml">{left}</ul><svg class="mk" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{key}</svg><ul class="mr">{right}</ul></div></article>
<p class="pg">做完一關，就把上面的號碼塗上顏色。　1 / 2</p>
</section>"""


def page2():
    rows = ''
    for i, (k, chips) in enumerate(ORDER):
        rows += '<div class="ord"><span class="pic">%s</span><div class="chips">%s</div>%s</div>' % (
            char(k), ''.join('<b>%s</b>' % esc(c) for c in chips), lines(ans='I want some %s.' % BY[k][1], example=(i == 0)))
    bank = ''.join('<span class="bk%s">%s%s</span>' % (' in' if w[3] else '', char(w[0]), esc(w[1])) for w in WORDS)
    cards = ''.join('<div class="mc%s"><div class="plate"><i>%d</i></div>%s<p class="iws">I want some</p>%s</div>'
                    % (' in' if j == 2 else '', j + 1, '<em>印度食物</em>' if j == 2 else '', lines()) for j in range(3))
    return f"""<section class="page p2" aria-label="第 2 頁">
<article class="task t3">{head(3)}
 <div class="ords" data-png="b3">{rows}</div></article>
<article class="task t4">{head(4)}
 <div class="menuw" data-png="b4"><div class="cards">{cards}</div>
 <div class="bank"><b>可以選</b>{bank}</div></div></article>
<div class="row2">
 <article class="task t5">{head(5)}
  <div class="dm" data-png="b5"><div class="bub big">I want some <u>______</u>.</div>
   <ul class="ck"><li><i class="box"></i>我對家人說了這一句。</li><li><i class="box"></i>我教家人也說了一次。</li><li>家人簽名 <i class="blank wide"></i></li></ul></div></article>
 <aside class="side">
  <div class="self" data-png="self"><b>我學會了嗎？</b><p>把一個圈圈塗上顏色。</p><ul><li><i class="g"></i>我會說了</li><li><i class="y"></i>有點會</li><li><i class="r"></i>還需要幫忙</li></ul></div>
  <div class="song" data-png="song"><div id="qr" class="qr"></div><p><b>再聽一次 Boxy 的歌</b>掃一掃，邊聽邊按答案。</p></div>
 </aside>
</div>
<p class="pg two"><span>座號 <i class="blank sm" data-f="seat"></i>　姓名 <i class="blank sm wide" data-f="name"></i></span><span>© 2026 土城國小英語課　本學習單的文字與圖案皆為原創繪製。　2 / 2</span></p>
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
.ttl h1{margin:1mm 0 0;font:700 31pt/1.05 var(--z);color:#3A148F;letter-spacing:.08em;text-shadow:.5mm .7mm 0 #fff}
.ttl .s{margin:2mm 0 0;font:700 13pt/1.3 var(--z)}.ttl .s b{font:800 16pt/1 var(--e);background:#fff;border:.7mm solid var(--ink);border-radius:99mm;padding:.9mm 3mm .3mm;margin-left:1mm;white-space:nowrap}
.peek{display:flex;gap:0;flex:none}.peek svg{width:22mm;height:22mm}
.who{display:flex;align-items:center;gap:6mm;font:700 15pt/1 var(--z);padding:0 2mm}
.blank{display:inline-block;width:16mm;height:8mm;border-bottom:.6mm solid var(--ink);vertical-align:bottom;position:relative}.blank.wide{width:44mm}
.blank .fill{position:absolute;left:0;right:0;bottom:.6mm;text-align:center;font:700 15pt/1 var(--z)}
.lamps{margin-left:auto;display:flex;gap:1.6mm}.lamps i{width:9mm;height:9mm;border-radius:50%;border:.7mm dashed var(--ink);display:grid;place-items:center;font:800 12pt/1 var(--e);font-style:normal;color:var(--mut);background:#fff}
/* 每一關 */
.task{border:1.2mm solid var(--ink);border-radius:7mm;background:var(--bg,#fff);box-shadow:0 1.6mm 0 var(--ink);padding:3mm 4mm 3.4mm;display:flex;flex-direction:column;gap:2.4mm;min-height:0}
.th{display:grid;grid-template-columns:auto 1fr;column-gap:3mm;align-items:center}
.th .no{grid-row:1/3;width:13mm;height:13mm;border-radius:50%;background:var(--c,var(--gold));border:1mm solid var(--ink);display:grid;place-items:center;font:800 22pt/1 var(--e);font-style:normal;padding-top:.6mm}
.th h2{margin:0;font:800 19pt/1.1 var(--z)}.th h2 small{margin-left:3mm;font:700 14pt/1 var(--e);color:var(--p)}
.th p{margin:.4mm 0 0;font:400 12.5pt/1.3 var(--z);color:#3B2F5C}
.t1{--bg:#FFF8DC;--c:#FFC531;flex:1}.t2{--bg:#E9FBF7;--c:#5FE6D2}.t3{--bg:#F1EBFF;--c:#B9A2FF}.t4{--bg:#FFEFF6;--c:#FF8AC0}.t5{--bg:#FFF8DC;--c:#FFC531;flex:1}
/* 1 唸一唸、描一描 */
.grid{flex:1;display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(3,1fr);gap:2.2mm;min-height:0}
.wd{margin:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.5mm;background:#fff;border:.8mm solid var(--ink);border-radius:4.5mm;padding:.8mm 1.2mm;min-width:0;min-height:0}
.wd.in{background:#FFF0B3;box-shadow:inset 0 0 0 .7mm #FFC531}
.wd svg{width:16.5mm;height:16.5mm;flex:none}
.tr{display:block;align-self:stretch;text-align:center;font:700 17pt/1.5 var(--w);color:#B4BAD2;white-space:nowrap;
 background:linear-gradient(#8E98BA,#8E98BA) 0 10%/100% .25mm no-repeat,linear-gradient(90deg,#B9C1DA 60%,transparent 0) 0 44%/2mm .22mm repeat-x,linear-gradient(#E2557A,#E2557A) 0 77%/100% .3mm no-repeat,linear-gradient(#8E98BA,#8E98BA) 0 100%/100% .25mm no-repeat}
.wd small{font:700 12pt/1.1 var(--z);color:var(--mut)}
.wd.say{background:#fff;text-align:center;border-style:dashed;gap:2mm}
.bub{font:800 19pt/1.15 var(--e);color:#4B1FA6}.bub u{text-decoration:none;color:#E6257F}
/* 2 連連看 */
.match{display:grid;grid-template-columns:auto 1fr auto;height:71mm}
.match ul{list-style:none;margin:0;padding:0;display:grid;grid-auto-rows:14.2mm}
.match li{display:flex;align-items:center;gap:3mm}
.ml .pic{width:13mm;height:13mm;display:block;background:#fff;border:.8mm solid var(--ink);border-radius:4mm;padding:.6mm}
.mr li{justify-content:flex-start}.mr .word{font:700 20pt/1 var(--w);background:#fff;border:.8mm solid var(--ink);border-radius:99mm;padding:1.4mm 5mm .8mm;min-width:52mm;text-align:center}
.dot{width:4mm;height:4mm;border-radius:50%;background:var(--ink);flex:none}
.mk{width:100%;height:71mm;display:block}.mk line{stroke:#E0245E;stroke-width:1.1;vector-effect:non-scaling-stroke;visibility:hidden}
body.key .mk line{visibility:visible}
/* 3 排一排 */
.ords{display:grid;gap:2.4mm}.ord{display:grid;grid-template-columns:16mm 80mm 1fr;align-items:center;gap:3mm}
.ord .pic{width:16mm;height:16mm;display:block}
.chips{display:flex;gap:1.4mm}.chips b{font:700 16pt/1 var(--w);background:#fff;border:.8mm solid var(--ink);border-radius:3mm;padding:1.9mm 2.3mm 1.3mm;box-shadow:0 .8mm 0 var(--ink);white-space:nowrap}
.chips b:nth-child(1){background:#FFE27A}.chips b:nth-child(2){background:#CFF5EE}.chips b:nth-child(3){background:#FFD3E8}.chips b:nth-child(4){background:#E0D6FF}
.lines{position:relative;height:13mm;display:flex;align-items:center;gap:3mm;padding:0 2mm;min-width:0;
 background:linear-gradient(#8E98BA,#8E98BA) 0 14%/100% .25mm no-repeat,linear-gradient(90deg,#B9C1DA 60%,transparent 0) 0 43%/2mm .22mm repeat-x,linear-gradient(#E2557A,#E2557A) 0 72%/100% .3mm no-repeat,linear-gradient(#8E98BA,#8E98BA) 0 100%/100% .25mm no-repeat}
.lines .pre,.lines b{font:700 20pt/13mm var(--w);white-space:nowrap}
.lines b.ex{color:#8A8FA8}.lines b.ans{color:#E0245E;visibility:hidden}body.key .lines b.ans{visibility:visible}
/* 4 我的派對菜單：三張卡，一張一個盤子＋一句 */
.menuw{display:grid;gap:2.6mm}
.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm}
.mc{position:relative;display:flex;flex-direction:column;align-items:center;gap:1.2mm;background:#fff;border:.8mm solid var(--ink);border-radius:5mm;padding:2mm 2.4mm 2.4mm}
.mc.in{background:#FFF0B3;box-shadow:inset 0 0 0 .7mm #FFC531}
.plate{position:relative;width:33mm;height:33mm;border-radius:50%;border:1mm solid var(--ink);background:radial-gradient(circle,#fff 0 60%,#EDE6FF 61% 100%);box-shadow:0 1.2mm 0 var(--ink)}
.mc.in .plate{background:radial-gradient(circle,#fff 0 60%,#FFD75E 61% 100%)}
.plate i{position:absolute;left:-1.5mm;top:-1.5mm;width:10mm;height:10mm;border-radius:50%;background:var(--gold);border:.8mm solid var(--ink);display:grid;place-items:center;font:800 15pt/1 var(--e);font-style:normal;padding-top:.4mm}
.mc em{position:absolute;right:2mm;top:2mm;font:700 11pt/1 var(--z);font-style:normal;background:#FFC531;border:.7mm solid var(--ink);border-radius:99mm;padding:1mm 2.4mm}
.iws{margin:1mm 0 0;align-self:flex-start;font:700 20pt/1 var(--w)}
.mc .lines{align-self:stretch;height:12.5mm}.mc .lines::after{content:".";position:absolute;right:1mm;bottom:2.2mm;font:700 21pt/1 var(--w)}
.bank{display:flex;flex-wrap:wrap;gap:1.2mm 1.5mm;align-items:center;font:700 12pt/1 var(--z)}.bank>b{margin-right:1mm}
.bk{display:inline-flex;align-items:center;gap:.6mm;font:700 13pt/1 var(--w);background:#fff;border:.6mm solid var(--ink);border-radius:99mm;padding:.2mm 2.6mm .2mm .6mm}
.bk svg{width:7.5mm;height:7.5mm}.bk.in{background:#FFE27A}
/* 5 晚餐任務＋自評＋歌 */
.row2{display:grid;grid-template-columns:1fr 62mm;gap:3mm;flex:1;min-height:0}
.dm{flex:1;display:flex;flex-direction:column;gap:2.4mm;justify-content:center}
.bub.big{align-self:flex-start;font:800 23pt/1 var(--e);background:#fff;border:1mm solid var(--ink);border-radius:6mm 6mm 6mm 1mm;padding:3mm 5mm 2mm;box-shadow:0 1.2mm 0 var(--ink)}
.ck{list-style:none;margin:0;padding:0;display:grid;gap:2mm;font:700 13.5pt/1.2 var(--z)}.ck li{display:flex;align-items:center;gap:2.4mm}
.box{width:6.5mm;height:6.5mm;border:.8mm solid var(--ink);border-radius:1.4mm;background:#fff;flex:none}
.side{display:flex;flex-direction:column;gap:3mm;min-height:0}
.self,.song{border:1.2mm solid var(--ink);border-radius:7mm;box-shadow:0 1.6mm 0 var(--ink);padding:2.6mm 3.4mm}
.self{background:#fff;flex:1;min-height:0}.self b{font:800 15pt/1.1 var(--z)}.self p{margin:.4mm 0 1.4mm;font:400 11.5pt/1.2 var(--z);color:var(--mut)}
.self ul{list-style:none;margin:0;padding:0;display:grid;gap:1.6mm;font:700 13pt/1 var(--z)}.self li{display:flex;align-items:center;gap:2.4mm}
.self i{width:8.5mm;height:8.5mm;border-radius:50%;border:1mm solid var(--c);background:#fff;flex:none}.self .g{--c:#1F9D55}.self .y{--c:#E0A800}.self .r{--c:#D92D20}
.song{background:#E9FBF7;display:grid;grid-template-columns:20mm 1fr;gap:2.4mm;align-items:center}
.qr{width:20mm;height:20mm;background:#fff;line-height:0}.qr img,.qr canvas{width:100%!important;height:100%!important}
.song p{margin:0;font:400 11pt/1.3 var(--z)}.song b{display:block;font:800 12.5pt/1.2 var(--z)}
.pg{margin:0;text-align:center;font:400 9.5pt/1 var(--z);color:var(--mut)}
.pg.two{display:flex;justify-content:space-between;align-items:flex-end;padding:0 2mm}.pg.two>span:first-child{font:700 11pt/1 var(--z);color:var(--ink)}
.blank.sm{width:11mm;height:5mm}.blank.sm.wide{width:30mm}.blank.sm .fill{font:700 11pt/1 var(--z);bottom:.4mm}
body.bw .page::before{display:none}body.bw .top,body.bw .task,body.bw .wd.in,body.bw .chips b,body.bw .bk.in,body.bw .song,body.bw .plate,body.bw .mc.in,body.bw .mc.in .plate{background:#fff!important}
.notes{max-width:210mm;margin:0 auto;padding:0 12px 40px;font:400 15px/1.7 var(--z)}.notes h2{font:800 18px/1.3 var(--z)}.notes li{margin:2px 0}
@page{size:A4;margin:0}
@media print{html{background:#fff}.bar,.notes{display:none}.pages{padding:0;gap:0;zoom:1!important}.page{box-shadow:none;break-after:page}.page:last-child{break-after:auto}}
'''

NOTES = '''
<section class="notes" aria-label="給老師">
<h2>給老師</h2>
<ul>
 <li>這張學習單只練兩件事：11 個食物單字，和 <b>I want some ___.</b>。單字都寫成句子裡的寫法，不解釋文法。</li>
 <li>五關對應這節課的三個目標：聽得懂（第 1、2 關）、說得出來（第 3、4 關）、用得出去（第 5 關對家人說）。</li>
 <li>最後的三個圈圈和課堂上的三色鈕一樣：我會說了／有點會／還需要幫忙。結果用來決定下一節怎麼教，不算成績。</li>
 <li>解答：第 2 關、第 3 關有標準答案（按「顯示解答」或下載解答 PDF）；第 4、5 關是學生自己的選擇。</li>
 <li>Word 檔裡每一關的標題和說明是文字，可以直接改；題目本身是圖片。</li>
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
    doc = head_ + page1() + page2() + '</main>' + NOTES + PAGE_JS + '</body></html>'
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(doc)
    print('wrote', os.path.relpath(OUT), f'{len(doc)//1024} KB')


if __name__ == '__main__':
    build()
    if '--files' in sys.argv:
        subprocess.check_call(['node', os.path.join(HERE, 'make_worksheet_files.js')])
        subprocess.check_call(['python3', os.path.join(HERE, 'make_worksheet_docx.py')])
