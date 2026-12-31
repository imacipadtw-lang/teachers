"""PW=密碼 [URL=網址] python3 tests/test.py [截圖資料夾]。先在倉庫根目錄開 python3 -m http.server 8790"""
import os, sys, json
from playwright.sync_api import sync_playwright
PW = os.environ['PW']; U = os.environ.get('URL', 'http://localhost:8790/english-contest/'); OUT = sys.argv[1] if len(sys.argv) > 1 else None
S = {'small': (1280, 551), 'laptop': (1366, 650), 'ipad': (1024, 690), 'ipadv': (768, 954), 'phone': (390, 700), 'big': (1920, 1000)}
bad = []; n = 0
def ok(c, t):
    global n; n += 1
    if not c: bad.append(t); print('✗', t)
FIT = """()=>{const o=[];for(const s of ['#app','header','main','.home','.card','.txt','.mir','.cam','.cue','.vg','.stage','.box','.four','.bar','.two']){document.querySelectorAll(s).forEach(e=>{if(e.scrollHeight>e.clientHeight+2||e.scrollWidth>e.clientWidth+2)o.push(s+' '+(e.scrollHeight-e.clientHeight)+','+(e.scrollWidth-e.clientWidth))})}
document.querySelectorAll('main button,main a,main .en,main p,header button,header .tag').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&!e.closest('.pv,.text')&&(r.bottom>innerHeight+1||r.right>innerWidth+1))o.push('out:'+e.textContent.slice(0,12))});
const m=document.querySelector('#tcmark').getBoundingClientRect();document.querySelectorAll('main button,main a,h1,header button').forEach(e=>{const r=e.getBoundingClientRect();const pl=e.tagName=='H1'?0:0;if(r.width&&r.left+pl<m.right-1&&r.top<m.bottom-1&&r.bottom>m.top)o.push('crest:'+e.textContent.slice(0,10))});
let mn=99;document.querySelectorAll('main *').forEach(e=>{if(e.closest('.pv')||!e.offsetWidth)return;for(const t of e.childNodes)if(t.nodeType==3&&t.textContent.trim())mn=Math.min(mn,parseFloat(getComputedStyle(e).fontSize))});return [o,mn]}"""
def back(r, api):      # 假的老師後端：不會真的傳出去
    q = json.loads(r.request.post_data); a = (q['args'] or [{}])[0]
    if not api['on']: d = {'ok': False, 'error': '不支援的操作。'}
    else: d = {'ok': True, 'line': True}; (q['fn'] == 'ec.send') and api['got'].append(a)
    r.fulfill(json=d, headers={'Access-Control-Allow-Origin': '*'})
