# camp-list：AI 自駕車科學營 報名名單查詢

網址：https://imacipadtw-lang.github.io/teachers/camp-list/ （從繳交主頁 `submit/` 最下面的「查 AI 自駕車報名名單」進來）

- **不用密碼**：看得到班級、座號、意願（`/tucheng-schedule/ai-car-camp/results.public.json`，管理者 115.12.29 同意公開這三樣），可以篩選、找座號、列印、下載 Excel，都沒有姓名。
- **老師補登**（紙本或口頭回覆，信箱裡沒有）：直接在 `results.public.json` 加一筆，多一個 `"add":"年/月/日 時:分"`（補登時間）。沒有座號的人 `seat` 寫稱呼，例如「老師的小孩」，不寫姓名。看姓名時、`admin.html` 也會自動加進來；同一個座號之後有線上回覆，就以線上的為準。
- **按「看姓名」要輸入管理者密碼**，和 `tucheng-schedule/ai-car-camp/admin.html` 是同一組。密碼不寫在這個倉庫的任何地方。姓名、回覆時間、報名順序在加密檔 `results.enc.json`、`roster.enc.json` 裡，在瀏覽器裡解開（PBKDF2＋AES-GCM），只留在記憶體。
- 看得到：全部／參加／不參加／尚未填寫各幾人、各班名單。手機一次看一班。
- **列印**：印目前篩選的名單（例如先按「參加」再列印），A4 直式，有同意書收回的方格與備註欄。
- **下載 Excel**：三張工作表＝參加名單、全部繳交情形（可篩選）、各班統計；都設好 A4 列印、每頁重複表頭。用 `daike-calendar/vendor/exceljs-4.4.0.min.js`，按了才載入。
- 報名順序：從哪一次開始答「參加」就算那一次；重複送出「參加」不會往後排，改成不參加再改回來就從改回來那一次算。
- 看姓名時：15 分鐘沒有操作、按「收起姓名」、按上一頁回來，就回到沒有姓名的名單。

測試：`node camp-list/tests/test.js`（要 Playwright；名單、回覆、密碼全部是假的，不讀正式資料）。
沒有試過：真的 iPhone、iPad、Safari、學校的印表機。
