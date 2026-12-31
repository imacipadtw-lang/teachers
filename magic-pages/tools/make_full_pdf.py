"""把網站的主要資料合成一份 PDF：download/magic-pages-full.pdf

用法（在 magic-pages 資料夾）：
  python3 -m http.server 8770 &
  python3 tools/make_full_pdf.py

順序：課程架構圖 → 完整教案（含經費）→ 每日操作卡（15 張）→ 五本範例電子書 → 學習單 → 海底任務單（含解答）→ 招生宣傳單。
每日上課簡報（15 天 × 23 頁）太長，不放進這一份；要印某一天，在簡報頁按「列印」。
改了任何一頁的內容，重跑這支程式再推上線。
"""
import io
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright
from pypdf import PdfReader, PdfWriter

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8770/'
HERE = Path(__file__).resolve().parent.parent
OUT = HERE / 'download' / 'magic-pages-full.pdf'

PAGES = [
    ('課程架構圖', 'arch.html?shot=1&print=1'),
    ('完整教案', 'plan.html?print=1'),
    ('每日操作卡', 'cards.html?all=1'),
    ('五本範例電子書', 'samples.html?print=1'),
    ('學習單', 'sheets.html?print=1'),
    ('海底任務單與解答', 'jelly-sheets.html?print=1'),
    ('招生宣傳單', 'flyer.html?print=1'),
]


def main():
    w = PdfWriter()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for title, url in PAGES:
            pg = b.new_page(viewport={'width': 1366, 'height': 900})
            pg.goto(BASE + url, wait_until='networkidle')
            pg.wait_for_timeout(1200)
            pg.emulate_media(media='print')
            data = pg.pdf(prefer_css_page_size=True, print_background=True)
            r = PdfReader(io.BytesIO(data))
            start = len(w.pages)
            for page in r.pages:
                w.add_page(page)
            w.add_outline_item(title, start)
            print(title, len(r.pages), '頁')
            pg.close()
        b.close()
    w.add_metadata({'/Title': 'Magic Pages 土城魔法書城 課程資料', '/Author': '土城國小 Magic Pages 課程團隊'})
    with open(OUT, 'wb') as f:
        w.write(f)
    print('合計', len(w.pages), '頁 →', OUT)


if __name__ == '__main__':
    main()
