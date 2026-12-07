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
    ok(r['count'] == {'EN': 21, 'ART': 21, 'PUB': 12, 'CODE': 6}, '配課節數 21／21／12／6：%s' % r['count'])


def main():
    data_checks()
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
                    return { len: f.textContent.trim().length, qr: f.querySelectorAll('.qr svg').length, g, over: [...f.querySelectorAll('.panel')].some(p => p.scrollHeight > 690) }; }''' % (d - 1), i)
                total += 1
                ok(r['len'] > 5, 'Day %d 第 %d 頁是空的' % (d, i)); ok(r['qr'] == r['g'], 'Day %d 第 %d 頁 QR Code 數量不對（%s／%s）' % (d, i, r['qr'], r['g']))
                ok(not r['over'], 'Day %d 第 %d 頁內容超出畫面' % (d, i))
        print('簡報 %d 頁' % total)
        pg.close()

        # 遊戲
        def play(q):
            g = page(); g.goto('%s/play.html%s' % (BASE, q)); g.wait_for_timeout(500); return g
        g = play(''); ok(g.locator('.setrow').count() == 6 and g.locator('.sp').count() == 4, '遊戲樂園：6 組單字＋4 個特別遊戲'); g.close()
        g = play('?g=cards&s=s2')
        for _ in range(8): g.click('.flip'); g.wait_for_timeout(60); g.click('#nx'); g.wait_for_timeout(60)
        ok(g.locator('.end').count() == 1, '單字卡可以玩到結束'); g.close()
        g = play('?g=match&s=s1')
        g.evaluate('''async () => { const sleep = (m) => new Promise(r => setTimeout(r, m)); const cs = [...document.querySelectorAll('.mc')]; const key = (c) => c.querySelector('.ft').textContent.trim() || c.querySelector('.ft').innerHTML;
            const E = {}; window.MP.SETS.s1.words.forEach(w => { E[w.e] = w.w; }); const by = {}; cs.forEach(c => { const t = c.querySelector('.ft').textContent.trim(); const k = E[t] || t; (by[k] = by[k] || []).push(c); });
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
        g.evaluate('''async () => { const sleep = (m) => new Promise(r => setTimeout(r, m)); for (const q of window.MP.SENT.slice(0, 8)) { for (const t of q.en.split(' ')) { const b = [...document.querySelectorAll('#tl .tile')].find(x => x.textContent === t); b.click(); await sleep(30); } await sleep(1600); } }''')
        g.wait_for_timeout(8000 if g.locator('.end').count() == 0 else 0)
        ok(g.locator('.end').count() == 1, '句子積木可以玩到結束'); g.close()
        g = play('?g=sdg')
        for _ in range(8):
            g.wait_for_selector('.so'); en = g.locator('.big').inner_text()
            n = g.evaluate('(en) => window.MP.SDGQ.find(q => q.en === en).ok', en); g.click('.so[data-n="%d"]' % n); g.wait_for_timeout(2500)
        ok(g.locator('.end').count() == 1, 'SDG 任務分類可以玩到結束'); g.close()
        g = play('?g=story'); g.click('#go'); g.wait_for_timeout(3200)
        ok(g.locator('#out p').count() == 5, '故事轉盤轉出五句故事'); g.close()
        g = play('?g=voice&s=s3'); g.click('#mic'); g.wait_for_timeout(700)
        for _ in range(8):
            if g.locator('.end').count(): break
            g.wait_for_selector('#said', state='visible'); g.click('#said'); g.wait_for_timeout(1300)
        ok(g.locator('.end').count() == 1, '聲音魔法（沒有麥克風時按「我說了」）可以玩到結束'); g.close()

        # 其他頁面
        pg = page(); pg.goto(BASE + '/index.html'); pg.wait_for_timeout(800)
        ok(pg.locator('.dc').count() == 15 and pg.locator('.tc').count() == 4, '首頁：15 天＋4 位老師')
        txt = pg.inner_text('body')
        pg.goto(BASE + '/plan.html'); pg.wait_for_timeout(500)
        ok(pg.locator('section.day').count() == 15 and pg.locator('.pd').count() == 60, '教案：15 天、60 節')
        plan = pg.inner_text('body'); ok('60' in pg.inner_text('#cnt'), '教案：節數合計 60')
        pg.goto(BASE + '/sheets.html'); ok(pg.locator('.pg').count() == 7, '學習單 7 張')
        pg.goto(BASE + '/credits.html'); ok(pg.locator('#t tbody tr').count() == 48, '授權頁列出 48 個單字的錄音')
        pg.close()
        ok(errs == [], '頁面錯誤：%s' % errs[:5])
        b.close()
    print('通過 %d 項；失敗 %d 項' % (passed, len(fails)))
    print('全部通過' if not fails else '有失敗')
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
