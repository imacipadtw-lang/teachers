#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Magic Pages 冒煙測試（Playwright）。

    cd magic-pages && python3 -m http.server 8770 &
    python3 magic-pages/tests/smoke.py [http://localhost:8770]

檢查：課程資料（15 天、60 節、每節 40 分鐘、配課節數）、每一天每一頁簡報都畫得出來且沒有錯誤、
有遊戲的頁面有 QR Code、八種遊戲都能玩到結束、首頁／教案／學習單／授權頁正常。
"""
import json, subprocess, sys, os
from playwright.sync_api import sync_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8770').rstrip('/')
HERE = os.path.dirname(os.path.abspath(__file__))
fails, passed = [], 0


def ok(cond, msg):
    global passed
    if cond:
        passed += 1
    else:
        fails.append(msg); print('  ✗', msg)


def data_checks():
    js = "global.window={};require('%s');const M=window.MP;console.log(JSON.stringify({days:M.DAYS.length,count:M.count(),bad:M.DAYS.flatMap(d=>d.periods.map((p,i)=>[d.d,i+1,p.steps.length,p.steps.reduce((a,s)=>a+s.m,0)])).filter(x=>x[2]!==4||x[3]!==40),per:M.DAYS.map(d=>d.periods.length)}))" % os.path.join(HERE, '..', 'assets', 'data.js').replace('\\', '/')
    r = json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True).stdout)
    ok(r['days'] == 15, '應該有 15 天')
    ok(all(n == 4 for n in r['per']), '每天 4 節')
    ok(r['bad'] == [], '每節 4 步、合計 40 分鐘：%s' % r['bad'])
    ok(r['count'] == {'EN': 15, 'ART': 15, 'PUB': 15, 'CODE': 15}, '配課節數四位教師各 15 節：%s' % r['count'])
    js2 = "global.window={};require('%s');const M=window.MP;const W=new Set(Object.values(M.SETS).flatMap(s=>s.words.map(w=>w.w)));const mat=M.MAT.filter(m=>m.cat==='mat').reduce((a,m)=>a+m.sum,0);console.log(JSON.stringify({pages:M.BOOK.pages.length,miss:M.BOOK.words.filter(w=>!W.has(w)),mat:mat,cap:M.MATCAP,stars:M.QPP.stars.length,pats:M.QPAT.filter(p=>!M.SETS[p.set]).length,sel:M.SEL.map(x=>x.zh).join('、'),selBad:M.DAYS.flatMap(d=>d.periods.flatMap(p=>p.sel.filter(k=>!M.selName(k)))).length,selLast:M.DAYS.every(d=>d.periods[3].sel.indexOf('aw')>=0),selStd:M.SEL.flatMap(x=>x.std).filter(c=>![].concat(M.STD.general,M.STD.core,M.STD.engPerf,M.STD.issue).some(y=>y.c===c)),hero:M.DAYS[9].periods[3].zh,song:M.DAYS[10].periods[2].zh,staff:M.staffCount(),slotOk:M.DAYS.every(d=>[0,1,2,3].every(k=>M.slot(d,k).every(y=>y.help.length===2&&y.help.indexOf(y.lead)<0&&(y.lead==='EN'||y.lead==='PUB'||y.help.indexOf('EN')>=0||y.help.indexOf('PUB')>=0)))),runB:Math.max(...M.DAYS.map(d=>{const o=M.order(d,'B').map(i=>d.periods[i].t);let r=1,m=1;for(let i=1;i<4;i++){r=o[i]===o[i-1]?r+1:1;m=Math.max(m,r)}return m})),modeBad:M.MODES.flatMap(m=>m.at).filter(a=>!M.DAYS.some(d=>d.periods.some(p=>p.zh===a[0]&&p.steps[a[1]]))).length,games:['who','catch'].every(g=>M.GAMES[g]),pass:M.PASS.length,proc:M.PROCESS.length,fun:M.FUN.length,matN:M.MAT.filter(m=>m.cat==='mat').length,size:M.camp.size,groups:M.camp.groups,cls:M.CLASSES.length,odn:M.DAYS.reduce((a,d)=>a+d.periods.filter(p=>p.outdoor).length,0),maxRun:Math.max(...M.DAYS.map(d=>{let r=1,m=1;for(let i=1;i<4;i++){r=d.periods[i].t===d.periods[i-1].t?r+1:1;m=Math.max(m,r)}return m}))}))" % os.path.join(HERE, '..', 'assets', 'data.js').replace('\\', '/')
    q = json.loads(subprocess.run(['node', '-e', js2], capture_output=True, text=True).stdout)
    ok(q['pages'] == 8, '示範書 8 頁'); ok(q['miss'] == [], '示範書的字都在單字組裡：%s' % q['miss'])
    ok(q['mat'] <= q['cap'], '教學材料費 %s 不超過上限 %s' % (q['mat'], q['cap'])); ok(q['stars'] == 4 and q['pats'] == 0, 'QPP 四大指標與魔法句選單')
    ok(q['sel'] == '自我覺察、自我管理、社會覺察、人際技巧、承擔決定', 'SEL 五大能力的名稱：%s' % q['sel']); ok(q['selBad'] == 0 and q['selLast'], '每節的 SEL 標記都對得上，每天最後一節有大拇指回顧')
    ok(q['selStd'] == [], 'SEL 對應的課綱代碼都在 MP.STD（核對過原文）：%s' % q['selStd']); ok(q['hero'] == '讓小水母動起來' and q['song'] == '我們的書會唱歌', 'Day 10 第 4 節讓小水母動起來、Day 11 第 3 節我們的書會唱歌（甲班順序）')
    ok(q['staff'] == {k: {'lead': 15, 'help': 30} for k in ('EN', 'ART', 'PUB', 'CODE')}, '四位教師各主教 15 節、副教 30 節：%s' % q['staff'])
    ok(q['slotOk'], '每一節一位主教、兩位副教（20 人，至多 2 位助理講師），三位不同，而且有英語教師在場'); ok(q['size'] == 20 and q['groups'] == 5 and q['cls'] == 1, '一班 20 人、5 個編輯部')
    ok(q['modeBad'] == 0 and q['games'], '遊戲模式都對得到節次與步驟；猜猜我是誰、單字抓寶都在遊戲清單')
    ok(q['pass'] == 5 and q['proc'] == 7 and q['fun'] == 8, '作家護照 5 級、小作家旅程 7 站、笑點 8 種')
    ok(q['matN'] == 11, '教學材料只列 11 項（課程教具 5 項與畫材）：%s' % q['matN'])
    ok(q['odn'] >= 7 and q['maxRun'] <= 2, '戶外或走廊 %s 節；同一位老師最多連上 %s 節' % (q['odn'], q['maxRun']))


def jelly_checks():
    js = r'''global.window={};const A=process.argv[1];['data','voices','clips','photos'].forEach(f=>require(A+'/'+f+'.js'));const M=window.MP,V=window.MP_VOICES,fs=require('fs');
    const en=M.DAYS.flatMap(d=>d.periods.filter(p=>p.t==='EN'));const say=new Set();
    M.DAYS.forEach(d=>d.periods.forEach(p=>p.steps.forEach(s=>[s.x.pat,s.x.en].forEach(t=>t&&(M.PATEX[t]||t).split('|').forEach(q=>say.add(q))))));
    Object.values(M.DRILL).forEach(L=>L.forEach(d=>{say.add(d[1]);d[2]&&say.add(d[2])}));M.BOOK.pages.forEach(p=>p.lines.forEach(l=>say.add(l[1])));M.SENT.forEach(q=>say.add(q.en));M.QPAT.forEach(q=>q.ex.forEach(t=>say.add(t)));
    const W=Object.values(M.SETS).flatMap(s=>s.words.map(w=>w.w));W.forEach(w=>say.add(w));
    const all=(k,a,b)=>M.DAYS.filter(d=>d.d>=a&&d.d<=b).every(d=>d.periods.every(p=>M.HELP[p.t].by.includes(k)));
    console.log(JSON.stringify({en:en.length,ppt:en.filter(p=>p.steps.map(s=>s.m).join()==='10,10,10,10'&&p.steps.slice(0,2).every(s=>s.k==='learn'&&/^PPT/.test(s.n))&&p.steps.slice(2).every(s=>/^遊戲/.test(s.n))).length,
      art:M.DAYS.flatMap(d=>d.periods.filter(p=>p.t==='ART')).map(p=>p.steps.map(s=>s.x.ws).filter(Boolean).join()).join(),noclip:[...say].filter(t=>!V[t.toLowerCase()]),
      files:Object.values(V).filter(v=>/^voice\//.test(v.u)&&!fs.existsSync(A+'/../'+v.u)).length,pho:W.filter(w=>![1,2].every(n=>fs.existsSync(A+'/../photos/'+w+n+'.jpg'))||window.MP_PHOTOS[w].length!==2),
      h1:all('CODE',1,7)&&all('PUB',1,7),h2:all('EN',9,15)&&all('ART',9,15)}))'''
    r = json.loads(subprocess.run(['node', '-e', js, os.path.join(HERE, '..', 'assets')], capture_output=True, text=True).stdout)
    ok(r['en'] == 15 and r['ppt'] == 15, '英語 15 節都是 PPT 20 分鐘＋遊戲 20 分鐘：%s' % r['ppt'])
    ok(r['art'] == ','.join(str(n) for n in range(1, 16)), '美術 15 節各有一張海底任務單：%s' % r['art'])
    ok(r['noclip'] == [], '單字、句型、課堂英語都有錄音：%s' % r['noclip']); ok(r['files'] == 0, '錄音檔都在')
    ok(r['pho'] == [], '48 個單字各有兩張真實照片：%s' % r['pho'])
    ok(r['h1'] and r['h2'], 'Day 1–7 資訊、數位出版教師整天四節副教；Day 9–15 英語、美術教師整天四節副教')


def main():
    data_checks(); jelly_checks()
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'),
                              args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'])
        ctx = b.new_context(viewport={'width': 1280, 'height': 800})
        errs = []

        def page():
            pg = ctx.new_page()
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
            return pg

        # 簡報：每天每一頁
        pg = page(); total = 0
        for d in range(1, 16):
            pg.goto('%s/class.html?d=%d' % (BASE, d)); pg.wait_for_function('window.__deck')
            n = pg.evaluate('window.__deck.slides.length'); ok(n == 23, 'Day %d 應該有 23 頁（實際 %s）' % (d, n))
            for i in range(n):
                r = pg.evaluate('''(i) => { window.__deck.show(i); const f = document.querySelector('#frame'); const sl = window.__deck.slides[i];
                    const st = sl.t === 'step' ? window.MP.DAYS[%d].periods[sl.i].steps[sl.j] : null; const g = st ? [st.x.g, st.x.g2].filter(Boolean).length : 0;
                    return { len: f.textContent.trim().length, qr: f.querySelectorAll('.qr svg').length, g, over: [...f.querySelectorAll('.panel')].some(p => p.scrollHeight > p.clientHeight + 2 && p.scrollHeight > 672) }; }''' % (d - 1), i)
                total += 1
                ok(r['len'] > 5, 'Day %d 第 %d 頁是空的' % (d, i)); ok(r['qr'] == r['g'], 'Day %d 第 %d 頁 QR Code 數量不對（%s／%s）' % (d, i, r['qr'], r['g']))
                ok(not r['over'], 'Day %d 第 %d 頁內容超出畫面' % (d, i))
        print('簡報 %d 頁' % total)
        pg.close()

        # 遊戲
        def play(q):
            g = page(); g.goto('%s/play.html%s' % (BASE, q)); g.wait_for_timeout(500); return g
        g = play(''); ok(g.locator('.setrow').count() == 6 and g.locator('.sp').count() == 9, '遊戲樂園：6 組單字＋9 個特別遊戲'); g.close()
        g = play('?g=cards&s=s2')
        for _ in range(8): g.click('.flip'); g.wait_for_timeout(60); g.click('#nx'); g.wait_for_timeout(60)
        ok(g.locator('.end').count() == 1, '單字卡可以玩到結束'); g.close()
        g = play('?g=match&s=s1')
        g.evaluate('''async () => { const sleep = (m) => new Promise(r => setTimeout(r, m)); const cs = [...document.querySelectorAll('.mc')]; const key = (c) => c.querySelector('.ft').textContent.trim() || c.querySelector('.ft').innerHTML;
            const E = {}; window.MP.SETS.s1.words.forEach(w => { E[w.e] = w.w; }); const by = {}; cs.forEach(c => { const k = c.dataset.k; (by[k] = by[k] || []).push(c); });
            for (const k in by) { by[k][0].click(); await sleep(80); by[k][1].click(); await sleep(1100); } await sleep(1500); }''')
        ok(g.locator('.end').count() == 1, '翻牌配對可以玩到結束'); g.close()
        for q, name, rounds in [('?g=listen&s=s3', '聽音點圖', 8), ('?g=quiz&s=all', '總複習', 12)]:
            g = play(q)
            for _ in range(rounds):
                g.wait_for_selector('.opt')
                g.evaluate('''() => { const sets = Object.values(window.MP.SETS).flatMap(s => s.words); window.__ans = null; }''')
                # 逐一點到對為止
                for k in range(4):
                    if g.locator('.opt.ok').count(): break
                    o = g.locator('.opt:not(.no):not(.ok)').first; o.click(); g.wait_for_timeout(120)
                g.wait_for_timeout(1050)
            ok(g.locator('.end').count() == 1, '%s可以玩到結束' % name); g.close()
        g = play('?g=build')
        g.evaluate('''async () => { const sleep = (m) => new Promise(r => setTimeout(r, m)); const Q = window.MP.SENT.slice(0, 8);
            for (let i = 0; i < Q.length; i++) { for (const t of Q[i].en.split(' ')) { const b = [...document.querySelectorAll('#tl .tile')].find(x => x.textContent === t); b.click(); await sleep(30); }
              for (let w = 0; w < 100; w++) { await sleep(100); const r = document.querySelector('.round'); if (document.querySelector('.end') || (Q[i + 1] && r && r.textContent === Q[i + 1].zh)) break; } } }''')
        g.wait_for_timeout(8000 if g.locator('.end').count() == 0 else 0)
        ok(g.locator('.end').count() == 1, '句子積木可以玩到結束'); g.close()
        g = play('?g=sdg')
        for _ in range(8):
            g.wait_for_selector('.so'); en = g.locator('.big').inner_text()
            n = g.evaluate('(en) => window.MP.SDGQ.find(q => q.en === en).ok', en); g.click('.so[data-n="%d"]' % n); g.wait_for_timeout(2500)
        ok(g.locator('.end').count() == 1, 'SDG 任務分類可以玩到結束'); g.close()
        g = play('?g=story'); g.click('#go'); g.wait_for_timeout(3200)
        ok(g.locator('#out p').count() == 8, '故事轉盤轉出 8 頁故事'); g.close()
        g = play('?g=book')
        for _ in range(8): g.click('#nx'); g.wait_for_timeout(80)
        ok(g.locator('.end').count() == 1, '魔法書共讀可以翻到結束'); g.close()
        g = play('?g=book'); g.click('.bk-it.hid'); g.wait_for_timeout(300)
        ok(g.locator('.bk-it.hid.found').count() == 1, '魔法書共讀：點小魚會被找到'); g.close()
        g = play('?g=order')
        for n in range(1, 9): g.click('.oc[data-p="%d"]' % n); g.wait_for_timeout(120)
        g.wait_for_timeout(1600); ok(g.locator('.end').count() == 1, '故事排排站可以排到結束'); g.close()
        g = play('?g=pair')
        for _ in range(7):
            g.wait_for_selector('.po'); t = g.locator('.pairq').inner_text().replace('\n', ' ').strip()
            n = g.evaluate("(t) => window.MP.BOOK.pages.find(p => p.lines.map(l => l[1]).join(' ') === t).p", t)
            g.click('.po[data-p="%d"]' % n); g.wait_for_timeout(1150)
        ok(g.locator('.end').count() == 1, '句子配圖可以玩到結束'); g.close()
        g = play('?g=who')
        g.evaluate('''async () => { const sleep = (m) => new Promise(r => setTimeout(r, m));
            for (let k = 0; k < 40 && !document.querySelector('.end'); k++) { const c = document.querySelector('.wcard:not(.down):not(.ok)'); if (!c) { await sleep(300); continue; } c.click(); await sleep(800);
              if (document.querySelector('.wcard.ok')) await sleep(1500); } }''')
        g.wait_for_timeout(600); ok(g.locator('.end').count() == 1, '猜猜我是誰可以猜到結束'); g.close()
        g = play('?g=catch&s=s2')
        g.evaluate('''async () => { const sleep = (m) => new Promise(r => setTimeout(r, m));
            for (let k = 0; k < 60 && !document.querySelector('.end'); k++) { for (const b of [...document.querySelectorAll('.bub:not(.ok)')]) { b.click(); await sleep(120); if (document.querySelector('.bub.ok')) break; } await sleep(1100); } }''')
        g.wait_for_timeout(600); ok(g.locator('.end').count() == 1 and g.evaluate("JSON.parse(localStorage.getItem('mp.dex') || '[]').length") == 8, '單字抓寶可以抓到結束，圖鑑記下 8 個字'); g.close()
        g = play('?g=voice&s=s3'); g.click('#mic'); g.wait_for_timeout(700)
        for _ in range(8):
            if g.locator('.end').count(): break
            g.wait_for_selector('#said', state='visible'); g.click('#said'); g.wait_for_timeout(1300)
        ok(g.locator('.end').count() == 1, '聲音魔法（沒有麥克風時按「我說了」）可以玩到結束'); g.close()

        # 其他頁面
        pg = page(); pg.goto(BASE + '/index.html'); pg.wait_for_timeout(800)
        ok(pg.locator('.dc').count() == 15 and pg.locator('.tc').count() == 4, '首頁：15 天＋4 位老師')
        ok(pg.locator('a[href="download/magic-pages-full.pdf"]').count() >= 2 and __import__('os').path.getsize(__import__('os').path.join(__import__('os').path.dirname(__file__), '..', 'download', 'magic-pages-full.pdf')) > 100000, '首頁：整份資料 PDF 按鈕與檔案')
        ok(pg.evaluate("document.querySelector('.hero') ? document.querySelector('.hero').scrollWidth <= innerWidth : true"), '首頁：按鈕列沒有撐寬畫面')
        txt = pg.inner_text('body')
        pg.goto(BASE + '/plan.html'); pg.wait_for_timeout(500)
        ok(pg.locator('section.day').count() == 15 and pg.locator('.pd').count() == 60, '教案：15 天、60 節')
        plan = pg.inner_text('body'); ok('60' in pg.inner_text('#cnt'), '教案：節數合計 60')
        ok(pg.locator('#bkRows tr').count() == 8 and pg.locator('#matT table').count() == 5, '教案：示範書 8 頁、經費四類＋總表')
        t11 = pg.locator('#s11').inner_text()
        ok('28 人' not in t11 and '28 位' not in t11 and '每天 10 組' not in t11 and '6位弱勢' not in t11 and '6 副兒童耳機麥克風' in t11 and '獎勵文具每天 5 份' in t11 and '16 人' not in t11 and '3 位弱勢學生' in t11 and '圖書室 2 冊，每冊估價 370 元' in t11 and '平裝本 9 冊' in t11, '教案經費：數量都依 20 人計算（耳機 6 副、獎勵每天 5 份、弱勢生 3 位、沒有 28）')
        tot = int(pg.locator('#formT .bsum b').first.inner_text().replace(',','').replace(' 元',''))
        ok(tot % 100 == 0 and '口紅膠由學生自備' not in t11 and '資訊設備' not in t11 and '單元 02、05、06、07' in t11, '教案經費：總經費概算至百位（%d 元）、文具不由學生自備、不寫設備、明細有單元' % tot)
        ok('20 位小作家出版 10–20 本' in pg.locator('body').inner_text() and '28 位' not in pg.locator('body').inner_text(), '教案：沒有 28 位小作家')
        ok(pg.locator('#wrT tr').count() == 5 and pg.locator('#lvT tr').count() == 3 and pg.locator('#aiT tr').count() == 4 and pg.locator('#toolT tr').count() == 5, '教案：帶寫故事五步、三個年段、AI 素養、工具表')
        ok(pg.locator('#selT tr').count() == 5 and pg.locator('#selFig .sel1').count() == 5 and pg.locator('#selH tr').count() == 3, '教案：SEL 五大能力表、圖與三個小習慣')
        ok(plan.count('SEL：') >= 15 and 'Durlak' in plan and 'CASEL' in plan and '教育部（2025b）' in plan, '教案：每天的評量欄有 SEL 標記，參考資料有 SEL 文獻')
        pg.goto(BASE + '/sheets.html'); ok(pg.locator('.pg').count() == 9, '學習單 9 張'); ok(pg.evaluate("[...document.querySelectorAll('.pg')].every(e => e.offsetHeight <= 1125)"), '學習單每張都在一頁 A4 內')
        pg.goto(BASE + '/flyer.html'); pg.wait_for_timeout(800); txt_fly = pg.inner_text('body')
        ok(pg.locator('#books .bk-scene').count() == 3 and pg.locator('#qr svg').count() == 1, '宣傳單有三張示範書畫面與 QR Code')
        ok(pg.evaluate("(() => { const b = document.querySelector('.body'), sl = document.querySelector('.slip').getBoundingClientRect(), i = document.querySelector('.info').getBoundingClientRect(); return b.scrollHeight <= b.clientHeight + 1 && i.bottom <= sl.top; })()"), '宣傳單一張 A4 放得下，回條沒有被蓋住')
        pg.goto(BASE + '/plan.html'); pg.wait_for_timeout(500)
        ok(pg.locator('.pd .op3').count() == 60 and pg.locator('.pd table.team').count() == 60 and pg.locator('#opsT > div').count() == 10, '教案：每一節有目標、準備、下課前要看到三格與分工表，第十節有 10 項掌控做法')
        ok(pg.evaluate("[...document.querySelectorAll('.pd td.clk')].length === 240 && document.querySelector('.pd td.clk').textContent.indexOf('13:10–13:20') === 0"), '教案：每一步都寫出時鐘時間')
        ok('Emmer, E. T.' in pg.inner_text('#s12') and 'Simonsen, B.' in pg.inner_text('#s12'), '教案：參考資料有班級經營文獻')
        pg.goto(BASE + '/index.html'); pg.wait_for_timeout(800); pg.click('#formBtn'); fr = pg.frame_locator('#ffr')
        fr.locator('table.ff').wait_for(); ok(fr.locator('.ff tbody tr').count() == 12, '首頁：經費表單複製開得起來，附件2 有 11 項')
        fr.locator('#tabs button').nth(2).click(); ok(fr.locator('#tot').inner_text() == '103,000' and fr.locator('.ff tbody tr').last.locator('.sum').inner_text() == '103,000', '經費表單複製：合計 103,000 元，和明細加總一致')
        fr.locator('.ff .cp.chg').first.click(); fr.locator('.cp.ok').wait_for(); ok(fr.locator('.cp.ok').count() == 1, '經費表單複製：點一下會標成已複製')
        pg.goto(BASE + '/plan.html'); pg.wait_for_timeout(500)
        ok('預計招收 20 人' in txt_fly, '宣傳單：預計招收 20 人')
        for vw, vh in ((1366, 650), (1280, 551), (1920, 1080)):
            cp = b.new_page(viewport={'width': vw, 'height': vh}); cp.goto(BASE + '/cards.html?d=5'); cp.wait_for_timeout(1500)
            ok(cp.evaluate("(() => { const r = document.getElementById('c5').getBoundingClientRect(), bar = document.getElementById('bar').getBoundingClientRect(); return r.top >= bar.bottom && r.bottom <= innerHeight && r.right <= innerWidth && document.documentElement.scrollHeight <= innerHeight; })()"), '操作卡 %dx%d：一個畫面看完' % (vw, vh))
            if vw == 1366:
                over = cp.evaluate("[...document.querySelectorAll('.card')].map(c => { c.style.display = 'flex'; const o = c.scrollHeight - c.clientHeight, f = parseFloat(c.querySelector('table.op').style.fontSize || 14); c.style.display = ''; return [o, f]; })")
                ok(len(over) == 15 and all(o <= 0 for o, f in over), '操作卡：15 天每一張都在一頁 A4 內：%s' % over)
                ok(all(f >= 13 for o, f in over), '操作卡：表格字不小於 13px：%s' % [f for o, f in over])
                ok(cp.locator('#c5 table.op tbody tr').count() == 4 and cp.locator('#c5 td.st').count() == 16, '操作卡：四節課、每節四步')
                ok('一班 20 人' in cp.inner_text('#c5 .who') and cp.locator('#c5 td .t', has_text='副教').first.inner_text().count('、') == 1, '操作卡：一班 20 人、每節兩位副教')
                cp.emulate_media(media='print'); cp.evaluate("document.body.classList.add('all')")
                n = len(__import__('pypdf').PdfReader(__import__('io').BytesIO(cp.pdf(prefer_css_page_size=True, print_background=True))).pages)
                ok(n == 15, '操作卡：列印 15 天剛好 15 頁：%d' % n)
            cp.close()
        ok(pg.locator('#coreT tr').count() == 4 and pg.locator('#themeT tr').count() == 6 and pg.locator('#aarT tr').count() == 3, '教案有四個面向、六個主題、預想行動反思')
        ok('SDG' not in pg.locator('#s2').inner_text(), '設計理念不再以 SDGs 為主軸')
        pg.goto(BASE + '/credits.html'); ok(pg.locator('#t tbody tr').count() == 40 and pg.locator('#ph tbody tr').count() == 96, '授權頁列出 40 個真人錄音與 96 張照片')
        pg.goto(BASE + '/jelly-sheets.html'); pg.wait_for_timeout(600)
        ok(pg.locator('.pg').count() == 15 and pg.evaluate("[...document.querySelectorAll('.pg')].every(e => e.scrollHeight <= e.clientHeight + 1 && [...e.querySelectorAll('.f')].every(f => f.querySelector('svg[viewBox=\"8 6 86 96\"]') || f.scrollHeight <= f.clientHeight + 2))"), '海底任務單 15 張，每張都在一頁 A4 內')
        ok(pg.evaluate("window.__maze.ok && window.__cw === 8 && window.__ws === 10 && document.querySelectorAll('#key .kg > div').length === 15"), '海底任務單：迷宮走得通、填字 8 個、單字搜尋 10 個、15 題解答')
        pg.goto(BASE + '/class.html?d=1#3'); pg.wait_for_function('window.__deck'); pg.wait_for_timeout(500)
        w0 = pg.locator('.pv-word b').inner_text(); a = pg.locator('.pv-pic img').get_attribute('src'); pg.click('[data-pv=alt]'); b1 = pg.locator('.pv-pic img').get_attribute('src'); pg.keyboard.press('ArrowRight')
        ok(a != b1 and pg.locator('.pv-word b').inner_text() != w0, 'PPT：可以換一張真實照片、按 → 換下一個字')
        for _ in range(7): pg.keyboard.press('ArrowRight')
        ok(pg.evaluate('window.__deck.cur') == 4, 'PPT：最後一張再按 → 到下一個活動')
        pg.close()
        ok(errs == [], '頁面錯誤：%s' % errs[:5])
        b.close()
    print('通過 %d 項；失敗 %d 項' % (passed, len(fails)))
    print('全部通過' if not fails else '有失敗')
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
