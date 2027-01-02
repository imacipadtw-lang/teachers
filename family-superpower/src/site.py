"""Standalone web version of the deck for GitHub Pages (same slides, local images, tiny player)."""
import os, re, shutil, json
from cams import ASSETS, CLIPS
from build import SLIDES, TITLE
from deck_css import CSS

OUT = "/home/claude/site/family-superpower"

FONT = "https://fonts.googleapis.com/css2?family=Fredoka:wght@500..700&family=Noto+Sans+TC:wght@400;700;900&display=swap"

PLAYER_CSS = r"""
html, body { margin: 0; height: 100%; background: #FDF6EC; overflow: hidden; }
#deck { position: absolute; left: 50%; top: 50%; width: 1920px; height: 1080px; transform-origin: 0 0; }
#deck > section { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; box-sizing: border-box; overflow: hidden; display: none; }
#deck > section.active { display: block; }
#deck h1, #deck h2, #deck h3, #deck p { margin: 0; }
#deck aside { display: none; }
.cropbox { overflow: hidden; }
.cropbox > img { position: absolute; max-width: none; }
#hud { position: fixed; right: 14px; bottom: 10px; font: 600 14px/1 'Noto Sans TC', sans-serif; color: #23264A; background: rgba(255,255,255,.85); border-radius: 999px; padding: 8px 14px; box-shadow: 0 2px 8px rgba(0,0,0,.12); user-select: none; }
#hud button { font: inherit; border: 0; background: #FFD447; color: #23264A; border-radius: 999px; padding: 4px 10px; margin-left: 6px; cursor: pointer; }
#notes { display: none; position: fixed; left: 14px; right: 14px; bottom: 54px; max-height: 30vh; overflow: auto; font: 18px/1.6 'Noto Sans TC', sans-serif; color: #fff; background: rgba(35,38,74,.92); border-radius: 14px; padding: 14px 18px; }
body.shownotes #notes { display: block; }
"""

PLAYER_JS = r"""
(function () {
  var deck = document.getElementById('deck');
  var slides = Array.prototype.slice.call(deck.querySelectorAll(':scope > section'));
  var hudN = document.getElementById('hudn');
  var notes = document.getElementById('notes');

  // data-crop="ZOOM X% Y%" -> zoomed window (same rule Slides uses: object-position on a zoomed cover image)
  Array.prototype.forEach.call(deck.querySelectorAll('img[data-crop]'), function (img) {
    var m = img.getAttribute('data-crop').match(/([\d.]+)\s+([\d.]+)%\s+([\d.]+)%/);
    if (!m) return;
    var z = +m[1], px = +m[2], py = +m[3];
    var box = document.createElement('div');
    box.className = img.className + ' cropbox';
    box.setAttribute('style', img.getAttribute('style') || '');
    ['data-fragment-index'].forEach(function (a) { if (img.hasAttribute(a)) box.setAttribute(a, img.getAttribute(a)); });
    box.setAttribute('role', 'img'); box.setAttribute('aria-label', img.alt || '');
    var inner = img.cloneNode();
    inner.removeAttribute('class'); inner.removeAttribute('data-crop'); inner.removeAttribute('data-fragment-index');
    inner.setAttribute('style', 'width:' + (z * 100) + '%; height:' + (z * 100) + '%; left:' + ((100 - z * 100) * px / 100) + '%; top:' + ((100 - z * 100) * py / 100) + '%;');
    inner.alt = '';
    box.appendChild(inner);
    img.parentNode.replaceChild(box, img);
  });

  function frags(s) {
    var all = Array.prototype.slice.call(s.querySelectorAll('.fragment'));
    var withIdx = all.filter(function (e) { return e.hasAttribute('data-fragment-index'); });
    var noIdx = all.filter(function (e) { return !e.hasAttribute('data-fragment-index'); });
    var groups = {}, keys = [];
    withIdx.forEach(function (e) { var k = +e.getAttribute('data-fragment-index'); if (!groups[k]) { groups[k] = []; keys.push(k); } groups[k].push(e); });
    keys.sort(function (a, b) { return a - b; });
    var steps = keys.map(function (k) { return groups[k]; });
    noIdx.forEach(function (e) { steps.push([e]); });
    return steps;
  }

  var cur = 0, step = 0, steps = [];
  function fit() {
    var s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    deck.style.transform = 'scale(' + s + ') translate(-50%, -50%)';
  }
  function paint() {
    steps.forEach(function (g, i) {
      g.forEach(function (e) {
        e.classList.toggle('visible', i < step);
        e.classList.toggle('current-fragment', i === step - 1);
      });
    });
    hudN.textContent = (cur + 1) + ' / ' + slides.length;
    var a = slides[cur].querySelector('aside');
    notes.textContent = a ? a.textContent : '';
  }
  function show(i, atEnd) {
    cur = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach(function (s, k) { s.classList.toggle('active', k === cur); });
    steps = frags(slides[cur]);
    step = atEnd ? steps.length : 0;
    paint();
    if (history.replaceState) history.replaceState(null, '', '#' + (cur + 1));
  }
  function next() { if (step < steps.length) { step++; paint(); } else if (cur < slides.length - 1) show(cur + 1); }
  function prev() { if (step > 0) { step--; paint(); } else if (cur > 0) show(cur - 1, true); }

  document.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'ArrowRight' || k === ' ' || k === 'PageDown' || k === 'Enter') { e.preventDefault(); next(); }
    else if (k === 'ArrowLeft' || k === 'PageUp' || k === 'Backspace') { e.preventDefault(); prev(); }
    else if (k === 'Home') show(0);
    else if (k === 'End') show(slides.length - 1);
    else if (k === 'f' || k === 'F') { if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); else document.exitFullscreen(); }
    else if (k === 'n' || k === 'N') document.body.classList.toggle('shownotes');
  });
  document.addEventListener('click', function (e) {
    if (e.target.closest('#hud') || e.target.closest('#notes')) return;
    if (e.clientX < window.innerWidth * 0.25) prev(); else next();
  });
  var tx = null;
  document.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (tx === null) return; var dx = e.changedTouches[0].clientX - tx; tx = null;
    if (Math.abs(dx) > 50) { dx < 0 ? next() : prev(); }
  });
  document.getElementById('bprev').onclick = function (e) { e.stopPropagation(); prev(); };
  document.getElementById('bnext').onclick = function (e) { e.stopPropagation(); next(); };
  document.getElementById('bfs').onclick = function (e) { e.stopPropagation(); if (!document.fullscreenElement) document.documentElement.requestFullscreen(); else document.exitFullscreen(); };
  window.addEventListener('resize', fit);
  fit();
  var h = parseInt((location.hash || '').slice(1), 10);
  show(h > 0 ? h - 1 : 0);
  window.__deck = { show: show, next: next, prev: prev, count: slides.length, state: function () { return { cur: cur, step: step, steps: steps.length }; } };
})();
"""


