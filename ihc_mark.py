#!/usr/bin/env python3
"""在每一個網頁 </body> 前面補上「© IHC 製作」小字的那一行（116.1.2 管理者要求，說明見 ihc-mark.js）。

    python3 ihc_mark.py          # 補上還沒有的（可以重複執行，已經有的不會再加）
    python3 ihc_mark.py --check  # 只列出還沒有的，不改檔案

會處理倉庫裡所有 .html（含 *.src.html），不處理 tests/、vendor/ 底下的，也不處理沒有 </body> 的片段檔。
由程式產生的網頁，產生它的程式（make_*.py 等）字串裡也要有這一行，不然下次重建會不見；重建後跑一次這支程式就會補回來。
"""
import os, re, subprocess, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
NAME = 'ihc-mark.js'
SKIP = re.compile(r'(^|/)(tests?|vendor|node_modules)/')
TAIL = re.compile(r'</body\s*>(?!.*</body\s*>)', re.I | re.S)      # 最後一個 </body>


def tag(path):
    return '<script src=%s%s defer></script>' % ('../' * path.count('/'), NAME)


def main():
    check = '--check' in sys.argv
    files = subprocess.run(['git', 'ls-files', '-co', '--exclude-standard', '*.html'], cwd=ROOT, capture_output=True, text=True).stdout.split('\n')
    done, todo, odd = 0, [], []
    for p in sorted(f for f in files if f and not SKIP.search(f)):
        full = os.path.join(ROOT, p)
        s = open(full, encoding='utf-8', newline='').read()
        if NAME in s:
            done += 1
            continue
        m = TAIL.search(s)
        if not m:
            odd.append((p, '沒有 </body>（片段檔）'))
            continue
        rest = re.sub(r'<!--.*?-->', '', s[m.end():], flags=re.S).strip().lower()
        if rest not in ('', '</html>'):
            odd.append((p, '最後一個 </body> 後面還有別的內容，請人工看'))
            continue
        todo.append(p)
        if not check:
            open(full, 'w', encoding='utf-8', newline='').write(s[:m.start()] + tag(p) + '\n' + s[m.start():])
    print('已經有：%d　%s：%d' % (done, '還沒有' if check else '這次補上', len(todo)))
    for p in todo:
        print('  +', p)
    for p, why in odd:
        print('  ?', p, '—', why)
    return 1 if (check and todo) else 0


if __name__ == '__main__':
    sys.exit(main())
