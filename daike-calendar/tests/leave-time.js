/* 115.12.8 管理者：「不知道幾點這個我貼上的比對資料都有，請確實比對；我們的上課時間您有，請確實核對。
 * 該老師第二節應該是可以，因為他請假是 13:30～16:00。」
 * 用人事差勤的請假時間＋節次時間判斷某一節在不在學校（CF.leaveAt），以及請假比對 ③（代課的人那個時間自己也請假）。
 * 執行：node daike-calendar/tests/leave-time.js（第二段網頁測試要先 cd daike-calendar && python3 -m http.server 8765 &） */
const fs = require("fs"), path = require("path"), assert = require("assert");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const grab = (start) => { const i = html.indexOf(start), j = html.indexOf("})();", i) + 5; return html.slice(i, j); };
const { CF, HR } = new Function(grab("var CF = (function") + grab("var HR = (function") + "; return { CF, HR };")();
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log("  ✓ " + m); };

const A = "甲老師", B = "乙老師", C = "丙老師", D = "12-15";
const day = "2026-12-15";   // 星期二
const tt = { "二|2|三甲": { subject: "國語", teachers: [A] }, "二|5|中年級": { subject: "體育", teachers: [A] }, "二|5|三甲": { subject: "體育", teachers: [A] },
  "二|2|四甲": { subject: "數學", teachers: [B] }, "二|6|五甲": { subject: "自然", teachers: [C] } };
const tSlot = { ["二|2|" + A]: ["三甲"], ["二|5|" + A]: ["中年級", "三甲"], ["二|2|" + B]: ["四甲"], ["二|6|" + C]: ["五甲"] };
const times = HR.periodTimes(HR.DEF_TIMES);
const leave5 = { type: "leave", id: "代-11512005", who: A, other: C, date: day, period: "5", cls: "中年級", subject: "體育", leaveType: "公假" };
const sub5 = { type: "sub", id: "代-11512005", who: C, other: A, date: day, period: "5", cls: "中年級", subject: "體育" };
const base = { tt, tSlot, has: true, off: {}, ev: [leave5, sub5], times };
const hrA = { [A + "|" + day]: [{ from: 13 * 60 + 30, to: 16 * 60, leaveType: "公假" }] };

