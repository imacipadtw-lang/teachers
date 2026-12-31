"""PW=密碼 python3 tests/voice.py [截圖資料夾]：聲音遊戲。用 numpy 做出來的假聲音當麥克風，看每一關「做對會過、做錯不會過」"""
import os, sys, wave, tempfile, numpy as np
from playwright.sync_api import sync_playwright
PW = os.environ['PW']; U = 'http://localhost:8790/english-contest/'; OUT = sys.argv[1] if len(sys.argv) > 1 else None; R = 48000; bad = n = 0
def tone(secs, db, f0, f1=None):       # 像人聲：基頻加泛音，頭尾淡入淡出
    t = np.arange(int(secs * R)) / R; f = np.linspace(f0, f1 or f0, len(t)); ph = 2 * np.pi * np.cumsum(f) / R
    x = sum(np.sin(k * ph) / k for k in range(1, 7)); x /= np.sqrt((x ** 2).mean()); e = np.minimum(1, np.minimum(t, t[::-1]) / .03); return x * e * 10 ** (db / 20)
def noise(secs, db): return np.random.default_rng(1).normal(size=int(secs * R)) * 10 ** (db / 20)
def mk(parts):
    x = np.concatenate(parts); x = np.clip(x + noise(len(x) / R, -66)[:len(x)], -1, 1); f = tempfile.mktemp('.wav'); w = wave.open(f, 'wb'); w.setparams((1, 2, R, 0, 'NONE', '')); w.writeframes((x * 32000).astype('<i2').tobytes()); w.close(); return f
S = lambda s: np.zeros(int(s * R)); LEAD = [S(2.2)]
C = [
 (0, '越來越大', True, LEAD + [tone(.3, -38, 220), S(.6), tone(.3, -28, 220), S(.6), tone(.35, -16, 220), S(9)]),
 (0, '一樣大', False, LEAD + [tone(.3, -24, 220), S(.6)] * 3 + [S(9)]),
 (1, '大口再小口', True, LEAD + [tone(1.6, -13, 240), S(2.6), tone(.4, -46, 200), S(9)]),
 (1, '兩次都大', False, LEAD + [tone(1.6, -13, 240), S(2.6), tone(.6, -13, 240), S(9)]),
 (2, '往上再往下', True, LEAD + [tone(.4, -20, 220), S(.2), tone(.4, -20, 270), S(.2), tone(.5, -20, 330), S(.4), tone(.4, -20, 300), S(.2), tone(.4, -20, 250), S(.2), tone(.5, -20, 200), S(9)]),
 (2, '都一樣高', False, LEAD + [tone(.4, -20, 220), S(.2)] * 6 + [S(9)]),
 (3, '停一秒', True, LEAD + [tone(1.4, -20, 220), S(1.1), tone(.4, -20, 220), S(9)]),
 (3, '沒有停', False, LEAD + [tone(1.4, -20, 220), S(.55), tone(.4, -20, 220), S(9)]),
]
with sync_playwright() as p:
    for g, name, want, parts in C:
        f = mk(parts); b = p.chromium.launch(args=['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', f'--use-file-for-fake-audio-capture={f}%noloop']); cx = b.new_context(viewport={'width': 1024, 'height': 690}, permissions=['microphone']); pg = cx.new_page(); er = []; pg.on('pageerror', lambda e: er.append(str(e)))
        pg.goto(U + '#k=' + PW); pg.wait_for_selector('.home', timeout=20000); pg.evaluate("location.hash='#voice'"); pg.wait_for_selector('.vt'); pg.locator('.vt .b').nth(g).click(); pg.click('#vs'); got = False; log = []
        for i in range(40 if want else 30):
            pg.wait_for_timeout(250); m = pg.inner_text('#vm'); log.append(m) if not log or log[-1] != m else None
            if pg.evaluate("!!Voice.state().s.done"): got = True; break
        if OUT and want: pg.wait_for_timeout(500); pg.screenshot(path=f'{OUT}/voice-{g}.png')
        n += 1; ok = got == want and not er; bad += not ok; print('✓' if ok else '✗', name, '過關' if got else '沒有過關', log[1:], er or ''); b.close(); os.unlink(f)
print(f'{n - bad}/{n} 通過'); sys.exit(bool(bad))
