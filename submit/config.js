// 教務組繳交主頁 — 設定
// 只有這一個檔案需要教務組修改。這個檔案是公開的：不可以寫密碼、教師姓名或學生資料。
//
// 主頁會自己做的事：
//   ・依截止日排順序（最近的排最上面）
//   ・算出「還有幾天」（用臺灣時間，過了午夜自己更新）
//   ・過了截止日的項目排到最後，顯示「已截止」
// 預覽別的日期、時段：網址後面加 ?today=2027-01-05 或 ?time=night（day／dusk／night）
//
// 管理員在主頁直接改過以後，線上的那一份優先（存在後端，看下面的 stamp）。
// 要改回用這個檔案：先把線上改過的內容抄進來，再換一個 stamp。
window.HOME_CONFIG = {
  // 這一份設定的編號。改了 items 就換一個（例如加上今天日期），大家才會看到這個檔案的內容
  stamp: "2026-12-30c",

  // ① 左上角校徽旁邊的文字
  unitName: "教務組",
  schoolName: "南投縣草屯鎮土城國民小學",

  // ② 右上角的學期（不需要時改成 ""）
  term: "115 學年度第 1 學期",

  // ③ 要繳交的項目（一項一段，可以增加或刪除；最多 5 項）
  //    title    名稱（2～5 個字最好看）
  //    sub      這一次是什麼（短短一句）
  //    detail   要交什麼、怎麼交（短短一句，16 個字以內）
  //    deadline 截止日，寫成「西元年-月-日」，例如 "2027-01-05"；還沒定就寫 ""，主頁會顯示「日期待公告」
  //    url      繳交網頁的網址（https:// 開頭）
  //    action   按鈕上的字（不寫就是「前往繳交」）
  //    color    紙飛機與日期的顏色："gold"（金）、"blue"（藍）、"green"（綠）、"rose"（粉）、"violet"（紫）
  items: [
    {
      title: "校刊",
      sub: "運動會特刊",
      detail: "文稿、照片、得獎紀錄",
      deadline: "2026-12-31",
      url: "https://imacipadtw-lang.github.io/teachers/school-magazine/",
      color: "gold"
    },
    {
      title: "試卷繳交",
      sub: "期末評量",
      detail: "試卷（Word 或 PDF）",
      deadline: "2027-01-05",
      url: "https://imacipadtw-lang.github.io/teachers/exam-papers/",
      color: "blue"
    },
    {
      title: "作業 習作檢閱",
      sub: "第2次檢閱",
      detail: "放在檔案室桌上，再到網頁打勾",
      deadline: "2027-01-14",
      url: "https://imacipadtw-lang.github.io/teachers/homework-submit/",
      color: "green"
    },
    {
      title: "AI 自駕車",
      sub: "意願表繳交情形",
      detail: "查報名名單，可列印、存 Excel",
      deadline: "2027-01-05",
      url: "https://imacipadtw-lang.github.io/teachers/camp-list/",
      action: "前往查詢",
      color: "violet"
    },
    {
      title: "簿本訂購",
      sub: "115(下)學期的簿本",
      detail: "訂的是下學期要用的，選班級就能送出",
      deadline: "2027-01-11",
      url: "https://imacipadtw-lang.github.io/teachers/notebook-order/",
      action: "前往訂購",
      color: "rose"
    }
  ],

  // ④ 查詢（不是要繳交的東西，所以沒有截止日；放在卡片最下面，最多 2 個，不需要時改成 []）
  //    例：{ title: "查報名名單", url: "https://…" }
  lookups: []
};
