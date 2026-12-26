#!/usr/bin/env python3
"""社會情緒學習（SEL）融入圖（115.12.17 管理者，語音：「這節課有沒有辦法結合 SEL？」「畫一個簡單的圖，讓訪視委員和部長一看就懂」）

   python3 diwali-party/make_sel.py

輸出（同一張圖，兩種底色）：
  talk-assets/sel-dark.svg   說課簡報（黑底）；build.py 嵌進 talk.html 的 <!--SEL--> 位置（第 7 頁，課程架構的下一頁）
  download/sel.svg、sel.png  教案用（白底）：plan.html 圖 2；PNG 給兩份 Word
五大能力用 CASEL（2020）的架構，名稱照管理者 115.12.21 給的「自我覺察、自我管理、社會覺察、人際技巧、承擔決定」（教育部〔2025b〕譯為人際關係技巧、負責任的決定，教案有註明）；每一格寫的是本節課已經有的活動（教案「貳之五」的表），沒有另外加活動。
文獻只用教案參考文獻裡有的（nantou/check_refs.py 的 REFS）。改教案的活動或時間，要一起改這裡。
"""
import math, os, subprocess
from html import escape as E

here = os.path.dirname(os.path.abspath(__file__))
W, H = 1920, 1080
THEMES = {
    'dark': dict(bg='#000000', ink='#f5f5f7', mut='#a1a1a6', card='#161617', line='#3a3a3c', core='#1f1f21',
                 C=['#ffb340', '#30d158', '#5ac8fa', '#d58cff', '#ff8a3d']),
    'light': dict(bg='#ffffff', ink='#1d1d1f', mut='#55555e', card='#f5f5f7', line='#d2d2d8', core='#ececf0',
                  C=['#a85a00', '#1a7a35', '#0a6aa8', '#8a33b8', '#b8400b']),
}
# (中文, English, 時間, 學生在做什麼（兩行以內）)
SEL = [
    ('自我覺察', 'Self-awareness', '全程・38:30', ['看平板上自己的進度；', '下課前按一個顏色自評']),
    ('自我管理', 'Self-management', '21:00・25:00・31:00', ['照自己的速度讀繪本、做 Wordwall；', '看了 AI 的回饋，再說一次']),
    ('社會覺察', 'Social awareness', '0:00-20:00・31:00', ['認識 Ankita 的排燈節，和元宵節比一比；', '菜單為客人準備一樣印度食物']),
    ('人際技巧', 'Relationship skills', '35:00・38:30', ['Speed Round 為隊友加油；', '走到 Ankita 面前，清楚說一句']),
    ('承擔決定', 'Responsible decision-making', '31:00', ['自己決定派對菜單：', '顧到自己，也顧到客人']),
]


def text(x, y, s, size, fill, weight=500, anchor='start'):
    return f'<text x="{x:.0f}" y="{y:.0f}" font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}">{E(s)}</text>'


