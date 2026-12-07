#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""核對 assets/data.js 的 MP.STD（教案引用的課綱條文）是不是和官方原文一字不差。

    python3 magic-pages/tools/check_standards.py --fetch

--fetch 會把國教院公布的文件下載到 /tmp/dp-curriculum（已經有就不重抓），用 pdftotext -raw 轉成文字。
每一條都要在官方文件裡找到「代碼＋條文」連在一起的原文；教案頁（plan.html）直接讀同一份資料顯示，不另外打字。
做法沿用 diwali-party/nantou/check_indicators.py。115.12.7 核對結果：全部相符。

來源：國家教育研究院（naer.edu.tw）
  g 十二年國教課程綱要總綱（111 學年度實施版）
  e 語文領域－英語文課程綱要（發布版 PDF 與 ODT）
  a 藝術領域課程綱要（107.10）
  i 議題融入說明手冊（定稿版，封面 109.10）
"""
import html, json, os, re, subprocess, sys, unicodedata, urllib.parse, zipfile

SRC = '/tmp/dp-curriculum'
URLS = {
    'general_288.pdf': 'https://www.naer.edu.tw/upload/1/16/doc/288/(111學年度實施)十二年國教課程綱要總綱.pdf',
    'eng.pdf': 'https://www.naer.edu.tw/upload/1/16/doc/812/(發布版)國民中小學暨普通型高級中等學校-語文領域-英語文課程綱要.pdf',
    'eng.odt': 'https://www.naer.edu.tw/upload/1/16/doc/812/十二年國民基本教育課程綱要國民中小學暨普通型高級中等學校語文領域─英語文.odt',
    'art.pdf': 'https://www.naer.edu.tw/upload/1/16/doc/818/十二年國民基本教育課程綱要國民中小學暨普通型高級中等校-藝術領域.pdf',
    'issue.pdf': 'https://www.naer.edu.tw/upload/1/16/doc/2027/議題融入說明手冊(定稿版).pdf',
}
FILES = {'g': ['general_288.txt'], 'e': ['eng.txt', 'eng_odt.txt'], 'a': ['art.txt'], 'i': ['issue.txt']}


def norm(s):
    s = unicodedata.normalize('NFKC', s)
    s = re.sub(r'\s+', '', s)
    for a in '－–—‐‑─':
        s = s.replace(a, '-')
    return s


def fetch():
    os.makedirs(SRC, exist_ok=True)
    for name, u in URLS.items():
        p = os.path.join(SRC, name)
        if not os.path.exists(p) or os.path.getsize(p) < 10000:
            sp = urllib.parse.urlsplit(u)
            enc = urllib.parse.urlunsplit((sp.scheme, sp.netloc, urllib.parse.quote(sp.path), sp.query, ''))
            subprocess.run(['curl', '-sS', '-L', '-m', '240', '-o', p, enc], check=False)
        if name.endswith('.pdf'):
            if not os.path.exists(p[:-4] + '.txt'):
                subprocess.run(['pdftotext', '-raw', p, p[:-4] + '.txt'], check=False)
        else:
            x = zipfile.ZipFile(p).read('content.xml').decode('utf8')
            x = re.sub(r'<text:(p|h)[^>]*>', '\n', x); x = re.sub(r'<[^>]+>', '', x)
            open(os.path.join(SRC, 'eng_odt.txt'), 'w', encoding='utf8').write(html.unescape(x))


def main():
    if '--fetch' in sys.argv:
        fetch()
    here = os.path.dirname(os.path.abspath(__file__))
    js = open(os.path.join(here, '..', 'assets', 'data.js'), encoding='utf8').read()
    std = json.loads(js[js.index('/*STD*/') + 7:js.index('/*END*/')])
    cache, bad, n = {}, 0, 0
    for group, items in std.items():
        for it in items:
            n += 1
            for f in FILES[it['src']]:
                if f not in cache:
                    p = os.path.join(SRC, f)
                    cache[f] = norm(open(p, encoding='utf8', errors='ignore').read()) if os.path.exists(p) else None
                t = cache[f]
                if t is None:
                    print('  ！沒有來源檔', f, '（加 --fetch）'); bad += 1
                elif not re.search(r'(?<![A-Za-z0-9-])' + re.escape(norm(it['c'])) + re.escape(norm(it['t'])), t):
                    print('  ✗', group, it['c'], '不在', f); bad += 1
    print('清單 %d 條；不符 %d' % (n, bad))
    print('總結：', '全部相符' if bad == 0 else '%d 處不符' % bad)
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
