"""Browser test of the story theater (all four steps, sped up 10x, fake microphone).
Run: cd english-reading && python3 -m http.server 8766 &   then   python3 tests/theater.py ipad   (or: phone, tall; optional second argument: watch,quest,shadow,dub)
Needs Playwright for Python. Every run must end with "errors": [].
"""
import os; os.makedirs("/tmp/theater-shots", exist_ok=True)
import asyncio, sys, json
from playwright.async_api import async_playwright
BASE = "http://127.0.0.1:8766/theater.html"; OUT = "/tmp/theater-shots/"
async def run(name, vp, steps):
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"])
        ctx = await b.new_context(viewport=vp, permissions=["microphone"]); pg = await ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e))); pg.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)
        pg.on("requestfailed", lambda r: errs.append("failed: " + r.url))
        res = {}
        await pg.goto(BASE + "?fast=10"); await pg.wait_for_selector("#goBtn")
        await pg.screenshot(path=OUT + f"{name}_0_start.jpg", type="jpeg", quality=70)
        res["overflow_x"] = await pg.evaluate("document.documentElement.scrollWidth - innerWidth")
        if "watch" in steps:
            await pg.click("#goBtn", force=True); await pg.wait_for_timeout(2500)
            await pg.screenshot(path=OUT + f"{name}_1_watch.jpg", type="jpeg", quality=70)
            res["watch_words_lit"] = await pg.evaluate("document.querySelectorAll('#en .t-said, #en .t-now').length")
            await pg.click("#tgMk"); await pg.click("#segVer [data-v=normal]"); await pg.wait_for_timeout(1500)
            await pg.screenshot(path=OUT + f"{name}_1b_marks.jpg", type="jpeg", quality=70)
            await pg.wait_for_selector("#toQ", timeout=40000)
            res["watch_counts"] = await pg.evaluate("JSON.stringify(__T.R.watch)")
            await pg.screenshot(path=OUT + f"{name}_1c_done.jpg", type="jpeg", quality=70)
        if "quest" in steps:
            await pg.evaluate("__T.go('quest')"); await pg.click("#goBtn", force=True); kinds = []
            for q in range(11):
                await pg.wait_for_selector("#qz .t-panel .t-q", timeout=30000)
                kinds.append(await pg.inner_text("#qz .t-q"))
                if q < 3: await pg.screenshot(path=OUT + f"{name}_2_quest{q}.jpg", type="jpeg", quality=70)
                if q == 1:                                   # one wrong answer first
                    wrong = await pg.evaluate("(() => { const a = document.querySelector(__T.ans); const o = [...a.parentElement.children].find(x => x !== a); o.click(); return o.className; })()")
                    await pg.wait_for_timeout(300); res["wrong_marked"] = await pg.evaluate("!!document.querySelector('#qz .t-no')")
                await pg.evaluate("document.querySelector(__T.ans).click()")
                await pg.wait_for_function("document.querySelector('#qz .t-ok')", timeout=5000)
                await pg.wait_for_function("!document.querySelector('#qz .t-ok')", timeout=30000)
            await pg.wait_for_selector("#toS", timeout=30000)
            res["quest"] = await pg.evaluate("JSON.stringify([__T.R.quest, __T.R.best])"); res["kinds"] = sorted(set(kinds))
            await pg.screenshot(path=OUT + f"{name}_2_done.jpg", type="jpeg", quality=70)
        if "shadow" in steps:
            await pg.evaluate("__T.go('shadow')"); await pg.click("#pp"); await pg.wait_for_timeout(700)
            await pg.screenshot(path=OUT + f"{name}_3_shadow.jpg", type="jpeg", quality=70)
            await pg.wait_for_function("__T.R.shadow[1] >= 1", timeout=40000)
            await pg.click("#segLv [data-v=whole]"); await pg.wait_for_function("__T.R.shadow[3] >= 1", timeout=40000); await pg.click("#pp")
            res["shadow"] = await pg.evaluate("JSON.stringify(__T.R.shadow)")
        if "dub" in steps:
            await pg.evaluate("__T.go('dub')"); await pg.screenshot(path=OUT + f"{name}_4_menu.jpg", type="jpeg", quality=70)
            await pg.click(".t-pcard[data-p='1']"); await pg.click("#hear")
            await pg.wait_for_function("document.querySelector('#turn').textContent.includes('換你了')", timeout=30000)
            await pg.click("#recb"); await pg.wait_for_timeout(1200); await pg.screenshot(path=OUT + f"{name}_4_rec.jpg", type="jpeg", quality=70)
            await pg.wait_for_function("document.querySelector('#turn').textContent.includes('配音完成')", timeout=30000)
            await pg.wait_for_function("!document.querySelector('#play').disabled", timeout=5000)
            await pg.click("#play"); await pg.wait_for_function("document.querySelector('#turn').textContent.includes('好聽')", timeout=40000)
            res["dub"] = await pg.evaluate("JSON.stringify(__T.R.dub)")
            await pg.screenshot(path=OUT + f"{name}_4_done.jpg", type="jpeg", quality=70)
        res["tabs"] = await pg.inner_text("#tabs"); res["errors"] = errs
        print(name, json.dumps(res, ensure_ascii=False)); await b.close()
steps = sys.argv[2].split(",") if len(sys.argv) > 2 else ["watch", "quest", "shadow", "dub"]
vp = dict(ipad=dict(width=1024, height=768), phone=dict(width=390, height=844), tall=dict(width=820, height=1180))[sys.argv[1]]
asyncio.run(run(sys.argv[1], vp, steps))