def svg(theme):
    c = THEMES[theme]
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" aria-labelledby="sel-t-{theme} sel-d-{theme}" class="sel sel-{theme}"'
         ' font-family="\'Noto Sans TC\',\'PingFang TC\',\'Microsoft JhengHei\',system-ui,sans-serif">',
         f'<title id="sel-t-{theme}">社會情緒學習（SEL）融入英語課</title>',
         f'<desc id="sel-d-{theme}">SEL 五大能力（CASEL），各對應本節課已有的活動：' +
         '；'.join(f'{z}（{t}）：{"".join(a)}' for z, _, t, a in SEL) + '。</desc>',
         f'<rect width="{W}" height="{H}" fill="{c["bg"]}"/>']
    o.append('<g class="sel-head">')
    o.append(text(120, 118, '社會情緒學習（SEL）融入英語課', 60, c['ink'], 800))
    o.append(text(120, 172, '培養 SEL 五大能力：不另外加活動，就在這節課本來就有的每一段裡', 30, c['mut'], 500))
    o.append(text(1800, 112, '五大能力：CASEL（2020）', 22, c['mut'], 500, 'end'))
    o.append(text(1800, 146, '融入各領域教學：教育部（2025b）', 22, c['mut'], 500, 'end'))
    o.append('</g>')
    cx, cy, rx, ry = 960, 590, 585, 290
    cw, ch = 540, 206
    pos = []
    for i in range(5):
        a = math.radians(-90 + 72 * i)
        pos.append((cx + rx * math.cos(a), cy + ry * math.sin(a)))
    o.append('<g class="sel-wheel" data-s="1">')
    for (x, y), col in zip(pos, c['C']):
        o.append(f'<line x1="{cx}" y1="{cy}" x2="{x:.0f}" y2="{y:.0f}" stroke="{col}" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/>')
    for i, ((x, y), (zh, en, t, act)) in enumerate(zip(pos, SEL)):
        col = c['C'][i]
        x0, y0 = x - cw / 2, y - ch / 2
        o.append(f'<rect x="{x0:.0f}" y="{y0:.0f}" width="{cw}" height="{ch}" rx="22" fill="{c["card"]}" stroke="{col}" stroke-width="3"/>')
        o.append(f'<rect x="{x0:.0f}" y="{y0:.0f}" width="14" height="{ch}" rx="7" fill="{col}"/>')
        o.append(text(x0 + 38, y0 + 34, en, 21, c['mut'], 600))
        o.append(text(x0 + 38, y0 + 80, zh, 42, col, 800))
        o.append(f'<rect x="{x0 + 38 + len(zh) * 42 + 16:.0f}" y="{y0 + 50:.0f}" width="{13.5 * len(t) + 26:.0f}" height="36" rx="18" fill="none" stroke="{c["line"]}" stroke-width="2"/>')
        o.append(text(x0 + 38 + len(zh) * 42 + 29, y0 + 76, t, 21, c['ink'], 600))
        for k, line in enumerate(act):
            o.append(text(x0 + 38, y0 + 130 + k * 34, line, 24, c['ink'], 500))
    o.append(f'<circle cx="{cx}" cy="{cy}" r="150" fill="{c["core"]}" stroke="{c["line"]}" stroke-width="3"/>')
    o.append(text(cx, cy - 34, 'SEL', 64, c['ink'], 800, 'middle'))
    o.append(text(cx, cy + 14, '社會情緒學習', 30, c['mut'], 700, 'middle'))
    o.append(text(cx, cy + 62, 'I want some ___.', 28, c['C'][0], 700, 'middle'))
    o.append('</g>')
    o.append('<g class="sel-foot" data-s="2">')
    o.append(f'<line x1="120" y1="944" x2="1800" y2="944" stroke="{c["line"]}" stroke-width="2"/>')
    o.append(text(120, 990, '社會情緒學習提升學業表現：213 個學校方案的後設分析，學業成就約提升 11 個百分等級（Durlak et al., 2011）', 26, c['ink'], 500))
    o.append(text(120, 1036, '降低開口的焦慮，學生才聽得進、說得出：情意濾網（Krashen, 1982）、外語課堂焦慮（Horwitz et al., 1986）', 26, c['ink'], 500))
    o.append('</g>')
    o.append('</svg>')
    return '\n'.join(o)


if __name__ == '__main__':
    os.makedirs(os.path.join(here, 'download'), exist_ok=True)
    dark, light = svg('dark'), svg('light')
    open(os.path.join(here, 'talk-assets', 'sel-dark.svg'), 'w', encoding='utf-8').write(dark)
    open(os.path.join(here, 'download', 'sel.svg'), 'w', encoding='utf-8').write(light)
    print('wrote talk-assets/sel-dark.svg and download/sel.svg')
    js = """const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:2});
await p.setContent('<html><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;600;700;800&display=swap"><style>body{margin:0}svg{display:block;width:100%;height:auto}</style></head><body>'+require('fs').readFileSync(process.argv[1],'utf8')+'</body></html>');
await p.waitForTimeout(1500);await p.screenshot({path:process.argv[2]});await b.close();})();"""
    try:
        subprocess.run(['node', '-e', js, os.path.join(here, 'download', 'sel.svg'), os.path.join(here, 'download', 'sel.png')], check=True,
                       env=dict(os.environ, NODE_PATH=subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True).stdout.strip()))
        print('wrote download/sel.png')
    except Exception as e:
        print('PNG not written (needs node + playwright):', e)
