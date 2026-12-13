/* One screen.
   On a landscape screen the home page and every game are laid out inside the window: nothing is cut off at the bottom,
   so nobody has to scroll or zoom while teaching.  The view is given a box of --fw × --fh (layout px) to arrange itself in
   (fit.css); if it still does not fit, the whole view is scaled down just enough, the way browser zoom would do it.
   Pages that are documents (result card, teacher tools, evidence, word list, guide) keep scrolling; the teacher tools
   use tabs instead (app.html).  Portrait phones keep the normal scrolling page. */
(function () {
  'use strict';
  var DOCS = { card: 1, teacher: 1, evidence: 1, words: 1, guide: 1 };
  var MIN = 0.5, MAXW = 1500;
  var app = document.getElementById('app'), body = document.body, root = document.documentElement;
  if (!app) return;
  var raf = 0, idle = 0, last = { s: 1 };

  /* inside the lesson slides (diwali-party/class.html, talk.html) the slides have their own bar: ours would only take room.
     Any other frame (a preview, somebody else's page) keeps the menu; a parent on another site cannot be read and is left alone. */
  try { if (window.self !== window.top && /\/diwali-party\//.test(window.parent.location.pathname)) body.classList.add('embedded'); } catch (e) {}

  function viewName() { return body.dataset.view || (location.hash || '#home').slice(1) || 'home'; }
  function wanted() {
    if (DOCS[viewName()]) return false;
    var w = window.innerWidth, h = window.innerHeight;
    return w >= 700 && w >= h * 1.08 && h >= 360;
  }
  function clear(v) {
    v.style.removeProperty('--fw'); v.style.removeProperty('--fh');
    v.style.width = ''; v.style.transform = ''; v.style.marginLeft = '';
    app.style.height = ''; delete app.dataset.scale;
    body.classList.remove('fit', 'fit-over');
  }
  function fit() {
    raf = 0;
    var v = app.querySelector('.view'); if (!v) return;
    if (!wanted()) { if (body.classList.contains('fit')) clear(v); last.s = 1; return; }
    body.classList.add('fit'); body.classList.remove('fit-over');
    var padB = parseFloat(getComputedStyle(root).paddingBottom) || 0;
    var H = Math.max(220, window.innerHeight - app.getBoundingClientRect().top - padB);
    var mw = app.clientWidth, W = Math.min(mw, MAXW);
    app.style.height = H + 'px';
    function at(s) {
      v.style.setProperty('--fw', (W / s) + 'px'); v.style.setProperty('--fh', (H / s) + 'px'); v.style.width = (W / s) + 'px';
      return v.offsetHeight <= H / s + 1.5 && v.scrollWidth <= v.clientWidth + 1.5;
    }
    var s = 1;
    if (!at(1)) {
      if (!at(MIN)) { s = MIN; body.classList.add('fit-over'); }        /* far too much for one screen: let it scroll rather than hide it */
      else { var lo = MIN, hi = 1; for (var i = 0; i < 7; i++) { var m = (lo + hi) / 2; if (at(m)) lo = m; else hi = m; } s = lo; at(s); }
    }
    v.style.transform = s < 1 ? 'scale(' + s + ')' : '';
    v.style.marginLeft = Math.max(0, (mw - W) / 2) + 'px';
    last.s = s; app.dataset.scale = s.toFixed(3);
  }
  function now() { if (raf) cancelAnimationFrame(raf); raf = 0; fit(); }
  function soon() { if (!raf) raf = requestAnimationFrame(fit); }
  /* a view that was scaled down may have room again once its content shrinks: look again when things settle */
  function later() { clearTimeout(idle); idle = setTimeout(soon, 260); }

  var mo = new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i++) if (list[i].target === app) { now(); return; }   /* a new screen was drawn */
    var v = app.querySelector('.view'); if (!v || !body.classList.contains('fit')) return;
    if (v.offsetHeight > parseFloat(v.style.getPropertyValue('--fh') || 0) + 1.5) soon(); else if (last.s < 1) later();
  });
  mo.observe(app, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'open'] });
  addEventListener('resize', soon);
  addEventListener('orientationchange', function () { setTimeout(soon, 200); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', soon);
  addEventListener('load', soon);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(soon, function () {});

  window.LBLFit = { now: now, soon: soon, scale: function () { return last.s; } };
})();
