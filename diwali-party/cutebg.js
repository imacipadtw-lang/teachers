/* 可愛的立體背景：小星球和小精靈（和暑期營隊 Magic Pages 同一個風格）。115.12.27
   <script src="cutebg.js" data-pose="low"></script>   放在 </body> 前面。
   畫在整個頁面的最底下（不擋字、不擋按鈕、不改版面）；列印不印；放在別的頁面的 iframe 裡不畫；
   沒有 WebGL 或載入失敗就什麼都不畫。系統設定「減少動態效果」時只畫一張不動的。
   data-pose     low（預設：右下角）／side／plain／center／cover（見 cutestage.js 的 POSES）
   data-opacity  0-1（預設 1）
   只給老師看的頁面用；學生的畫面、投影的上課簡報與說課簡報不放（效能與版面，見 CLAUDE.md）。 */
(function () {
  var me = document.currentScript; if (!me || window.__cutebg) return;
  var inFrame = false; try { inFrame = window.self !== window.top; } catch (e) { inFrame = true; }
  if (inFrame) return;
  try { var t = document.createElement('canvas'); if (!(window.WebGLRenderingContext && (t.getContext('webgl2') || t.getContext('webgl')))) return; } catch (e) { return; }
  window.__cutebg = { ready: false };
  var c = document.createElement('canvas'); c.id = 'cutebg'; c.setAttribute('aria-hidden', 'true');
  c.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:-1;pointer-events:none;display:block;opacity:0;transition:opacity .8s';
  var st = document.createElement('style'); st.textContent = '@media print{#cutebg{display:none!important}}'; document.head.appendChild(st);
  document.body.insertBefore(c, document.body.firstChild);
  var op = parseFloat(me.getAttribute('data-opacity')); if (!(op >= 0 && op <= 1)) op = 1;
  var still = false; try { still = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  import(new URL('cutestage.js?v=1227', me.src).href).then(function (m) {
    var stage = m.createStage(c, { pose: me.getAttribute('data-pose') || 'low', maxDpr: 1.5 });
    window.__cutebg.stage = stage; window.__cutebg.ready = true; c.style.opacity = op;
    if (still) setTimeout(function () { stage.pause(); }, 900);
  }).catch(function () { if (c.parentNode) c.parentNode.removeChild(c); window.__cutebg.failed = true; });
})();
