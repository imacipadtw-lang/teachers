/* 代導師費只有名單上的人能領（115.12.11 管理者：「代導 133 元只有恒○能支領，其他行政不能支領代導費用，因此其他人代導都是 0 元」）
 * 執行：node daike-calendar/tests/tutor-fee.js（第二段網頁測試要先 cd daike-calendar && python3 -m http.server 8765 &）
 * 名單用姓名雜湊（公開倉庫不放姓名）；這裡用雜湊本身測試，不寫出真實姓名。 */
const fs = require("fs"), path = require("path"), assert = require("assert");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const i = html.indexOf("var PAY = (function"), j = html.indexOf("})();", i) + 5;
const PAY = new Function(html.slice(i, j) + "; return PAY;")();
const a = html.indexOf("const FEE_ON_RE"), b = html.indexOf("async function apiPost0");
const F = new Function("PAY", html.slice(a, b) + "; TUTOR_FEE_T.add(nameHash('可領老師')); return { feeFix, tutorFeeOk, TUTOR_FEE_T, TUTOR_FEE_FROM, nameHash };")(PAY);
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log("  ✓ " + m); };

ok(F.TUTOR_FEE_T.size === 3 && F.tutorFeeOk("可領老師") && !F.tutorFeeOk("行政甲") && !F.tutorFeeOk(""), "名單（雜湊）：名單上的人可以領，其他人不行");
const T = (who, o) => F.feeFix(Object.assign({ type: "tutor", id: "導-" + who, who, other: "導師甲", date: "2026-11-17", days: 1, cls: "三甲", leaveType: "公假", rate: 133 }, o || {}), []);
const t1 = T("可領老師"), t2 = T("行政甲"), t3 = T("行政乙", { date: "2026-12-14", leaveType: "身心假" });
const t4 = T("行政丙", { nofee: true, exempt: "本土語直播共學" }), t5 = T("行政丁", { self: true, nofee: true, exempt: "費用自理" });
const t6 = T("行政戊", { nofee: true, flags: ["國定假日還有代導紀錄"] });
ok(!t1.nofee && !t1.adminTutor, "名單上的人代導：照常 133 元");
ok(t2.nofee && t2.adminTutor && t2.exempt === "行政人員代導（不支領代導費）", "其他人（行政）代導：0 元，註明「行政人員代導（不支領代導費）」");
ok(t3.adminTutor, "老師請身心調適假那天的代導師是行政：一樣 0 元");
ok(t4.adminTutor && !PAY.isLive(t4), "直播共學那一本的代導也一樣：行政 0 元，不列進直播共學");
ok(!t5.adminTutor && t5.exempt === "費用自理", "費用自理：不動");
ok(!t6.adminTutor && t6.nofee, "假日本來就不計：不動");
// 115.12.16 管理者更正：輪值的另外兩位「日後…已經有代導費用」——從某一天起才可以領（TUTOR_FEE_FROM），以前的照舊 0 元
F.TUTOR_FEE_FROM[F.nameHash("輪值乙")] = "2026-12-16";
ok(!F.tutorFeeOk("輪值乙", "2026-12-15") && F.tutorFeeOk("輪值乙", "2026-12-16") && F.tutorFeeOk("輪值乙", "2026-12-31"), "從某一天起可以領：那天以前不行，那天起可以");
const r1 = T("輪值乙", { date: "2026-12-14" }), r2 = T("輪值乙", { date: "2026-12-21" });
ok(r1.adminTutor && r1.nofee && !r2.adminTutor && !r2.nofee, "同一個人：12/14 的代導 0 元、12/21 的代導 133 元");
ok(Object.keys(F.TUTOR_FEE_FROM).length === 5 && Object.values(F.TUTOR_FEE_FROM).filter(d => d === "2026-12-14").length === 4, "程式裡的名單：輪值四位（115.12.28 加總務主任）從 2026-12-14 起（另一位是測試用的）");
const sub = F.feeFix({ type: "sub", id: "代-1", who: "行政甲", other: "導師甲", date: "2026-11-17", period: "1", cls: "三甲", leaveType: "公假", rate: 405 }, []);
ok(!sub.nofee && !sub.adminTutor, "行政人員代課（不是代導師）：照常 405 元");
const A = PAY.acct({ events: [t1, t2, t3, sub], heli: [], rateSub: 405, rateTutor: 133 }, "2026-11");
ok(A.tfee === 133 && A.fee === 405 && A.total === 538, "會計：11 月代導費只有 133（行政那一日 0 元）");
console.log(`✓ 代導師費名單 ${n} 項全部通過`);

