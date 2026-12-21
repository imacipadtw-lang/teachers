#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""核對教案引用的課綱指標是不是和官方原文一字不差。

用法（在倉庫根目錄）：
    python3 diwali-party/nantou/check_indicators.py --fetch diwali-party/plan.html [其他 .docx／.html ...]

--fetch 會把官方文件下載到 /tmp/dp-curriculum（已經有就不重抓），用 pdftotext -raw 轉成文字。
檢查兩件事：
  ① 本檔的指標清單 OFF（代碼＋條文）在官方文件裡逐字找得到。
  ② 成品裡出現的每一個代碼，後面接的條文和清單相同；清單外的代碼會被列出來。
教案改了指標，要先改這裡的 OFF，再跑一次。115.12.4 核對結果：29 條全部相符。

來源（115.12.4 下載）：
  總綱　　　　國教院「(111學年度實施)十二年國教課程綱要總綱」（103.11 發布、110.02 修正）與 103.11 版
  英語文領綱　國教院發布版 PDF（107.04）與 ODT；教育部主管法規查詢系統 GL001749 只有 107.04.16 訂定，沒有修正紀錄
  議題　　　　國教院《議題融入說明手冊》定稿版（封面 109.10）。國際教育在這一版配合國際教育 2.0 改過：
  　　　　　　舊版（107.12、108.06）是「國 E4 認識全球化與相關重要議題／國 E5 體認國際文化的多樣性」，
  　　　　　　新版是「國 E4 了解國際文化的多樣性／國 E5 發展學習不同文化的意願」，學習主題也改名。
  　　　　　　資訊教育三個版本相同。
  教材編寫原則　國教院《語文領域－英語文課程手冊》（107.12）「伍、素養導向教材編寫原則」
