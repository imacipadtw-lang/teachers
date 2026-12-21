/* 合理員額支援鐘點（115.11.29 管理者：12/19 運動會（週六）合理員額老師到校支援，要給支援的鐘點費，列在合理員額經費同一本清冊）。
 * 執行：node daike-calendar/tests/support.js（第二段網頁測試要先 cd daike-calendar && python3 -m http.server 8765 &，沒開伺服器就只跑第一段） */
const fs = require("fs"), path = require("path"), assert = require("assert");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const i = html.indexOf("var PAY = (function"), j = html.indexOf("})();", i) + 5;
const PAY = new Function(html.slice(i, j) + "; return PAY;")();
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log("  ✓ " + m); };
const T = "甲老師", U = "丙老師";
const tt = { "五|5|六甲": { subject: "視覺藝術", teachers: [T] }, "五|3|一甲": { subject: "視覺藝術", teachers: [T] }, "五|3|二甲": { subject: "視覺藝術", teachers: [T] }, "五|3|低年級": { subject: "視覺藝術", teachers: [T] },
  "四|1|三甲": { subject: "自然", teachers: [U] } };
const tSlot = { ["五|5|" + T]: ["六甲"], ["五|3|" + T]: ["一甲", "二甲"], ["四|1|" + U]: ["三甲"] };
const base = { events: [], meta: { tt, tSlot }, heli: [T, U], off: { "2026-12-24": { name: "運動會補休", kind: "補假", scope: "全天" }, "2026-12-25": { name: "行憲紀念日", kind: "國定假日", scope: "全天" } },
  term: { from: "2026-08-31", to: "2027-01-20" }, rateSub: 405, rateComb: 608 };
