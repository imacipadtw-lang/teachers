#!/usr/bin/env python3
"""教案的引用與參考文獻核對（115.12.13 管理者：「所有的引用都必須要是有公信力的引用」「全部都要引用得專業一點」）

   python3 diwali-party/nantou/check_refs.py [--fetch] diwali-party/plan.html diwali-party/download/*.docx

每一個檔案檢查三件事：
  1. 文獻清單裡的每一筆，和下面 REFS 的文字一字不差（改文獻先改這裡）。
  2. 清單裡的每一筆，內文至少引用一次。
  3. 內文出現的每一個「（作者，年份）」都找得到對應的文獻。
加 --fetch 時另外上網核對：
  4. 有 DOI 的，向 Crossref（DOI 的登記機構）查作者、年份、卷期、頁碼。
  5. 教育部《中小學數位教學指引 3.0 版》：到教育部網站下載，確認教案引用的句子在第 26、33 頁。

REFS 的來源（115.12.13 核對）：
  何世敏（2024）　出版社頁面（香港三聯：智能教育出版社，2024 年 4 月，ISBN 9789628904617）與博客來書目；國教署 CIRN 平臺有收錄。
                  只核對了書目與出版社的內容簡介，沒有讀到書的內文，所以教案只用它說明「四學架構由誰提出」。
  教育部（2025）　pads.moe.edu.tw 公告「教育部中小學數位教學指引3.0」的檔案（封面 2025 年 1 月）。
                  頁 26：「此四學模式並無固定進行順序，也不須全部採用，教師可依據教學需求採用。」
                  頁 33：「學生透過自我調節學習（Self-regulated learning）的訂定目標、選擇策略、執行策略、監控調節的歷程…」
  教育部資訊及科技教育司（無日期）　研習簡報第 44 頁：四學各對應自我調節、共同調節、社群共享調節、他者調節；
                  教師導學列四項（導入定標、提問回饋、點撥釐清、總結延伸），簡報註明出自何世敏（2014），沒有列完整書目。
  英文各篇　　　　Crossref 的登記資料；Zimmerman（2002）的三個階段另對過兩份二手摘要（沒有取得全文）。
"""
import html, json, re, subprocess, sys, tempfile, urllib.parse, urllib.request

GUIDE_PAGE = 'https://pads.moe.edu.tw/news_detail.php?id=956'
GUIDE_QUOTES = {26: ['課堂「四學模式」來培養自主學習能力', '此四學模式並無固定進行順序，也不須全部採用，教師可依據教學需求採用', '（定標）', '（擇策）', '（監評）', '（調節）'],
                33: ['學生透過自我調節學習（Self-regulatedlearning）的訂定目標、選擇策略、執行策略、監控調節的歷程']}

