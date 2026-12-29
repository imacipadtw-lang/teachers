/* 115.12.29 一鍵列印月報（管理者：「一鍵列印身心假、公假總表及各老師簽名確認表單，還有會計要的印領清冊；下面簽章請移除人事，其他保留」
 * 「代課合理員額也要一起生成放在同一按鈕」「並且能選擇月份」）
 * 執行：cd daike-calendar && python3 -m http.server 8765 &　之後　node daike-calendar/tests/print-all.js（要 Playwright） */
(async () => {
  let chromium; try { ({ chromium } = require("playwright")); } catch (e) { console.log("（沒有 Playwright，略過）"); return; }
  const http = require("http"), up = await new Promise(r => http.get("http://127.0.0.1:8765/index.html", res => { res.resume(); r(res.statusCode === 200); }).on("error", () => r(false)));
  if (!up) { console.log("（沒有開 8765 伺服器，略過）"); return; }
  const br = await chromium.launch(), p = await br.newPage({ viewport: { width: 1366, height: 650 } });
  const errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto("http://127.0.0.1:8765/index.html?demo=1");
  await p.waitForSelector('#name option:not([value=""])', { state: "attached" });
  await p.selectOption("#name", "王教務"); await p.fill("#pw", "demo"); await p.click("#loginForm button[type=submit]");
  await p.waitForFunction(() => typeof state !== "undefined" && state.cred && document.querySelectorAll("#pageTabs [data-pg]").length > 0);
  const R = await p.evaluate(async () => {
    await ensureMeta();
    if(!(state.heli || []).length) state.heli = (state.meta.teachers || []).slice(0, 2);   // 示範資料沒有合理員額老師：借兩位
    const H = (state.heli || [])[0] || "";
    const mk = o => feeFix(Object.assign({ type: "sub", date: "2026-11-23", cls: "五甲", subject: "社會", other: "丁老師", leaveType: "身心假", rate: 405 }, o), state.heli || []);
    state.events = [mk({ id: "代-11511016", who: "乙老師", period: "3", cls: "六甲", subject: "國語" }),
      mk({ id: "代-11511009", who: "甲老師", period: "1", date: "2026-11-17", leaveType: "公假" })];
    state.range = "2026-11";
    let printed = 0; window.print = () => { printed++; };
    const btnShown = !$("#openPall").hidden;
    $("#openPall").click();
    const open = !$("#pallModal").hidden, months = [...$("#pallMonth").options].map(o => o.value);
    $("#pallMonth").value = "2026-11";
    await printAll("2026-11");
    await new Promise(r => setTimeout(r, 120));
    const area = $("#printArea"), html = area.innerHTML;
    const sheets = [...area.querySelectorAll(".sheet")];
    const stamps = [...area.querySelectorAll(".stamp")].map(s => [...s.children].map(d => d.textContent));
    const mix = !!document.getElementById("pageMix"), pageSize = !!document.getElementById("pageSize");
    const signSheets = sheets.filter(s => /簽收確認單|簽收總表/.test(s.textContent));
    const msg = $("#pallMsg").textContent;
    // 只勾一項也可以；全部取消要提醒
    document.querySelectorAll("[data-pall]").forEach(c => c.checked = false);
    await printAll("2026-11"); const none = $("#pallMsg").textContent;
    // 單獨的印領清冊按鈕也有核章欄
    let one = ""; const sv = window.printSheets; window.printSheets = h => { one = h; };
    await printAcct("2026-11"); window.printSheets = sv;
    return { H, btnShown, open, months, printed, html, n: sheets.length, land: sheets.filter(s => s.classList.contains("land")).length, stamps, mix, pageSize,
      signStamp: signSheets.some(s => s.querySelector(".stamp")), msg, none, one };
  });
  const t = s => s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const all = t(R.html);
  const checks = [
    [R.btnShown && R.open, "年曆頁有「一鍵列印月報」按鈕，按了打開選月份的視窗"],
    [R.months.includes("2026-11") && R.months.length > 1, "可以選月份（本學期每個月）"],
    [R.printed === 1, "按一次「一鍵列印」只叫出一次列印"],
    [/校內代課鐘點費簽收總表/.test(all) && /甲老師/.test(all), "公假等校內代課：簽收總表＋老師簽收確認單"],
    [/身心調適假代課鐘點費簽收總表/.test(all) && /乙老師/.test(all), "身心調適假：簽收總表＋老師簽收確認單"],
    [/11月校內代課鐘點費/.test(all) && /11月身心調適假代課鐘點費/.test(all), "會計印領清冊：校內代課、身心調適假"],
    [/合理員額代課教師鐘點費/.test(all) && /簽到/.test(all), "合理員額（簽到表＋印領清冊）放在同一份"],
    [R.stamps.length > 0 && R.stamps.every(s => s.join(",") === "製表員,出納員,勞保承辦人,總務主任,會計主任,校長"), "印領清冊下面的核章欄：製表員、出納員、勞保承辦人、總務主任、會計主任、校長"],
    [!/人事管理員/.test(all), "核章欄沒有人事"],
    [!R.signStamp, "老師簽收單不放核章欄"],
    [R.mix && !R.pageSize && R.land > 0 && R.land < R.n, "直式（簽收單）和橫式（印領清冊）混在同一份：具名頁面，不整份變橫式"],
    [/略過/.test(R.msg) && /本土語直播共學/.test(R.msg), "沒有資料的項目自動略過並寫出來"],
    [/至少勾一項/.test(R.none), "全部不勾會提醒"],
    [/製表員/.test(R.one) && !/人事管理員/.test(R.one), "單獨按「出納會計月報表」也有同樣的核章欄"],
    [!errs.length, "沒有網頁錯誤" + (errs.length ? "：" + errs.join("；") : "")]
  ];
  checks.forEach(([c, m]) => console.log((c ? "  ✓ " : "  ✗ ") + m));
  await br.close();
  if (checks.some(c => !c[0])) { console.log(JSON.stringify({ msg: R.msg, stamps: R.stamps, n: R.n, land: R.land, all: all.slice(0, 600) }, null, 1)); process.exit(1); }
  console.log("✓ 一鍵列印月報 全部通過");
})();
