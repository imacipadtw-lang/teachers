#!/usr/bin/env python3
"""課程架構圖（115.12.17 管理者：「整個我的課程要有一個很漂亮的架構圖，讓他們一目了然」）

   python3 diwali-party/make_architecture.py

輸出（同一張圖，兩種底色）：
  talk-assets/architecture-dark.svg   說課簡報（黑底）；build.py 會把它直接嵌進 talk.html 的 <!--ARCH--> 位置
  download/architecture.svg           教案用（白底）；plan.html 引用，make_downloads.js 另轉 PNG 放進 Word
內容和教案一致：時間、四學、工具、證據、目標編號取自教案「柒、教學活動設計」與「伍、學習目標」；
文獻只用教案參考文獻裡有的（nantou/check_refs.py 的 REFS）。改教案的流程或目標，要一起改這裡。
"""
import os
from html import escape as E

here = os.path.dirname(os.path.abspath(__file__))
W, H = 1920, 1080

THEMES = {
    'dark': dict(bg='#000000', ink='#f5f5f7', mut='#a1a1a6', dim='#3a3a3c', card='#161617', card2='#1f1f21', line='#3a3a3c',
                 T='#ffb340', S='#5ac8fa', G='#30d158', X='#d58cff', F='#ff8a3d', on='#000000'),
    'light': dict(bg='#ffffff', ink='#1d1d1f', mut='#55555e', dim='#c9c9d1', card='#f5f5f7', card2='#ececf0', line='#d2d2d8',
                  T='#a85a00', S='#0a6aa8', G='#1a7a35', X='#8a33b8', F='#b8400b', on='#ffffff'),
}

FLOW = [  # (時間, 類型, 小標, 工具（一行一項）, 證據（一行一項）, 目標)
    ('20:00', 'T', '導入定標', ['Spin', '目標卡'], ['課前自評'], '聽・說・想'),
    ('22:00', 'S', '', ['Wordwall'], ['個人得分', '答錯字詞'], '目標一'),
    ('26:00', 'T', '點撥釐清', ['Can you count it?', '量詞', 'Impostor'], ['齊答與大拇指'], '目標二・四'),
    ('28:00', 'G', '', ['Party Menu'], ['首次答對題數'], '目標二・六'),
    ('32:00', 'X', '', ['錄音站', 'AI 即時回饋'], ['首次與最後得分'], '目標三・五'),
    ('35:00', 'T', '總結延伸', ['Speed Round', '離場句'], ['開口次數', '下課前自評'], '目標三'),
]
KIND = {'T': '教師導學', 'S': '學生自學', 'G': '組內共學', 'X': '組間互學'}
MINS = [2, 4, 2, 4, 3, 5]


def text(x, y, s, size, fill, weight=500, anchor='start', cls='', ls=0):
    return (f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}"'
            + (f' letter-spacing="{ls}"' if ls else '') + (f' class="{cls}"' if cls else '') + f'>{E(s)}</text>')


def wrap(s, n):
    """按字數切行（中文一個字算 1，英文字母算 0.55）"""
    out, cur, w = [], '', 0.0
    for tok in s.replace('・', '・\u200b').split('\u200b'):
        tw = sum(0.55 if ord(c) < 128 else 1 for c in tok)
        if cur and w + tw > n:
            out.append(cur); cur, w = tok, tw
        else:
            cur += tok; w += tw
    if cur: out.append(cur)
    return out


