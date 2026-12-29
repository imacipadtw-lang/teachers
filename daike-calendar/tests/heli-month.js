/* 115.12.29 管理者：「合理員額簽到表 我選1月份要自動跳到一月份讓我列印」
 * 合理員額那一區有自己的月份選單（#hSel），和每月報表的 #mSel 同步；會計對照表「從、到」選同一個月也會跳過去。
 * 執行：cd daike-calendar && python3 -m http.server 8765 &　之後　node daike-calendar/tests/heli-month.js */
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
    await ensureMeta(); if(!(state.heli || []).length) state.heli = (state.meta.teachers || []).slice(0, 2);
    setRange("2026-12"); renderMonthly();
    const opts = [...$("#hSel").options].map(o => o.value), jan = opts.find(v => v.endsWith("-01"));
    const start = $("#hSel").value;
    let got = null; window.printSheets = h => { got = h; };
    const orig = window.printHeliSign; let asked = null; window.printHeliSign = (r, o) => { asked = r; return orig(r, o); };
    $("#hSel").value = jan; $("#hSel").onchange();
    const after = { m: $("#mSel").value, h: $("#hSel").value, range: state.range };
    $("#hSignIn").click(); await new Promise(r => setTimeout(r, 400));
    const sign = asked;
    // 會計對照表從、到選同一個月 → 跳過去
    $("#arFrom").value = "2026-11"; $("#arFrom").dispatchEvent(new Event("change"));
    const notYet = $("#mSel").value;
    $("#arTo").value = "2026-11"; $("#arTo").dispatchEvent(new Event("change"));
    const ar = { m: $("#mSel").value, h: $("#hSel").value };
    // 上面每月報表改月份 → 合理員額那一格跟著
    $("#mSel").value = "2026-10"; $("#mSel").onchange();
    const back = $("#hSel").value;
    return { jan, start, after, sign, got: got ? got.replace(/<[^>]+>/g, " ").slice(0, 300) : "", notYet, ar, back,
      label: document.querySelector('label[for="hSel"]') ? document.querySelector('label[for="hSel"]').textContent : "" };
  });
  const checks = [
    [R.label === "月份" && R.start === "2026-12", "合理員額那一區有「月份」選單，一開始是現在看的月份"],
    [R.jan && R.after.m === R.jan && R.after.h === R.jan && R.after.range === R.jan, "選 1 月：每月報表、整頁的月份都跟著跳到 1 月"],
    [R.sign === R.jan, "按「合理員額簽到表」印的是 1 月"],
    [R.notYet === R.jan && R.ar.m === "2026-11" && R.ar.h === "2026-11", "會計對照表從、到選成同一個月，才跟著跳過去"],
    [R.back === "2026-10", "上面每月報表改月份，合理員額的月份也跟著"],
    [!errs.length, "沒有網頁錯誤" + (errs.length ? "：" + errs.join("；") : "")]
  ];
  checks.forEach(([c, m]) => console.log((c ? "  ✓ " : "  ✗ ") + m));
  await br.close();
  if (checks.some(c => !c[0])) { console.log(JSON.stringify(R, null, 1)); process.exit(1); }
  console.log("✓ 合理員額月份 全部通過");
})();