ok(times.length === 7 && times[1].from === 9 * 60 + 30 && times[4].from === 13 * 60 + 30, "節次時間：第 2 節 09:30、第 5 節 13:30（和學校作息一樣）");
// 沒有人事差勤的請假時間：代課單上的請假整天都算（舊規則，保守）
ok(CF.leaveAt(Object.assign({}, base), A, day, "2").length === 1, "沒有請假時間：第 2 節也算請假（不知道幾點離校）");
// 有人事差勤 13:30～16:00：第 2 節可以排，第 5、6、7 節不行
const ctx = Object.assign({}, base, { hr: hrA });
ok(CF.leaveAt(ctx, A, day, "2").length === 0, "人事差勤 13:30～16:00：第 2 節（09:30～10:10）不算請假");
ok(CF.leaveAt(ctx, A, day, "4").length === 0, "第 4 節（11:20～12:00）不算請假");
ok(CF.leaveAt(ctx, A, day, "5").length > 0 && CF.leaveAt(ctx, A, day, "6").length > 0 && CF.leaveAt(ctx, A, day, "7").length > 0, "第 5、6、7 節算請假");
// 管理者截圖的情形：甲老師第 2 節和別人調課 → 不再被擋
const sw = { teacher: B, partner: A, cls: "四甲", fromDate: day, fromPeriod: "2", toDate: "2026-12-16", toPeriod: "3" };
ok(!CF.swap(sw, ctx).some(m => /甲老師在.*有請假紀錄/.test(m)), "調課：甲老師 12/15 第 2 節來上課，不會被擋（有請假時間）");
ok(CF.swap(sw, Object.assign({}, base)).some(m => /甲老師在.*有請假紀錄/.test(m)), "沒有請假時間時照舊擋下（不知道幾點離校）");
// 115.12.8 晚：整張單的檢查（CF.checkAll：網站存檔前、照片辨識、後端存檔都用這個）也要用人事差勤的時間——
// 之前 checkAll 自己做一份 ctx 時漏了 hr、times，照片辨識的調課第 2 節還是被當成整天請假擋下（警示下面也沒有詳情）
const all1 = CF.checkAll(ctx, { swaps: [sw] })[0].msgs;
ok(!all1.some(m => /甲老師在.*有請假紀錄/.test(m)), "整張單的檢查（checkAll）：甲老師 12/15 第 2 節調課不會被擋");
ok(CF.checkAll(Object.assign({}, base), { swaps: [sw] })[0].msgs.some(m => /甲老師在.*有請假紀錄/.test(m)), "checkAll 沒有請假時間時照舊擋下");
const sw5 = Object.assign({}, sw, { fromPeriod: "5", cls: "三甲" });
ok(CF.checkAll(ctx, { swaps: [sw5] })[0].msgs.some(m => m.indexOf("甲老師在12/15（二）有請假紀錄（人事差勤：公假 13:30～16:00）") === 0), "checkAll：第 5 節（13:30 起）照樣擋，訊息寫出人事差勤時間");
// 代課：請甲老師代第 6 節（14:20～15:00）→ 擋下，訊息寫出人事差勤的時間
const s6 = CF.sub({ leaver: C, date: day, period: "6", cls: "五甲", sub: A }, ctx);
ok(s6.indexOf("代課老師甲老師在12/15（二）有請假紀錄（人事差勤：公假 13:30～16:00）") >= 0, "代第 6 節：擋下，訊息寫「有請假紀錄（人事差勤：公假 13:30～16:00）」");
const s2 = CF.sub({ leaver: B, date: day, period: "2", cls: "四甲", sub: C }, ctx);
ok(!s2.some(m => /請假/.test(m)), "丙老師代第 2 節：沒問題");
// 只有人事差勤、系統還沒有任何紀錄的老師：和請假時間重疊的節次也算
const hrB = { [B + "|" + day]: [{ from: 8 * 60 + 30, to: 9 * 60 + 30, leaveType: "加班補休" }] };
const c2 = Object.assign({}, base, { hr: hrB });
ok(CF.leaveAt(c2, B, day, "1").some(e => e.type === "hr") && !CF.leaveAt(c2, B, day, "2").length, "人事差勤 08:30～09:30：第 1 節算請假、第 2 節（09:30 起）不算");
ok(CF.leaveMsg(CF.leaveAt(c2, B, day, "1")) === "（人事差勤：加班補休 08:30～09:30）", "訊息寫出假別和時間");
ok(CF.free(c2, [A, B, C], day, "1", "").indexOf(B) < 0 && CF.free(c2, [A, B, C], day, "3", "").indexOf(B) >= 0, "有空的老師清單：第 1 節不列乙老師（請假中），第 3 節列");
// 請假登記（假單）也算知道時間：下午請假 → 上午的節次可以排
const absPM = { type: "absent", id: "假-1", who: A, date: day, scope: "下午", periods: [] };
const c3 = Object.assign({}, base, { ev: [leave5, sub5, absPM] });
ok(CF.leaveAt(c3, A, day, "2").length === 0 && CF.leaveAt(c3, A, day, "5").length > 0, "有請假登記（下午）：第 2 節可以排、第 5 節不行");

// 請假比對 ③：代課的人那個時間自己也請假（丙老師代第 5 節，自己 13:30～16:00 也請公假）
const hrText = ["申請人\t表單\t申請時間\t摘要\t批核結果\t動作",
  A, "公假", "115-12-03(四) 13:32", "期間：\t115-12-15(二) 13:30 ~ 115-12-15(二) 16:00", "時數：\t0日3小時", "同意",
  C, "公假", "115-12-03(四) 13:40", "期間：\t115-12-15(二) 13:30 ~ 115-12-15(二) 16:00", "時數：\t0日3小時", "同意"].join("\n");
const R = HR.compare(hrText, { tSlot, tt, ev: [leave5, sub5], off: {}, homeroom: {}, times: HR.DEF_TIMES }, [A, B, C]);
ok(R.subAway.length === 1 && R.subAway[0].who === C && R.subAway[0].p === "5" && /公假 13:30–16:00/.test(R.subAway[0].hr), "請假比對 ③：丙老師代第 5 節，但他 13:30～16:00 也請公假");
const R2 = HR.compare(hrText.split("\n").slice(0, 8).join("\n"), { tSlot, tt, ev: [leave5, sub5], off: {}, homeroom: {}, times: HR.DEF_TIMES }, [A, B, C]);
ok(R2.subAway.length === 0, "代課老師沒請假：③ 沒有");
console.log(`✓ 請假時間 ${n} 項全部通過`);