def svg(theme):
    c = THEMES[theme]
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" aria-labelledby="arch-t arch-d" class="arch arch-{theme}"'
         f' font-family="\'Noto Sans TC\',\'PingFang TC\',\'Microsoft JhengHei\',system-ui,sans-serif">',
         '<title id="arch-t">課程架構：Food for Ankita\'s Diwali Party</title>',
         '<desc id="arch-d">40 分鐘的流程：外師 20 分鐘介紹排燈節，中師 20 分鐘以四學進行；下方是四學與調節、自主學習歷程、學習證據的形成性評量循環，以及理論基礎。</desc>',
         f'<defs><marker id="ah-{theme}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="{c["mut"]}"/></marker></defs>',
         f'<rect width="{W}" height="{H}" fill="{c["bg"]}"/>']
    # ---- 標題 ----
    o.append('<g class="ar-head">')
    o.append(text(120, 118, '課程架構', 64, c['ink'], 800))
    o.append(text(420, 116, "Food for Ankita's Diwali Party｜五年級英語｜40 分鐘・中外師協同・iPad 學習", 28, c['mut'], 500))
    # 素養帶
    chips = [('核心素養', 'E-A1・E-B1・E-B2・E-C2・E-C3'), ('議題融入', '國際教育 國 E1・E4｜資訊教育 資 E5・E6・E9'), ('學習目標', '六項・記憶 → 評鑑（雙向細目表）')]
    x = 120
    for lab, val in chips:
        wv = 24 + len(lab) * 22 + 12 + sum(12 if ord(ch) < 128 else 22 for ch in val) + 22
        o.append(f'<rect x="{x}" y="146" width="{wv:.0f}" height="46" rx="23" fill="{c["card"]}" stroke="{c["line"]}"/>')
        o.append(text(x + 22, 177, lab, 22, c['T'], 800))
        o.append(text(x + 22 + len(lab) * 22 + 12, 177, val, 22, c['ink'], 500))
        x += wv + 16
    o.append('</g>')

    # ---- 流程 ----
    o.append('<g class="ar-flow" data-s="1">')
    top, hgt = 290, 378
    # 外師
    fx, fw = 120, 300
    o.append(f'<rect x="{fx}" y="{top}" width="{fw}" height="{hgt}" rx="22" fill="{c["card"]}" stroke="{c["F"]}" stroke-width="3"/>')
    o.append(f'<rect x="{fx}" y="{top}" width="{fw}" height="10" rx="5" fill="{c["F"]}"/>')
    o.append(text(fx + 26, top + 56, '0:00–20:00', 24, c['mut'], 600))
    o.append(text(fx + 26, top + 104, '外師主教', 40, c['F'], 800))
    o.append(text(fx + 26, top + 152, '認識排燈節', 32, c['ink'], 700))
    o.append(text(fx + 26, top + 196, '與元宵節比較', 24, c['mut']))
    o.append(text(fx + 26, top + 228, 'same / different', 24, c['mut']))
    o.append(text(fx + 26, top + 268, '結束時提問', 20, c['mut'], 700))
    o.append(text(fx + 26, top + 296, 'What food should we', 21, c['F'], 600))
    o.append(text(fx + 26, top + 322, 'bring to the party?', 21, c['F'], 600))
    o.append(f'<rect x="{fx + fw - 122}" y="{top + 22}" width="96" height="36" rx="18" fill="{c["F"]}"/>')
    o.append(text(fx + fw - 74, top + 48, '目標六', 21, c['on'], 800, 'middle'))
    # 交棒
    o.append(f'<path d="M{fx + fw + 6},{top + hgt / 2} L{fx + fw + 52},{top + hgt / 2}" stroke="{c["mut"]}" stroke-width="3" marker-end="url(#ah-{theme})"/>')
    # 中師六段
    gx0, gx1 = 486, 1800
    n, gap = len(FLOW), 26
    cw = (gx1 - gx0 - gap * (n - 1)) / n
    o.append(text(fx, top - 24, '前 20 分鐘　外師', 24, c['F'], 800))
    o.append(text(gx0, top - 24, '後 20 分鐘　中師主教｜科技輔助自主學習（四學）', 24, c['ink'], 800))
    for i, (t, k, sub, tool, ev, goal) in enumerate(FLOW):
        x = gx0 + i * (cw + gap); col = c[k]
        o.append(f'<g class="ar-card" style="--i:{i}">')
        o.append(f'<rect x="{x:.1f}" y="{top}" width="{cw:.1f}" height="{hgt}" rx="22" fill="{c["card"]}" stroke="{c["line"]}"/>')
        o.append(f'<rect x="{x:.1f}" y="{top}" width="{cw:.1f}" height="10" rx="5" fill="{col}"/>')
        o.append(text(x + 20, top + 48, t, 23, c['mut'], 600))
        o.append(text(x + cw - 18, top + 48, f'{MINS[i]} 分', 21, c['mut'], 500, 'end'))
        o.append(text(x + 20, top + 92, KIND[k], 32, col, 800))
        o.append(text(x + 20, top + 122, sub or '\u00a0', 21, col, 600))
        y = top + 166
        for ln in tool:
            o.append(text(x + 20, y, ln, 21 if len(ln) > 12 else 23, c['ink'], 700)); y += 30
        y = max(y + 10, top + 246)
        o.append(text(x + 20, y, '證據', 19, c['mut'], 700)); y += 26
        for ln in ev:
            o.append(text(x + 20, y, ln, 20, c['ink'], 500)); y += 26
        gw = 22 * len(goal) + 26
        o.append(f'<rect x="{x + 20:.1f}" y="{top + hgt - 50}" width="{gw}" height="34" rx="17" fill="none" stroke="{col}" stroke-width="2"/>')
        o.append(text(x + 20 + gw / 2, top + hgt - 26, goal, 20, col, 700, 'middle'))
        if i < n - 1:
            ax = x + cw + 3
            o.append(f'<path d="M{ax:.1f},{top + hgt / 2} L{ax + gap - 6:.1f},{top + hgt / 2}" stroke="{c["mut"]}" stroke-width="3" marker-end="url(#ah-{theme})"/>')
        o.append('</g>')
    o.append('</g>')

    # ---- 下方三格 ----
    by, bh = 702, 278
    o.append('<g class="ar-base" data-s="2">')
    panels = [(120, 512), (660, 556), (1244, 556)]
    for (px, pw) in panels:
        o.append(f'<rect x="{px}" y="{by}" width="{pw}" height="{bh}" rx="22" fill="{c["card"]}" stroke="{c["line"]}"/>')
    # 1 四學 × 調節
    px = panels[0][0]
    o.append(text(px + 28, by + 52, '四學 × 學習的調節', 30, c['ink'], 800))
    rows = [('S', '學生自學', '自我調節'), ('G', '組內共學', '共同調節'), ('X', '組間互學', '社會共享調節'), ('T', '教師導學', '他者調節')]
    for j, (k, a, b) in enumerate(rows):
        yy = by + 98 + j * 40
        o.append(f'<circle cx="{px + 40}" cy="{yy - 8}" r="9" fill="{c[k]}"/>')
        o.append(text(px + 62, yy, a, 25, c[k], 800))
        o.append(text(px + 200, yy, '→ ' + b, 25, c['ink'], 500))
    o.append(text(px + 28, by + bh - 24, '教育部資訊及科技教育司（無日期）；', 18, c['mut']))
    o.append(text(px + 330, by + bh - 24, 'Hadwin et al. (2018)', 18, c['mut']))
    # 2 自主學習歷程（循環）
    px, pw = panels[1]
    o.append(text(px + 28, by + 52, '自主學習歷程', 30, c['ink'], 800))
    import math
    cx, cy, r = px + 136, by + 146, 62
    pos = {'定標': -90, '擇策': 0, '監評': 90, '調節': 180}
    for a0 in (-90, 0, 90, 180):   # 四段弧線，箭頭指向下一步
        a1 = math.radians(a0 + 22); a2 = math.radians(a0 + 68)
        o.append(f'<path d="M{cx + r * math.cos(a1):.1f},{cy + r * math.sin(a1):.1f} A{r},{r} 0 0 1 {cx + r * math.cos(a2):.1f},{cy + r * math.sin(a2):.1f}" fill="none" stroke="{c["T"]}" stroke-width="4" marker-end="url(#ah-{theme})"/>')
    for lab, ang in pos.items():
        a = math.radians(ang); x2 = cx + r * math.cos(a); y2 = cy + r * math.sin(a)
        o.append(f'<circle cx="{x2:.1f}" cy="{y2:.1f}" r="27" fill="{c["T"]}"/>')
        o.append(text(round(x2, 1), round(y2 + 8, 1), lab, 20, c['on'], 800, 'middle'))
    steps = [('定標', '目標卡、Spin 課前自評'), ('擇策', '先問 Can you count it?'), ('監評', 'AI 即時回饋、同儕回應'), ('調節', '重錄、下課前自評')]
    for j, (a, b) in enumerate(steps):
        yy = by + 98 + j * 40
        o.append(text(px + 252, yy, a, 22, c['T'], 800))
        o.append(text(px + 306, yy, b, 20, c['ink'], 500))
    o.append(text(px + 28, by + bh - 24, '教育部（2025a）；Zimmerman (2002)', 18, c['mut']))
    # 3 學習證據與形成性評量
    px, pw = panels[2]
    o.append(text(px + 28, by + 52, '學習證據 → 形成性評量', 30, c['ink'], 800))
    loop = [('iPad 自動交出', '學生不用另外操作'), ('收成果彙整', '錄音、得分、自評'), ('回饋三問', '要去哪裡・現在在哪裡・下一步'), ('調整教學', '當場再教、下一節補救與延伸')]
    for j, (a, b) in enumerate(loop):
        yy = by + 98 + j * 40
        o.append(f'<rect x="{px + 28}" y="{yy - 25}" width="32" height="32" rx="16" fill="{c["S"]}"/>')
        o.append(text(px + 44, yy - 2, str(j + 1), 20, c['on'], 800, 'middle'))
        o.append(text(px + 72, yy, a, 22, c['ink'], 800))
        o.append(text(px + 72 + sum(12 if ord(ch) < 128 else 22 for ch in a) + 14, yy, b, 19, c['mut'], 500))
    o.append(f'<path d="M{px + pw - 30},{by + 212} C{px + pw - 4},{by + 212} {px + pw - 4},{by + 74} {px + pw - 26},{by + 74}" fill="none" stroke="{c["S"]}" stroke-width="3" marker-end="url(#ah-{theme})"/>')
    o.append(text(px + 28, by + bh - 24, 'Wiliam (2011)；Hattie & Timperley (2007)；Black & Wiliam (1998)', 16, c['mut']))
    o.append('</g>')

    # ---- 理論基礎 ----
    o.append('<g class="ar-foot" data-s="3">')
    o.append(text(120, 1034, '理論基礎', 22, c['T'], 800))
    foot = '任務型教學 Willis (1996) ・ 漸進釋責 Pearson & Gallagher (1983) ・ 合作學習 Gillies (2016) ・ 同儕互評 Double et al. (2020) ・ 認知負荷 Sweller (1988)'
    o.append(text(222, 1034, foot, 20, c['mut'], 500))
    o.append('</g>')
    o.append('</svg>')
    return '\n'.join(o)