const run = o => PAY.heli(Object.assign({}, base, o), "2026-12");
const R0 = run({}), t0 = R0.T.find(t => t.name === T), u0 = R0.T.find(t => t.name === U);
// 12 月：週五 4、11、18、25 → 25 日國定假日照給；甲每週五 1＋1.5＝2.5 節 → 4 週 10 節；丙週四 3、10、17、24、31 → 24 日補假不計＝4 節
ok(t0.units === 10 && u0.units === 4, "沒有支援：甲 10 節、丙 4 節（12/24 補假不計，照現在規則）");
const sup = { "2026-12-19": [{ name: "運動會", who: T, n: 3 }, { name: "運動會", who: U, n: 2 }] };
const R1 = run({ support: sup }), t1 = R1.T.find(t => t.name === T), u1 = R1.T.find(t => t.name === U);
ok(t1.units === 13 && t1.pay === 13 && t1.amt === 13 * 405, "甲 12/19 支援 3 節：10＋3＝13 節，5,265 元");
ok(u1.units === 6 && u1.amt === 6 * 405, "丙 12/19 支援 2 節：4＋2＝6 節（兩人節數不同）");
const ls = t1.L.filter(l => l.date === "2026-12-19");
ok(ls.length === 3 && ls.every(l => l.sup && l.st === "self" && l.w === 1 && l.cls === "全校" && l.subject === "運動會支援"), "支援節：每節 1 節、班級「全校」、科目「運動會支援」");
ok(/運動會支援鐘點（管理者登記 3 節，第 1／3 節）/.test(ls[0].why) && t1.supN === 3, "明細寫「運動會支援鐘點（管理者登記 3 節，第 1／3 節）」");
ok(R1.total === R1.lessonSum && R1.total === (13 + 6) * 405, "依老師合計＝逐節重算（含支援）");
// 115.12.21：補假（運動會補休）＋同月有那位老師的運動會支援鐘點＝管理者已決定不計，不再問「要不要照給」
ok(R0.warn.some(w => /丙老師 有 1 節遇到停課/.test(w)), "沒有支援時：丙 12/24 補假仍提醒「請確認要不要照給」");
ok(!R1.warn.some(w => /丙老師 有 \d+ 節遇到停課/.test(w)) && u1.units === 6, "有 12/19 運動會支援：12/24 運動會補休不再提醒，金額照樣不計（丙 6 節）");
ok(u1.L.some(l => l.date === "2026-12-24" && l.st === "off" && l.dec && /補假，不計；運動會當天已另給支援鐘點/.test(l.why)), "明細寫「運動會補休（補假，不計；運動會當天已另給支援鐘點）」");
const R1b = run({ support: { "2026-12-19": [{ name: "校慶", who: U, n: 2 }] } });
ok(R1b.warn.some(w => /丙老師 有 1 節遇到停課/.test(w)), "支援名稱和補假無關（校慶）：照樣提醒");
// 和合班 .5 一起進位：甲改成只有 2 週五（假設只到 12/11）→ 2.5×2＝5＋支援 1＝6；用 11 月測 .5 進位
const R2 = PAY.heli(Object.assign({}, base, { support: { "2026-11-28": [{ name: "校慶", who: T, n: 1 }] } }), "2026-11"), t2 = R2.T.find(t => t.name === T);
ok(t2.units === 11 && t2.pay === 11, "11 月甲 4 個週五 10 節＋支援 1 節＝11 節");
const R3 = PAY.heli(Object.assign({}, base, { term: { from: "2026-08-31", to: "2026-11-13" }, support: { "2026-11-07": [{ name: "校慶", who: T, n: 1 }] } }), "2026-11"), t3 = R3.T.find(t => t.name === T);
ok(t3.units === 6 && t3.pay === 6, "2 個週五 2.5×2＝5 節＋支援 1 節＝6 節");
const R3b = PAY.heli(Object.assign({}, base, { term: { from: "2026-08-31", to: "2026-11-06" }, support: { "2026-11-07": [{ name: "校慶", who: T, n: 1 }] } }), "2026-11");
ok(R3b.T.find(t => t.name === T).units === 2.5, "支援日在學期外：不計");
const R3c = PAY.heli(Object.assign({}, base, { term: { from: "2026-08-31", to: "2026-11-06" }, support: { "2026-11-05": [{ name: "校慶", who: T, n: 1 }] } }), "2026-11"), t3c = R3c.T.find(t => t.name === T);
ok(t3c.units === 3.5 && t3c.pay === 4, "1 個週五 2.5＋支援 1＝3.5 節，月加總後進位 4 節");
// 請假、調課不會對到支援節
const lv = { type: "leave", who: T, other: "乙老師", date: "2026-12-19", period: "1", cls: "全校", subject: "運動會支援", rate: 405, id: "代-T1" };
const R4 = run({ support: sup, events: [lv] }), t4 = R4.T.find(t => t.name === T);
ok(t4.units === 13 && R4.warn.some(w => /對不到合理員額課表上的課/.test(w)), "支援節不會被請假代課對到（照算，並提醒那筆請假對不到課表）");
const ab = { type: "absent", who: T, date: "2026-12-19", scope: "全天", leaveType: "事假" };
ok(run({ support: sup, events: [ab] }).T.find(t => t.name === T).units === 13, "假單整天請假也不會把支援節變成「請假未安排」");
// 支援的不是合理員額老師
const R5 = run({ support: { "2026-12-19": [{ name: "運動會", who: "丁老師", n: 2 }] } });
ok(R5.total === R0.total && R5.warn.some(w => /丁老師」不是合理員額代課教師/.test(w)), "登記的不是合理員額老師：不計，提醒另案處理");
// 只算一位老師（only）時不重複提醒
ok(!PAY.heli(Object.assign({}, base, { support: { "2026-12-19": [{ name: "運動會", who: "丁老師", n: 2 }] } }), "2026-12", T).warn.some(w => /丁老師/.test(w)), "只算一位老師時不重複提醒");
// 國定假日當天支援照算（支援是管理者另外排的）
ok(run({ support: { "2026-12-25": [{ name: "行憲紀念日活動", who: U, n: 2 }] } }).T.find(t => t.name === U).units === 6, "支援日不受當天假日影響");
// groups(): 本人清冊列出支援節、counted
const G = PAY.groups(R1), g = G.find(x => x.kind === "本人" && x.name === T);
ok(g.rows.filter(r => /支援鐘點/.test(r.note) && r.counted).length === 3 && g.units === 13, "印領清冊／明細：支援節列在本人那一組並計入");
console.log(`✓ PAY 支援鐘點 ${n} 項全部通過`);

