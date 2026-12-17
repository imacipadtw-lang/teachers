/* 座號後面加上名字（只在這台裝置上）
   名字存在這台裝置的 lunchboxlab.names.v1（Lunch Box Lab「教師工具 → 抽座號」填的，或 iPad 掃觀課入口 QR code 帶過來的）。
   這個檔案、網頁原始碼、倉庫都沒有任何名字；沒設定名字的裝置，畫面和以前一樣只寫座號。

   會換掉的寫法（只換「兩個以上的座號連在一起」，「學生入口 1 號」這種按鈕編號不會動）：
     座號 1、3、5   →  座號 1 ○○、3 ○○、5 ○○
     1、3、5 號      →  1 號○○、3 號○○、5 號○○
   頁面上 data-noseatnames 的區塊不換。 */
(function () {
  'use strict';
  function names() {
    try { var o = JSON.parse(localStorage.getItem('lunchboxlab.names.v1') || '{}'); return o && typeof o === 'object' ? o : {}; }
    catch (e) { return {}; }
  }
  function short(o, n) {
    var v = String(o[n] == null ? '' : o[n]).replace(/[<>&"'`\\\s,]/g, '').slice(0, 6);
    return v.length >= 3 ? v.slice(-2) : v;
  }
  var LIST = '[1-6](?:、[1-6])+';
  var RE = new RegExp('座號 ?(' + LIST + ')|(' + LIST + ') ?號', 'g');

  function swap(text, o) {
    return text.replace(RE, function (all, a, b) {
      var seats = (a || b).split('、');
      if (!seats.some(function (n) { return short(o, n); })) return all;
      if (a) return '座號 ' + seats.map(function (n) { var v = short(o, n); return v ? n + ' ' + v : n; }).join('、');
      return seats.map(function (n) { var v = short(o, n); return n + ' 號' + v; }).join('、');
    });
  }

  function run(root) {
    var o = names(), any = false, n;
    for (n = 1; n <= 6; n++) if (short(o, n)) any = true;
    if (!any) return 0;
    var walker = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (t) {
        var p = t.parentNode;
        if (!p || /^(SCRIPT|STYLE|TEXTAREA|CODE)$/.test(p.nodeName)) return NodeFilter.FILTER_REJECT;
        if (p.closest && p.closest('[data-noseatnames]')) return NodeFilter.FILTER_REJECT;
        return RE.test(t.nodeValue) ? (RE.lastIndex = 0, NodeFilter.FILTER_ACCEPT) : NodeFilter.FILTER_SKIP;
      }
    });
    var hits = [], t, count = 0;
    while ((t = walker.nextNode())) hits.push(t);
    hits.forEach(function (node) {
      var v = swap(node.nodeValue, o);
      if (v !== node.nodeValue) { node.nodeValue = v; count++; }
    });
    return count;
  }

  window.DPSeatNames = { run: run, swap: function (s) { return swap(s, names()); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { run(); });
  else run();
})();