if __name__ == '__main__':
    os.makedirs(os.path.join(here, 'download'), exist_ok=True)
    dark, light = svg('dark'), svg('light')
    open(os.path.join(here, 'talk-assets', 'architecture-dark.svg'), 'w', encoding='utf-8').write(dark)
    open(os.path.join(here, 'download', 'architecture.svg'), 'w', encoding='utf-8').write(light)
    print('wrote architecture-dark.svg', len(dark), 'and download/architecture.svg', len(light))
    # Word 檔用的 PNG（白底，2 倍解析度）：要 Node 和 Playwright
    import subprocess
    js = """const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:2});
await p.setContent('<html><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;700;800&display=swap"><style>body{margin:0}svg{display:block;width:100%;height:auto}</style></head><body>'+require('fs').readFileSync(process.argv[1],'utf8')+'</body></html>');
await p.waitForTimeout(1500);await p.screenshot({path:process.argv[2]});
await p.pdf({path:process.argv[3],width:'297mm',height:'210mm',printBackground:true,margin:{top:'8mm',bottom:'8mm',left:'8mm',right:'8mm'},pageRanges:'1'});await b.close();})();"""
    try:
        subprocess.run(['node', '-e', js, os.path.join(here, 'download', 'architecture.svg'), os.path.join(here, 'download', 'architecture.png'), os.path.join(here, 'download', 'architecture.pdf')],
                       check=True, env=dict(os.environ, NODE_PATH=subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True).stdout.strip()))
        print('wrote download/architecture.png and architecture.pdf (A4 橫式)')
        from PIL import Image   # Word 用：轉 90 度，單獨一頁，字才夠大
        Image.open(os.path.join(here, 'download', 'architecture.png')).rotate(90, expand=True).save(os.path.join(here, 'download', 'architecture-rot.png'))
    except Exception as e:
        print('PNG not written (needs node + playwright):', e)
