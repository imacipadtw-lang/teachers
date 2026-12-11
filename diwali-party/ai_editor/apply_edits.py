#!/usr/bin/env python3
"""把「教案 AI 修改」網頁裡已採用的修改套回 plan.html（使用者說「套用 AI 修改」時用）。

1. 用 ArtifactData 把網頁的 sections 存成檔案：
   action list、url https://claude.ai/artifact/SH17MJWTy8d23rPyXExoX3、collection sections、out_dir <資料夾>
   （會產生 <資料夾>/sections/s05.json 這樣的檔案，每個檔案有 html）
2. python3 diwali-party/ai_editor/apply_edits.py <資料夾>/sections [--out 另存的檔名]
   依段落編號（s01＝壹 … s12＝拾貳）換掉 plan.html 裡那一段，其他段落、標題區、附錄（課前準備）不動。
3. 之後照 CLAUDE.md：check_indicators、重產下載檔（make_downloads.js）、同步 nantou_content.json 與 Claude 文件、
   重建這個網頁並發布、再把 db 的 sections 刪掉（內容已經進了 plan.html，網頁改回顯示新的原文）。
"""
import glob, json, os, re, sys
from bs4 import BeautifulSoup

HERE = os.path.dirname(os.path.abspath(__file__))
PLAN = os.path.join(os.path.dirname(HERE), 'plan.html')
args = sys.argv[1:]
if not args:
    sys.exit(__doc__)
src_dir = args[0]
out = args[args.index('--out') + 1] if '--out' in args else PLAN

text = open(PLAN, encoding='utf-8').read()
open_tag = '<main class="wrap">'
start = text.index(open_tag) + len(open_tag)
end = text.index('<div class="noprint">', start)
region = text[start:end]
heads = [m.start() for m in re.finditer(r'^<h2>', region, re.M)]
if len(heads) != 12:
    sys.exit('plan.html 的段落不是 12 段，請先人工確認（找到 %d 段）' % len(heads))
pieces = [region[:heads[0]]] + [region[heads[i]:(heads[i + 1] if i + 1 < 12 else len(region))] for i in range(12)]

changed = []
for f in sorted(glob.glob(os.path.join(src_dir, '*.json'))):
    sid = os.path.splitext(os.path.basename(f))[0]
    m = re.fullmatch(r's(\d\d)', sid)
    if not m or not 1 <= int(m.group(1)) <= 12:
        print('略過', f); continue
    data = json.load(open(f, encoding='utf-8'))
    html = data.get('html') if isinstance(data, dict) else None
    if isinstance(data, dict) and 'data' in data and isinstance(data['data'], dict):
        html = data['data'].get('html', html)
    if not isinstance(html, str) or '<h2' not in html:
        print('沒有 html，略過', f); continue
    soup = BeautifulSoup(html, 'html.parser')
    body = '\n'.join(str(c).strip() for c in soup.contents if str(c).strip())
    n = int(m.group(1))
    tail = re.search(r'\s*$', pieces[n]).group(0) or '\n\n'
    old_title = re.search(r'<h2>(.*?)</h2>', pieces[n]).group(1)
    pieces[n] = body + tail
    changed.append('%s %s' % (sid, old_title))

open(out, 'w', encoding='utf-8').write(text[:start] + ''.join(pieces) + text[end:])
print('寫入', out, '；換掉', len(changed), '段：', '、'.join(changed) or '（沒有）')
