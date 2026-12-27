#!/usr/bin/env python3
"""課程架構圖（115.12.17 管理者：「整個我的課程要有一個很漂亮的架構圖，讓他們一目了然」）

   python3 diwali-party/make_architecture.py

輸出（同一張圖，兩種底色）：
  talk-assets/architecture-dark.svg   說課簡報（黑底）；build.py 會把它直接嵌進 talk.html 的 <!--ARCH--> 位置
  download/architecture.svg           教案用（白底）；plan.html 引用，make_downloads.js 另轉 PNG 放進 Word
115.12.26 改成新的一節課（只教單字和 I want some ___.；共學、互學的對象換成 AI 學習夥伴），圖也畫得更簡單。
內容和教案一致：時間、學習方式、活動、學習表現紀錄取自教案「柒、教學活動設計」；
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

FLOW = [  # (時間, 類型, 活動, 學生在做什麼（一行一項）, 留下的學習表現紀錄)
    ('20:00', 'T', '任務與目標', ['聽、說、用', '三張目標卡'], '教師觀察'),
    ('21:00', 'A', '英語繪本', ['自己聽、自己翻頁', '跟著唸'], '讀到第幾頁'),
    ('25:00', 'S', 'Wordwall', ['英文字和中文配對', '照自己的速度'], '得分、答錯的字'),
    ('28:00', 'T', '聽歌按答案', ['再練一次 1 分鐘', '音樂影片 2 分鐘'], '答對題數'),
    ('31:00', 'X', 'Menu、錄音站', ['選菜單 1 分鐘', '說給 AI 聽 3 分鐘'], '菜單、星等'),
    ('35:00', 'T', 'Speed Round', ['抽到就說一句', '說對可以抓寶'], '開口次數'),
    ('38:30', 'T', '自評、對外師說', ['三色鈕自評', 'I want some ___!'], '自評、說的句子'),
]
KIND = {'T': '教師導學', 'S': '學生自學', 'A': 'AI 共學', 'X': 'AI 互學'}
MINS = ['1 分鐘', '4 分鐘', '3 分鐘', '3 分鐘', '4 分鐘', '3 分 30 秒', '1 分 30 秒']   # 115.12.27 管理者：每一段都要寫幾分鐘


def text(x, y, s, size, fill, weight=500, anchor='start', cls='', ls=0):
    return (f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}"'
            + (f' letter-spacing="{ls}"' if ls else '') + (f' class="{cls}"' if cls else '') + f'>{E(s)}</text>')


def wrap(s, n):
    """按字數切行（中文一個字算 1，英文字母算 0.55）"""
    out, cur, w = [], '', 0.0
    for tok in s.replace('、', '、\u200b').split('\u200b'):
        tw = sum(0.55 if ord(c) < 128 else 1 for c in tok)
        if cur and w + tw > n:
            out.append(cur); cur, w = tok, tw
        else:
            cur += tok; w += tw
    if cur: out.append(cur)
    return out


def svg(theme):
    c = THEMES[theme]
    col = {'T': c['T'], 'S': c['S'], 'A': c['G'], 'X': c['X']}
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" aria-labelledby="arch-t arch-d" class="arch arch-{theme}"'
         f' font-family="\'Noto Sans TC\',\'PingFang TC\',\'Microsoft JhengHei\',system-ui,sans-serif">',
         '<title id="arch-t">課程架構：Food for Ankita\'s Diwali Party</title>',
         '<desc id="arch-d">40 分鐘的流程：外師 20 分鐘介紹排燈節；中師 20 分鐘依序為教師導學、AI 共學、學生自學（Wordwall）、教師導學、AI 互學、教師導學。下方是四學的調整、自主學習歷程，以及學習表現紀錄即時彙整後調整教學的循環。</desc>',
         f'<defs><marker id="ah-{theme}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="{c["mut"]}"/></marker></defs>',
         f'<rect width="{W}" height="{H}" fill="{c["bg"]}"/>']
    o.append(text(90, 108, '課程架構', 64, c['ink'], 800))
    o.append(text(390, 104, "Food for Ankita's Diwali Party　五年級英語　40 分鐘　中外師協同　每人一台 iPad", 28, c['mut'], 500))
    o.append(text(90, 162, '一個任務：對 Ankita 說出 I want some ___.　　一個句型、11 個食物字詞', 30, c['ink'], 700))
    # ---- 流程 ----
    y0, h = 232, 350
    o.append(f'<rect x="90" y="{y0}" width="250" height="{h}" rx="22" fill="{c["card2"]}" stroke="{c["line"]}" stroke-width="2"/>')
    o.append(text(215, y0 + 54, '0:00-20:00，20 分鐘', 22, c['ink'], 800, 'middle'))
    o.append(text(215, y0 + 110, '外師主教', 34, c['F'], 800, 'middle'))
    o.append(text(215, y0 + 170, '認識排燈節', 30, c['ink'], 800, 'middle'))
    for i, ln in enumerate(['和元宵節比一比', '交棒：', 'What do you want?']):
        o.append(text(215, y0 + 222 + i * 38, ln, 24, c['ink'] if i == 2 else c['mut'], 700 if i == 2 else 500, 'middle'))
    o.append(text(215, y0 + h - 22, '中師協助', 22, c['mut'], 500, 'middle'))
    x, gap = 372, 14
    cw = (W - 90 - x - gap * 6) / 7
    for i, (t, k, name, acts, ev) in enumerate(FLOW):
        cx = x + i * (cw + gap)
        o.append(f'<rect x="{cx:.0f}" y="{y0}" width="{cw:.0f}" height="{h}" rx="22" fill="{c["card"]}" stroke="{col[k]}" stroke-width="4"/>')
        o.append(f'<rect x="{cx:.0f}" y="{y0}" width="{cw:.0f}" height="58" rx="22" fill="{col[k]}"/><rect x="{cx:.0f}" y="{y0 + 30}" width="{cw:.0f}" height="28" fill="{col[k]}"/>')
        o.append(text(cx + cw / 2, y0 + 40, KIND[k], 27, c['on'], 800, 'middle'))
        o.append(text(cx + cw / 2, y0 + 98, t + '，' + MINS[i], 22 if len(MINS[i]) < 6 else 20, c['ink'], 800, 'middle'))
        wn = sum(.55 if ord(ch) < 128 else 1 for ch in name)
        o.append(text(cx + cw / 2, y0 + 150, name, 31 if wn <= 5.6 else 25, c['ink'], 800, 'middle'))
        for j, ln in enumerate(acts):
            o.append(text(cx + cw / 2, y0 + 204 + j * 36, ln, 22, c['ink'], 500, 'middle'))
        o.append(f'<line x1="{cx + 22:.0f}" y1="{y0 + 282}" x2="{cx + cw - 22:.0f}" y2="{y0 + 282}" stroke="{c["line"]}" stroke-width="2" stroke-dasharray="4 6"/>')
        o.append(text(cx + cw / 2, y0 + 312, '學習表現', 18, c['mut'], 700, 'middle'))
        o.append(text(cx + cw / 2, y0 + 342, ev, 21, col[k], 800, 'middle'))
    o.append(text(x, y0 - 16, '20:00-40:00，20 分鐘　中師主教（外師：派對主人、發音示範、裁判）', 24, c['mut'], 700))
    # ---- 下方三格 ----
    y1, bh = 620, 322
    bw = (W - 180 - 2 * 24) / 3
    def box(i, title, color):
        bx = 90 + i * (bw + 24)
        o.append(f'<rect x="{bx:.0f}" y="{y1}" width="{bw:.0f}" height="{bh}" rx="22" fill="{c["card"]}" stroke="{c["line"]}" stroke-width="2"/>')
        o.append(text(bx + 30, y1 + 52, title, 30, color, 800))
        return bx
    bx = box(0, '四學的調整', c['T'])
    rows = [('教師導學', '三次：導入定標、點撥釐清、總結延伸', c['T']), ('學生自學', 'Wordwall，老師看結果再教', c['S']),
            ('組內共學 → AI 共學', '和平板上的繪本共讀', c['G']), ('組間互學 → AI 互學', '選菜單，說給 AI 聽', c['X'])]
    for j, (a, b_, cc) in enumerate(rows):
        yy = y1 + 104 + j * 56
        o.append(f'<circle cx="{bx + 42:.0f}" cy="{yy - 9}" r="9" fill="{cc}"/>')
        o.append(text(bx + 64, yy, a, 24, c['ink'], 800))
        o.append(text(bx + 64 + sum(13.5 if ord(ch) < 128 else 24 for ch in a) + 14, yy, b_, 21, c['mut'], 500))
    o.append(text(bx + 30, y1 + bh - 20, '四學不須全部採用，教師可依教學需求採用（教育部，2025a）', 19, c['mut'], 500))
    bx = box(1, '自主學習歷程', c['S'])
    steps = [('定標', '看目標卡，知道要學會什麼'), ('擇策', '再聽一次、看中文、跟著唸'), ('監評', '答題對錯、星星、個人進度、三色鈕'), ('調節', '看了回饋，再說一次')]
    for j, (a, b_) in enumerate(steps):
        yy = y1 + 104 + j * 56
        o.append(f'<rect x="{bx + 30:.0f}" y="{yy - 32}" width="84" height="42" rx="21" fill="{c["S"]}"/>')
        o.append(text(bx + 72, yy - 2, a, 24, c['on'], 800, 'middle'))
        o.append(text(bx + 132, yy, b_, 22, c['ink'], 500))
    o.append(text(bx + 30, y1 + bh - 20, '教育部（2025a）；Zimmerman（2002）', 19, c['mut'], 500))
    bx = box(2, '學習表現紀錄 → 調整教學', c['X'])
    chain = ['Wordwall 結果、每台平板的紀錄', '全班即時進度（教師端）', '當場再教、個別協助']
    for j, a in enumerate(chain):
        yy = y1 + 92 + j * 72
        o.append(f'<rect x="{bx + 30:.0f}" y="{yy}" width="{bw - 60:.0f}" height="50" rx="14" fill="{c["card2"]}" stroke="{c["line"]}"/>')
        o.append(text(bx + bw / 2, yy + 34, a, 24, c['ink'], 700, 'middle'))
        if j < 2:
            o.append(f'<line x1="{bx + bw / 2:.0f}" y1="{yy + 52}" x2="{bx + bw / 2:.0f}" y2="{yy + 68}" stroke="{c["mut"]}" stroke-width="3" marker-end="url(#ah-{theme})"/>')
    o.append(text(bx + 30, y1 + bh - 20, '形成性評量：Black & Wiliam（1998）', 19, c['mut'], 500))
    # ---- 依據 ----
    o.append(text(90, 1004, '研究依據', 22, c['T'], 800))
    o.append(text(196, 1004, '語音辨識回饋 Ngo et al. (2024)；對話式學習 Bibauw et al. (2022)；歌曲 Good et al. (2015)；遊戲化 Sailer & Homner (2020)；社會情緒學習 CASEL (2020)', 20, c['mut'], 500))
    o.append(text(90, 1044, '全程融入 SEL 五大能力：自我覺察、自我管理、社會覺察、人際技巧、承擔決定', 22, c['ink'], 700))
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
