/* 身心調適假代課鐘點費另列一本（115.12.10 會計第一次退件：「身心調適假完全用預算經費」「導師費未填」）
 * 執行：node daike-calendar/tests/mind-fund.js（第二段網頁測試要先 cd daike-calendar && python3 -m http.server 8765 &）
 * ‧ 假別是身心調適假的代課 → 另一本「身心調適假代課鐘點費」（預算經費），金額照算，不算在校內代課鐘點費；
 * ‧ 假日、重複登錄第二筆、費用自理、代合理員額教師課、代導師不動；
 * ‧ 出納會計月報表：代理導師費和鐘點費列在同一個人的同一列（小計含導師費）。 */
const fs = require("fs"), path = require("path"), assert = require("assert");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const i = html.indexOf("var PAY = (function"), j = html.indexOf("})();", i) + 5;
const PAY = new Function(html.slice(i, j) + "; return PAY;")();
const a = html.indexOf("const FEE_ON_RE"), b = html.indexOf("async function apiPost0");
const F = new Function("PAY", html.slice(a, b) + "; ['乙老師', '丙老師'].forEach(n => TUTOR_FEE_T.add(nameHash(n))); return { feeFix };")(PAY);   // 當作可領代導費的人（115.12.11 代導費名單）
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log("  ✓ " + m); };

const base = { type: "sub", date: "2026-11-23", cls: "五甲", subject: "社會", other: "甲老師", leaveType: "身心假", rate: 405 };
const mk = (o) => F.feeFix(Object.assign({}, base, o), ["合理老師"]);
const m1 = mk({ id: "M1", who: "乙老師", period: "3", cls: "二甲", subject: "生活" });
const m2 = mk({ id: "M2", who: "丙老師", period: "4" });
const m3 = mk({ id: "M3", who: "丙老師", period: "5" });
const m4 = mk({ id: "M4", who: "丁老師", period: "6", cls: "六甲" });
const comb = mk({ id: "M5", who: "丁老師", period: "7", cls: "中年級", rate: 608 });
const reg = mk({ id: "R1", who: "乙老師", period: "1", leaveType: "公假", date: "2026-11-17" });
const hol = mk({ id: "H1", who: "乙老師", period: "2", nofee: true, flags: ["國定假日還有代課紀錄"] });
const dup = mk({ id: "D1", who: "丙老師", period: "4", nofee: true, flags: ["重複登錄（和 M2 相同），不重複計算"] });
const self = mk({ id: "S1", who: "丁老師", period: "1", self: true, nofee: true, exempt: "費用自理" });
const heli = mk({ id: "HS", who: "乙老師", period: "2", other: "合理老師" });
const tut = F.feeFix({ type: "tutor", id: "T1", who: "乙老師", other: "甲老師", date: "2026-11-23", days: 1, cls: "二甲", leaveType: "身心假", rate: 133 }, []);
const tut2 = F.feeFix({ type: "tutor", id: "T2", who: "丙老師", other: "戊老師", date: "2026-11-17", days: 1, cls: "三甲", leaveType: "公假", rate: 133 }, []);

ok([m1, m2, m3, m4, comb].every(e => PAY.isMind(e) && e.nofee && e.exempt === PAY.MIND_EXEMPT), "假別是身心調適假的代課：標成另一本（預算經費）");
ok(!PAY.isMind(reg) && !reg.nofee, "公假的代課：照舊是校內代課");
ok(!PAY.isMind(hol) && hol.exempt === undefined, "假日（本來就不計）：不動");
ok(!PAY.isMind(dup), "重複登錄的第二筆：不動（兩邊都不算）");
ok(!PAY.isMind(self) && self.exempt === "費用自理", "費用自理：不動");
ok(!PAY.isMind(heli) && !heli.nofee, "代合理員額教師的課：不動（合理員額經費）");
ok(!PAY.isMind(tut) && !tut.nofee, "代導師（請身心調適假那天）：仍算校內代導師費");

const ctx = { events: [m1, m2, m3, m4, comb, reg, hol, dup, self, heli, tut, tut2], heli: ["合理老師"], rateSub: 405, rateTutor: 133 };
const M = PAY.mind(ctx, "2026-11"), A = PAY.acct(ctx, "2026-11"), L = PAY.live(ctx, "2026-11");
ok(M.n === 5 && M.total === 405 * 4 + 608, "身心調適假代課鐘點費：5 節 2,228 元（合班 608 照算）");
ok(M.T["乙老師"].n === 1 && M.T["丙老師"].n === 2 && M.T["丁老師"].amt === 405 + 608, "每人節數、金額");
ok(A.fee === 405 && A.tfee === 266 && A.total === 405 + 266, "校內代課只剩公假那 1 節＋代導 2 日（身心調適假的代課不在裡面）");
ok(A.total === A.byTeacher && A.total === A.recSum && A.total === A.byLeave, "校內代課三方核對一致");
ok(L.list.length === 0, "不會混進本土語直播共學那一本");
console.log(`✓ 身心調適假另列 ${n} 項全部通過`);