def build_site():
    if os.path.exists(OUT):
        shutil.rmtree(OUT)
    os.makedirs(OUT + "/img")
    body = ""
    for sid, html in SLIDES:
        for name, (fn, bid) in ASSETS.items():
            html = html.replace(f"/_blob/{bid}", f"img/{name}.png")
        body += html
    for name, (fn, bid) in ASSETS.items():
        shutil.copy(CLIPS + fn, f"{OUT}/img/{name}.png")
    page = f"""<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow, noai, noimageai">
<title>{TITLE}｜社會課 P.52–55 互動簡報</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="{FONT}">
<style>
{CSS}
{PLAYER_CSS}
</style>
</head>
<body>
<!-- 著作權所有 © 2026 imacipadtw-lang。課本圖片僅供本班課堂教學使用。 -->
<div id="deck">
{body}
</div>
<div id="notes" aria-live="polite"></div>
<div id="hud"><span id="hudn"></span><button id="bprev" aria-label="上一步">◀</button><button id="bnext" aria-label="下一步">▶</button><button id="bfs" aria-label="全螢幕">全螢幕</button></div>
<script>
{PLAYER_JS}
</script>
<script src=../ihc-mark.js defer></script>
</body>
</html>
"""
    open(OUT + "/index.html", "w").write(page)
    open(OUT + "/README.md", "w").write(
        "# 家庭對我們有什麼重要性？（社會課 P.52–55 互動簡報）\n\n"
        "網址：https://imacipadtw-lang.github.io/teachers/family-superpower/\n\n"
        "- 課本 P.52–55 每頁拆成 3–4 張剪報，一張一頁放大顯示；P.54–55 是紙偶立體（紙藝）風格。\n"
        "- 按 → 、空白鍵或點畫面右側＝下一步；← 或點畫面左側＝上一步；F 全螢幕；N 顯示講者提示。\n"
        "- 有「放大看」的頁面：每按一下，圖片會像鏡頭一樣放大到正在講的地方，同時出現答案。\n"
        "- 網址後面加 `#10` 可直接跳到第 10 頁。\n"
        "- 同一份簡報也在 Claude Slides（可編輯、可下載 PowerPoint／PDF）。\n\n"
        "課本圖片著作權屬出版社，僅供本班課堂教學使用。\n")
    print("site:", OUT)


if __name__ == "__main__":
    build_site()
