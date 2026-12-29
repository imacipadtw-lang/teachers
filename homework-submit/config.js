// 作業繳交 — 網站設定
// 這個檔案是公開的：不可以寫密碼、教師姓名或學生資料。
// 作業抽查的名稱、繳交期限、哪一班哪一項由哪位老師繳交，都在教務組的試算表「作業繳交_資料表」裡（「設定」「繳交名單」分頁）。
window.HW_CONFIG = {
  // ① 後端網址：和試卷繳交用同一個（作業繳交的後端程式放在同一個 Apps Script 專案裡）。
  //    以 https://script.google.com/macros/s/ 開頭、/exec 結尾。還沒填時，網站會顯示「系統準備中」。
  apiUrl: "https://script.google.com/macros/s/AKfycbzxutLQa4JpiNw10oh7Sat0HP5qqhoW5tpPjxgE23jiIXyzK62frHDVSLzygfRgkVd7/exec",

  // 老師不用密碼、點姓名就進入（115.12.29）。真正的開關在試算表「設定」分頁的「登入要個人密碼」，這裡只讓網頁一打開就顯示對的說明
  noPassword: true,

  // ② 顯示在登入頁標題下方的文字
  schoolName: "南投縣草屯鎮土城國民小學",
  unitName: "教務組",

  // ③ 登入頁校徽旁邊的一句話（公開的文字，最多 80 個字；留白就不顯示）
  notice: "請於 1/14 前繳交作業",

  // ④ 多久沒有操作就自動登出（分鐘）；0＝不自動登出
  idleMinutes: 30,

  // ⑤ 分頁關掉、或離開這一頁多久以後，回來要重新登入（分鐘）；0＝不檢查
  awayMinutes: 1
};
