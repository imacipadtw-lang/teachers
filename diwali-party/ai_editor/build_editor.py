#!/usr/bin/env python3
"""產生「教案 AI 修改」網頁（claude.ai 上的 Artifact，只有本人看得到）。
   python3 diwali-party/ai_editor/build_editor.py 輸出.html
- 教案內容讀 ../plan.html（略過 .noprint，依 h2 分成 12 段）；課綱代碼與條文讀 ../nantou/check_indicators.py 的 OFF（29 條已核對原文）。
- 版面與程式在 editor.src.html；AI 修改用 Artifact 的 sample、存檔用 db、下載用 downloads。
- plan.html 改了之後要重跑並重新發布（網頁裡已採用的修改存在 db，重新發布不會清掉；但 db 存的是整段 HTML，
  若同一段在 plan.html 也改了，網頁會顯示 db 那一版，要先在網頁「全部還原」或由 Claude 合併）。
"""
import json, os, re, sys
from bs4 import BeautifulSoup, NavigableString, Comment
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'editor.html')

soup = BeautifulSoup(open(os.path.join(ROOT, 'plan.html'), encoding='utf-8').read(), 'html.parser')
main = soup.select_one('main')
for n in main.select('.noprint'):
    n.decompose()
for c in main.find_all(string=lambda t: isinstance(t, Comment)):
    c.extract()
secs, cur = [], None
for el in list(main.children):
    if isinstance(el, NavigableString) and not el.strip():
        continue
    if getattr(el, 'name', None) == 'h2':
        cur = {'title': el.get_text(strip=True), 'parts': [str(el)]}
        secs.append(cur)
    elif cur is not None:
        cur['parts'].append(str(el))
sections = [{'id': 's%02d' % i, 'title': c['title'], 'html': re.sub(r'\n\s*\n', '\n', ''.join(c['parts']).strip())}
            for i, c in enumerate(secs, 1)]
top = soup.select_one('header.top')
h1 = top.h1
head = {'school': top.select_one('.school').get_text(strip=True),
        'title': ''.join(str(x) for x in h1.contents if isinstance(x, NavigableString)).strip(),
        'subtitle': h1.span.get_text(strip=True),
        'sub': top.select_one('.sub').get_text(strip=True),
        'code': soup.find('meta', attrs={'name': 'plan-code'})['content']}

src = open(os.path.join(ROOT, 'nantou', 'check_indicators.py'), encoding='utf-8').read()
i = src.index('OFF = {'); j = src.index('\n}\n', i) + 3
ns = {'G': 0, 'E': 0, 'I': 0}
exec(src[i:j], ns)
codes = {k: v[0] for k, v in ns['OFF'].items()}

def js(o):
    return json.dumps(o, ensure_ascii=False).replace('</', '<\\/')

page = open(os.path.join(HERE, 'editor.src.html'), encoding='utf-8').read()
page = page.replace('/*PLAN_JSON*/', js({'head': head, 'sections': sections})).replace('/*CODES_JSON*/', js(codes))
open(OUT, 'w', encoding='utf-8').write(page)
print('written', OUT, len(page), 'bytes;', len(sections), 'sections;', len(codes), 'codes')