(async () => {
  let chromium; try { ({ chromium } = require("playwright")); } catch (e) { console.log("（沒有 Playwright，略過網頁測試）"); return; }
  const http = require("http"), up = await new Promise(r => http.get("http://127.0.0.1:8765/index.html", res => { res.resume(); r(res.statusCode === 200); }).on("error", () => r(false)));
  if (!up) { console.log("（沒有開 8765 伺服器，略過網頁測試）"); return; }
  const br = await chromium.launch(), p = await br.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto("http://127.0.0.1:8765/index.html?demo=1");
  await p.waitForSelector('#name option:not([value=""])', { state: "attached" });
  await p.selectOption("#name", "王教務"); await p.fill("#pw", "demo"); await p.click("#loginForm button[type=submit]");
  await p.waitForFunction(() => typeof state !== "undefined" && state.cred && document.querySelectorAll("#pageTabs [data-pg]").length > 0);
  const R = await p.evaluate(async () => {
    await ensureMeta(); TUTOR_FEE_T.add(nameHash("甲老師"));
    const tut = (who, o) => feeFix(Object.assign({ type: "tutor", who, other: "丁老師", date: "2026-11-17", days: 1, cls: "六甲", leaveType: "公假", rate: 133 }, o), []);
    const EV = [tut("甲老師", { id: "導-11511001" }), tut("乙老師", { id: "導-11511002", date: "2026-11-18" }),
      feeFix({ type: "sub", id: "代-11511009", who: "乙老師", other: "丁老師", date: "2026-11-17", period: "1", cls: "六甲", subject: "國語", leaveType: "公假", rate: 405 }, [])];
    state.events = EV; state.range = "2026-11";
    let out = null; window.printSheets = h => { out = h; };
    await printAcct("2026-11"); const acct = out;
    await printSign("2026-11"); const sign = out;
    const sum = monthSummary(EV), card = describe(EV[1]).f;
    const w = await ledgerWorkbook("2026-11"), ts = w && w.wb.getWorksheet("代理導師費");
    const tsText = ts ? ts.getSheetValues().flat().filter(v => typeof v === "string").join("｜") : "";
    return { acct, sign, sum, card, tsText };
  });
  const t = s => s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const acct = t(R.acct), sign = t(R.sign);
  const tut = acct.slice(acct.indexOf("11月代理導師費"));
  const checks = [
    [/甲老師 1\.00\*405=|甲老師 - - - 1\.00\*133= 133 133/.test(acct) && /乙老師 1\.00\*405= 405 - - - 405/.test(acct), "出納會計月報表第一張：甲老師代導 133；乙老師只有鐘點費 405，代理導師費空白"],
    [/共 1 人/.test(tut) && /另有行政人員代導師 1 日（乙老師 11\/18 代 丁老師（六甲））/.test(tut), "代理導師費頁：只列可領的人，行政人員那一日另外註明 0 元"],
    [/不計費：行政人員代導（不支領代導費）/.test(sign) && /本人確認 115 年 11 月校內代課共 1 節，合計新臺幣 405 元/.test(sign), "乙老師簽收確認單：代導那一列 0 元、註明行政人員不支領；合計只有代課 405"],
    [/代導師 1 日，代導費 133 元/.test(R.sum), "月摘要：代導師只算 1 日 133 元"],
    [/行政人員不支領代導費（0 元）/.test(R.card), "紀錄卡片寫明行政人員不支領代導費"],
    [/本月代理導師都是行政人員|另有行政人員代導師 1 日/.test(R.tsText), "會計總帳 Excel 代理導師費：註明行政人員那一日不列"],
    [!errs.length, "沒有網頁錯誤"]
  ];
  checks.forEach(([c, m]) => console.log((c ? "  ✓ " : "  ✗ ") + m));
  await br.close();
  if (checks.some(c => !c[0])) { console.log(JSON.stringify({ acct: acct.slice(0, 700), tut: tut.slice(0, 400), sign: sign.slice(0, 900), sum: R.sum, card: R.card, ts: R.tsText.slice(0, 400), errs }, null, 1)); process.exit(1); }
  console.log("✓ 網頁測試全部通過（月報表、代理導師費、簽收單、Excel）");
})();
