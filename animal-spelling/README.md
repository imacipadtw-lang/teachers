# Animal Spelling Safari 動物拼字探險隊

國小五年級英語課用的拼字遊戲：8 個動物單字 **elephant、horse、lion、monkey、tiger、turtle、zebra、koala**。
學生先聽、再把不見的字母填回去，三關玩完得到 0–100 分。

- 遊戲網址（學生）：https://imacipadtw-lang.github.io/teachers/animal-spelling/
- 老師專區（登記成績、看每一題的對錯）：https://imacipadtw-lang.github.io/teachers/animal-spelling/teacher.html
- 兩個都是單一檔案（`index.html` 約 390 KB、`teacher.html` 約 310 KB），圖片、聲音、程式都內嵌，載入後不需要再連網。
- iPad、Chromebook、手機、電腦都可以用；有實體鍵盤時可以直接打字。

## 怎麼玩

1. **輸入班級和座號**（都必填；班級可以點「一甲…六甲」或自己打）。老師專區靠班級＋座號認人，不用輸入姓名。
2. **先聽一聽**：8 張動物卡，點一下聽發音（可以「全部聽一次」）。
3. **三關拼字**（每關 8 題，題目順序每次不同）：

   | 關卡 | 內容 | 每題 |
   |---|---|---|
   | 第 1 關 字母不見了 | 看圖＋聽聲音，補 1–2 個母音 | 3 分 |
   | 第 2 關 字母躲更多了 | 一半的字母不見（母音、子音都有） | 4 分 |
   | 第 3 關 只用耳朵聽 | 圖片藏起來，聽聲音拼出整個字 | 5 分 |

   三關全部完成再加 4 分，滿分 3×8＋4×8＋5×8＋4＝**100 分**。
   點錯一個字母、按一次「提示」、第 3 關偷看圖片，都是那一題少 1 分（最少 0 分）。
   同一格錯兩次，正確的字母會發亮，不會卡關。
4. **成績頁**：分數、稱號、答對題數、最高連續答對、收集到的動物、要再練習的字、每一題的對錯（8 個字 × 3 關）、這台裝置的排行榜。
5. **📮 交成績給老師**：成績頁的大按鈕，按下去出現一個 QR Code，給老師掃描（見下一節）。
6. **60 秒快拼挑戰**：玩完後的加分遊戲，不算在分數裡。

「再聽一次」和「慢慢聽」（0.7 倍速）不扣分，可以一直按。

## 老師專區：登記總成績、看每一題的對錯

網址：https://imacipadtw-lang.github.io/teachers/animal-spelling/teacher.html （遊戲首頁最下面也有「老師專區」連結）

### 怎麼把成績收進來

| 方法 | 做法 | 收到的內容 |
|---|---|---|
| **掃描 QR Code**（建議） | 學生在成績頁按「📮 交成績給老師」→ 老師在老師專區按「📷 掃描學生的 QR Code」，用相機一位一位掃，嗶一聲就登記好 | 總分＋每一題的對錯＋點錯的字母 |
| 從照片讀取 | 學生把 QR Code 畫面截圖傳給老師，老師按「🖼 從照片讀取」（一次可以選很多張） | 同上 |
| 貼上成績碼 | 學生在 QR Code 畫面按「複製成績碼」，把那一行字（`ASG1` 開頭）傳給老師，老師按「📋 貼上成績碼」 | 同上 |
| 手動登記總成績 | 老師看學生的成績頁，按「✏️ 手動登記總成績」輸入班級、座號、分數 | 只有總分 |
| 同一台裝置 | 在學生玩過的那一台裝置上打開老師專區，那台玩過的成績會自動帶入 | 總分＋每一題 |

學生已經離開成績頁也沒關係：遊戲首頁最下面的「📮 交成績給老師」可以叫出這台裝置之前每一次的 QR Code。

### 看得到什麼

- **成績總表**：每位學生的總分、三關各得幾分、一次拼對幾題、點錯幾次、用幾次提示、花多久、玩了幾次；
  8 個單字各有三個符號（第 1、2、3 關）：✓ 一次拼對、△ 有點錯或用提示、✗ 這一題 0 分。最下面一列是全班平均和每個字幾個人有錯。
