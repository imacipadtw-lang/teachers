/* 著作權所有 © 2026 imacipadtw-lang，保留一切權利。
   把學生上課要用的東西存在這台裝置（115.12.27 管理者：「讓學生按下去就能存在 iPad，離線的時候還能使用，
   而且馬上呈現在 iPad 的桌面上」）。學生入口 kids.html 用；觀課入口頁 index.html 有自己的一份同樣的做法。

   四樣東西，一樣一樣存、一樣一樣回報：
     a 網頁、聲音和影片   這個資料夾的 sw.js（make_offline.py 產生）
     b 繪本和遊戲         ../lunch-box-lab/sw.js（Lunch Box Lab 和立體繪本）
     f 字型               兩支 sw.js 共用的 lesson-fonts-v1
     c AI 發音回饋        錄音站的發音引擎（約 50 MB），存進 pron.js 自己用的 pron-v1（網址要和 pron.js 一樣）

   DPOffline.run(fill, row)：fill＝true 把缺的抓下來；row(id, state, text) 回報每一樣（state：busy／ok／no）。
   回傳 Promise<四樣都存好了沒有>。同一時間只跑一次（再呼叫會拿到同一個結果）。
   不放桌面：網頁不能自己把圖示放到 iPad 的主畫面，那一步要人按「分享 → 加入主畫面」。 */