/* 第二段：網頁（示範模式）——系統設定假日表的類型、範圍選單、存檔檢查、報帳前檢查、年曆 */
(async () => {
  let chromium; try { ({ chromium } = require("playwright")); } catch (e) { console.log("（沒有 Playwright，略過網頁測試）"); return; }
  const http = require("http"), up = await new Promise(r => http.get("http://127.0.0.1:8765/index.html", res => { res.resume(); r(res.statusCode === 200); }).on("error", () => r(false)));
  if (!up) { console.log("（沒有開 8765 伺服器，略過網頁測試）"); return; }
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto("http://127.0.0.1:8765/index.html?demo=1");
  await p.waitForSelector('#name option:not([value=""])', { state: "attached" });
  await p.selectOption("#name", "王教務"); await p.fill("#pw", "demo"); await p.click("#loginForm button[type=submit]");
  await p.waitForTimeout(2500);
  const r = await p.evaluate(async () => {
    await ensureMeta();
    if(!(state.heli || []).length) state.heli = (state.meta.teachers || []).slice(0, 2);   // 示範資料沒有合理員額老師：借兩位
    const H = state.heli, A = H[0], B = H[1] || H[0];
    state.offRows = (state.offRows || []).concat([
      { "日期": "2026/12/19", "名稱": "運動會", "類型": "合理員額支援鐘點（照常上課）", "範圍": `${A} 3節`, "備註": "" },
      { "日期": "2026/12/19", "名稱": "運動會", "類型": "合理員額支援鐘點（照常上課）", "範圍": `${B} 2節`, "備註": "" }]);
    const sm = supportMap(), txt = supportText("2026-12-19");
    renderSettings();
    const sel = [...document.querySelectorAll('#offTbl tbody tr')].map(tr => tr.querySelector('[data-c="範圍"]')).find(s => s.value === `${A} 3節`);
    const hasOpts = !!sel && [...sel.options].some(o => o.value === `${B} 8節`) && [...sel.querySelectorAll("optgroup")].some(g => /支援幾節/.test(g.label));
    const kindOpt = !!sel && [...sel.closest("tr").querySelector('[data-c="類型"]').options].some(o => o.value === "合理員額支援鐘點（照常上課）");
    // 存檔檢查（示範模式按鈕停用：打開來測）
    let sent = null; window.saveSetting = (d) => { sent = d; };
    const save = $("#offSave"); save.disabled = false; save.click(); const msg1 = $("#offMsg").textContent, ok1 = !!sent;
    // 支援的範圍配錯類型
    sent = null; sel.closest("tr").querySelector('[data-c="類型"]').value = "國定假日"; save.click(); const msg2 = $("#offMsg").textContent, ok2 = !sent && /類型請選「合理員額支援鐘點/.test(msg2);
    // 支援類型配全天
    sel.closest("tr").querySelector('[data-c="類型"]').value = "合理員額支援鐘點（照常上課）"; sel.value = "全天"; sent = null; save.click(); const msg3 = $("#offMsg").textContent, ok3 = !sent && /範圍請選「老師 幾節」/.test(msg3);
    // 同一天同一位老師兩列
    sel.value = `${B} 1節`; sent = null; save.click(); const msg4 = $("#offMsg").textContent, ok4 = !sent && (A === B || /出現兩列/.test(msg4));
    // 報帳前檢查、合理員額
    const C = reportChecks("2026-12", state.events), info = C.some(c => /本月合理員額支援鐘點/.test(c.text || c.msg || JSON.stringify(c)));
    const Hd = heliOf(state.events, "2026-12"), tA = Hd.T.find(t => t.name === A);
    return { sm, txt, hasOpts, kindOpt, ok1, msg1, ok2, ok3, msg3, ok4, msg4, info, supN: tA && tA.supN, note: tA ? supNote(tA) : "" };
  });
  console.log(JSON.stringify(r, null, 1), errs.length ? errs : "no errors");
  const pass = r.txt && r.hasOpts && r.kindOpt && r.ok1 && r.ok2 && r.ok3 && r.ok4 && r.info && r.supN >= 2 && /含支援鐘點/.test(r.note) && !errs.length;
  await b.close();
  if (!pass) { console.log("✗ 網頁測試有沒通過的"); process.exit(1); }
  console.log("✓ 網頁測試全部通過");
})();
