"""PW=密碼 python3 tests/test.py [截圖資料夾]。先在倉庫根目錄開 python3 -m http.server 8790"""
import os, sys, json
from playwright.sync_api import sync_playwright
PW = os.environ['PW']; U = os.environ.get('URL', 'http://localhost:8790/english-contest/'); OUT = sys.argv[1] if len(sys.argv) > 1 else None
S = {'laptop': (1366, 650), 'ipad': (1024, 690), 'ipadv': (768, 954), 'phone': (390, 700), 'big': (1920, 1000)}
bad = []; n = 0
def ok(c, t):
    global n; n += 1
    if not c: bad.append(t); print('✗', t)
FIT = """()=>{const o=[];for(const s of ['#app','main','.home','.card','.stage','.box','.four','.bar','.two']){document.querySelectorAll(s).forEach(e=>{if(e.scrollHeight>e.clientHeight+2||e.scrollWidth>e.clientWidth+2)o.push(s+' '+(e.scrollHeight-e.clientHeight)+','+(e.scrollWidth-e.clientWidth))})}
document.querySelectorAll('main button,main a,main .en,main p').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&!e.closest('.pv,.text')&&(r.bottom>innerHeight+1||r.right>innerWidth+1))o.push('out:'+e.textContent.slice(0,12))});
const m=document.querySelector('#tcmark').getBoundingClientRect();document.querySelectorAll('main button,main a,h1').forEach(e=>{const r=e.getBoundingClientRect();const pl=e.tagName=='H1'?0:0;if(r.width&&r.left+pl<m.right-1&&r.top<m.bottom-1&&r.bottom>m.top)o.push('crest:'+e.textContent.slice(0,10))});
let mn=99;document.querySelectorAll('main *').forEach(e=>{if(e.closest('.pv')||!e.offsetWidth)return;for(const t of e.childNodes)if(t.nodeType==3&&t.textContent.trim())mn=Math.min(mn,parseFloat(getComputedStyle(e).fontSize))});return [o,mn]}"""
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'])
    for name, (w, h) in S.items():
        cx = b.new_context(viewport={'width': w, 'height': h}, permissions=['microphone']); pg = cx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('response', lambda r: errs.append(f'{r.status} {r.url}') if r.status >= 400 and 'favicon' not in r.url else None)
        pg.goto(U); pg.wait_for_selector('#pw')
        if OUT: pg.screenshot(path=f'{OUT}/{name}-gate.png')
        pg.fill('#pw', '1111'); pg.click('#gate .b'); pg.wait_for_function("document.querySelector('#gmsg').textContent.includes('不對')", timeout=20000)
        ok(pg.evaluate("localStorage.getItem('ec.pw')") in (None, 'null'), '錯的密碼不留下')
        pg.goto('about:blank'); pg.goto(U + '#k=' + PW); pg.wait_for_selector('.home', timeout=20000)
        ok(PW not in pg.url, '網址不留密碼')
        for v in ['home', 'listen', 'say', 'memo', 'stage', 'read', 'hand', 'teacher', 'print']:
            pg.evaluate("v=>{location.hash='#'+v}", v); pg.wait_for_timeout(250); o, mn = pg.evaluate(FIT)
            ok(not o, f'{name} {v} 沒有排好 {o}'); ok(mn >= 15, f'{name} {v} 最小字 {mn}')
            if OUT: pg.screenshot(path=f'{OUT}/{name}-{v}.png')
        for v in ['listen', 'say', 'memo']:           # 每一句都要放得下
            pg.evaluate("v=>{location.hash='#'+v}", v); pg.wait_for_timeout(150)
            if v == 'memo': pg.click('#op')
            for i in range(43):
                o, _ = pg.evaluate(FIT); ok(not o, f'{name} {v} 第 {i+1} 句 {o}'); pg.click('#nx')
                if v == 'memo': pg.click('#op')
        if name == 'laptop':
            pg.evaluate("location.hash='#listen'"); pg.wait_for_timeout(200); pg.click('#pl'); pg.wait_for_timeout(900)
            pg.evaluate("location.hash='#say'"); pg.wait_for_timeout(200); pg.click('#rc'); pg.wait_for_timeout(1500); pg.click('#rc'); pg.wait_for_function("!document.querySelector('#me').disabled")
            pg.evaluate("location.hash='#memo'"); pg.wait_for_timeout(200); pg.click('#ok'); ok(pg.evaluate("JSON.parse(localStorage['ec.known']).length") == 1, '背好一句')
            # 上台：把時間快轉，看鈴聲與扣分
            for secs, want in [(100, '扣 3 分'), (170, '扣 1 分'), (200, '不扣分'), (237, '不扣分'), (245, '扣 1 分'), (275, '扣 2 分')]:
                pg.evaluate("location.hash='#home'"); pg.wait_for_timeout(120); pg.evaluate("location.hash='#stage'"); pg.wait_for_timeout(120); pg.click('#st'); pg.wait_for_selector('#fin')
                pg.evaluate("s=>{const o=window.__n||(window.__n=Date.now.bind(Date));window.__d=(window.__d||0)+s*1000;Date.now=()=>o()+window.__d}", secs); pg.wait_for_timeout(500); pg.click('#fin'); pg.wait_for_selector('#ag'); t = pg.inner_text('.stage'); ok(want in t, f'{secs} 秒 {want}：{t[:60]}')
                if OUT and secs == 200: pg.screenshot(path=f'{OUT}/result.png')
            pg.evaluate("location.hash='#hand'"); pg.wait_for_selector('.rec'); ok(pg.locator('.rec').count() == 5, '只留最近 5 次')
            if OUT: pg.screenshot(path=f'{OUT}/hand.png')
            for k in (0, .4, .9):                       # 三篇都要一頁看完
                pg.evaluate("location.hash='#home'"); pg.wait_for_timeout(100); pg.evaluate("k=>{Math.random=()=>k;location.hash='#read'}", k); pg.wait_for_timeout(150); pg.click('#dr'); pg.wait_for_selector('#up')
                ok(pg.evaluate("(()=>{const t=document.querySelector('.text');return t.scrollHeight<=t.clientHeight+2&&t.scrollWidth<=t.clientWidth+2&&parseFloat(getComputedStyle(t).fontSize)>=15})()"), f'朗讀文章 {k} 一頁看完')
                if OUT: pg.screenshot(path=f'{OUT}/prep.png')
            pg.click('#up'); pg.wait_for_selector('#fin'); pg.evaluate("window.__d+=181000"); pg.wait_for_selector('#ag'); ok('3 分鐘到了' in pg.inner_text('.stage'), '朗讀 3 分鐘自動停')
            pg.evaluate("location.hash='#teacher'"); pg.wait_for_timeout(150); pg.evaluate("window.__u='';Object.defineProperty(navigator,'share',{value:o=>{window.__u=o.url;return Promise.resolve()},configurable:true})")
            pg.fill('#tx', '很棒！大野狼再低一點'); pg.locator('select').first.select_option('30'); pg.click('#mk'); u = pg.evaluate('window.__u'); pg.goto('about:blank'); pg.goto(U + u[u.index('#'):]); pg.wait_for_selector('[data-line]', timeout=20000)
            ok('大野狼再低一點' in pg.inner_text('.note'), '學生看到老師的話'); o, _ = pg.evaluate(FIT); ok(not o, f'有老師的話時 {o}')
            if OUT: pg.screenshot(path=f'{OUT}/note.png')
            pg.click('[data-line]'); pg.wait_for_timeout(200); ok('31／43' in pg.inner_text('header'), '跳到指定的句子')
            pg.evaluate("location.hash='#print'"); pg.wait_for_selector('#sheet')
            ok(pg.evaluate("(()=>{const s=document.querySelector('#sheet');return s.scrollHeight<=s.clientHeight})()"), '練習單一張放得下')
            if OUT: pg.pdf(path=f'{OUT}/sheet.pdf', prefer_css_page_size=True, print_background=True)
        ok(not errs, f'{name} 錯誤 {errs}'); cx.close()
    b.close()
print(f'{n - len(bad)}/{n} 通過'); sys.exit(bool(bad))