- **每人顯示哪一次**：同一位學生玩很多次時，可以選「最高分的那一次／最近的一次／第一次」。
- **個人明細**（點座號）：24 題逐題列出——挖空的是哪幾個字母、哪一格點錯、點成哪個字母、哪一格用了提示、有沒有偷看圖片。
- **全班錯在哪裡**：最需要再練習的字；每個字各關幾個人有錯、每個字母幾個人錯、最常被點成哪個字母（例如「elephant 第 3 個字母 e 點成 a（2 人）」）。
- **下載成績（CSV）**：Excel、Google 試算表都能開；**列印**；**清除這一班的成績**；單筆刪除。

### 資料存在哪裡

- 沒有後端、沒有帳號：QR Code 裡面就是成績本身（班級、座號、分數、每一題的作答），**沒有姓名**。
- 老師專區的資料只存在**老師那一台裝置的瀏覽器**（localStorage `animalSpelling.teacher.v1`），不會傳到網路上；
  換一台裝置、清除瀏覽器資料、用無痕視窗就看不到。重要的成績請按「下載成績」留存。
- 學生裝置上的紀錄在 localStorage `animalSpelling.v1`（最多留 80 筆）。
- 成績碼有檢查碼，改過分數的成績碼會被拒收；但這只是防打錯，不是防偽造——有心的學生看得懂程式就能做出假的成績碼。

## 聲音

| 單字 | 聲音 | 錄音者／聲音 | 授權 |
|---|---|---|---|
| elephant | 真人錄音（美式） | 來源頁沒有標示 | 公有領域 |
| horse | 真人錄音（美式） | Dvortygirl（來源頁推定） | CC BY-SA 3.0 |
| lion | 真人錄音（美式） | Dvortygirl | CC BY-SA 3.0 |
| monkey | 真人錄音（美式） | Dvortygirl | CC BY-SA 3.0 |
| tiger | 真人錄音（美式） | Dvortygirl | CC BY-SA 3.0 |
| turtle | 真人錄音（美式） | Dvortygirl | CC BY-SA 3.0 |
| zebra | 真人錄音（美式） | Dvortygirl（來源頁推定） | CC BY-SA 3.0 |
| koala | **ElevenLabs 語音（合成，不是真人錄音）** | Bella（eleven_v4） | ElevenLabs 付費方案 |

- 7 個真人錄音來自 Wikimedia Commons（`En-us-<單字>.ogg`），取自本倉庫 `english-passport/` 已經核對過的同一批檔案
  （115.11.13 下載、115.11.17 核對授權）。轉成 MP3、裁掉頭尾空白、調整音量，內容沒有更動。
- **CC BY-SA 3.0 的條件**：要標示錄音者與授權（遊戲首頁「聲音與圖片來源」已列出），
  轉檔後的錄音仍以同一授權釋出；可以用在課堂、也可以商業使用。
- koala：真人錄音是有的——Wikimedia Commons 的 `En-us-koala.oga`（美式，作者 Paul2520，CC BY-SA 4.0，
  115.12.8 讀 Commons 頁面）。但這個雲端環境下載時 Wikimedia 一直回 429，拿不到檔案，
  所以暫時用 ElevenLabs 產生（用了 12 點額度），遊戲畫面上標示「ElevenLabs 語音」。
  拿到那個檔案後：轉成 MP3 放到 `assets/audio/koala.mp3`，`app.src.html` 的 `WORDS` 把 koala 改成
  `human: true`、`by: 'Paul2520'`、`lic: 'CC BY-SA 4.0'`、`file: 'En-us-koala.oga'`（授權連結要用 4.0 的），
  更新 `發音追蹤表.csv` 與「聲音與圖片來源」的說明，先用語音辨識核對發音，再重新建置、跑測試。
- 每個音檔都用兩套離線語音辨識（Whisper small.en、Parakeet TDT 0.6b v2）核對過，辨識結果和單字相同；
  zebra 是美式 /ˈziːbrə/，koala 重音在第二音節 /koʊˈɑːlə/。
- 逐檔的來源、錄音者、授權、取得日期、處理方式、檔案雜湊：[`發音追蹤表.csv`](發音追蹤表.csv)。
- 不使用裝置語音（speechSynthesis）。答對、答錯的音效是程式即時產生的。

## 圖片

