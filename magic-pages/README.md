> **著作權所有 © 2026 imacipadtw-lang，保留一切權利。** 本倉庫公開可見不代表授權，詳見倉庫根目錄 [LICENSE](../LICENSE)。

# Magic Pages @ Tucheng 土城魔法書城

跨領域英語創作與數位出版課程（暑期營隊，15 天 × 每天下午 4 節 × 40 分鐘＝60 節）。
一班 28 人（7 個編輯部，每部 4 人），一到六年級混齡；每節一位主教、兩位副教，四位教師各主教 15 節、副教 30 節（`MP.HELP`、`MP.staffCount`）。
核心理念是媒體與人工智慧素養（MAIL），SEL 是故事主題，英語是學習媒介，數位繪本是具體成果；學生能動性依 OECD 預想、行動、反思（`MP.CORE`、`MP.THEMES`、`MP.AAR`，教案第六節）。
每個人寫一本自己的書（一、二年級可兩人合寫，最多兩人）：8 頁準預測性繪本（QPP：一個魔法句重複五次、第 7 頁轉折、第 8 頁留問題、每頁藏一個小祕密），做成會說話、會動、會唱的電子書，後頁有 Scratch 小遊戲 QR Code；紙本每人一冊、共 28 冊（兩人合寫的書兩人各一冊；`MP.EDITIONS`）。
QPP 依黃惠玲副教授的工作坊簡報與學員手冊（2026.12.16），見 `plan.html` 第三節。小作家旅程七站（`MP.PROCESS`，整理自 Graves、Ray & Cleaveland、Talk for Writing、Tell it Again!、Shulevitz）、故事骨架（`MP.FRAME`，改寫自 Story Spine）、八種笑點（`MP.FUN`）、畫材與紙張（`MP.ARTKIT`）在第四節；遊戲模式（`MP.MODES`）與作家護照（`MP.PASS`）在第五節。
SEL 五大能力在第六節（`SELTAG`），學生唯一使用的 AI 是因材網 e度（`MP.TOOLS`）。經費申請表（`MP.FORM`，以一班 28 人、60 節估算，上限 103,000 元）與各項明細（`MP.MAT`）在第十四節。
每一頁左上角是會轉的土城國小校徽，按了回首頁（`assets/crest.js`）；上課簡報右側「👩‍🏫 教學指引」打開老師說明（各科教學流程在 `MP.GUIDE`）。五本範例電子書在 `samples.html`（`assets/samples.js`，程式畫的示意），A4 課程架構圖在 `arch.html`（下載檔在 `download/`，改了要重新輸出）。

網址：https://imacipadtw-lang.github.io/teachers/magic-pages/
招生宣傳單：`flyer.html`（A4 一張，附 QR Code 與報名回條）。

| 頁面 | 用途 |
|---|---|
| `index.html` | 入口：3D 首頁、十五天冒險地圖、四位教師的分工、工具箱 |
| `class.html?d=1`…`15` | 每日上課簡報（每天 23 頁：封面、今日任務、每節開場＋四步驟、出口卡） |
| `play.html` | iPad 小遊戲（簡報上的 QR Code 會直接開到對應的遊戲）；示範書的三個遊戲：`?g=book` 魔法書共讀、`?g=order` 故事排排站、`?g=pair` 句子配圖（四選一） |
| `plan.html` | 課程計畫與教案（理念、QPP 設計架構、SDGs、課綱對應、配課表、流程圖、60 節活動、評量與 QPP 學習紀錄、教材教具與獎勵品申請清單），可列印成 PDF |
| `sheets.html` | 九張學習單（魔法句單、示範書圖卡、8 頁分鏡單、草稿單、四顆星互評卡、三層提問卡、朗讀自評、校對清單、營隊自評），A4 直接列印，每張一頁 |
| `credits.html` | 聲音與程式授權 |

## 上課怎麼用

- 簡報：點畫面空白處或按 `→` 下一頁，`←` 上一頁，數字鍵 `1`–`4` 跳到第幾節；右上角計時器點一下開始／暫停（或按 `T`）；`N` 老師說明（流程、評量、教材教具）；`F` 全螢幕；右上角 `≡` 可以換天。
- 單字卡片點一下會發音；QR Code 點一下放大，再點一下 QR Code 會直接開遊戲（示範用）。
- 有 🎤 的頁面是「聲音魔法表」：全班一起說，聲音越大，小精靈 Lumi 越亮、小星球開越多花。只量音量，不錄音。沒有麥克風的裝置，點一下也會施放一次魔法。
- 畫面上的小精靈和小星球可以點、可以拖著轉。