# key = 內文引用時的（作者, 年份）；where='nantou' 表示只有南投縣公版用到
REFS = [
 dict(key=('何世敏', '2024'), text='何世敏（2024）。讓學生成為學習的主角：自主學習四學架構的理論創新與學校應用。智能教育出版社。'),
 dict(key=('教育部', '2014'), text='教育部（2014）。十二年國民基本教育課程綱要總綱（2021 年修正）。'),
 dict(key=('教育部', '2018'), text='教育部（2018）。十二年國民基本教育課程綱要　國民中小學暨普通型高級中等學校　語文領域－英語文。'),
 dict(key=('教育部', '2025'), text='教育部（2025）。教育部中小學數位教學指引 3.0 版。' + GUIDE_PAGE),
 dict(key=('教育部資訊及科技教育司', '無日期'), text='教育部資訊及科技教育司（無日期）。數位學習工作坊（一）科技輔助自主學習：A1 科技輔助自主學習的推動目標與教學資源〔研習簡報〕。'),
 dict(key=('國家教育研究院', '2018'), where='nantou', text='國家教育研究院（2018）。十二年國民基本教育課程綱要　國民中小學暨普通型高級中等學校　語文領域－英語文課程手冊。'),
 dict(key=('國家教育研究院', '2020'), text='國家教育研究院（2020）。十二年國民基本教育課程綱要　國民中小學暨普通型高級中等學校　議題融入說明手冊。'),
 dict(key=('Anderson & Krathwohl', '2001'), text="Anderson, L. W., & Krathwohl, D. R. (Eds.). (2001). A taxonomy for learning, teaching, and assessing: A revision of Bloom's taxonomy of educational objectives. Longman."),
 dict(key=('Black & Wiliam', '1998'), doi='10.1080/0969595980050102', cr=dict(family=['Black', 'Wiliam'], volume='5', issue='1', page='7-74', year=1998),
      text='Black, P., & Wiliam, D. (1998). Assessment and classroom learning. Assessment in Education: Principles, Policy & Practice, 5(1), 7-74. https://doi.org/10.1080/0969595980050102'),
 dict(key=('Hadwin et al.', '2018'), doi='10.4324/9781315697048-6', cr=dict(family=['Hadwin', 'Järvelä', 'Miller'], page='83-106', year=2017),  # 線上 2017 年 9 月，版權頁 2018
      text='Hadwin, A., Järvelä, S., & Miller, M. (2018). Self-regulation, co-regulation, and shared regulation in collaborative learning environments. In D. H. Schunk & J. A. Greene (Eds.), Handbook of self-regulation of learning and performance (2nd ed., pp. 83-106). Routledge. https://doi.org/10.4324/9781315697048-6'),
 dict(key=('Järvelä & Hadwin', '2013'), doi='10.1080/00461520.2012.748006', cr=dict(family=['Järvelä', 'Hadwin'], volume='48', issue='1', page='25-39', year=2013),
      text='Järvelä, S., & Hadwin, A. F. (2013). New frontiers: Regulating learning in CSCL. Educational Psychologist, 48(1), 25-39. https://doi.org/10.1080/00461520.2012.748006'),
 dict(key=('Pearson & Gallagher', '1983'), doi='10.1016/0361-476X(83)90019-X', cr=dict(family=['Pearson', 'Gallagher'], volume='8', issue='3', page='317-344', year=1983),
      text='Pearson, P. D., & Gallagher, M. C. (1983). The instruction of reading comprehension. Contemporary Educational Psychology, 8(3), 317-344. https://doi.org/10.1016/0361-476X(83)90019-X'),
 dict(key=('Willis', '1996'), text='Willis, J. (1996). A framework for task-based learning. Longman.'),
 dict(key=('Zimmerman', '2002'), doi='10.1207/s15430421tip4102_2', cr=dict(family=['Zimmerman'], volume='41', issue='2', page='64-70', year=2002),
      text='Zimmerman, B. J. (2002). Becoming a self-regulated learner: An overview. Theory Into Practice, 41(2), 64-70. https://doi.org/10.1207/s15430421tip4102_2'),
]
AUTHORS = sorted({r['key'][0] for r in REFS}, key=len, reverse=True)
sq = lambda s: re.sub(r'\s+', '', s)


def load(path):
    """→ (內文, 文獻清單的每一筆)"""
    if path.endswith('.docx'):
        import docx
        d = docx.Document(path); paras = [p.text for p in d.paragraphs]
        for t in d.tables:
            seen = []   # 合併儲存格會重複出現；留著元素本身比對，不能用 id()（lxml 的代理物件會被回收重用）
            for row in t.rows:
                for c in row.cells:
                    if any(c._tc is x for x in seen): continue
                    seen.append(c._tc); paras += [p.text for p in c.paragraphs]
        lines = [p.strip() for p in paras if p.strip()]
    else:
        s = open(path, encoding='utf-8').read()
        s = re.sub(r'<(script|style)\b.*?</\1>', '', s, flags=re.S)
        s = re.sub(r'<(div|section|p)[^>]*class="[^"]*noprint[^"]*".*?</\1>', '', s, flags=re.S)
        s = re.sub(r'</(p|li|h\d|tr|td|th|div)>|<br\s*/?>', '\n', s)
        lines = [html.unescape(re.sub(r'<[^>]+>', '', x)).strip() for x in s.split('\n')]
        lines = [x for x in lines if x]
    known = {sq(r['text']) for r in REFS}
    ref_start = re.compile(r'^(?:[一-鿿]{2,12}（(?:\d{4}|無日期)[^）]*）。|[A-Z][A-Za-zä\-]+, [A-Z]\..*\(\d{4}\)\.)')
    refs = [x for x in lines if sq(x) in known or ref_start.match(x)]
    body = [x for x in lines if x not in refs]
    return '\n'.join(body), refs


def citations(body):
    """內文裡所有帶年份的括號 → [(作者, 年份, 原文)]"""
    out = []
    for m in re.finditer(r'[（(]([^（）()]*?(?:(?:19|20)\d{2}(?!\s*年)|無日期)[^（）()]*?)[）)]', body):
        inner = m.group(1)
        if re.match(r'^\s*(?:(?:19|20)\d{2}|無日期)', inner):          # 敘述式：教育部（2025，頁 33）
            before = body[max(0, m.start() - 14):m.start()]
            au = next((a for a in AUTHORS if before.endswith(a)), None)
            if au: out.append((au, re.match(r'^\s*((?:19|20)\d{2}|無日期)', inner).group(1), before[-len(au):] + m.group(0)))
            continue
        for item in re.split(r'[；;]', inner):
            mm = re.match(r'^\s*(.+?)[，,]\s*((?:19|20)\d{2}|無日期)\b', item.strip())
            if mm: out.append((mm.group(1).strip(), mm.group(2), '（' + item.strip() + '）'))
    return out


