/* 交給老師（115.12.17）
   每一個學生會用到的頁面都有「📤 交給老師」：把這台裝置上這節課的成果（Lunch Box Lab 的紀錄、錄音站的錄音與分數）
   包成「一個檔案」，用 AirDrop／LINE 等傳給老師。檔案本身就是一頁網頁：點開就能看到分數、聽錄音、讀形成性評量的說明；
   老師也可以在「收成果」頁（diwali-party/collect.html）一次加入全班的檔案，看全班的整理。
   沒有伺服器、不上傳；學生姓名不寫進檔案（老師那台裝置自己有名單就會顯示名字）。
   形成性評量的寫法：依回饋三問（要去哪裡／現在在哪裡／下一步）整理（Hattie & Timperley, 2007），
   結果用來調整下一步教學（Black & Wiliam, 1998）；規準對應教案「捌、學習評量」的目標二、三、五。 */
(function () {
  'use strict';
  if (window.LBLHandin) return;
  const VER = 1;
  const FOODS = {
    rice: ['rice', '米飯', false], cream: ['cream', '奶油', false], egg: ['eggs', '蛋', true], hamburger: ['hamburgers', '漢堡', true],
    cake: ['cake', '蛋糕', false], apple: ['apples', '蘋果', true], noodle: ['noodles', '麵', true], fish: ['fish', '魚', false],
    dumpling: ['dumplings', '水餃', true], chicken: ['chicken', '雞肉', false], naan: ['naan', '印度烤餅', false], curry: ['curry', '咖哩', false],
    samosa: ['samosas', '咖哩角', true]
  };
  const food = id => { const f = FOODS[id] || [id, '', null]; return { id, say: f[0], zh: f[1], count: f[2] }; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  };
  const stars = p => p >= 90 ? 3 : p >= 60 ? 2 : p >= 30 ? 1 : 0;
  const starTxt = p => p == null ? '—' : '★'.repeat(stars(p)) + '☆'.repeat(3 - stars(p));
  const hm = iso => { try { const d = new Date(iso); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); } catch (e) { return ''; } };

  /* ---------- 名字（只用老師這台裝置上的名單） ---------- */
  const NAMES_KEY = 'lunchboxlab.names.v1';
  function names() { const o = LS.get(NAMES_KEY, null) || {}; return typeof o === 'object' ? o : {}; }
  function nameOf(n) { const v = String(names()[n] == null ? '' : names()[n]).replace(/[<>&"'`\\\s]/g, '').slice(0, 6); return v.length >= 3 ? v.slice(-2) : v; }
  const seatTxt = n => n + ' 號' + (nameOf(n) ? ' ' + nameOf(n) : '');
  const TEAM = { A: [1, 3, 5], B: [2, 4, 6] };
  const teamTxt = t => t + ' 組（' + (TEAM[t] || []).map(seatTxt).join('、') + '）';

  /* ---------- 收集這台裝置的成果 ---------- */
  function openRec() {
    return new Promise(res => {
      try {
        const r = indexedDB.open('dp-recorder', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('takes', { keyPath: 'key' });
        r.onsuccess = () => res(r.result); r.onerror = () => res(null);
      } catch (e) { res(null); }
    });
  }
  async function recTakes() {
    const db = await openRec(); if (!db) return [];
    return new Promise(res => {
      try { const q = db.transaction('takes', 'readonly').objectStore('takes').getAll(); q.onsuccess = () => res(q.result || []); q.onerror = () => res([]); }
      catch (e) { res([]); }
    });
  }
  const toData = b => new Promise(res => { if (!b) return res(''); const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => res(''); fr.readAsDataURL(b); });
  /* 一次錄音的判讀：句子完整嗎、加不加 s 對嗎、哪些音要再注意（只取電腦能可靠判斷的部分） */
  function judge(t, which) {
    const pa = which === 0 ? t.pa0 : t.pa;
    if (t.mode === 'pa' && pa) {
      if (!pa.ok || pa.mismatch) return { heard: false, complete: false, miss: [], rival: false, s: null, sounds: [] };
      const W = pa.words || [], f = W[3] || {};
      const miss = W.filter((w, i) => i < 3 && w.said === 'missing').map(w => w.text);
      const sounds = [];
      W.forEach(w => { if (w.said !== 'canon' && w.said !== 'form') return; (w.phones || []).forEach(x => { if (x.s === 'bad') sounds.push(w.text + ' 的 ' + (x.g || x.p)); }); });
      return { heard: true, complete: !miss.length && f.said !== 'missing' && f.said !== 'rival', miss, rival: f.said === 'rival', s: f.said === 'form' ? 'wrong' : (f.said === 'canon' ? 'ok' : null), sounds };
    }
    if (which === 0) return null; /* 語音辨識與只看音量時，沒有留下第一次的細節 */
    if (t.mode === 'asr') {
      const r = t.r || {};
      if (!r.said) return { heard: !!(r.text), complete: false, miss: [], rival: !!r.other, s: null, sounds: [] };
      return { heard: true, complete: !(r.miss || []).length, miss: r.miss || [], rival: false, s: r.plural === false ? 'wrong' : 'ok', sounds: [] };
    }
    return { heard: (t.voiced || 0) >= 500, complete: null, miss: [], rival: false, s: null, sounds: [], volumeOnly: true };
  }
  async function gather() {
    const lbl = LS.get('lunchboxlab.v1', null);
    const keep = lbl && typeof lbl === 'object' ? {
      speed: lbl.speed || {}, groups: lbl.groups || [0, 0], absent: lbl.absent || [], boxes: lbl.boxes || {}, post: lbl.post || {},
      party: lbl.party || null, scores: lbl.scores || {}, stamps: lbl.stamps || {}, seat: lbl.seat || '', self: lbl.self || '', next: lbl.next || '',
      rubric: lbl.rubric || {}
    } : null;
    const takes = [];
    for (const t of await recTakes()) {
      if (!t || !t.blob) continue;
      takes.push({
        team: t.team, slot: t.slot, food: t.food, tries: t.tries || 0, first: t.first, pts: t.pts, mode: t.mode, at: t.at,
        j0: judge(t, 0), j1: judge(t, 1), mime: t.mime || (t.blob && t.blob.type) || '', audio: await toData(t.blob)
      });
    }
    const pub = {}; ['A', 'B'].forEach(x => { const p = LS.get('dp.rec.pub.' + x, null); if (p) pub[x] = p; });
    let dev = LS.get('dp.handin.dev', ''); if (!dev) { dev = Math.random().toString(36).slice(2, 10); LS.set('dp.handin.dev', dev); }
    return { v: VER, dev, who: LS.get('dp.handin.who', ''), at: new Date().toISOString(), page: location.pathname.split('/').slice(-2).join('/'), lbl: keep, takes, pub };
  }

  /* ---------- 形成性評量的說明（收成果頁與檔案本身共用） ---------- */
  function sentenceLevel(j) {
    if (!j) return { k: 'na', t: '無法判讀' };
    if (j.volumeOnly) return j.heard ? { k: 'na', t: '有說完（這台機器只能聽音量）' } : { k: 'low', t: '待加強：聲音太短' };
    if (!j.heard) return { k: 'low', t: '待加強：電腦沒有聽到完整的句子' };
    if (!j.complete) return { k: 'low', t: '待加強：' + (j.rival ? '食物說成別的字' : '少了 ' + j.miss.join('、')) };
    return { k: 'mid', t: '基礎：看著句型提示，能自行說出完整句子' };
  }
  function report(subs, opt) {
    opt = opt || {};
    const all = []; subs.forEach(s => (s.takes || []).forEach(t => all.push(t)));
    all.sort((a, b) => (a.team + a.slot).localeCompare(b.team + b.slot));
    let h = '<section class="hi-rep">';
    h += '<h2>形成性評量說明：組間互學（錄音站）</h2>';
    h += '<p class="hi-lead">依回饋的三個問題整理——要去哪裡、現在在哪裡、下一步怎麼做（Hattie &amp; Timperley, 2007）；結果用來調整下一節課的教學，不作為成績（Black &amp; Wiliam, 1998）。規準對應教案「捌、學習評量」。</p>';
    h += '<h3>一、要去哪裡（學習目標與規準）</h3><ul>' +
      '<li><b>目標三（應用）</b>說出 I want some ___.：待加強＝需跟隨全班才能說出；基礎＝看著句型提示能自行說出；精熟＝不看提示、十秒內說出，名詞形式正確。</li>' +
      '<li><b>目標二（了解）</b>加 s 的規則：待加強＝隨意選擇；基礎＝經提問 Can you count it? 後能改對；精熟＝能說出規則，第一次就說對。</li>' +
      '<li><b>目標五（評鑑）</b>聽了另一組的回應後，能修正自己的句子。</li></ul>';
    if (!all.length) { h += '<p class="hi-empty">還沒有錄音資料。</p></section>'; return h; }
    /* 現在在哪裡 */
    const n = all.length;
    const J = all.map(t => t.j1 || {});
    const complete = J.filter(j => j.complete).length;
    const sKnown = all.filter(t => t.j1 && t.j1.s);
    const sOk = sKnown.filter(t => t.j1.s === 'ok').length;
    const sFirstWrongFixed = all.filter(t => t.j0 && t.j0.s === 'wrong' && t.j1 && t.j1.s === 'ok');
    const sFirstOk = all.filter(t => (t.j0 ? t.j0.s : (t.tries === 1 && t.j1 ? t.j1.s : null)) === 'ok').length;
    const sStillWrong = all.filter(t => t.j1 && t.j1.s === 'wrong');
    const redo = all.filter(t => (t.tries || 0) > 1);
    const up = redo.filter(t => t.first != null && t.pts > t.first);
    h += '<h3>二、現在在哪裡（本節課的證據）</h3>';
    h += '<ul><li>共錄了 ' + n + ' 句，其中 <b>' + complete + ' 句完整</b>（四個字都說出來、食物沒有說成別的字）。</li>';
    if (sKnown.length) h += '<li>加不加 s：最後一次 <b>' + sOk + '／' + sKnown.length + ' 句正確</b>；第一次就說對 ' + sFirstOk + ' 句' + (sFirstWrongFixed.length ? '；經提醒後改對 ' + sFirstWrongFixed.length + ' 句（' + sFirstWrongFixed.map(t => food(t.food).say).join('、') + '）' : '') + '。</li>';
    h += '<li>重錄：' + redo.length + ' 句有再錄，' + up.length + ' 句分數提高' + (up.length ? '（' + up.map(t => t.team + ' 組 ' + food(t.food).say + ' ' + t.first + '→' + t.pts).join('、') + '）' : '') + '。</li></ul>';
    h += '<div class="hi-tbl"><table><thead><tr><th>組別</th><th>句子</th><th>第一次→最後</th><th>錄幾次</th><th>目標三（錄音站證據）</th><th>目標二：加不加 s</th><th>要再注意的音</th>' + (opt.audio ? '<th>聽</th>' : '') + '</tr></thead><tbody>';
    all.forEach((t, i) => {
      const f = food(t.food), j = t.j1, lv = sentenceLevel(j);
      const s2 = !j || !j.s ? '—' : j.s === 'ok' ? (t.j0 && t.j0.s === 'wrong' ? '基礎：經提醒後改對' : '說對' + (f.count ? '（可數，加 s）' : '（數不出來，不加 s）')) : '待加強：' + (f.count ? '要加 s' : '不用加 s');
      h += '<tr><td>' + esc(teamTxt(t.team)) + '</td><td>I want some ' + esc(f.say) + '.<br><small>' + esc(f.zh) + '</small></td><td>' + (t.first == null ? '—' : t.first) + ' → ' + (t.pts == null ? '—' : t.pts) + ' <small>' + starTxt(t.pts) + '</small>' + (t.first != null && t.pts > t.first ? ' <b class="hi-up">↑</b>' : '') + '</td><td>' + (t.tries || 0) + '</td><td class="lv ' + lv.k + '">' + esc(lv.t) + '</td><td>' + esc(s2) + '</td><td>' + esc(j && j.sounds && j.sounds.length ? j.sounds.slice(0, 3).join('、') : '—') + '</td>' +
        (opt.audio ? '<td>' + (t.audio ? '<audio controls preload="none" src="' + t.audio + '"></audio>' : '—') + '</td>' : '') + '</tr>';
    });
    h += '</tbody></table></div>';
    /* 下一步 */
    const next = [];
    const lowT = all.filter(t => !(t.j1 && t.j1.complete) && !(t.j1 && t.j1.volumeOnly));
    if (lowT.length) next.push('<b>句子不完整（' + lowT.length + ' 句）</b>：下一節開頭再用句型卡 I want some ___. 示範—全班跟讀—個別說，逐步撤除提示（漸進釋責，Pearson &amp; Gallagher, 1983）。');
    if (sStillWrong.length) next.push('<b>加不加 s 仍說錯（' + sStillWrong.map(t => food(t.food).say).join('、') + '）</b>：用 Can you count it? 對照一樣數得出來、一樣數不出來的食物，再帶量詞（a bowl of rice → two bowls of rice），請學生自己說出規則。');
    if (sFirstWrongFixed.length) next.push('<b>經提醒後能改對</b>：已達目標二「基礎」；下一步請學生不經提醒、先說出規則再說句子，朝「精熟」前進。');
    const snd = {}; all.forEach(t => [t.j0, t.j1].forEach(j => j && (j.sounds || []).forEach(x => { snd[x] = (snd[x] || 0) + 1; })));
    const topS = Object.entries(snd).sort((a, b) => b[1] - a[1]).slice(0, 4);
    if (topS.length) next.push('<b>最常被提醒的音</b>：' + topS.map(x => esc(x[0]) + '（' + x[1] + ' 次）').join('、') + '。暖身時用十秒示範與跟讀，請以教師聆聽確認。');
    if (redo.length && !up.length) next.push('<b>重錄但分數沒有提高</b>：互評時請另一組說出「哪一個字」要改，回饋要具體，修正才有方向。');
    if (!lowT.length && !sStillWrong.length) next.push('<b>錄音站的句子都完整、名詞形式正確</b>：已有目標三「基礎」的證據；精熟（不看提示、十秒內）請以 Speed Round 與離場句確認，可延伸為兩樣食物：I want some rice and samosas.');
    h += '<h3>三、下一步（教學調整）</h3><ol>' + next.map(x => '<li>' + x + '</li>').join('') + '</ol>';
    h += '<p class="hi-note"><b>判讀限制：</b>電腦的分數只作形成性參考。較能相信的是：少字、說成別的食物、加不加 s、字尾 k／s／sh 沒說；r／l、m／n、母音不準可能抓不到，請以教師聆聽為準。錄音站畫面上有句型提示，所以只能作為目標三「基礎」的證據。</p>';
    h += '</section>';
    return h;
  }
  /* Lunch Box Lab 的紀錄（Speed Round、Spin 自評、Party Menu） */
  function lblReport(subs) {
    const L = subs.map(s => s.lbl).filter(Boolean); if (!L.length) return '';
    let h = '<section class="hi-rep"><h2>形成性評量說明：教師導學與組內共學（Lunch Box Lab）</h2>';
    /* Speed Round：取開口次數最多的那份（通常是老師的電腦） */
    const sp = L.map(l => l.speed || {}).sort((a, b) => Object.values(b).reduce((s, x) => s + (x.t || 0), 0) - Object.values(a).reduce((s, x) => s + (x.t || 0), 0))[0] || {};
    const spN = Object.values(sp).reduce((s, x) => s + (x.t || 0), 0);
    if (spN) {
      h += '<h3>Speed Round（目標三：十秒內說出）</h3><div class="hi-tbl"><table><thead><tr><th>座號</th><th>說對／輪到</th><th>表現</th></tr></thead><tbody>';
      [1, 2, 3, 4, 5, 6].forEach(n => {
        const x = sp[n] || { ok: 0, t: 0 };
        const lv = !x.t ? '還沒輪到：下一節優先請他開口' : x.ok === x.t ? '每次都在十秒內說對' : x.ok ? '有說對，也有需要再練的一次' : '十秒內還說不出來：先看句型提示跟讀';
        h += '<tr><td>' + esc(seatTxt(n)) + '</td><td>' + x.ok + '／' + x.t + '</td><td>' + lv + '</td></tr>';
      });
      h += '</tbody></table></div><p class="hi-note">Speed Round 畫面上仍有 I want some ___. 的句型；是否達「不看提示」的精熟，請搭配離場句判斷。</p>';
    }
    /* Spin 課前、課後自評 */
    const bx = {}, po = {}; L.forEach(l => { Object.assign(bx, l.boxes || {}); Object.assign(po, l.post || {}); });
    const MK = { 1: '還不熟', 2: '有點熟', 3: '會了' };
    const ws = Object.keys(bx).filter(w => po[w]);
    if (Object.keys(bx).length) {
      const upW = ws.filter(w => po[w] > bx[w]), still = Object.keys(bx).filter(w => (po[w] || bx[w]) === 1);
      h += '<h3>全班自評（Spin 課前→下課前，目標一）</h3><p>課前比了 ' + Object.keys(bx).length + ' 個字' + (ws.length ? '，下課前再比 ' + ws.length + ' 個：' + (upW.length ? '進步 ' + upW.map(w => w + '（' + MK[bx[w]] + '→' + MK[po[w]] + '）').join('、') : '沒有變化') : '，下課前還沒有再比') + '。' + (still.length ? '仍「還不熟」：' + esc(still.join('、')) + '，下一節 Wordwall 與暖身優先複習。' : '') + '</p>';
    }
    /* Party Menu 第一次就選對（目標二） */
    const pm = L.filter(l => l.party && l.party.foods);
    if (pm.length) {
      h += '<h3>Party Menu（目標二、目標六）</h3><ul>' + pm.map(l => {
        const sc = l.scores || {};
        return '<li>' + esc(l.party.group ? l.party.group + ' 組' : '一組') + '選了 ' + esc(l.party.foods.join('、')) + (sc.partyTotal ? '；第一次就選對 ' + (sc.partyFirst || 0) + '／' + sc.partyTotal + ' 樣' : '') + (l.party.foods.some(f => ['naan', 'curry', 'samosa'].includes(f)) ? '；有選印度食物' : '') + '。</li>';
      }).join('') + '</ul>';
    }
    const self = L.filter(l => l.seat && l.self);
    if (self.length) h += '<h3>結果卡自評</h3><ul>' + self.map(l => '<li>' + esc(seatTxt(l.seat)) + '：' + esc({ '✔': '會了，可以教別人', '△': '大部分會', '?': '還需要幫忙' }[l.self] || l.self) + (l.next ? '；下一步想：' + esc(l.next) : '') + '</li>').join('') + '</ul>';
    h += '</section>';
    return h;
  }
  const CSS = '.hi-rep{max-width:1100px;margin:0 auto 28px;line-height:1.6}.hi-rep h2{font-size:22px;margin:18px 0 6px}.hi-rep h3{font-size:18px;margin:16px 0 4px}' +
    '.hi-lead,.hi-note{color:inherit;opacity:.85}.hi-note{font-size:14px}.hi-tbl{overflow-x:auto}.hi-rep table{border-collapse:collapse;width:100%;font-size:15px}' +
    '.hi-rep th,.hi-rep td{border:1px solid rgba(127,127,127,.45);padding:6px 8px;text-align:left;vertical-align:top}.hi-rep th{background:rgba(127,127,127,.15)}' +
    '.hi-rep td.lv.low{color:#B3261E;font-weight:700}.hi-rep td.lv.mid{color:#1B6E3A;font-weight:700}.hi-up{color:#1B6E3A}.hi-rep audio{height:34px;max-width:220px}';

  /* ---------- 檔案（一頁網頁，點開就能看；收成果頁讀裡面的資料） ---------- */
  function fileHtml(d) {
    const who = d.who ? (d.who === 'T' ? '老師的電腦' : /^\d$/.test(d.who) ? d.who + ' 號' : d.who + ' 組') : '一台裝置';
    const meta = Object.assign({}, d, { takes: d.takes.map(t => Object.assign({}, t, { audio: undefined })) });
    const subs = [d];
    return '<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>' + esc(who) + ' 的成果 ' + esc(hm(d.at)) + '</title><style>body{font:16px/1.6 system-ui,-apple-system,"PingFang TC","Microsoft JhengHei",sans-serif;margin:0;padding:16px;color:#1d1d1f;background:#fff}h1{font-size:24px;max-width:1100px;margin:0 auto 4px}.sub{max-width:1100px;margin:0 auto 12px;opacity:.75}' + CSS + '</style></head><body>' +
      '<h1>📤 ' + esc(who) + ' 交給老師的成果</h1><p class="sub">交出時間 ' + esc(hm(d.at)) + '｜錄音 ' + d.takes.length + ' 句｜這個檔案可以直接看；老師也可以在「收成果」頁加入全班的檔案一起整理。</p>' +
      report(subs, { audio: true }) + lblReport(subs) +
      '<scr'+'ipt type="application/json" id="lbl-handin">' + JSON.stringify(meta).replace(/</g, '\\u003c') + '<\/script>' +
      '<scr'+'ipt type="application/json" id="lbl-handin-audio">' + JSON.stringify(d.takes.map(t => t.audio || '')).replace(/</g, '\\u003c') + '<\/script>' +
      '</body></html>';
  }
  function parseFile(text) {
    try {
      const doc = new DOMParser().parseFromString(text, 'text/html');
      const m = doc.getElementById('lbl-handin'); if (!m) return null;
      const d = JSON.parse(m.textContent); const a = doc.getElementById('lbl-handin-audio'); const au = a ? JSON.parse(a.textContent) : [];
      (d.takes || []).forEach((t, i) => { t.audio = au[i] || ''; });
      return d && d.v ? d : null;
    } catch (e) { return null; }
  }

  /* ---------- 自動交給老師（115.12.17） ----------
     老師在收成果頁設定好「自動收集網址」（她自己 Google 帳號裡的 Apps Script，diwali-party/collect-server.gs），
     網址跟著學生入口的 QR code 到每一台 iPad（dp.links.c）。之後這台裝置每 15 秒看一次有沒有新成果，有就自己送出，
     學生不用按任何按鈕（減少與學習無關的操作負荷：Sweller, 1988）。沒有設定網址時什麼都不送。 */
  const CRX = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/;
  function endpoint() { const o = LS.get('dp.links', {}) || {}; return CRX.test(o.c || '') ? o.c : ''; }
  function autoWho(d) {
    const w = LS.get('dp.handin.who', '') || LS.get('dp.rec.team', '');
    if (w) return w;
    const l = d.lbl || {};
    if (l.party && /^[AB]$/.test(l.party.group)) return l.party.group;
    if (/^[1-6]$/.test(String(l.seat || ''))) return String(l.seat);
    return '';
  }
  function hasWork(d) {
    if (d.takes.length) return true; const l = d.lbl; if (!l) return false;
    return Object.keys(l.speed || {}).length || Object.keys(l.boxes || {}).length || Object.keys(l.post || {}).length || !!l.party || !!l.self;
  }
  function fp(d) {
    const s = JSON.stringify({ w: d.who, l: d.lbl, p: d.pub, t: d.takes.map(t => [t.team, t.slot, t.food, t.tries, t.pts, t.at]) });
    let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + s.length;
  }
  let syncing = false, autoOn = false;
  const status = { state: '', at: LS.get('dp.handin.sentAt', '') };
  async function sync(force) {
    const ep = endpoint(); if (!ep || syncing) return false;
    syncing = true;
    try {
      const d = await gather(); d.who = autoWho(d); d.auto = true;
      if (!hasWork(d)) return false;
      const f = fp(d); if (!force && f === LS.get('dp.handin.sent', '')) return false;
      status.state = 'sending'; paint();
      await fetch(ep, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d) });
      LS.set('dp.handin.sent', f); LS.set('dp.handin.sentAt', d.at); status.state = 'ok'; status.at = d.at; paint(); return true;
    } catch (e) { status.state = 'fail'; paint(); return false; }
    finally { syncing = false; }
  }
  let soonT = 0;
  function soon() { clearTimeout(soonT); soonT = setTimeout(() => sync(), 1200); }
  function auto() {
    if (autoOn) return; autoOn = true;
    setTimeout(() => sync(), 2500); setInterval(() => sync(), 15000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') sync(); });
    window.addEventListener('online', () => sync());
    paint();
  }
  function label() {
    if (!endpoint()) return '📤 交給老師';
    if (status.state === 'fail') return '📤 交給老師（自動送出失敗，可按這裡）';
    return status.at ? '✓ 自動交出 ' + hm(status.at).split(' ')[1] : '✓ 自動交給老師';
  }
  function paint() {
    document.querySelectorAll('.hi-fab,[data-handin]').forEach(b => {
      const t = label(); if (b.classList.contains('hi-fab')) b.textContent = t;
      else b.textContent = endpoint() ? (status.state === 'fail' ? '📤 交給老師' : '✓ 自動交出') : '📤 交給老師';
      b.title = endpoint() ? '這台的成果會自動交給老師' + (status.at ? '（上次 ' + hm(status.at) + '）' : '') + '；按這裡可以另外傳一份檔案' : '把這台的成果交給老師';
    });
  }

  /* ---------- 介面 ---------- */
  function css() {
    if (document.getElementById('hi-css')) return;
    const s = document.createElement('style'); s.id = 'hi-css';
    s.textContent = '.hi-fab{position:fixed;left:calc(12px + env(safe-area-inset-left,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:90;font:800 17px/1 system-ui,-apple-system,"PingFang TC",sans-serif;padding:12px 18px;border-radius:999px;border:3px solid #2C0C3A;background:#FFC83D;color:#2C0C3A;box-shadow:0 4px 0 #2C0C3A;cursor:pointer}' +
      '.hi-fab:active{transform:translateY(3px);box-shadow:0 1px 0 #2C0C3A}.hi-fab:focus-visible{outline:4px solid #fff;outline-offset:2px}' +
      '.hi-dlg{position:fixed;inset:0;z-index:200;background:rgba(20,10,30,.55);display:flex;align-items:center;justify-content:center;padding:16px}' +
      '.hi-box{background:#FFFBF0;color:#2C0C3A;border:4px solid #2C0C3A;border-radius:22px;max-width:520px;width:100%;padding:20px 22px;font:600 17px/1.5 system-ui,-apple-system,"PingFang TC",sans-serif;box-shadow:0 8px 0 #2C0C3A}' +
      '.hi-box h2{margin:0 0 6px;font-size:24px}.hi-box p{margin:6px 0}.hi-who{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:10px 0}' +
      '.hi-who button,.hi-act button{font:800 17px/1.2 inherit;padding:12px 8px;border-radius:14px;border:3px solid #2C0C3A;background:#fff;color:#2C0C3A;cursor:pointer}' +
      '.hi-who button[aria-pressed="true"]{background:#FFC83D}.hi-act{display:flex;gap:10px;justify-content:flex-end;margin-top:12px;flex-wrap:wrap}.hi-act .go{background:#2C0C3A;color:#fff}' +
      '.hi-msg{min-height:1.5em;color:#6B2C74}@media print{.hi-fab,.hi-dlg{display:none!important}}';
    document.head.appendChild(s);
  }
  async function deliver(d) {
    const who = d.who === 'T' ? 'teacher' : /^\d$/.test(d.who) ? 'seat' + d.who : d.who ? 'team' + d.who : 'device';
    const t = new Date(d.at), p2 = x => String(x).padStart(2, '0');
    const name = 'handin_' + who + '_' + p2(t.getMonth() + 1) + p2(t.getDate()) + '-' + p2(t.getHours()) + p2(t.getMinutes()) + '.html';
    const file = new File([fileHtml(d)], name, { type: 'text/html' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return 'shared'; }
    } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
    const u = URL.createObjectURL(file); const a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 60000); return 'saved';
  }
  function open() {
    css();
    const old = document.querySelector('.hi-dlg'); if (old) old.remove();
    let who = LS.get('dp.handin.who', '') || LS.get('dp.rec.team', '') || '';
    const prev = document.activeElement;
    const w = document.createElement('div'); w.className = 'hi-dlg'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-labelledby', 'hi-t');
    const opts = [['A', 'A 組'], ['B', 'B 組'], ['T', '老師電腦'], ['1', '1 號'], ['2', '2 號'], ['3', '3 號'], ['4', '4 號'], ['5', '5 號'], ['6', '6 號']];
    w.innerHTML = '<div class="hi-box"><h2 id="hi-t">📤 交給老師</h2><p>這台是誰的？</p><div class="hi-who">' +
      opts.map(([k, t]) => '<button type="button" data-k="' + k + '" aria-pressed="' + (who === k) + '">' + esc(t + (/^\d$/.test(k) && nameOf(k) ? ' ' + nameOf(k) : '')) + '</button>').join('') +
      '</div><p>' + (endpoint() ? '這台的成果<b>已經會自動交給老師</b>，不用再傳。選好這台是誰的，老師那邊就看得到名字。若要另外留一份，按「傳給老師」→ 選 AirDrop 或 LINE。' : '按「傳給老師」→ 選 <b>AirDrop</b> 或 <b>LINE</b>，傳到老師的 iPad 或電腦。老師點開檔案就能看分數、聽錄音。') + '</p><p class="hi-msg" role="status"></p>' +
      '<div class="hi-act"><button type="button" class="no">先不要</button><button type="button" class="go">傳給老師</button></div></div>';
    document.body.appendChild(w);
    const msg = w.querySelector('.hi-msg');
    const close = () => { w.remove(); if (prev && prev.focus) prev.focus(); };
    w.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { who = b.dataset.k; LS.set('dp.handin.who', who); soon(); w.querySelectorAll('[data-k]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
    w.querySelector('.no').onclick = close;
    w.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    w.addEventListener('click', e => { if (e.target === w) close(); });
    const go = w.querySelector('.go');
    go.onclick = async () => {
      if (!who) { msg.textContent = '先選這台是誰的。'; return; }
      go.disabled = true; msg.textContent = '整理中…';
      try {
        const d = await gather(); d.who = who;
        if (!d.takes.length && !d.lbl) { msg.textContent = '這台裝置還沒有成果可以交。'; go.disabled = false; return; }
        const r = await deliver(d);
        msg.textContent = r === 'shared' ? '✓ 已送出。' : r === 'saved' ? '✓ 已存成檔案，請用 AirDrop 或 LINE 傳給老師。' : '還沒有送出，可以再按一次。';
        if (r !== 'cancel') LS.set('dp.handin.last', d.at);
      } catch (e) { msg.textContent = '整理不了：' + (e && e.message || e); }
      go.disabled = false;
    };
    w.querySelector('[aria-pressed="true"]') ? w.querySelector('[aria-pressed="true"]').focus() : go.focus();
  }
  /* 浮動按鈕（嵌在上課簡報裡、列印時不出現） */
  /* 115.12.26 管理者：「這些都不用傳給老師，太複雜」——學生頁面不再出現「交給老師」的按鈕。
     收成果頁（collect.html）和自動收集的程式都還在，老師要用再把 HANDIN_UI 改回 true。 */
  const HANDIN_UI = false;
  function fab() {
    if (!HANDIN_UI) return;
    let inFrame = false; try { inFrame = window.self !== window.top; } catch (e) { inFrame = true; }
    if (inFrame || document.querySelector('.hi-fab')) return;
    css(); const b = document.createElement('button'); b.type = 'button'; b.className = 'hi-fab'; b.textContent = '📤 交給老師';
    b.onclick = open; document.body.appendChild(b); paint(); return b;
  }
  function button(el) { if (!el) return; if (!HANDIN_UI) { el.hidden = true; el.style.display = 'none'; return; } el.setAttribute('data-handin', ''); el.addEventListener('click', open); paint(); }
  window.LBLHandin = { gather, report, lblReport, fileHtml, parseFile, open, fab, button, judge, food, nameOf, seatTxt, teamTxt, CSS, VER, sync, soon, endpoint, autoWho, hasWork, CRX };
  /* 自動交出：老師的收成果頁本身不送；其他頁有設定網址就開始 */
  if (!/collect\.html$/.test(location.pathname)) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto(); }
  if (document.currentScript && document.currentScript.dataset.fab === '1') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fab); else fab();
  }
})();
