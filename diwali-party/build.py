#!/usr/bin/env python3
"""Build class.html (the class deck) from class.src.html.

The deck borrows three things from ../lunch-box-lab so the children see the same friends on the big screen and on
their iPads: the mascot Boxy (anime.css + the SVG inside anime.js), the clay food characters (chars.js) and the food
photos (embedded in ../lunch-box-lab/index.html). Run this again after Lunch Box Lab changes any of them.
"""
import json, os, re
here = os.path.dirname(os.path.abspath(__file__))
lab = os.path.join(os.path.dirname(here), 'lunch-box-lab')
rd = lambda p: open(p, encoding='utf-8').read()
src = rd(os.path.join(here, 'class.src.html'))
anime_js = rd(os.path.join(lab, 'anime.js'))
i = anime_js.index('const SVG = `') + len('const SVG = `'); boxy = anime_js[i:anime_js.index('`;', i)]
assert boxy.startswith('<svg') and boxy.rstrip().endswith('</svg>')
m = re.search(r'window\.LBL_PHOTOS=(\{.*?\});?\s*\n', rd(os.path.join(lab, 'index.html')))
photos = json.loads(m.group(1))
need = ['naan', 'curry', 'samosa', 'apple', 'dumplings', 'rice', 'diya']
missing = [k for k in need if k not in photos]; assert not missing, missing
parts = {
    '/*{{ANIME_CSS}}*/': rd(os.path.join(lab, 'anime.css')),
    '<!--{{BOXY_SVG}}-->': boxy,
    '/*{{CHARS_JS}}*/': rd(os.path.join(lab, 'chars.js')),
    '/*{{PHOTOS}}*/{}': json.dumps({k: photos[k] for k in need}),
}
for k, v in parts.items():
    assert src.count(k) == 1, k
    assert '</script' not in v.lower() and '</style' not in v.lower(), k
    src = src.replace(k, v)
open(os.path.join(here, 'class.html'), 'w', encoding='utf-8').write(src)
print('built class.html', len(src), 'bytes')

# ---- talk.html: the briefing deck (說課). Only the 13 food photos are embedded. ----
talk = rd(os.path.join(here, 'talk.src.html'))
tneed = ['rice', 'cream', 'egg', 'hamburger', 'cake', 'apple', 'noodles', 'fish', 'dumplings', 'chicken', 'naan', 'curry', 'samosa']
tmiss = [k for k in tneed if k not in photos]; assert not tmiss, tmiss
tk = '/*{{TALK_PHOTOS}}*/{}'
assert talk.count(tk) == 1
talk = talk.replace(tk, json.dumps({k: photos[k] for k in tneed}))
# 課程架構圖（make_architecture.py 產生的黑底版），直接嵌進第 6 頁，字才會用簡報的字型
arch = rd(os.path.join(here, 'talk-assets', 'architecture-dark.svg'))
assert talk.count('<!--ARCH-->') == 1
talk = talk.replace('<!--ARCH-->', arch)
# 社會情緒學習（SEL）融入圖（make_sel.py 產生的黑底版），嵌進第 7 頁
sel = rd(os.path.join(here, 'talk-assets', 'sel-dark.svg'))
assert talk.count('<!--SEL-->') == 1
talk = talk.replace('<!--SEL-->', sel)
open(os.path.join(here, 'talk.html'), 'w', encoding='utf-8').write(talk)
print('built talk.html', len(talk), 'bytes')

# ---- record.html: the team-to-team recorder (互學錄音站). The 13 food photos are embedded. ----
rec = rd(os.path.join(here, 'record.src.html'))
rneed = ['rice', 'cream', 'egg', 'hamburger', 'cake', 'apple', 'noodles', 'fish', 'dumplings', 'chicken', 'naan', 'curry', 'samosa']
rmiss = [k for k in rneed if k not in photos]; assert not rmiss, rmiss
rk = '/*{{PHOTOS}}*/{}'
assert rec.count(rk) == 1
rec = rec.replace(rk, json.dumps({k: photos[k] for k in rneed}))
open(os.path.join(here, 'record.html'), 'w', encoding='utf-8').write(rec)
print('built record.html', len(rec), 'bytes')

# ---- sw.js: the offline copy lists every page by its contents, so refresh it whenever a page is rebuilt ----
import subprocess, sys
subprocess.run([sys.executable, os.path.join(here, 'make_offline.py')], check=True)