def check_file(path):
    body, refs = load(path); bad = []
    nantou = 'nantou' in path
    want = [r for r in REFS if nantou or r.get('where') != 'nantou']
    have = {sq(x) for x in refs}
    for r in want:
        if sq(r['text']) not in have: bad.append('文獻清單少了或文字不同：' + r['text'][:46])
    for x in refs:
        if sq(x) not in {sq(r['text']) for r in REFS}: bad.append('清單裡有 REFS 沒有的文獻：' + x[:60])
    cites = citations(body); keys = {r['key'] for r in REFS}
    used = {}
    for au, yr, raw in cites:
        if (au, yr) in keys: used[(au, yr)] = used.get((au, yr), 0) + 1
        else: bad.append('內文的引用找不到文獻：' + raw[:50])
    for r in want:
        if r['key'] not in used: bad.append('列了文獻但內文沒有引用：%s（%s）' % r['key'])
    print('● %s\n   文獻 %d 筆；內文引用 %d 處：%s' % (path.split('/')[-1], len(refs), len(cites), '、'.join('%s %s×%d' % (k[0], k[1], n) for k, n in sorted(used.items()))))
    for b in bad: print('   ✗ ' + b)
    return not bad


def get(url, binary=False):
    req = urllib.request.Request(url, headers={'User-Agent': 'check_refs/1.0 (lesson-plan reference check)'})
    data = urllib.request.urlopen(req, timeout=90).read()
    return data if binary else data.decode('utf-8', 'ignore')


def fetch_checks():
    ok = True
    print('● Crossref（DOI 登記資料）')
    for r in REFS:
        if 'doi' not in r: continue
        m = json.loads(get('https://api.crossref.org/works/' + urllib.parse.quote(r['doi'], safe='/')))['message']
        fam = [a.get('family') for a in m.get('author', [])]
        yr = (m.get('published-print') or m.get('published') or m.get('issued'))['date-parts'][0][0]
        got = dict(family=fam, volume=m.get('volume'), issue=m.get('issue'), page=m.get('page'), year=yr)
        diff = [k for k, v in r['cr'].items() if got.get(k) != v]
        title = (m.get('title') or [''])[0]
        if sq(title).lower().replace('&amp;', '&') not in sq(r['text']).lower(): diff.append('title')
        print('   %s %s（%s）：%s' % ('✓' if not diff else '✗', r['key'][0], r['key'][1], '相符' if not diff else '不符 %s → %s' % (diff, got)))
        ok &= not diff
    print('● 教育部中小學數位教學指引 3.0 版（教育部網站）')
    page = get(GUIDE_PAGE)
    links = [html.unescape(x) for x in re.findall(r'href="(/download_file\.php\?file=[^"]+)"', page) if '3.0' in urllib.parse.unquote(x) and '.pdf' in x]
    if not links: print('   ✗ 公告頁找不到 3.0 版的 PDF'); return False
    with tempfile.NamedTemporaryFile(suffix='.pdf') as f:
        f.write(get('https://pads.moe.edu.tw' + links[-1], binary=True)); f.flush()
        n = int(re.search(r'Pages:\s+(\d+)', subprocess.run(['pdfinfo', f.name], capture_output=True, text=True).stdout).group(1))
        found = {}
        for p in range(1, n + 1):
            t = subprocess.run(['pdftotext', '-f', str(p), '-l', str(p), '-layout', f.name, '-'], capture_output=True, text=True).stdout
            nums = re.findall(r'^\s*(\d{1,3})\s*$', t, flags=re.M)
            if nums: found[int(nums[-1])] = sq(t)
    for pg, quotes in GUIDE_QUOTES.items():
        for q in quotes:
            hit = sq(q) in found.get(pg, '')
            print('   %s 頁 %d：%s' % ('✓' if hit else '✗', pg, q)); ok &= hit
    return ok


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    good = all([check_file(p) for p in args])
    if '--fetch' in sys.argv: good = fetch_checks() and good
    print('總結：', '全部相符' if good else '有不符，請看上面 ✗')
    sys.exit(0 if good else 1)
