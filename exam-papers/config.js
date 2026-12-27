// 定期評量試卷繳交 — 網站設定
// 只有這一個檔案需要教務組修改。這裡不放密碼，也不放老師姓名（那些都在教務組自己的試算表裡）。
window.EXAM_CONFIG = {
  // ① 把 Apps Script「網頁應用程式網址」貼在引號內（以 https://script.google.com/macros/s/ 開頭，結尾 /exec）
  //    還沒貼之前，登入頁會顯示「系統準備中」。
  apiUrl: "https://script.google.com/macros/s/AKfycbzxutLQa4JpiNw10oh7Sat0HP5qqhoW5tpPjxgE23jiIXyzK62frHDVSLzygfRgkVd7/exec",

  // ② 登入頁顯示的文字
  schoolName: "南投縣草屯鎮土城國民小學",
  unitName: "教務組",

  // ③ 登入頁校徽旁邊的一句話（例如繳交日期）。不需要時改成 ""。這個檔案是公開的，不要寫密碼與老師姓名。
  notice: "請於 1/5 繳交期末試卷"

  // 登入方式（要不要先輸入全校共用的密碼）不在這裡設定：改試算表「設定」分頁的「登入要共用密碼」（不用／要），改了立刻生效。
};