/* 第二段：網頁（示範模式）——ctxOf 帶入雲端人事差勤資料；排代課清單；請假比對 ③ 畫面 */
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
    const T = state.meta.teachers, who = T[0], d = "2026-12-15";
    state.hrRecs = [{ who, form: "公假", applied: "115-12-03 13:32", from: "115-12-15 13:30", to: "115-12-15 16:00", hours: "0日3小時", result: "同意", status: "" }];
    const c = ctxOf(), m = c.hr[who + "|" + d] || [];
    const l2 = CF.leaveAt(c, who, d, "2").length, l6 = CF.leaveAt(c, who, d, "6").length;
    // 雲端資料換了，對照表跟著換
    state.hrRecs = state.hrRecs.concat([{ who, form: "撤銷差假", applied: "115-12-04 08:00", from: "115-12-15 13:30", to: "115-12-15 16:00", hours: "", result: "同意", status: "" }]);
    const after = (ctxOf().hr[who + "|" + d] || []).length;
    return { win: m.map(w => [w.from, w.to, w.leaveType]), l2, l6, after };
  });
  console.log(JSON.stringify(r), errs.length ? errs : "no errors");
  // 管理者 12/8 晚上的情形：拍調課單（申請人乙老師 12/15 第 2 節四甲自然 ⇄ 甲老師），甲老師只有代課單上第 5 節請假、人事差勤 13:30～16:00
  const scan = async (withHr) => p.evaluate(async (withHr) => {
    const L = { type: "leave", id: "代-11512005", who: "甲老師", other: "丁老師", date: "2026-12-15", period: "5", cls: "四甲", subject: "數學", leaveType: "公假", note: "" };
    const S = Object.assign({}, L, { type: "sub", who: "丁老師", other: "甲老師" });
    state.meta.ev = [L, S]; state.events = [L, S].map(e => Object.assign({}, e));
    state.hrRecs = withHr ? [{ who: "甲老師", form: "公假", applied: "115-12-03 13:32", from: "115-12-15 13:30", to: "115-12-15 16:00", hours: "0日3小時", result: "同意", status: "課務編輯完成" }] : [];
    try { localStorage.removeItem(K + "hrText"); } catch (e) {}
    $("#blockModal").hidden = true;
    await openPlan("2026-12-15");
    applyScan({ records: [{ type: "調課", teacher: "乙老師", date: "2026-12-15", periods: ["2"], cls: "四甲", subject: "自然", toDate: "2026-12-16", toPeriods: ["1"], toSubject: "國語", other: "甲老師" }] });
    await new Promise(r => setTimeout(r, 200));
    const items = [...document.querySelectorAll("#blockList > li")].map(li => ({ m: li.firstChild.textContent, more: [...li.querySelectorAll(".bl-more li")].map(x => x.textContent) }));
    const out = { blocked: !$("#blockModal").hidden, items, row: plan.swap.rows[0] && [plan.swap.rows[0].fromPeriod, plan.swap.rows[0].partner].join("|") };
    if (!out.blocked) { const d = await demoPost(Object.assign({ action: "save", name: "王教務", h: "x", times: hrTimes() }, formData())); out.save = d.ok ? "ok" : (d.error || JSON.stringify(d.blocked || d)); }
    $("#blockModal").hidden = true; resetPlan(); closePlan();
    return out;
  }, withHr);
  const s1 = await scan(true), s0 = await scan(false);
  console.log(JSON.stringify({ s1, s0 }));
  const scanOk = !s1.blocked && s1.row === "2|甲老師" && s1.save === "ok";
  const scanNoHr = s0.blocked && s0.items.some(x => /甲老師在12\/15（二）有請假紀錄/.test(x.m) && x.more.some(d => /為什麼第2節也不能排/.test(d)));
  console.log((scanOk ? "  ✓ " : "  ✗ ") + "拍調課單：甲老師 12/15 第 2 節（人事差勤 13:30～16:00）不跳警示、存檔也不被擋");
  console.log((scanNoHr ? "  ✓ " : "  ✗ ") + "沒有人事差勤資料時才擋，警示下面寫出原因和解決方法");
  const pass = r.win.length === 1 && r.win[0][0] === 810 && r.win[0][1] === 960 && r.l2 === 0 && r.l6 > 0 && r.after === 0 && scanOk && scanNoHr && !errs.length;
  await b.close();
  if (!pass) { console.log("✗ 網頁測試沒通過"); process.exit(1); }
  console.log("✓ 網頁測試全部通過（雲端人事差勤 → 排調代課；撤銷差假會拿掉）");
})();