/* 第二段：網頁（示範模式）——出納會計月報表、身心調適假印領清冊／簽收單、會計總覽、會計總帳 Excel */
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
    await ensureMeta(); TUTOR_FEE_T.add(nameHash("甲老師"));   // 甲老師當作可領代導費的人
    const mk = o => feeFix(Object.assign({ type: "sub", date: "2026-11-23", cls: "五甲", subject: "社會", other: "丁老師", leaveType: "身心假", rate: 405 }, o), state.heli || []);
    const EV = [mk({ id: "代-11511016", who: "乙老師", period: "3", cls: "六甲", subject: "國語" }), mk({ id: "代-11511017", who: "丙老師", period: "4" }), mk({ id: "代-11511018", who: "丙老師", period: "5" }),
      mk({ id: "代-11511009", who: "甲老師", period: "1", date: "2026-11-17", leaveType: "公假" }),
      feeFix({ type: "tutor", id: "導-11511001", who: "甲老師", other: "丁老師", date: "2026-11-17", days: 1, cls: "六甲", leaveType: "公假", rate: 133 }, [])];
    state.events = EV; state.range = "2026-11";
    let out = null; window.printSheets = h => { out = h; };
    await printAcct("2026-11"); const acct = out;
    await printAcct("2026-11", "mind"); const mindA = out;
    await printSign("2026-11", "mind"); const mindS = out;
    await printSign("2026-11"); const sign = out;
    renderMonthly(); $("#mSel").value = "2026-11"; renderAcct("2026-11");
    const box = $("#acctBox").textContent, sum = monthSummary(EV), btn = !!$("#mdSign") && !!$("#mdAcct");
    const w = await ledgerWorkbook("2026-11"), sheets = w ? w.wb.worksheets.map(s => s.name) : [];
    const ms = w && w.wb.getWorksheet("身心調適假代課鐘點費"), msTot = ms ? ms.getRow(7).getCell(4).value : null;
    const card = describe(EV[0]).f;
    return { acct, mindA, mindS, sign, box, sum, btn, sheets, msTot, card };
  });
  const t = s => s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const acct = t(R.acct), mindA = t(R.mindA), mindS = t(R.mindS), sign = t(R.sign);
  const checks = [
    [/甲老師 1\.00\*405= 405 - - 1\.00\*133= 133 538/.test(acct), "出納會計月報表：甲老師鐘點費 405、代理導師費 133 同一列，小計 538"],
    [!/乙老師|丙老師/.test(acct.split("代理導師費 共")[0].split("校內代課明細")[0]), "出納會計月報表：身心調適假的代課不在校內代課那一張"],
    [/身心調適假代課 3 筆/.test(acct) && /身心調適假印領清冊/.test(acct), "出納會計月報表：註明本月有身心調適假代課，請另外列印"],
    [/身心調適假代課鐘點費/.test(mindA) && /丙老師 2 2\.00\*405=810 810/.test(mindA) && /共 2 人 3 /.test(mindA) && /新臺幣壹仟貳佰壹拾伍元整/.test(mindA), "身心調適假印領清冊：每人「節數*405」、合計 1,215 元"],
    [/身心調適假代課鐘點費簽收總表/.test(mindS) && /身心調適假預算經費/.test(mindS) && !/甲老師/.test(mindS), "身心調適假簽收單：只列身心調適假那幾節"],
    [/校內代課鐘點費簽收總表/.test(sign) && !/乙老師/.test(sign) && /身心調適假代課 3 筆請按「身心調適假簽收單」/.test(sign), "老師簽收單（校內）：不含身心調適假，並註明另外列印"],
    [/身心調適假代課鐘點費（預算經費/.test(R.box) && !/不計費 3 筆/.test(R.box), "會計總覽：另一塊列出，不算成「不計費」"],
    [/身心調適假代課 3 節/.test(R.sum), "月摘要另列身心調適假代課"],
    [R.btn, "每月報表有「身心調適假簽收單」「身心調適假印領清冊」兩個按鈕"],
    [R.sheets.includes("身心調適假代課鐘點費") && R.msTot && (R.msTot.result === 1215 || R.msTot === 1215), "會計總帳 Excel：另一張工作表，合計 1,215"],
    [/身心調適假代課：405 元/.test(R.card) || /身心調適假代課：/.test(R.card), "紀錄卡片寫明是身心調適假代課（預算經費）"],
    [!errs.length, "沒有網頁錯誤"]
  ];
  checks.forEach(([c, m]) => console.log((c ? "  ✓ " : "  ✗ ") + m));
  await br.close();
  if (checks.some(c => !c[0])) { console.log(JSON.stringify({ acct: acct.slice(0, 900), mindA: mindA.slice(0, 600), card: R.card, sheets: R.sheets, msTot: R.msTot, errs }, null, 1)); process.exit(1); }
  console.log("✓ 網頁測試全部通過（月報表、身心調適假印領清冊／簽收單、會計總覽、Excel）");
})();