動物圖示是 [Fluent Emoji](https://github.com/microsoft/fluentui-emoji)（© Microsoft Corporation，MIT License），放在 `assets/img/`。

## 檔案

| 檔案 | 說明 |
|---|---|
| `app.src.html` | 遊戲的原始程式（改這一份） |
| `teacher.src.html` | 老師專區的原始程式（改這一份） |
| `shared.js` | 成績碼的編碼與解碼，遊戲和老師專區共用（格式說明寫在檔案開頭） |
| `build.py` | 把聲音、圖片、QR Code、共用程式嵌進去，產生 `index.html` 和 `teacher.html` |
| `index.html`、`teacher.html` | 建置結果，**不要直接改** |
| `vendor/qrcode.min.js` | 畫 QR Code 的元件 qrcodejs（© 2012 davidshimjs，MIT，授權全文 `vendor/LICENSE-qrcodejs.txt`） |
| `vendor/jsQR.js` | 讀 QR Code 的元件 jsQR（Apache License 2.0，授權全文 `vendor/LICENSE-jsqr.txt`） |
| `assets/audio/*.mp3` | 8 個單字的聲音＋一段無聲（iPad 第一次點畫面時用來解鎖聲音） |
| `assets/img/*.svg` | 8 個動物圖示 |
| `assets/qr.svg` | 遊戲網址的 QR Code（首頁「給學生掃 QR Code」） |
| `tests/play.js`、`tests/teacher.js`、`tests/lib.js` | 自動測試（遊戲、老師專區、共用工具） |
| `發音追蹤表.csv` | 每個音檔的來源與授權 |

## 修改與測試

```bash
cd animal-spelling
python3 build.py
```

```bash
cd ..
node animal-spelling/tests/play.js
```

```bash
node animal-spelling/tests/teacher.js
```

測試要 Playwright（Chromium）；`teacher.js` 另外要 ffmpeg（做模擬相機的影片）。兩支都要顯示「全部通過」才推上 GitHub，
並把 `app.src.html` 和 `teacher.src.html` 的 `VERSION` 改成同一個新版本。

- `play.js`：全對 100 分、每題錯一次 76 分、每題用一次提示 76 分、班級與座號必填、成績 QR Code 讀回來和實際作答一樣
  （每一題點錯的字母、提示的位置）、最低分與發亮提示、鍵盤輸入、60 秒挑戰、8 個音檔都能解碼、
  出題規則（每個字每一關各出 300 次）、8 種螢幕尺寸不跑版。
- `teacher.js`：真的玩一場 → 同一台裝置自動帶入並逐題核對；從截圖讀取、貼上成績碼（重複、改過、亂貼）、手動登記；
  用 Chromium 的模擬相機實際掃描（畫面故意轉 4 度、弄糊、調暗）；全班統計、每人顯示哪一次、CSV 內容與下載、
  刪除與清除；手機、平板、電腦版面。

改成績碼的格式（`shared.js`）時要換開頭的 `ASG1`，否則舊的 QR Code 會被新程式讀錯。

### 換單字

1. `app.src.html` 的 `WORDS`（單字、中文、聲音來源）和 `build.py` 的 `WORDS`。
2. `assets/audio/<單字>.mp3`、`assets/img/<單字>.svg`。
3. 滿分是用 8 個字算的（`LEVELS` 的 `pts` 與 `BONUS`）；字數改了，配分也要跟著改成 100。
4. `shared.js` 的 `W`、`ZH`（順序就是成績碼裡的單字編號，最多 8 個字）和 `tests/teacher.js` 的 `DEF1`、`DEF2`。
5. 更新 `發音追蹤表.csv` 與「聲音與圖片來源」，重新建置、跑測試。

## 已知限制

- 自動測試只在 Chromium 跑過，**沒有在實體 iPad（Safari）上測過**。
- **相機掃描沒有用真的相機測過**：只用 Chromium 的模擬相機確認流程和辨識元件是通的。實際教室的反光、距離、
  螢幕亮度都可能影響；掃不到時可以改用「從照片讀取」「貼上成績碼」或「手動登記總成績」。相機需要 https（GitHub Pages 是）並允許網站使用相機。
- 成績不會自動上傳：要老師掃描（或學生截圖／傳成績碼）才會進到老師專區，而且只存在老師那一台裝置。
  要做到「學生按一下就自動送到老師的 Google 試算表」需要老師部署一支 Google Apps Script，目前沒有做。
- 座號是學生自己輸入的，打錯座號就會登記在別的座號底下（老師專區可以單筆刪除後請學生重交）。
- 7 個真人錄音的授權是 115.11.17 核對的；115.12.8 這個雲端環境連不到 Wikimedia，沒有重新核對。