(function () {
  'use strict';
  var h = location.hostname, ua = navigator.userAgent || '';
  var can = ('serviceWorker' in navigator) && ('caches' in window) && /^https?:$/.test(location.protocol) && (/\.github\.io$/.test(h) || h === 'localhost' || h === '127.0.0.1');
  var ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function standalone() { try { return navigator.standalone === true || matchMedia('(display-mode: standalone)').matches; } catch (e) { return false; } }
  var NAME = { a: '網頁、聲音和影片', b: '繪本和遊戲', f: '字型', c: 'AI 發音回饋' };

  /* 先等最新版的 sw.js 裝好、接手，再問它（新版裝到一半時不要問到舊版） */
  function swReady(url) {
    return navigator.serviceWorker.register(url).then(function (reg) {
      return (reg.update ? reg.update().catch(function () { }) : Promise.resolve()).then(function () {
        var w = reg.installing || reg.waiting; if (!w) return reg;
        return new Promise(function (res) { var done = function () { res(reg); }; w.addEventListener('statechange', function () { if (w.state === 'activated' || w.state === 'redundant') done(); }); setTimeout(done, 300000); });
      });
    }).then(function (reg) { if (!reg.active) throw new Error('not installed'); return reg; });
  }
  function ask(url, type, fill) {
    return swReady(url).then(function (reg) {
      return new Promise(function (res, rej) {
        var ch = new MessageChannel(), t = setTimeout(function () { rej(new Error('timeout')); }, fill ? 300000 : 20000);
        ch.port1.onmessage = function (e) { clearTimeout(t); res(e.data || {}); };
        reg.active.postMessage({ type: type, fill: !!fill }, [ch.port2]);
      });
    });
  }
  function part(id, url, type, fill, row) {
    row(id, 'busy', NAME[id] + (fill ? '：存檔中…' : '：檢查中…'));
    return ask(url, type, fill).then(function (d) {
      var ok = d.total > 0 && d.have === d.total;
      row(id, ok ? 'ok' : 'no', NAME[id] + (ok ? '：存好了' : '：還差 ' + ((d.total || 0) - (d.have || 0)) + ' 個檔'));
      return ok;
    }).catch(function () { row(id, 'no', NAME[id] + '：這次沒有存好'); return false; });
  }

  /* 字型：算出學生會開的那幾頁用到的字需要哪些字型檔 */
  var FPAGES = ['kids.html', 'record.html', 'song.html', 'boost.html', '../lunch-box-lab/index.html', '../lunch-box-lab/book.html'];
  function pageText(pg) {
    var u = new URL(pg, location.href).href;
    return fetch(pg).then(function (r) { if (!r.ok) throw 0; return r.text(); })
      .catch(function () { return caches.match(u, { ignoreSearch: true }).then(function (hit) { return hit ? hit.text() : null; }); }).catch(function () { return null; });
  }
  function fontJobs() {
    return Promise.all(FPAGES.map(pageText)).then(function (htmls) {
      var jobs = []; jobs.failed = htmls.some(function (t) { return t == null; });
      htmls.forEach(function (html) {
        if (html == null) return;
        var css = (html.match(/https:\/\/fonts\.googleapis\.com\/css2\?[^"'\s>]+/g) || []).map(function (u) { return u.replace(/&amp;/g, '&'); }); if (!css.length) return;
        var seen = {}, cps = [], txt = html.replace(/data:[a-z\/+.-]+;base64,[A-Za-z0-9+\/=]+/g, '');
        for (var i = 0; i < txt.length; i++) { var cp = txt.codePointAt(i); if (!seen[cp]) { seen[cp] = 1; cps.push(cp); } }
        css.forEach(function (u) { jobs.push({ css: u, cps: cps }); });
      });
      return jobs;
    });
  }
  function faceUrls(css, cps) {
    var out = [];
    css.split('@font-face').slice(1).forEach(function (f) {
      var src = /url\((https:[^)]+)\)/.exec(f), ur = /unicode-range:\s*([^;]+);/.exec(f); if (!src) return;
      var hit = !ur;
      if (ur) ur[1].split(',').some(function (p) {
        var m = /U\+([0-9A-Fa-f?]+)(?:-([0-9A-Fa-f]+))?/.exec(p); if (!m) return false;
        var lo = parseInt(m[1].replace(/\?/g, '0'), 16), hi = m[1].indexOf('?') >= 0 ? parseInt(m[1].replace(/\?/g, 'F'), 16) : (m[2] ? parseInt(m[2], 16) : lo);
        for (var i = 0; i < cps.length; i++) if (cps[i] >= lo && cps[i] <= hi) { hit = true; return true; } return false;
      });
      if (hit) out.push(src[1]);
    });
    return out;
  }
  function fonts(fill, row) {
    row('f', 'busy', NAME.f + (fill ? '：存檔中…' : '：檢查中…'));
    return caches.open('lesson-fonts-v1').then(function (c) {
      function cssText(u) {
        return c.match(u).then(function (hit) {
          if (hit) return hit.text(); if (!fill) return null;
          return fetch(u, { mode: 'cors', credentials: 'omit' }).then(function (r) { if (!r.ok) throw 0; var keep = r.clone(); return r.text().then(function (t) { return c.put(u, keep).then(function () { return t; }); }); });
        });
      }
      return fontJobs().then(function (jobs) {
        var urls = {}, unknown = !jobs.length || jobs.failed;
        return jobs.reduce(function (pr, j) { return pr.then(function () { return cssText(j.css).then(function (t) { if (t == null) { unknown = true; return; } faceUrls(t, j.cps).forEach(function (u) { urls[u] = 1; }); }, function () { unknown = true; }); }); }, Promise.resolve()).then(function () {
          var list = Object.keys(urls), have = 0, miss = 0;
          return list.reduce(function (pr, u) {
            return pr.then(function () {
              return c.match(u).then(function (hit) {
                if (hit) { have++; return; } if (!fill) { miss++; return; }
                return fetch(u, { mode: 'cors', credentials: 'omit' }).then(function (r) { if (!r.ok) throw 0; return c.put(u, r); })
                  .then(function () { have++; row('f', 'busy', NAME.f + '：存檔中 ' + have + '／' + list.length); }, function () { miss++; });
              });
            });
          }, Promise.resolve()).then(function () {
            var ok = !unknown && miss === 0 && list.length > 0;
            row('f', ok ? 'ok' : 'no', NAME.f + (ok ? '：存好了' : '：這次沒有存好（沒存好也能用，字的樣子會不一樣）'));
            return ok;
          });
        });
      });
    }).catch(function () { row('f', 'no', NAME.f + '：這次沒有存好'); return false; });
  }

  /* 發音引擎：只把檔案存好，不在這一頁啟動它（啟動要很多記憶體，錄音站自己會做）。
     網址後面的版本（?v=1）從 pron.js 讀，和它存的名字才會一樣。 */
  function engine(fill, row) {
    var base = new URL('../pron/', location.href).href, simd = false;
    try { simd = WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); } catch (e) { }
    row('c', 'busy', NAME.c + (fill ? '：存檔中…' : '：檢查中…'));
    return fetch(base + 'pron.js').then(function (r) { return r.ok ? r.text() : ''; }).catch(function () { return ''; }).then(function (js) {
      var m = /var V = '(\?v=\d+)'/.exec(js || ''), V = m ? m[1] : '?v=1';
      var files = [[base + (simd ? 'ort-wasm-simd.wasm' : 'ort-wasm.wasm') + V, 10.5], [base + 'phones-en.q8.onnx' + V, 39.8], [base + 'scorer.json' + V, 0.1]];
      var all = files.reduce(function (s, f) { return s + f[1]; }, 0), got = 0;
      return caches.open('pron-v1').then(function (c) {
        return files.reduce(function (pr, f) {
          return pr.then(function (ok) {
            return c.match(f[0]).then(function (hit) {
              if (hit) { got += f[1]; return ok; } if (!fill) return false;
              return fetch(f[0]).then(function (resp) {
                if (!resp.ok) throw new Error('HTTP ' + resp.status);
                var total = +resp.headers.get('Content-Length') || 0, type = { headers: { 'Content-Type': 'application/octet-stream' } };
                if (!resp.body || !resp.body.getReader) return resp.arrayBuffer().then(function (b) { return c.put(f[0], new Response(b, type)); });
                var rd = resp.body.getReader(), chunks = [], n = 0, last = -1;
                function pump() {
                  return rd.read().then(function (x) {
                    if (x.done) return; chunks.push(x.value); n += x.value.length;
                    var pc = Math.round((got + (total ? n / total : 0) * f[1]) / all * 100); if (pc !== last) { last = pc; row('c', 'busy', NAME.c + '：存檔中 ' + pc + '%'); }
                    return pump();
                  });
                }
                return pump().then(function () { var out = new Uint8Array(n), o = 0; chunks.forEach(function (k) { out.set(k, o); o += k.length; }); return c.put(f[0], new Response(out.buffer, type)); });
              }).then(function () { got += f[1]; return ok; });
            });
          });
        }, Promise.resolve(true));
      });
    }).then(function (ok) { row('c', ok ? 'ok' : 'no', NAME.c + (ok ? '：存好了' : '：還沒存（約 50 MB）')); return ok; })
      .catch(function () { row('c', 'no', NAME.c + '：這次沒有存好'); return false; });
  }

  var running = null;
  function run(fill, row) {
    row = row || function () { };
    if (!can) return Promise.resolve(false);
    if (running) return running;
    var here = new URL('sw.js', location.href).href, lab = new URL('../lunch-box-lab/sw.js', location.href).href;
    running = part('a', here, 'dp-offline', fill, row).then(function (a) {
      return part('b', lab, 'lbl-offline', fill, row).then(function (b) {
        return fonts(fill, row).then(function (f) {
          return engine(fill, row).then(function (c) { return { all: a && b && c, a: a, b: b, f: f, c: c }; });
        });
      });
    }).catch(function () { return { all: false }; }).then(function (r) { running = null; return r; });
    return running;
  }
  window.DPOffline = { can: can, ios: ios, standalone: standalone, run: run, names: NAME };
})();