## 配課（60 節）

四位教師各 15 節：英語、美術 Day 1–8（每天各 2 節、隔天交換先後；Day 8 各 1 節），資訊 Day 8–15，數位出版 Day 9–15（Day 9–14 每天資訊 2 節＋數位出版 2 節，Day 15 數位出版 3 節＋資訊 1 節）；同一位老師一天最多連上 2 節。
要調整，改 `assets/data.js` 裡每一節的第一個參數（`EN`／`ART`／`PUB`／`CODE`）。

## 檔案

- `assets/data.js`：**課程的唯一正本**（15 天、60 節、240 個步驟、單字、句型、QPP 四大指標與 8 頁結構 `MP.QPP`、魔法句選單 `MP.QPAT`、示範書 `MP.BOOK`、遊戲題目、評量規準、教材清單 `MP.MAT`、課綱條文）。教案頁、簡報、遊戲都讀它，不要在別的地方另外打字。
- `assets/book.js`：示範書的畫面（emoji 排版，簡報、遊戲、學習單共用）。步驟的附加 `book`（read／pic／find，`at` 起始頁）與 `qpp`（stars／pages／twist／q3／pat）在簡報上畫出示範書與 QPP 卡片。
- `assets/clips.js`＋`voice/`：示範書九句的錄音（key 是小寫句子，`MPU.say` 會先找這裡）。
- 教材清單的單價是估價；`MP.MATCAP`＝方案三 60–69 節教學材料費上限 42,000 元，冒煙測試會檢查不超過。
- `assets/stage3d.js`：3D 舞台（Three.js）：小星球、魔法書、小精靈 Lumi；`POSES` 是各種頁面的擺位。
- `assets/common.js`：發音、音效、QR Code、麥克風音量、星星。
- `assets/voices.js`：48 個單字的真人錄音網址（Wikimedia Commons，取自本倉庫 `english-passport/真人發音追蹤表.csv` 核對過的那一份；播放時才連線）。
- `vendor/`：three.js r160、qrcode-generator、Fredoka／Nunito 字型，都放本機，不用 CDN。
- 公開倉庫**不放老師與學生姓名**，頁面只寫角色；首頁「老師設定」把姓名存在各自裝置的 localStorage（`mp.names`），教案頁列印時會帶出來。

## 改完要做的檢查

```bash
# 1. 課綱條文和國教院原文逐字比對（改了 MP.STD 一定要跑）
python3 magic-pages/tools/check_standards.py --fetch

# 2. 冒煙測試：345 頁簡報、八種遊戲、其他頁面
cd magic-pages && python3 -m http.server 8770 &
python3 magic-pages/tests/smoke.py
```

改了 `assets/` 之後，把各頁 `?v=` 的版本號一起改（瀏覽器才不會用到舊檔）。

## 聲音

- 單字（六組 48 個，全部選自本校英語護照 700 字）：真人錄音。授權需要標示，列在 `credits.html`。
- 行動片語與句子：目前用裝置語音，畫面左下角會標示「電腦語音」。上課時以英語教師的示範為準。
- 待辦：ElevenLabs 額度 115.12.7 只剩 2 點（115.12.21 凌晨重置）。重置後把 6 個行動片語、10 句句子積木與故事公式例句錄成音檔（做法照 `diwali-party/make_voice.py`：Emma、`eleven_multilingual_v2`、每批 15 秒內、用 `<break time="1.5s" />` 切檔），加進 `assets/` 並在 `MPU.say` 優先播放。

## 設計上的決定

- 每節固定四步（暖身 5′、學一學 10′、做一做／玩一玩 20′、收尾 5′），流程簡單，四位教師好銜接。
- 題目由學生自選；Day 2 先學分辨真的與 AI 做的，再從六個主題（主題靈感牆）選題，也可以自己提題目；Day 15 用預想、行動、反思回顧。
- 投影畫面上只放教學內容，操作說明都放在「老師說明」（`N`）。
- 數位出版教師的節次只寫到任務層級，實際操作由教師現場示範。

## 整份資料 PDF

`python3 tools/make_full_pdf.py`（先開 `python3 -m http.server 8770`）把課程架構圖、完整教案、五本範例書、學習單、招生宣傳單合成 `download/magic-pages-full.pdf`，首頁與教案上方的「整份資料 PDF」按鈕連到這個檔。改了這幾頁要重跑一次。
