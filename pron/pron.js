/* 發音回饋引擎（Pron）
 * 在瀏覽器裡把一段錄音和「應該說的句子」逐個音素對齊，回報每個音說得清不清楚、缺了哪個音、聽起來像哪個音。
 * 聲學模型：charsiu/en_w2v2_tiny_fc_10ms（MIT），轉成 ONNX、8 位元量化；每 10 毫秒輸出 39 個英語音素＋靜音的機率。
 * 評分器：用 speechocean762（華語母語者，含兒童；CC BY 4.0）的專家標記訓練的小型網路，見 README.md。
 * 錄音只在這台裝置上計算，不上傳。 */
(function (root) {
  'use strict';
  var PH = ['SIL','NG','F','M','AE','R','UW','N','IY','AW','V','UH','OW','AA','ER','HH','Z','K','CH','W','EY','ZH','T','EH','Y','AH','B','P','TH','DH','AO','G','L','JH','OY','SH','D','AY','S','IH'];
  var ID = {}; PH.forEach(function (p, i) { ID[p] = i; });
  var NP = 40, SIL = 0, NEG = -1e30;
  var IPA = {AA:'ɑ',AE:'æ',AH:'ʌ',AO:'ɔ',AW:'aʊ',AY:'aɪ',B:'b',CH:'tʃ',D:'d',DH:'ð',EH:'ɛ',ER:'ɝ',EY:'eɪ',F:'f',G:'ɡ',HH:'h',IH:'ɪ',IY:'iː',JH:'dʒ',K:'k',L:'l',M:'m',N:'n',NG:'ŋ',OW:'oʊ',OY:'ɔɪ',P:'p',R:'r',S:'s',SH:'ʃ',T:'t',TH:'θ',UH:'ʊ',UW:'uː',V:'v',W:'w',Y:'j',Z:'z',ZH:'ʒ'};
  /* 華語母語者常見的混淆（目標音 → 可能說成的音）。只有落在這張表裡，才會說「聽起來像 ___」。 */
  var CONF = { R: ['L', 'W'], L: ['N', 'R', 'OW', 'UH'], M: ['N', 'NG'], N: ['L', 'NG', 'M'], NG: ['N'], SH: ['S', 'CH'], S: ['SH', 'TH', 'Z'], Z: ['S'], CH: ['SH', 'T', 'JH'],
    IH: ['IY', 'EH'], IY: ['IH', 'EY'], AE: ['EH', 'AA', 'AH', 'EY'], EH: ['AE', 'IH', 'EY'], EY: ['EH', 'AY', 'IY'], UW: ['UH', 'OW'], AH: ['AA', 'AO', 'OW'], AA: ['AH', 'AO', 'AE'],
    ER: ['AH', 'AO'], OW: ['AO', 'UW', 'AA'], AY: ['AE', 'AA', 'EY'], K: ['G', 'T'], G: ['K', 'D'], P: ['B'], D: ['T', 'L'], F: ['HH', 'P'], W: ['V'], HH: ['F'] };
  /* 特定兩個音的對比（把這個音換成另一個音重新對齊，分數好多少）。門檻用 speechocean762 兒童「專家評為正確」的音校正：
     red＝超過門檻的幾乎沒有（r→w、w→v、s→sh、ch→sh 在 159～317 個正確的音裡 0 個）→ 可以直接說「聽起來像 ___」；
     hint＝約 1% 的正確發音也會超過（r→l、l→n、n→ng）→ 只當提醒。
     m→n、n→l、sh→s 和所有母音的對比，在真實兒童語料上誤判 2%～12%，所以不做。 */
  var CT = { R: { W: [25, 'red'], L: [30, 'hint'] }, W: { V: [25, 'red'] }, S: { SH: [35, 'red'] }, CH: { SH: [40, 'red'] }, L: { N: [50, 'hint'] }, N: { NG: [60, 'hint'] } };
  var VOWEL = {AA:1,AE:1,AH:1,AO:1,AW:1,AY:1,EH:1,ER:1,EY:1,IH:1,IY:1,OW:1,OY:1,UH:1,UW:1};

  var S = { status: 'idle', progress: 0, error: null, session: null, scorer: null, base: '', ms: 0 };
  var listeners = [];
  function emit() { listeners.forEach(function (f) { try { f(S); } catch (e) {} }); }
  function setStatus(s, extra) { S.status = s; if (extra) for (var k in extra) S[k] = extra[k]; emit(); }

  /* ---------- 載入 ---------- */
  function scriptBase() {
    try { var sc = document.currentScript || (function () { var a = document.getElementsByTagName('script'); for (var i = a.length - 1; i >= 0; i--) if (/pron(\.min)?\.js/.test(a[i].src)) return a[i]; })(); return sc.src.replace(/[^\/]*$/, ''); } catch (e) { return ''; }
  }
  var BASE = (typeof document !== 'undefined') ? scriptBase() : '';
  function loadScript(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('script ' + src)); }; document.head.appendChild(s); }); }
  function fetchCached(url, onProgress) {
    var cacheP = (typeof caches !== 'undefined') ? caches.open('pron-v1').catch(function () { return null; }) : Promise.resolve(null);
    return cacheP.then(function (cache) {
      var hit = cache ? cache.match(url).catch(function () { return null; }) : Promise.resolve(null);
      return hit.then(function (r) {
        if (r) return r.arrayBuffer();
        return fetch(url).then(function (resp) {
          if (!resp.ok) throw new Error('HTTP ' + resp.status);
          var total = +resp.headers.get('Content-Length') || 0;
          if (!resp.body || !resp.body.getReader) return resp.arrayBuffer().then(function (b) { if (cache) cache.put(url, new Response(b)).catch(function () {}); return b; });
          var reader = resp.body.getReader(), chunks = [], got = 0;
          function pump() { return reader.read().then(function (x) { if (x.done) return; chunks.push(x.value); got += x.value.length; if (total && onProgress) onProgress(got / total); return pump(); }); }
          return pump().then(function () {
            var out = new Uint8Array(got), o = 0; chunks.forEach(function (c) { out.set(c, o); o += c.length; });
            if (cache) cache.put(url, new Response(out.buffer.slice(0), { headers: { 'Content-Type': 'application/octet-stream' } })).catch(function () {});
            return out.buffer;
          });
        });
      });
    });
  }
  var loading = null;
  function ready(opts) {
    if (S.status === 'ready') return Promise.resolve(S);
    if (loading) return loading;
    opts = opts || {}; var base = opts.base || BASE; S.base = base;
    setStatus('loading', { progress: 0, error: null });
    var V = '?v=1', simd = false;
    try { simd = WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); } catch (e) {}
    loading = Promise.resolve().then(function () {
      if (opts.ort) return opts.ort;
      if (root.ort) return root.ort;
      return loadScript(base + 'ort.wasm.min.js').then(function () { return root.ort; });
    }).then(function (ort) {
      S.ort = ort;
      if (opts.ort) return;
      /* 執行檔（約 10 MB）和模型（約 39 MB）都存進這台裝置的快取，下次不用再下載、沒有網路也能用 */
      var wf = simd ? 'ort-wasm-simd.wasm' : 'ort-wasm.wasm';
      ort.env.wasm.numThreads = 1; ort.env.wasm.simd = simd; ort.env.wasm.proxy = false;
      return fetchCached(base + wf + V, function (f) { S.progress = f * 0.2; emit(); }).then(function (buf) {
        var m = {}; m[wf] = URL.createObjectURL(new Blob([buf], { type: 'application/wasm' })); ort.env.wasm.wasmPaths = m;
      });
    }).then(function () {
      var mp = opts.model ? Promise.resolve(opts.model) : fetchCached(base + 'phones-en.q8.onnx' + V, function (f) { S.progress = 0.2 + f * 0.8; emit(); });
      var sp = opts.scorer ? Promise.resolve(opts.scorer) : fetchCached(base + 'scorer.json' + V).then(function (b) { return JSON.parse(new TextDecoder().decode(b)); });
      return Promise.all([mp, sp]);
    }).then(function (a) {
      S.scorer = a[1];
      return S.ort.InferenceSession.create(a[0] instanceof ArrayBuffer ? new Uint8Array(a[0]) : a[0], { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
    }).then(function (sess) {
      S.session = sess;
      /* 暖機：第一次推論最慢，先跑半秒的靜音 */
      return posteriors(new Float32Array(8000)).then(function () { setStatus('ready', { progress: 1 }); return S; });
    }).catch(function (e) { loading = null; setStatus('failed', { error: String(e && e.message || e) }); throw e; });
    return loading;
  }

  /* ---------- 聲音 ---------- */
  function blobToPCM(blob) {
    var AC = root.AudioContext || root.webkitAudioContext, OAC = root.OfflineAudioContext || root.webkitOfflineAudioContext;
    return blob.arrayBuffer().then(function (buf) {
      var ac = new AC();
      return new Promise(function (res, rej) { ac.decodeAudioData(buf, res, rej); }).then(function (ab) {
        try { ac.close(); } catch (e) {}
        var n = Math.max(1, Math.ceil(ab.duration * 16000));
        var off = new OAC(1, n, 16000), src = off.createBufferSource(); src.buffer = ab; src.connect(off.destination); src.start(0);
        return off.startRendering();
      }).then(function (r) { return new Float32Array(r.getChannelData(0)); });
    });
  }
  function posteriors(pcm) {
    var n = pcm.length, i, m = 0, v = 0, x = new Float32Array(n);
    for (i = 0; i < n; i++) m += pcm[i]; m /= n || 1;
    for (i = 0; i < n; i++) { var d = pcm[i] - m; v += d * d; }
    var sd = Math.sqrt(v / (n || 1)) + 1e-7;
    for (i = 0; i < n; i++) x[i] = (pcm[i] - m) / sd;
    var t0 = Date.now();
    return S.session.run({ audio: new S.ort.Tensor('float32', x, [1, n]) }).then(function (o) {
      S.ms = Date.now() - t0;
      var t = o.logp; return { lp: t.data, T: t.dims[1] };
    });
  }

  /* ---------- 對齊 ---------- */
  /* words: [[{ids:[..可接受的音..]}...]...]；每個字前後可以有靜音。回傳每個音的起訖格（10 ms 一格）與總分。 */
  function align(P, words) {
    var lp = P.lp, T = P.T, st = [], wi, pi;
    st.push({ sil: 1, opt: 1 });
    for (wi = 0; wi < words.length; wi++) { for (pi = 0; pi < words[wi].length; pi++) st.push({ ids: words[wi][pi].ids, w: wi, i: pi }); st.push({ sil: 1, opt: 1 }); }
    var Sn = st.length; if (T < 2 || Sn < 3) return null;
    var D = new Float64Array(T * Sn), B = new Int32Array(T * Sn), s, t, k;
    function em(t, s) { var o = st[s]; if (o.sil) return lp[t * NP + SIL]; var b = NEG, a = o.ids; for (var j = 0; j < a.length; j++) { var x = lp[t * NP + a[j]]; if (x > b) b = x; } return b; }
    for (s = 0; s < Sn; s++) D[s] = NEG;
    D[0] = em(0, 0); D[1] = em(0, 1);
    for (t = 1; t < T; t++) {
      var r = t * Sn, q = r - Sn;
      for (s = 0; s < Sn; s++) {
        var best = D[q + s], arg = s;
        if (s >= 1 && D[q + s - 1] > best) { best = D[q + s - 1]; arg = s - 1; }
        if (s >= 2 && st[s - 1].opt && D[q + s - 2] > best) { best = D[q + s - 2]; arg = s - 2; }
        D[r + s] = best <= NEG / 2 ? NEG : best + em(t, s); B[r + s] = arg;
      }
    }
    s = D[(T - 1) * Sn + Sn - 1] >= D[(T - 1) * Sn + Sn - 2] ? Sn - 1 : Sn - 2;
    var score = D[(T - 1) * Sn + s]; if (score <= NEG / 2) return null;
    var path = new Int32Array(T); for (t = T - 1; t >= 0; t--) { path[t] = s; s = B[t * Sn + s]; }
    var segs = []; t = 0;
    while (t < T) { s = path[t]; var e = t; while (e + 1 < T && path[e + 1] === s) e++; if (!st[s].sil) segs.push({ w: st[s].w, i: st[s].i, ids: st[s].ids, a: t, b: e + 1 }); t = e + 1; }
    return { segs: segs, score: score, T: T };
  }

  /* ---------- 每個音的特徵與評分 ---------- */
  function feats(P, segs, words, k, p) {
    var lp = P.lp, g = segs[k], a = g.a, b = g.b, n = b - a, vec = new Float32Array(NP), t, j;
    var prev = k > 0 ? segs[k - 1].ids[0] : SIL, next = k + 1 < segs.length ? segs[k + 1].ids[0] : SIL;
    var mxm = 0, delg = 0, mn = 1e9, mxp = -1e9;
    for (t = a; t < b; t++) {
      var o = t * NP, mx = -1e9;
      for (j = 0; j < NP; j++) { var x = lp[o + j]; vec[j] += x; if (x > mx) mx = x; }
      mxm += mx; var tg = lp[o + p]; if (tg < mn) mn = tg; if (tg > mxp) mxp = tg;
      delg += Math.max(lp[o + prev], lp[o + next], lp[o + SIL]) - tg;
    }
    for (j = 0; j < NP; j++) vec[j] /= n;
    return { vec: vec, lpp: vec[p], gop: vec[p] - mxm / n, delg: delg / n, mn: mn, mxp: mxp, dur: n, first: g.i === 0 ? 1 : 0, last: g.i === words[g.w].length - 1 ? 1 : 0, wlen: words[g.w].length, p: p };
  }
  function scoreFeat(f) {
    var M = S.scorer, x = new Float32Array(M.nin), j, i;
    for (j = 0; j < NP; j++) x[j] = f.vec[j];
    x[NP + f.p] = 1;
    var c = [f.lpp, f.gop, f.delg, f.mn, f.mxp, Math.log(f.dur), f.first, f.last, Math.min(f.wlen, 8) / 8];
    for (j = 0; j < c.length; j++) x[2 * NP + j] = c[j];
    for (j = 0; j < M.nin; j++) x[j] = (x[j] - M.mean[j]) / M.std[j];
    var h = x;
    for (var L = 0; L < M.layers.length; L++) {
      var W = M.layers[L].W, bb = M.layers[L].b, no = bb.length, ni = h.length, y = new Float32Array(no);
      for (i = 0; i < no; i++) { var s = bb[i], r = i * ni; for (j = 0; j < ni; j++) s += W[r + j] * h[j]; y[i] = (L < M.layers.length - 1) ? (s > 0 ? s : 0) : s; }
      h = y;
    }
    return 1 / (1 + Math.exp(-h[0]));   /* 0..1，越高越好 */
  }

  /* ---------- 句子評量 ---------- */
  function parseWord(w) {
    var ph = (typeof w.ph === 'string' ? w.ph.trim().split(/\s+/) : w.ph).filter(Boolean);
    return ph.map(function (p, i) {
      var ids = [ID[p]]; if (ids[0] == null) throw new Error('unknown phone ' + p);
      var ok = w.accept && w.accept[i]; if (ok) ok.forEach(function (q) { if (ID[q] != null && ids.indexOf(ID[q]) < 0) ids.push(ID[q]); });
      return { p: p, ids: ids };
    });
  }
  function assessPCM(pcm, spec) {
    if (S.status !== 'ready') return Promise.reject(new Error('not ready'));
    if (pcm.length > 16000 * 12) pcm = pcm.subarray(0, 16000 * 12);
    if (pcm.length < 3200) return Promise.resolve({ ok: false, why: 'short' });
    var en = 0; for (var i = 0; i < pcm.length; i++) en += pcm[i] * pcm[i];
    if (Math.sqrt(en / pcm.length) < 0.002) return Promise.resolve({ ok: false, why: 'silent' });
    return posteriors(pcm).then(function (P) { return analyse(P, spec); });
  }
  /* 某一個字（或其他所有字）對齊後每一格的平均分數：用來比「這個字」和「同一句其他字」說得一樣清楚嗎 */
  function wordFit(P, al, wi, others) {
    var s = 0, n = 0;
    al.segs.forEach(function (g) {
      if ((g.w === wi) === !!others) return;
      for (var t = g.a; t < g.b; t++) { var b = NEG; for (var j = 0; j < g.ids.length; j++) { var x = P.lp[t * NP + g.ids[j]]; if (x > b) b = x; } s += b; n++; }
    });
    return n ? s / n : 0;
  }
  /* 對齊結果裡某個字的某個音的分數（0..1） */
  function phoneQ(P, al, seqs, wi, pi) {
    for (var k = 0; k < al.segs.length; k++) { var g = al.segs[k]; if (g.w === wi && g.i === pi) { var best = -1, lpp = NEG; g.ids.forEach(function (id) { var f = feats(P, al.segs, seqs, k, id), q = scoreFeat(f); if (q > best) best = q; if (f.lpp > lpp) lpp = f.lpp; }); phoneQ.dur = g.b - g.a; phoneQ.lpp = lpp; return best; } }
    phoneQ.dur = 0; phoneQ.lpp = NEG; return -1;
  }
  function scoreOf(P, seqs) { var r = align(P, seqs); return r ? r.score : NEG; }

  function analyse(P, spec) {
    var TH = S.scorer.th, sens = spec.sens || 0;   /* sens：-1 寬鬆、0 標準、1 嚴格 */
    var sensR = spec.sensRival != null ? spec.sensRival : sens;   /* 「說成別的字」可以另外設鬆緊（錄音站：每個音寬鬆、說成別的食物照標準） */
    var words = spec.words.map(parseWord), W = spec.words, n = words.length, wi;
    var canon = align(P, words); if (!canon) return { ok: false, why: 'short' };
    var per = canon.score / P.T, out = { ok: true, frames: P.T, ms: S.ms, words: [], fit: per };
    var dbg = spec.debug ? (out.dbg = { rival: [], form: [], del: [], con: [] }) : null;
    /* 說話的格數（不是靜音） */
    var sp = 0; for (var t = 0; t < P.T; t++) { var o = t * NP, mx = -1e9, am = 0; for (var j = 0; j < NP; j++) if (P.lp[o + j] > mx) { mx = P.lp[o + j]; am = j; } if (am !== SIL) sp++; }
    out.speech = sp / 100;
    if (sp < 25) return { ok: false, why: 'silent', speech: out.speech };

    /* 1. 字有沒有說、說成哪一個（別的字、別的形式） */
    var state = W.map(function () { return { said: 'canon' }; });
    var cur = words.slice(), curScore = canon.score;
    function tryReplace(wi, seq) { var c = cur.slice(); if (seq) c[wi] = seq; else c.splice(wi, 1); return scoreOf(P, c); }
    for (wi = 0; wi < n; wi++) {
      var w = W[wi], bestF = null, bestR = null;
      /* 同一個字的另一種說法（多了 s、少了 s）：分數要比原本好過門檻才算 */
      (w.forms || []).forEach(function (fm) {
        var sc = tryReplace(wi, parseWord(fm)), d = sc - curScore;
        if (dbg) dbg.form.push([fm.tag, +d.toFixed(2)]);
        if (!(d > (fm.margin != null ? fm.margin : TH.form) - sens * (fm.step != null ? fm.step : 1))) return;
        /* 用評分器再確認一次，兩個都同意才算：
           少了最後的音 → 原本說法裡那個音的分數要真的低；多了一個音 → 新說法裡多出來的那個音要真的清楚 */
        var lv2 = sens > 0 ? 2 : sens < 0 ? 0 : 1, fseq = parseWord(fm), qq;
        /* 最後的音沒說出來：照原本的說法對齊時，那個音只分到 1～2 格（10～20 毫秒），而且那裡根本不像那個音。
           speechocean762 裡專家標成「漏掉」的字尾 s／z，97% 符合這個條件。 */
        if (fm.confirm === 'lastMissing') { qq = phoneQ(P, canon, words, wi, words[wi].length - 1); if (dbg) dbg.form.push(['last', +qq.toFixed(2), phoneQ.dur, +phoneQ.lpp.toFixed(1)]); if (!(phoneQ.dur <= 2 && phoneQ.lpp < TH.lastMissing[lv2])) return; }
        if (fm.confirm === 'lastAdded') { var c4 = cur.slice(); c4[wi] = fseq; var al4 = align(P, c4); qq = 1; if (!al4) qq = -1; else for (var ai = words[wi].length; ai < fseq.length; ai++) { var q1 = phoneQ(P, al4, c4, wi, ai); if (phoneQ.dur < 3) q1 = -1; qq = Math.min(qq, q1); }   /* 多出來的每個音都要夠長（至少 30 毫秒）而且清楚 */ if (dbg) dbg.form.push(['q(added)', +qq.toFixed(2)]); if (!(qq >= TH.lastAdded[lv2])) return; }
        if (!bestF || sc > bestF.sc) bestF = { sc: sc, fm: fm };
      });
      var baseSc = bestF ? bestF.sc : curScore;
      /* 別的字：要比「原本的字（含另一種說法）」好很多，而且真的把對不上的地方解釋掉一大半 */
      (w.rivals || []).forEach(function (rv) {
        var sc = tryReplace(wi, parseWord(rv)), gain = (sc - baseSc) / (words[wi].length * 6);
        if (dbg) dbg.rival.push([rv.text, +gain.toFixed(3), +(sc / P.T).toFixed(2)]);
        if (gain > TH.rival + (rv.margin || 0) - sensR * 0.3 && (!bestR || sc > bestR.sc)) bestR = { sc: sc, rv: rv };
      });
      if (bestR) {   /* 那個字本身要說得和句子其他字差不多清楚，才說「聽起來像它」 */
        var c3 = cur.slice(); c3[wi] = parseWord(bestR.rv); var al3 = align(P, c3);
        var wf = al3 ? wordFit(P, al3, wi, false) : NEG, of = al3 ? wordFit(P, al3, wi, true) : 0;
        if (dbg) dbg.rivalFit = [bestR.rv.text, +wf.toFixed(2), +of.toFixed(2)];
        if (!(wf > of - TH.rivalSlack)) bestR = null;
      }
      if (bestR) state[wi] = { said: 'rival', rival: bestR.rv };
      else if (bestF) state[wi] = { said: 'form', form: bestF.fm };
    }
    /* 套用「形式」的結果之後再對齊一次（別的字不套，仍用原字顯示） */
    /* 「sub」形式＝同一個字裡某個音說成別的音（例如 fish 說成 fis）：字照原本的顯示，只把那個音標出來 */
    var forced = {};
    state.forEach(function (st, wi) { if (st.said === 'form' && st.form.tag === 'sub') { forced[wi + ':' + st.form.at] = st.form.heard; state[wi] = { said: 'canon' }; } });
    var seqs = words.map(function (seq, wi) { return state[wi].said === 'form' ? parseWord(state[wi].form) : seq; });
    var texts = W.map(function (w, wi) { return state[wi].said === 'form' ? Object.assign({}, w, state[wi].form) : w; });
    /* 整個字沒說：把那個字拿掉之後分數明顯變好 */
    var base = scoreOf(P, seqs);
    for (wi = 0; wi < n; wi++) {
      if (!W[wi].optional || state[wi].said === 'rival') continue;
      var c2 = seqs.slice(); c2.splice(wi, 1);
      var g2 = (scoreOf(P, c2) - base) / seqs[wi].length;
      if (dbg) dbg.del.push([W[wi].text, +g2.toFixed(2)]);
      if (g2 > TH.wordDel - sens * 0.3) state[wi] = { said: 'missing' };
    }
    var keep = [], map = []; for (wi = 0; wi < n; wi++) if (state[wi].said !== 'missing') { keep.push(seqs[wi]); map.push(wi); }
    var fin = align(P, keep); if (!fin) return { ok: false, why: 'short' };
    out.fit = fin.score / P.T;

    /* 2. 每個音 */
    var segBy = {}; fin.segs.forEach(function (g, k) { segBy[map[g.w] + ':' + g.i] = k; });
    var wordsK = keep;
    for (wi = 0; wi < n; wi++) {
      var src = texts[wi], st = state[wi], seq = seqs[wi];
      var wo = { text: src.text, said: st.said, phones: [], q: 0 };
      if (st.said === 'rival') wo.heard = st.rival.text;
      if (st.said === 'form') wo.form = st.form.tag;
      for (var pi = 0; pi < seq.length; pi++) {
        var ph = { p: seq[pi].p, ipa: IPA[seq[pi].p] || '', g: (src.g && src.g[pi]) || '' };
        var k = segBy[wi + ':' + pi];
        if (st.said === 'missing' || k == null) { ph.status = 'none'; ph.q = 0; wo.phones.push(ph); continue; }
        var g = fin.segs[k], bestQ = -1, bestF = null;
        seq[pi].ids.forEach(function (id) { var f = feats(P, fin.segs, wordsK, k, id), q = scoreFeat(f); if (q > bestQ) { bestQ = q; bestF = f; } });
        ph.q = bestQ; ph.a = g.a / 100; ph.b = g.b / 100; ph.dur = bestF.dur; ph.gop = bestF.gop;
        var soft = src.soft && src.soft[pi];
        /* 特定兩個音的對比（例如 r 對 l）：這一段聲音整體比較像另一個音多少 */
        var ct = CT[seq[pi].p], conBest = null;
        if (ct) for (var alt in ct) { if (seq[pi].ids.indexOf(ID[alt]) >= 0) continue; var c5 = keep.slice(), kw = map.indexOf(wi), w5 = c5[kw].slice(); w5[pi] = { p: alt, ids: [ID[alt]] }; c5[kw] = w5; var dd = scoreOf(P, c5) - fin.score; if (dbg) dbg.con.push([src.text, seq[pi].p + '>' + alt, +dd.toFixed(1)]); if (dd > ct[alt][0] - sens * 5 && (!conBest || dd > conBest.d)) conBest = { alt: alt, d: dd, red: ct[alt][1] === 'red' }; }
        var lv = sens > 0 ? 2 : sens < 0 ? 0 : 1, thBad = TH.bad[lv], thWarn = TH.warn[lv];
        ph.status = bestQ < thBad ? 'bad' : bestQ < thWarn ? 'warn' : 'ok';
        if (soft && ph.status !== 'ok') ph.status = 'soft';
        if (conBest && !soft && !forced[wi + ':' + pi]) { ph.status = (conBest.red || ph.status === 'bad') ? 'bad' : 'warn'; ph.kind = 'sub'; ph.heard = conBest.alt; ph.heardIpa = IPA[conBest.alt]; ph.con = +conBest.d.toFixed(1); wo.phones.push(ph); continue; }
        if (forced[wi + ':' + pi]) { ph.status = 'bad'; ph.kind = 'sub'; ph.heard = forced[wi + ':' + pi]; ph.heardIpa = IPA[ph.heard]; ph.q = Math.min(ph.q, 0.05); wo.phones.push(ph); continue; }
        if (ph.status === 'bad' || ph.status === 'warn') {
          /* 是沒說出來，還是說成別的音 */
          var cmp = -1, cv = -1e9, tv = bestF.lpp, accept = seq[pi].ids;
          for (var j2 = 1; j2 < NP; j2++) if (accept.indexOf(j2) < 0 && bestF.vec[j2] > cv) { cv = bestF.vec[j2]; cmp = j2; }
          /* 「沒說出來」「聽起來像某個音」只在證據很明確、而且是常見的混淆時才說；其他一律只說「不清楚」 */
          if (bestF.dur <= 3 && bestF.delg > TH.delg) ph.kind = 'del';
          else if (cmp > 0 && cv - tv > TH.sub && cv > TH.subAbs && (CONF[seq[pi].p] || []).indexOf(PH[cmp]) >= 0) { ph.kind = 'sub'; ph.heard = PH[cmp]; ph.heardIpa = IPA[PH[cmp]]; }
          else ph.kind = 'unclear';
        }
        wo.phones.push(ph);
      }
      var cnt = wo.phones.filter(function (x) { return x.status !== 'soft'; });
      wo.q = cnt.length ? cnt.reduce(function (a, x) { return a + (x.status === 'ok' ? 1 : x.status === 'warn' ? 0.85 : x.status === 'none' ? 0 : 0.3); }, 0) / cnt.length : 1;
      if (st.said === 'missing' || st.said === 'rival') wo.q = 0;
      out.words.push(wo);
    }
    /* 整句對不上（說的不是這一句、太吵）：不逐音挑錯 */
    var all = [], bad = 0; out.words.forEach(function (w) { if (w.said === 'canon' || w.said === 'form') w.phones.forEach(function (p) { if (p.status !== 'soft' && p.status !== 'none') { all.push(p); if (p.status === 'bad') bad++; } }); });
    out.badRatio = all.length ? bad / all.length : 1;
    out.mismatch = out.fit < TH.fit || (all.length >= 6 && out.badRatio > TH.badRatio);
    return out;
  }

  function assess(input, spec) {
    var p = (input instanceof Float32Array) ? Promise.resolve(input) : blobToPCM(input);
    return p.then(function (pcm) { return assessPCM(pcm, spec); });
  }

  root.Pron = { ready: ready, assess: assess, blobToPCM: blobToPCM, state: S, onChange: function (f) { listeners.push(f); }, PH: PH, IPA: IPA, VOWEL: VOWEL,
    _align: align, _posteriors: posteriors, _analyse: analyse };
})(typeof window !== 'undefined' ? window : globalThis);
