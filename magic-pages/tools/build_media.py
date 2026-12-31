#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""產生 assets/voices.js（單字真人錄音，資料取自 english-passport/真人發音追蹤表.csv）。
用法：python3 magic-pages/tools/build_media.py        單字組改了要重跑"""
import csv, hashlib, json, os, re, subprocess, urllib.parse
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(H, '..')
words = json.loads(subprocess.run(['node', '-e', "global.window={};require('%s');console.log(JSON.stringify(Object.values(window.MP.SETS).flatMap(s=>s.words.map(w=>w.w))))" % os.path.join(R, 'assets/data.js')], capture_output=True, text=True).stdout)
rows = {r['word'].lower(): r for r in csv.DictReader(open(os.path.join(R, '../english-passport/真人發音追蹤表.csv'), encoding='utf-8-sig'))}
def url(page):
    f = urllib.parse.unquote(page.split('File:')[1]).replace(' ', '_'); f = f[0].upper() + f[1:]
    h = hashlib.md5(f.encode()).hexdigest(); q = urllib.parse.quote(f, safe="-_.,")
    return 'https://upload.wikimedia.org/wikipedia/commons/transcoded/%s/%s/%s/%s.mp3' % (h[0], h[:2], q, q)
out, miss = {}, []
for w in words:
    r = rows.get(w)
    if not r or not r['status'].startswith('human'): miss.append(w); continue
    out[w] = {'u': url(r['page']), 'by': r['author'], 'lic': r['license'], 'p': r['page'], 'a': r['accent'], 'checked': r['checkedAt'][:10]}
old = open(os.path.join(R, 'assets/voices.js'), encoding='utf-8').read(); head = old[:old.index('window.MP_VOICES')]
prev = json.loads(old[old.index('=') + 1:].strip().rstrip(';')) if '--check' in os.sys.argv else {}
bad = [w for w in prev if w in rows and prev[w]['u'] != url(rows[w]['page'])]
if '--check' in os.sys.argv: print('和舊資料網址不同：', bad, '共', len(prev))
else:
    open(os.path.join(R, 'assets/voices.js'), 'w', encoding='utf-8').write(head + 'window.MP_VOICES=' + json.dumps(out, ensure_ascii=False, indent=0) + ';\n')
    print('真人錄音 %d 字；沒有真人錄音（用合成語音）：%s' % (len(out), '、'.join(miss)))
