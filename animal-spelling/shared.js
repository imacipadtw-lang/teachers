/* 成績碼：學生玩完後的成績（總分＋每一題點錯哪個字母、用了幾次提示）壓成一行文字，放進 QR Code；
   老師專區用同一份程式解讀。遊戲（index.html）和老師專區（teacher.html）都由 build.py 內嵌這個檔案。

   格式（全部是英數字和符號，沒有中文）：
     ASG1|班級|座號|總分|秒數|完成時間|逐題|檢查碼
   逐題＝24 題用「.」隔開，順序就是作答順序（第 1 關 8 題、第 2 關 8 題、第 3 關 8 題）。每一題：
     單字編號(0-7) 得分(0-5) [m兩位十六進位＝挖空的位置] [x位置字母]… [n點錯總次數] [h位置]… [k＝看了圖片]
   例：02m24x2a ＝ elephant（編號 0）、得 2 分、挖空第 3 和第 6 個字母（位置 2、5）、第 3 個字母點成 a。
       45 ＝ tiger（編號 4）、第 3 關、得 5 分（一次拼對）。 */
var ASGC = (function () {
  'use strict';
  var W = ['elephant', 'horse', 'lion', 'monkey', 'tiger', 'turtle', 'zebra', 'koala'];
  var ZH = ['大象', '馬', '獅子', '猴子', '老虎', '烏龜', '斑馬', '無尾熊'];
  var PTS = [3, 4, 5], BONUS = 4, PER = 8, MAXX = 5, TAG = 'ASG1';
  var TOKEN = /^([0-7])([0-5])(?:m([0-9a-f]{2}))?((?:x[0-7][a-z])*)(?:n(\d{1,2}))?((?:h[0-7])*)(k?)$/;

  function hash(s) {                       /* FNV-1a 32 位元，取 4 個 36 進位字元 */
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i) & 255; h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0; }
    return ('0000' + h.toString(36)).slice(-4);
  }
  function hex2(n) { return (n < 16 ? '0' : '') + n.toString(16); }
  function allBlank(w) { var a = []; for (var i = 0; i < w.length; i++) a.push(i); return a; }

  /* results：遊戲記下來的每一題 { w, lv(1-3), blanks:[位置], wr:[[位置,字母]], miss, hp:[位置], peek, got } */
  function packQ(results) {
    return results.map(function (r) {
      var wi = W.indexOf(r.w), s = '' + wi + r.got;
      if (r.lv < 3) { var m = 0; r.blanks.forEach(function (i) { m |= 1 << i; }); s += 'm' + hex2(m); }
      var wr = (r.wr || []).slice(0, MAXX);
      wr.forEach(function (p) { s += 'x' + p[0] + p[1]; });
      var miss = Math.min(99, r.miss || 0);
      if (miss !== wr.length) s += 'n' + miss;
      (r.hp || []).forEach(function (i) { s += 'h' + i; });
      if (r.peek) s += 'k';
      return s;
    }).join('.');
  }
  function unpackQ(q) {
    if (!q) return null;
    var toks = q.split('.');
    if (toks.length !== PTS.length * PER) return null;
    var out = [];
    for (var i = 0; i < toks.length; i++) {
      var m = TOKEN.exec(toks[i]); if (!m) return null;
      var lv = Math.floor(i / PER) + 1, w = W[+m[1]], blanks = [], wr = [], hp = [], j;
      if (lv < 3) { if (!m[3]) return null; var mask = parseInt(m[3], 16); for (j = 0; j < w.length; j++) if (mask & (1 << j)) blanks.push(j); if (mask >> w.length) return null; }
      else { if (m[3]) return null; blanks = allBlank(w); }
      if (!blanks.length) return null;
      for (j = 0; j < m[4].length; j += 3) wr.push([+m[4].charAt(j + 1), m[4].charAt(j + 2)]);
      for (j = 0; j < m[6].length; j += 2) hp.push(+m[6].charAt(j + 1));
      var miss = m[5] != null ? +m[5] : wr.length, peek = !!m[7];
      if (miss < wr.length) return null;
      if (peek && lv !== 3) return null;
      for (j = 0; j < wr.length; j++) if (blanks.indexOf(wr[j][0]) < 0) return null;
      for (j = 0; j < hp.length; j++) if (blanks.indexOf(hp[j]) < 0) return null;
      var pts = PTS[lv - 1], pen = miss + hp.length + (peek ? 1 : 0), got = Math.max(0, pts - pen);
      if (got !== +m[2]) return null;
      out.push({ w: w, lv: lv, n: i % PER + 1, blanks: blanks, wr: wr, miss: miss, hp: hp, peek: peek, pts: pts, pen: pen, got: got, perfect: pen === 0 });
    }
    for (var L = 0; L < PTS.length; L++) {            /* 每一關 8 個字各出現一次 */
      var seen = {};
      for (j = 0; j < PER; j++) seen[out[L * PER + j].w] = 1;
      if (Object.keys(seen).length !== PER) return null;
    }
    return out;
  }
  /* 從逐題算出各關分數、一次拼對題數、最高連續答對、點錯與提示次數 */
  function summarize(items) {
    var s = { lv: [0, 0, 0], sum: 0, perfect: 0, combo: 0, miss: 0, hints: 0, peeks: 0 }, run = 0;
    items.forEach(function (r) {
      s.lv[r.lv - 1] += r.got; s.sum += r.got; s.miss += r.miss; s.hints += r.hp.length; if (r.peek) s.peeks++;
      if (r.perfect) { s.perfect++; run++; if (run > s.combo) s.combo = run; } else run = 0;
    });
    return s;
  }
  /* rec：{ cls, seat, score, sec, at, q } → 成績碼 */
  function encode(rec) {
    var body = [TAG, encodeURIComponent(rec.cls || ''), rec.seat || '', rec.score, rec.sec || 0, Math.round(rec.at || 0).toString(36), rec.q || ''].join('|') + '|';
    return body + hash(body);
  }
  function decode(text) {
    text = String(text == null ? '' : text).replace(/\s+/g, '');
    if (text.indexOf(TAG + '|') !== 0) return { ok: false, why: 'other' };
    var cut = text.lastIndexOf('|'), body = text.slice(0, cut + 1), f = text.split('|');
    if (f.length !== 8 || hash(body) !== f[7]) return { ok: false, why: 'damaged' };
    var cls;
    try { cls = decodeURIComponent(f[1]); } catch (e) { return { ok: false, why: 'damaged' }; }
    if (!/^([1-9]\d?)?$/.test(f[2]) || !/^\d{1,3}$/.test(f[3]) || !/^\d{1,6}$/.test(f[4]) || !/^[0-9a-z]{1,11}$/.test(f[5])) return { ok: false, why: 'damaged' };
    var rec = { cls: cls, seat: f[2], score: +f[3], sec: +f[4], at: parseInt(f[5], 36), q: f[6], items: null, sum: null };
    if (rec.score > 100 || !cls || cls.length > 20 || /[\u0000-\u001f]/.test(cls)) return { ok: false, why: 'damaged' };
    if (f[6]) {
      rec.items = unpackQ(f[6]);
      if (!rec.items) return { ok: false, why: 'damaged' };
      rec.sum = summarize(rec.items);
      if (rec.sum.sum + BONUS !== rec.score) return { ok: false, why: 'damaged' };
    }
    rec.id = f[5] + '-' + f[2] + '-' + f[1];
    return { ok: true, rec: rec };
  }
  return { W: W, ZH: ZH, PTS: PTS, BONUS: BONUS, PER: PER, MAXX: MAXX, packQ: packQ, unpackQ: unpackQ, summarize: summarize, encode: encode, decode: decode, hash: hash };
})();
