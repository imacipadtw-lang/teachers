# Animal Spelling Safari 動物拼字大冒險

國小五年級英語課用的拼字遊戲：8 個動物單字 **elephant、horse、lion、monkey、tiger、turtle、zebra、koala**。
學生先聽、再把不見的字母填回去，三關玩完得到 0–100 分。

- 遊戲網址：https://imacipadtw-lang.github.io/teachers/animal-spelling/
- 單一檔案（`index.html`，約 350 KB），圖片和聲音都內嵌，載入後不需要再連網。
- iPad、Chromebook、手機、電腦都可以玩；有實體鍵盤時可以直接打字。

## 怎麼玩

1. **輸入班級**（必填，可以點「一甲…六甲」或自己打），座號可填可不填。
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
4. **成績頁**：分數、稱號、答對題數、最高連續答對、收集到的動物、要再練習的字、這台裝置的排行榜。
5. **60 秒快拼挑戰**：玩完後的加分遊戲，不算在分數裡。

「再聽一次」和「慢慢聽」（0.7 倍速）不扣分，可以一直按。

## 班級與成績存在哪裡

班級、座號、成績只存在**這台裝置的瀏覽器**（localStorage `animalSpelling.v1`），不會傳到任何地方，
所以老師沒辦法在自己的電腦上看到全班成績；要記錄成績請學生把最後的成績頁給老師看，或截圖。
清除瀏覽器資料、用無痕視窗時，紀錄會消失。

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
| `app.src.html` | 原始程式（改這一份） |
| `build.py` | 把聲音、圖片、QR Code 嵌進去，產生 `index.html` |
| `index.html` | 建置結果，**不要直接改** |
| `assets/audio/*.mp3` | 8 個單字的聲音＋一段無聲（iPad 第一次點畫面時用來解鎖聲音） |
| `assets/img/*.svg` | 8 個動物圖示 |
| `assets/qr.svg` | 遊戲網址的 QR Code（首頁「給學生掃 QR Code」） |
| `tests/play.js` | 自動測試 |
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

測試要 Playwright（Chromium）。內容：全對 100 分、每題錯一次 76 分、每題用一次提示 76 分、最低分與發亮提示、
鍵盤輸入、60 秒挑戰、8 個音檔都能解碼、出題規則（每個字每一關各出 300 次）、8 種螢幕尺寸不跑版、QR Code 圖片。
改完要顯示「全部通過」才推上 GitHub，並更新 `app.src.html` 的 `VERSION`。

### 換單字

1. `app.src.html` 的 `WORDS`（單字、中文、聲音來源）和 `build.py` 的 `WORDS`。
2. `assets/audio/<單字>.mp3`、`assets/img/<單字>.svg`。
3. 滿分是用 8 個字算的（`LEVELS` 的 `pts` 與 `BONUS`）；字數改了，配分也要跟著改成 100。
4. 更新 `發音追蹤表.csv` 與「聲音與圖片來源」，重新建置、跑測試。

## 已知限制

- 自動測試只在 Chromium 跑過，沒有在實體 iPad（Safari）上測過。
- 成績只存在各自的裝置，沒有全班彙整。
- 7 個真人錄音的授權是 115.11.17 核對的；115.12.8 這個雲端環境連不到 Wikimedia，沒有重新核對。