注意：NFKC 正規化會把「Ⅲ」變成「III」，比對代碼時兩邊都要先正規化。
"""
import html, os, re, subprocess, sys, unicodedata, urllib.parse, zipfile

SRC = '/tmp/dp-curriculum'
URLS = {
    'general_288.pdf': 'https://www.naer.edu.tw/upload/1/16/doc/288/(111學年度實施)十二年國教課程綱要總綱.pdf',
    'general_1325.pdf': 'https://www.naer.edu.tw/upload/1/16/doc/1325/十二年國教課程綱要總綱.pdf',
    'eng.pdf': 'https://www.naer.edu.tw/upload/1/16/doc/812/(發布版)國民中小學暨普通型高級中等學校-語文領域-英語文課程綱要.pdf',
    'eng.odt': 'https://www.naer.edu.tw/upload/1/16/doc/812/十二年國民基本教育課程綱要國民中小學暨普通型高級中等學校語文領域─英語文.odt',
    'issue.pdf': 'https://www.naer.edu.tw/upload/1/16/doc/2027/議題融入說明手冊(定稿版).pdf',
    'eng_handbook.pdf': 'https://www.naer.edu.tw/upload/1/16/doc/2075/語文領域-英語文課程手冊.pdf',
}
G = ['general_288.txt', 'general_1325.txt']
E = ['eng.txt', 'eng_odt.txt']
I = ['issue.txt']
OFF = {
    'E-A1': ('具備良好的生活習慣，促進身心健全發展，並認識個人特質，發展生命潛能。', G),
    'E-B1': ('具備「聽、說、讀、寫、作」的基本語文素養，並具有生活所需的基礎數理、肢體及藝術等符號知能，能以同理心應用在生活與人際溝通。', G),
    'E-B2': ('具備科技與資訊應用的基本素養，並理解各類媒體內容的意義與影響。', G),
    'E-C2': ('具備理解他人感受，樂於與人互動，並與團隊成員合作之素養。', G),
    'E-C3': ('具備理解與關心本土與國際事務的素養，並認識與包容文化的多元性。', G),
    '英-E-A1': ('具備認真專注的特質及良好的學習習慣，嘗試運用基本的學習策略，強化個人英語文能力。', E),
    '英-E-B1': ('具備入門的聽、說、讀、寫英語文能力。在引導下，能運用所學、字詞及句型進行簡易日常溝通。', E),
    '英-E-B2': ('具備使用各種資訊科技媒材進行自我學習的能力，以增進英語文聽說讀寫綜合應用能力及文化習俗之理解。', E),
    '英-E-C2': ('積極參與課內英語文小組學習活動，培養團隊合作精神。', E),
    '英-E-C3': ('認識國內外主要節慶習俗及風土民情。', E),
    '1-Ⅲ-6': ('能聽懂課堂中所學的字詞。', E), '1-Ⅲ-7': ('能聽懂簡易的教室用語。', E), '1-Ⅲ-9': ('能聽懂簡易句型的句子。', E),
    '2-Ⅲ-2': ('能說出課堂中所學的字詞。', E), '2-Ⅲ-9': ('能以正確的發音及適切的語調說出簡易句型的句子。', E),
    '6-Ⅲ-2': ('樂於參與課堂中各類練習活動，不畏犯錯。', E), '7-Ⅲ-3': ('在生活中能把握機會，勇於嘗試使用英語。', E),
    '8-Ⅲ-3': ('能了解課堂中所介紹的國外主要節慶習俗。', E), '9-Ⅲ-1': ('能夠將所學字詞做簡易歸類。', E),
    'Ac-Ⅲ-4': ('國小階段所學字詞（能聽、讀、說300字詞，其中必須拼寫180字詞）。', E), 'Ad-Ⅲ-2': ('簡易、常用的句型結構。', E),
    'B-Ⅲ-2': ('國小階段所學字詞及句型的生活溝通。', E), 'C-Ⅲ-2': ('國內外主要節慶習俗。', E), 'D-Ⅲ-1': ('所學字詞的簡易歸類。', E),
    '資E5': ('使用資訊科技與他人合作產出想法與作品。', I), '資E6': ('認識與使用資訊科技以表達想法。', I), '資E9': ('利用資訊科技分享學習資源與心得。', I),
    '國E1': ('了解我國與世界其他國家的文化特質。', I), '國E4': ('了解國際文化的多樣性。', I),
}
NAMES = {
    '彰顯國家價值': I, '尊重多元文化與國際理解': I, '資訊科技與合作共創': I, '資訊科技與溝通表達': I,
    '身心素質與自我精進': G[:1], '符號運用與溝通表達': G[:1], '科技資訊與媒體素養': G[:1], '人際關係與團隊合作': G[:1], '多元文化與國際理解': G[:1],
    '整合知識、技能、態度': ['eng_handbook.txt'], '注重情境化、脈絡化的學習': ['eng_handbook.txt'], '兼重學習歷程、策略及方法': ['eng_handbook.txt'], '強調實踐力行的表現': ['eng_handbook.txt'],
    '教師應儘量以英語進行教學': E[:1], '以營造完全沉浸式或部分沉浸式教學，增加學生接觸英語及使用英語的機會': E[:1],
}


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
            subprocess.run(['pdftotext', '-raw', p, p[:-4] + '.txt'], check=False)
        else:
            x = zipfile.ZipFile(p).read('content.xml').decode('utf8')
            x = re.sub(r'<text:(p|h)[^>]*>', '\n', x); x = re.sub(r'<[^>]+>', '', x)
            open(os.path.join(SRC, 'eng_odt.txt'), 'w', encoding='utf8').write(html.unescape(x))


_cache = {}
def src(n):
    if n not in _cache:
        p = os.path.join(SRC, n)
        _cache[n] = norm(open(p, encoding='utf8', errors='ignore').read()) if os.path.exists(p) else None
    return _cache[n]


def doc_text(path):
    if path.endswith('.docx'):
        x = zipfile.ZipFile(path).read('word/document.xml').decode('utf8')
        x = re.sub(r'</w:p>|<w:br/>|<w:br [^>]*/>', '\n', x)   # 換行（<w:br/>）也算一行：網頁版 Word 把 <br> 變成段落內換行
    else:
        x = open(path, encoding='utf8').read()
        x = re.sub(r'<(script|style)[\s\S]*?</\1>', '', x)
        x = re.sub(r'<br\s*/?>|</(p|tr|li|h\d|td|th)>', '\n', x)
    return html.unescape(re.sub(r'<[^>]+>', '', x))


def main():
    args = [a for a in sys.argv[1:] if a != '--fetch']
    if '--fetch' in sys.argv:
        fetch()
    bad = 0
    print('① 清單 vs 官方原文')
    for code, (text, files) in OFF.items():
        for f in files:
            t = src(f)
            if t is None: print('  ！沒有來源檔', f, '（加 --fetch）'); bad += 1
            elif not re.search(re.escape(norm(code)) + re.escape(norm(text)), t): print('  ✗', code, '不在', f); bad += 1
    for name, files in NAMES.items():
        for f in files:
            t = src(f)
            if t is not None and norm(name) not in t: print('  ✗ 名稱', name, '不在', f); bad += 1
    print(f'   清單 {len(OFF)} 條＋名稱 {len(NAMES)} 項；不符 {bad}')
    CODE = re.compile(r'(英-E-[ABC]\d|(?<![英\w-])E-[ABC]\d|\d-III-\d+|(?<![\w-])[A-D][a-e]?-III-\d+|資E\d+|國E\d+|多E\d+)')
    OFFN = {norm(k): v for k, v in OFF.items()}
    for path in args:
        print('② 成品：', os.path.basename(path)); b2 = 0; seen = set()
        for line in doc_text(path).split('\n'):
            n = norm(line)
            for m in CODE.finditer(n):
                code, rest = m.group(1), n[m.end():]
                seen.add(code)
                if code not in OFFN: print('  ✗ 清單外的代碼：', code, '→', line.strip()[:60]); b2 += 1; continue
                if rest.startswith(norm(OFFN[code][0])) or rest == '' or rest[0] in ')、，,;；。': continue
                print('  ✗ 條文不符：', code, '→', line.strip()[:80]); b2 += 1
        print(f'   出現的代碼 {len(seen)} 種；不符 {b2}；清單中沒出現的：', [c for c in OFF if norm(c) not in seen])
        bad += b2
    print('總結：', '全部相符' if bad == 0 else f'{bad} 處不符')
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
