# camp-list：AI 自駕車科學營 報名名單查詢

網址：https://imacipadtw-lang.github.io/teachers/camp-list/ （從繳交主頁 `submit/` 最下面的「查 AI 自駕車報名名單」進來）

- **要輸入管理者密碼**，和 `tucheng-schedule/ai-car-camp/admin.html` 是同一組。密碼不寫在這個倉庫的任何地方。
- 資料：同一個網域的 `/tucheng-schedule/ai-car-camp/results.enc.json`（回覆）與 `roster.enc.json`（名單），都是加密檔，在瀏覽器裡解開（PBKDF2＋AES-GCM），只留在記憶體。更新回覆的是原本那個每小時的排程，這裡只讀不寫。
- 看得到：全部／參加／不參加／尚未填寫各幾人、各班名單、用姓名或座號找。手機一次看一班。
- **列印**：印目前篩選的名單（例如先按「參加」再列印），A4 直式，有同意書收回的方格與備註欄。
- **下載 Excel**：三張工作表＝參加名單、全部繳交情形（可篩選）、各班統計；都設好 A4 列印、每頁重複表頭。用 `daike-calendar/vendor/exceljs-4.4.0.min.js`，按了才載入。
- 報名順序：從哪一次開始答「參加」就算那一次；重複送出「參加」不會往後排，改成不參加再改回來就從改回來那一次算。
- 15 分鐘沒有操作、按「鎖上」、按上一頁回來，都要重新輸入密碼。

測試：`node camp-list/tests/test.js`（要 Playwright；名單、回覆、密碼全部是假的，不讀正式資料）。
沒有試過：真的 iPhone、iPad、Safari、學校的印表機。