DIFF = """async()=>{const c=document.querySelector('#act'),x=c.getContext('2d'),g=()=>x.getImageData(0,0,c.width,c.height).data;const a=g();await new Promise(r=>setTimeout(r,420));const b=g();let n=0;for(let i=0;i<a.length;i+=16)if(Math.abs(a[i]-b[i])>24)n++;return n/(a.length/16)}"""
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'])
    for name, (w, h) in S.items():
        cx = b.new_context(viewport={'width': w, 'height': h}, permissions=['microphone', 'camera'], reduced_motion='reduce'); pg = cx.new_page(); api = {'on': False, 'got': []}
        pg.route('https://script.google.com/**', lambda r: back(r, api)); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('response', lambda r: errs.append(f'{r.status} {r.url}') if r.status >= 400 and 'favicon' not in r.url else None)
        pg.goto(U); pg.wait_for_selector('#pw')
        if OUT: pg.screenshot(path=f'{OUT}/{name}-gate.png')
        pg.fill('#pw', '1111'); pg.click('#gate .b'); pg.wait_for_function("document.querySelector('#gmsg').textContent.includes('不對')", timeout=20000)
        ok(pg.evaluate("localStorage.getItem('ec.pw')") in (None, 'null'), '錯的密碼不留下')
        pg.goto('about:blank'); pg.goto(U + '#k=' + PW); pg.wait_for_selector('.home', timeout=20000)
        ok(PW not in pg.url, '網址不留密碼')
        names = pg.evaluate("[...document.querySelectorAll('.home .nm')].map(e=>e.textContent)"); ok(len(names) == 2 and all(names) and names[0] != names[1], '首頁有兩位的名字')
        for v in ['home', 'listen', 'mirror', 'voice', 'say', 'memo', 'stage', 'read', 'hand', 'teacher', 'print', 'a3', 'rlisten', 'rmirror', 'rsay']:
            pg.evaluate("v=>{location.hash='#'+v}", v); pg.wait_for_function("!document.querySelector('#wt')"); pg.wait_for_timeout(250); o, mn = pg.evaluate(FIT)
            ok(not o, f'{name} {v} 沒有排好 {o}'); ok(mn >= 15, f'{name} {v} 最小字 {mn}')
            if OUT: pg.screenshot(path=f'{OUT}/{name}-{v}.png')
        for v in ['listen', 'mirror', 'say', 'memo']:           # 每一句都要放得下
            pg.evaluate("v=>{location.hash='#'+v}", v); pg.wait_for_timeout(150)
            if v == 'memo': pg.click('#op')
            for i in range(42):
                o, _ = pg.evaluate(FIT); ok(not o, f'{name} {v} 第 {i+1} 句 {o}'); pg.click('#nx')
                if v == 'memo': pg.click('#op')
        for v in ('rlisten', 'rmirror', 'rsay'):                 # 朗讀三篇，每一句都要放得下
            pg.evaluate("v=>{location.hash='#'+v}", v); pg.wait_for_selector('#pk button')
            for k, N in ((1, 35), (2, 30), (3, 30)):
                pg.click(f'#pk button:nth-child({k})'); ok(pg.inner_text('#tag').endswith(f'／{N}'), f'{v} 第 {k} 篇有 {N} 句')
                for i in range(N):
                    o, mn = pg.evaluate(FIT); ok(not o and mn >= 15, f'{name} {v} 第 {k} 篇第 {i+1} 句 {o} {mn}'); pg.click('#nx')
        pg.evaluate("location.hash='#rlisten'"); pg.wait_for_selector('#pic svg'); pg.wait_for_timeout(200)
        q = pg.evaluate("(()=>{const c=document.querySelector('#act'),p=document.querySelector('#pic').getBoundingClientRect(),r=c.getBoundingClientRect(),k=c.width/r.width,x=c.getContext('2d'),A=(u,v)=>x.getImageData(Math.round((p.left-r.left+p.width*u)*k),Math.round((p.top-r.top+p.height*v)*k),1,1).data[3];return [A(.5,.5),A(.03,.05),A(.97,.95),A(-.02,.5),A(.5,1.03),getComputedStyle(document.querySelector('#pic .an')).animationName,p.width/r.width]})()")
        ok(q[:3] == [0, 0, 0] and q[3] == q[4] == 255 and q[5] != 'none' and q[6] > .42, f'{name} 故事圖在木框裡、關掉動畫效果也會動 {q}')
        if name == 'laptop':
            q = pg.evaluate("(async()=>{const o=[];for(const r of READ)for(const l of r.lines){const a=await fetch('../english-reading/'+l.au);if(!a.ok)o.push(l.au);if(drawScene(l.sc)===drawScene('nope')||!drawScene(l.sc).includes('ch m-')&&!/cover|s-(06|12|15|24|14|11|08|10)$/.test(l.sc))o.push(l.sc);if(l.w.length!==l.en.split(' ').length||l.w.some((w,i)=>w[1]<w[0]||i&&w[0]<l.w[i-1][0])||l.d<l.w[l.w.length-1][1])o.push(l.en)}return o})()"); ok(not q, f'朗讀每一句都有聲音和圖 {q}')
            D = pg.evaluate("(async()=>{const s=await (await fetch('../english-reading/data.js')).text(),S=new Function('window',s+';return window.STORIES')({});return S.map((x,i)=>JSON.stringify([x.title,...x.paragraphs.flatMap(p=>p.sentences.map(y=>y.en+y.audio))])===JSON.stringify(READ[i].lines.map((l,j)=>j?l.en+l.au:l.en)))})()"); ok(D == [True] * 3, f'朗讀文章和指定文章一字不差 {D}')
            pg.click('#pk button:nth-child(2)'); pg.click('#al'); pg.wait_for_function("document.querySelector('#tag').textContent=='3／30'", timeout=20000); ok(True, '朗讀一直播會自己換下一句'); pg.click('#al')
            pg.evaluate("location.hash='#rsay'"); pg.wait_for_timeout(300); pg.click('#rc'); pg.wait_for_timeout(1500); pg.click('#rc'); pg.wait_for_function("!document.querySelector('#me').disabled"); ok(True, '朗讀可以錄自己')
            pg.evaluate("location.hash='#listen'"); pg.wait_for_timeout(300); ok(pg.inner_text('#tag').endswith('／42') and pg.is_hidden('#pk'), '回到說故事，句子沒有混在一起')
            for v in ('listen', 'mirror', 'voice'):          # 系統關掉動畫效果時，小演員也要會動
                pg.evaluate("v=>{location.hash='#'+v}", v); pg.wait_for_timeout(500)
                if v == 'voice': pg.click('#vs'); pg.wait_for_timeout(600)
                ok(pg.evaluate(DIFF) > .0005, f'{v} 的動畫有在動')
            pg.evaluate("location.hash='#mirror'"); pg.wait_for_timeout(200); pg.click('#co'); pg.wait_for_function("document.querySelector('#vd').videoWidth>0"); ok(True, '鏡頭打開'); st = pg.evaluate("(window.__c=document.querySelector('#vd').srcObject.getTracks()[0]).readyState")
            pg.evaluate("location.hash='#listen'"); pg.wait_for_timeout(300); ok(st == 'live' and pg.evaluate("window.__c.readyState") == 'ended', '離開就關鏡頭')
            pg.click('#pl'); pg.wait_for_function("document.querySelector('.w.now')", timeout=5000); ok(True, '唸到的字會亮')
            pg.evaluate("location.hash='#say'"); pg.wait_for_timeout(200); pg.click('#rc'); pg.wait_for_timeout(1500); pg.click('#rc'); pg.wait_for_function("!document.querySelector('#me').disabled"); pg.wait_for_timeout(1500); OUT and pg.screenshot(path=f'{OUT}/compare.png')
            pg.evaluate("location.hash='#memo'"); pg.wait_for_timeout(200); pg.click('#ok'); ok(pg.evaluate("JSON.parse(localStorage['ec.known.hill']).length") == 1, '背好一句')
            # 上台：把時間快轉，看鈴聲與扣分
            for secs, want in [(100, '扣 3 分'), (170, '扣 1 分'), (200, '不扣分'), (237, '不扣分'), (245, '扣 1 分'), (275, '扣 2 分')]:
                pg.evaluate("location.hash='#home'"); pg.wait_for_timeout(120); pg.evaluate("location.hash='#stage'"); pg.wait_for_timeout(120); pg.click('#st'); pg.wait_for_selector('#fin')
                pg.evaluate("s=>{const o=window.__n||(window.__n=Date.now.bind(Date));window.__d=(window.__d||0)+s*1000;Date.now=()=>o()+window.__d}", secs); pg.wait_for_timeout(500); pg.click('#fin'); pg.wait_for_selector('#ag'); t = pg.inner_text('.stage'); ok(want in t, f'{secs} 秒 {want}：{t[:60]}')
                if OUT and secs == 200: pg.screenshot(path=f'{OUT}/result.png')
            pg.evaluate("location.hash='#hand'"); pg.wait_for_selector('.rec'); ok(pg.locator('.rec').count() == 5, '只留最近 5 次')
            if OUT: pg.screenshot(path=f'{OUT}/hand.png')
            ok(names[0] in pg.inner_text('.rec'), '錄音寫出是誰的'); ok('選 LINE' in pg.inner_text('#hm'), '後端還沒開：用分享')
            api['on'] = True; pg.evaluate("location.hash='#home'"); pg.reload(); pg.wait_for_selector('#hd', timeout=20000); pg.click('#hd'); pg.wait_for_selector('.rec.okk', timeout=20000)
            ok('LINE 收到了' in pg.inner_text('#hm'), '按綠色按鈕就送出'); g = api['got']; ok(len(g) == 1 and g[0]['who'] == names[0] and g[0]['kind'] == '說故事' and len(g[0]['data']) > 200 and len(g[0]['key']) > 20, '送出最新的一個')
            pg.evaluate("location.hash='#home'"); pg.wait_for_selector('#hd'); pg.click('#hd'); pg.wait_for_selector('.rec'); pg.wait_for_timeout(500); ok(len(g) == 1, '交過的不會自己再送'); ok('再傳一次' in pg.inner_text('.rec'), '看得出交過了'); api['on'] = False
            for k in (0, .4, .9):                       # 三篇都要一頁看完
                pg.evaluate("location.hash='#home'"); pg.wait_for_timeout(100); pg.evaluate("k=>{Math.random=()=>k;location.hash='#read'}", k); pg.wait_for_timeout(150); pg.click('#dr'); pg.wait_for_selector('#up')
                ok(pg.evaluate("(()=>{const t=document.querySelector('.text');return t.scrollHeight<=t.clientHeight+2&&t.scrollWidth<=t.clientWidth+2&&parseFloat(getComputedStyle(t).fontSize)>=15})()"), f'朗讀文章 {k} 一頁看完')
                if OUT: pg.screenshot(path=f'{OUT}/prep.png')
            pg.click('#up'); pg.wait_for_selector('#fin'); pg.evaluate("(()=>{const o=Date.now.bind(Date);Date.now=()=>o()+181000})()"); pg.wait_for_selector('#ag'); ok('3 分鐘到了' in pg.inner_text('.stage'), '朗讀 3 分鐘自動停')
            pg.evaluate("location.hash='#teacher'"); pg.wait_for_timeout(150); pg.evaluate("window.__u='';Object.defineProperty(navigator,'share',{value:o=>{window.__u=o.url;return Promise.resolve()},configurable:true})")
            pg.fill('#tx', '很棒！蟾蜍再低一點'); pg.locator('select').first.select_option('30'); pg.click('#mk'); u = pg.evaluate('window.__u'); pg.goto('about:blank'); pg.goto(U + u[u.index('#'):]); pg.wait_for_selector('[data-line]', timeout=20000)
            ok('蟾蜍再低一點' in pg.inner_text('.note'), '學生看到老師的話'); o, _ = pg.evaluate(FIT); ok(not o, f'有老師的話時 {o}')
            if OUT: pg.screenshot(path=f'{OUT}/note.png')
            pg.click('[data-line]'); pg.wait_for_timeout(200); ok('31／42' in pg.inner_text('header'), '跳到指定的句子')
            pg.evaluate("location.hash='#teacher'"); pg.wait_for_selector('optgroup:nth-of-type(4)', state='attached'); pg.evaluate("window.__u='';Object.defineProperty(navigator,'share',{value:async d=>{window.__u=d.url},configurable:true})"); pg.locator('select').first.select_option('3-21'); pg.click('#mk'); u = pg.evaluate('window.__u'); pg.goto('about:blank'); pg.goto(U + u[u.index('#'):]); pg.wait_for_selector('[data-line]', timeout=20000); pg.click('[data-line]'); pg.wait_for_selector('#pk button'); ok('22／30' in pg.inner_text('header') and 'This is my box' in pg.inner_text('.en'), '老師可以指定朗讀的句子')
            pg.evaluate("location.hash='#print'"); pg.wait_for_selector('#sheet')
            for k, nm in (('s1', names[0]), ('s2', names[1])):
                pg.click('#' + k); pg.wait_for_timeout(200); ok(pg.evaluate("(()=>{const s=document.querySelector('#sheet');return s.scrollHeight<=s.clientHeight})()"), k + ' 練習單一張放得下'); ok(nm in pg.inner_text('#sheet'), '練習單有名字')
                if OUT: pg.pdf(path=f'{OUT}/sheet-{k}.pdf', prefer_css_page_size=True, print_background=True)
        pg.evaluate("location.hash='#a3'"); pg.wait_for_selector('.a3p'); q = pg.evaluate("(()=>{const P=[...document.querySelectorAll('.a3p')],v=document.querySelector('.a3v');return {n:P.length,rows:document.querySelectorAll('.a3p tbody tr').length,over:P.filter(e=>e.scrollHeight>e.clientHeight||e.scrollWidth>e.clientWidth).length,wide:[...document.querySelectorAll('.a3p td')].filter(e=>e.scrollWidth>e.clientWidth+1).length,scroll:v.scrollHeight>v.clientHeight+1||v.scrollWidth>v.clientWidth+1,fs:parseFloat(getComputedStyle(P[0]).fontSize)*.75,who:P[0].innerText.includes(document.title)?1:P[0].querySelector('.ah').innerText}})()")
        ok(q['n'] == 4 and q['rows'] == 42 and not q['over'] and not q['wide'], f'{name} 講稿 A3 {q}'); ok(not q['scroll'], f'{name} A3 預覽一頁看完'); ok(q['fs'] >= 17, f"A3 字夠大 {q['fs']}")
        for k, N in ((1, 35), (2, 30), (3, 30)):
            pg.evaluate("k=>{location.hash='#a3-'+k}", k); pg.wait_for_timeout(300); q = pg.evaluate("(()=>{const P=[...document.querySelectorAll('.a3p')],v=document.querySelector('.a3v');return [P.length,document.querySelectorAll('.a3p tbody tr').length,P.filter(e=>e.scrollHeight>e.clientHeight||e.scrollWidth>e.clientWidth).length,v.scrollHeight>v.clientHeight+1||v.scrollWidth>v.clientWidth+1,parseFloat(getComputedStyle(P[0]).fontSize)*.75,P[0].querySelector('.ah').innerText]})()")
            ok(q[0] <= 3 and q[1] == N and not q[2] and not q[3] and q[4] >= 17 and names[1] in q[5], f'{name} 朗讀 A3 第 {k} 篇 {q}')
        pg.select_option('#ak', '0'); pg.wait_for_timeout(200)
        if name in ('small', 'phone'):
            f = pg.pdf(prefer_css_page_size=True, print_background=True); import re; box = re.findall(rb'/MediaBox\s*\[([^\]]+)\]', f); ok(len(box) == 4 and all(abs(float(x.split()[2]) - 842) < 2 and abs(float(x.split()[3]) - 1191) < 2 for x in box), f'{name} 印出來是 4 張 A3 {box}')
            if OUT: open(f'{OUT}/a3-{name}.pdf', 'wb').write(f)
            pg.evaluate("location.hash='#print'"); pg.wait_for_selector('#sheet'); f = pg.pdf(prefer_css_page_size=True); box = re.findall(rb'/MediaBox\s*\[([^\]]+)\]', f); ok(len(box) == 1 and abs(float(box[0].split()[2]) - 595) < 2, '練習單還是 A4 一張')
            pg.evaluate("localStorage.removeItem('ec.pw')"); pg.goto('about:blank'); pg.goto(U + '#a3'); pg.fill('#pw', PW); pg.click('#gate .b'); pg.wait_for_selector('.a3p', timeout=20000); ok(True, '從連結進來，輸入密碼後就是 A3 講稿')
        ok(not errs, f'{name} 錯誤 {errs}'); cx.close()
    b.close()
print(f'{n - len(bad)}/{n} 通過'); sys.exit(bool(bad))
