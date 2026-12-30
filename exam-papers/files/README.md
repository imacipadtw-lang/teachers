# exam-papers/files：要密碼才能打開的檔案下載頁

只給管理者本人用。沒有從任何頁面連過來。

- 檔案、檔名、科目清單全部加密：AES-256-GCM，用一把隨機鑰匙加密，鑰匙再用密碼（PBKDF2-SHA-512，150 萬次）加密。網頁裡沒有密碼，也沒有可以比對的雜湊。
- **密碼、解開的檔案、檔名都不可以寫進倉庫、commit 訊息或說明檔。**
- 更新：檔案放在倉庫外，寫好 `list.json`，執行 `PW=密碼 node exam-papers/files/tools/pack.mjs 路徑/list.json`（格式在檔案開頭）。網址不變。
- 改密碼：同一個指令加 `NEW_KEY=1`。舊版仍在 git 歷史裡，舊密碼仍解得開舊版。
- `vendor/jszip.min.js`：JSZip 3.10.1（MIT）。
