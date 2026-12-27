> **著作權所有 © 2026 imacipadtw-lang，保留一切權利。** 本資料夾公開可見不代表授權，見倉庫根目錄 `LICENSE`。

# Lunch Box Lab 原始檔

發布網址：https://claude.ai/artifact/5CrCV1GGNXaZYRqdmocLRZ

## 檔案
- `app.html`：程式本體（HTML/CSS/JS）。`<!--CLIPS-->` 和 `<!--QR-->` 是建置時替換的位置。
- `clips-vocab.js`：ElevenLabs 錄音（聲音 Bella、模型 eleven_v4），13 個範例字 × 3 句（單字、I like ___.、I want some ___.），共 39 段。已用 ElevenLabs 轉文字逐句核對內容和切點。
- `clips-feedback.js`：鼓勵語與各站開場語 10 段（Great job! … Listen and catch!），同樣已轉文字核對。
- `segs.json`、`fbsegs.json`：上面兩份錄音的切點（秒）。
- `qr.svg`：網址 QR code（python `qrcode` 產生，已解碼確認）。
- `anime.css`、`anime.js`：動漫風的原創吉祥物 Boxy（紫色便當盒、薄荷綠盒蓋與貓耳朵、鬍鬚、右後方插一雙筷子、盒蓋上是土城國小校徽）與漫畫風回饋特效（見下方「動漫風角色與特效」）。`<!--ANIME-->` 是建置時替換的位置。
- `home.css`、`home.js`：首頁（見下方「首頁：派對桌」）。`<!--HOME-->` 是建置時替換的位置。
- `fit.css`、`fit.js`：一個畫面看完（見下方「一個畫面」）。`<!--FIT-->` 是建置時替換的位置。
- `speed3d.css`、`speed3d.js`：Speed Round 的舞臺（見下方「Speed Round：節慶夜晚的舞臺」）。`<!--SPEED3D-->`
- `pack3d.css`、`pack3d.js`：Pack the Box 的舞臺（見下方「Pack the Box：轉盤和立體便當盒」）。`<!--PACK3D-->` 是建置時替換的位置。
- `build.py`：把上面組成 `/home/user/lunch-box-lab.html`（環境變數 `LBL_OUT` 可改輸出位置）。
- `make_pages.py`：把建置結果包成可放在 GitHub Pages 的完整網頁 `index.html`。
- `normalize_clips.py`：錄音音量平衡。`voice_tools.py`：錄音嵌入與狀態。`sync_github.sh`：同步到 GitHub。
- `tests/`：自動測試，`bash tests/run_all.sh`（`LBL_URL` 可改測試的檔案）。

## 重建
```bash
python3 /home/user/lunch-box-lab-src/build.py
```
然後用 Artifact 工具發布 `/home/user/lunch-box-lab.html`（同一路徑會更新同一網址）。

## 第一次在真的 iPad 上測試，請看這幾件事
我只能在電腦瀏覽器（Chromium）測試，沒有真的 iPad Safari。請在 iPad 上確認：
1. 開網址，先點一下畫面，進 Catch，聽得到真人聲音（iPad 側邊靜音開關要關、音量要開）。教師工具有「測試這台的聲音」。
2. 左下角有粉紅便當角色 Boxy；答對時跳起來、星星眼、出現漫畫字（POP! YUM!…），答錯時冒汗、出現 hmm?，連續答對 3 次出現 COMBO 和火焰。
3. 拿到印章時，畫面中間有「NEW STAMP!」的印章蓋下來；結果卡上已拿到的印章會有光掃過。
4. Party Menu：三人一組一台 iPad，選食物、選對說法、看到完成的菜單；錯了只問 Can you count it?。
5. 動畫太卡或想要安靜的畫面：教師工具 →「動畫角色與特效」按一下關閉（只影響這台）。
6. 使用說明 →「為什麼這樣設計」是給觀課、議課看的素養與理論對照。
7. 有問題請記下：哪一頁、哪一台 iPad、iPadOS 版本、做了什麼，再回報。

## 一個畫面（115.12.13）
老師的要求：**每一頁都要在同一個畫面看完**。上課時畫面下面被切掉，就得一直捲、一直放大縮小，很不方便。

- 橫的螢幕（寬 700 以上、寬大於高）上，首頁和每一個遊戲都排在視窗裡，不會捲動。直的手機照舊是可以捲的一頁。結果卡、教師工具、學習證據、單字設定、使用說明是文件，照舊可以捲。
- 做法（`fit.js`）：`body` 加上 `fit`，在 `.view` 上給兩個數字 `--fw`、`--fh`（這個畫面可以用的寬和高）；`fit.css` 用這兩個數字把每一頁排成橫的（例如 Spin 的桌子在左、字和按鈕在右、三個盒子在下面）。還是放不下時，整個 `.view` 等比例縮小到剛好放得下（最小 0.5；再放不下才讓它捲，並加上 `fit-over`）。每次畫面重畫、有東西顯示或隱藏、視窗大小改變，都會重算。
- **新增或修改任何一頁，都要在 `tests/fit.js` 走過它的每一個狀態**（開始、作答中、說明出現、結束）。這支測試用五種大小（教室筆電 1288×622、放在上課簡報裡 1288×558、兩種橫放的 iPad、投影 1920×940）檢查：沒有東西超出下緣、不會左右捲、沒有縮到小於 0.72。尺寸請用 `var(--fh)`、`var(--fw)` 算，不要用固定的高度或 `vh`。
- 首頁：舞臺佔滿畫面，下面一條 40 分鐘時間軸；時間表，以及「延伸練習、老師的工具、離線版」收在兩個抽屜裡（`.hsheet`，按鈕在 `#home-tabs`，Esc 或「回到舞臺」關閉）。直的手機上沒有抽屜，全部照原樣排在頁面上。
- 吉祥物在一個畫面模式下平常收在畫面下方，答對、答錯時才跳上來，不會一直蓋住左下角的按鈕。
- 放在上課簡報裡（`../diwali-party/class.html`、`talk.html` 的 iframe）時，上方的選單列不顯示（簡報自己有一列），多出來的高度給內容用。只認自己網站上的 `diwali-party`，其他地方嵌入不受影響。
- 沒有做到：沒有在教室的電腦和真的 iPad 上看過；iPad 的 Safari 工具列收起、展開時高度會變，程式會跟著重算，但沒有實機確認。

## Pack the Box：轉盤和立體便當盒（115.12.13）
老師的要求：這一頁要更有創意，動畫豐富、立體、可以 360 度轉，讓孩子真的想玩。

- 舞臺（`pack3d.js` 的 `LBLPack.stage`）：黃昏的節慶廚房。左邊一張會轉的轉盤，四樣食物站在上面；右邊一個立體的便當盒。
- **轉盤**：用手指或滑鼠拖會跟著轉，甩一下會自己繼續轉、慢慢停在最近的位置（經過每一格有滴答聲）。每一樣食物都是真的按鈕（鍵盤、螢幕報讀都能用）；手指從食物上開始拖也算拖，不會誤選。停著的時候食物站定不動，只有裡面的角色會輕輕動，所以不會點不到。答錯兩次，對的那一樣會轉到最前面並亮起來。
- **便當盒**：用 CSS 3D 做的（底、四面牆、金色的邊、透明的蓋子），可以拖著轉一整圈、上下傾斜；放手後會慢慢停。食物飛進去時會轉一圈、落地會壓扁再彈回來，便當盒也會震一下。六格裝滿後蓋子蓋上、便當盒自己轉兩圈、裡面的食物一起跳。
- 遊戲規則沒有改：聽 `I want some ___.`，第一次點對 3 顆星、第二次 2 顆、第三次 1 顆；六格；最高分、印章照舊。規則在 `app.html` 的 `pack()`，`pack3d.js` 只負責畫和動。
- 圖全部是程式畫的（SVG／CSS），沒有圖檔、沒有外部程式庫。系統設定「減少動態效果」或教師工具關掉特效時，舞臺不動，食物直接出現在便當盒裡，遊戲照常。
- 測試：`tests/pack3d.js`（拖和點分得開、甩了會自己停、便當盒拖得動、答錯兩次的提示、用鍵盤玩完一局、蓋子、再玩一次、減少動態、直的手機）。
- 沒有做到：沒有在真的 iPad 上試過（CSS 3D 在 Safari 的顯示、手指拖的手感）。Party Menu、Impostor、Speed Round 的畫面還沒有換成同一種舞臺。

### 便當盒 360 度旋轉，食物是立體的（115.12.14）
老師的要求：便當盒要能 360 度旋轉，下面加箭頭標示「可以 360 度旋轉」；轉的時候盒子裡的食物也要跟著轉，像旋轉椅一樣看得到正面、側面、背面，不是平面圖片。

- 食物不再永遠面向鏡頭，而是跟著便當盒一起轉。每一樣食物在盒子裡是一個立體（`pack3d.js` 的 `texture()`、`solid()`）：正面是原本的圖（黏土角色、照片或 emoji 都可以），後面是程式依圖的輪廓切出的立體：每一列有多寬就有多深（圓的東西轉起來也是圓的），用 20 片由前到後、9 片由左到右的切片疊出來，顏色取自食物本身、左上打光；背面是左右相反的輪廓（看不到臉）。蒸氣、光暈這種半透明的部分只留在正面。
- 便當盒下面：一圈虛線箭頭（`.lb3-ring`）和標示「↻ 360° 可以轉一圈，看食物的正面、側面、背面」（`.lb3-turn`）。按中間轉一整圈，按兩邊的 ⟲ ⟳ 轉 90 度。手機直的畫面只留 ⟲ 360° ⟳，放在便當盒右上。
- 第一樣食物放進盒子後，便當盒會自己轉一圈給孩子看。
- 便當盒的 `role` 由 `img` 改成 `group`（裡面有按鈕）。`#pk-stage.__look(角度)` 讓測試、截圖把盒子停在某個角度。
- 檢查：在 Chromium 以 0°、45°、90°、135°、180°、270° 截圖看過三種圖示（黏土、照片、emoji）；`tests/pack3d.js`、`tests/fit.js` 通過。
- 沒有做到：沒有在真的 iPad 上看過；每樣食物約 30 個 3D 圖層（六樣約 180 個），舊 iPad 若轉起來卡，可把 `NS`（20）調小。正好側面 90 度時切片之間看得到細紋。左邊轉盤上的食物還是平面的（只有便當盒裡的是立體）。

## Speed Round：節慶夜晚的舞臺（115.12.13）
老師的要求：這一頁要和運動會那一份一樣有互動感，和 Pack the Box 同一個系列。**規則、句子、分數、語音都沒有改**（`app.html` 的 `speed()`），`speed3d.js` 只負責畫和動：
- 黃昏的天空、一串小燈；食物站在一個會轉的黃銅圓盤上（抽人時快轉兩圈）。
- **六盞油燈，一個座號一盞**（左邊 A 組 1、3、5，右邊 B 組 2、4、6）：輪到過就點亮，說對越多火越高；被抽到的那一盞會跳；缺席的變暗。這一段的目標「每人至少開口一次」，就是六盞燈全亮。
- 座號牌像鼓一樣翻一圈；倒數的圓環尾端有一顆火花跟著跑，時間到圓環閃兩下。
- 說對：從那位同學的燈射出一發煙火（A 組暖色、B 組冷色）；再練：圓盤晃一下。
- 出席的同學都輪到一次時：全部的燈一起跳、連放煙火，畫面出現「每個人都開口了！」（一節課只出現一次）。
- 關掉動畫（教師工具的特效開關，或系統的「減少動態效果」）時：燈照樣亮，其他都不動。
- 版面沒有變（裝飾都是疊在舞臺裡的圖層），所以「一個畫面」的排法照舊。測試 `tests/speed3d.js`。
- 沒有做到：沒有在教室的電腦和真的 iPad 上看過。

## 首頁：派對桌（115.12.13）
首頁改成一個舞臺加一張流程表，取代原本的格子。

- **舞臺**（`home.js` 的 `LBLHome.mount`）：黃昏的節慶庭院，一張會轉的圓桌，六個站的黏土角色（`chars.js`）站在桌邊，各拿一樣代表那一站的東西。可以用手指或滑鼠拖著轉（有慣性，停在最近的一站），點旁邊的角色會轉到前面，點最前面的角色就開那一站；鍵盤 ← → 和 1-6 也可以。下面的卡片寫最前面那一站的時間、使用的設備、學生做什麼、留下的學習證據。
- **點燈**：到過的站會亮一盞燈，桌面的花瓣、上方的燈串、遠處的窗戶跟著亮；六盞都亮會放煙火。紀錄放在 `lunchboxlab.v1` 的 `lamps`（`{d:日期, on:{站:1}, fresh:[剛亮的]}`），換一天或在 Spin 按「新的一節課」就重來。站在 Lunch Box Lab 裡的（Spin、Impostor、Party Menu、Speed Round）是打開時記下、等那一站自己存檔時才寫入；另開分頁的（Wordwall、錄音站）是點連結時亮。**打開一站本身不可以寫入 localStorage**：說課簡報把 Spin 開在簡報裡示範，示範不能進上課紀錄（`diwali-party/tests/talk.js` 會檢查）。
- **聲音**：只有使用者自己的動作才出聲（拖桌子的滴答、點燈）。回到首頁不出聲（`tests/review3.js`）。
- **流程表**：40 分鐘的時間軸（前 20 分鐘畫短、後 20 分鐘照比例；教師工具的分段計時在跑、而且是教案原本的分段時，會有一條線標出現在在哪裡）＋一列一段的時間表，顏色是四學。每一列就是連結，class 仍是 `.bento a.cell`、六個站有 `.no`，`diwali-party/tests/path.js` 靠這個檢查 1 → 6。
- 六個站的時間、設備、說明寫在 `app.html` 的 `STATIONS`，**要和教案（`diwali-party/plan.html` 柒）一起改**。
- 圖都是程式畫的（SVG／CSS），沒有圖檔、沒有外部程式庫。系統設定「減少動態效果」或教師工具關掉特效時，舞臺不動但都能用。
- 測試：`tests/home.js`（轉桌、開站、點燈、隔天不留、時間軸、減少動態、手機平板版面）。新增 class 前先查有沒有撞名（這次撞到 `.opt`、`.shelf`、`.fl`）。

## Spin 的派對桌、角色圖、離線版（115.12.13）
- **Spin 改成會轉的派對桌**：和首頁同一張桌子（`home.js` 的 `LBLHome.table(el, o)`），13 個食物角色站在桌邊。按 GO、按「轉！」或用手撥，桌子轉三圈多停下來，停在最前面的那一個就是抽到的字（`spinTo(idx, done)`；`tests/wheel.js` 會檢查「最前面的角色＝抽到的字」）。抽哪一個字的規則（`pickNext`）沒有改，只換了畫面。
- **圖一律用自己畫的角色**：預設 `icons:'clay'`（`iconsV:3`，舊裝置存的設定會換過來一次）；要用實物照片，在「單字設定」選「實物照片」。便當盒角色加了表情。
- **離線版**（首頁最下面）：
  - 「安裝到這台電腦」＝瀏覽器的安裝（`manifest.webmanifest`、`icon-192/512.png`）。Chrome 會在桌面放捷徑。瀏覽器沒有給安裝視窗時，按鈕會寫出從 Chrome 選單怎麼裝。
  - 「下載離線檔」＝把 `index.html` 存成一個檔。用檔案打開時（`IS_FILE`）連到上課簡報、錄音站、教案的連結改指向網站（`DP`），那幾樣要有網路。
  - 書籤列：網頁不能自己加書籤，所以放一顆可以拖到書籤列的連結，並寫出 Ctrl＋D。
  - `sw.js`：有網路時一律拿網站上的（和以前一樣），網站沒回應才用這台裝置存的那一份（`lbl-shell-v1`）；字型和 `../diwali-party/sw.js` 共用 `lesson-fonts-v1`。範圍只有這個資料夾。只在 github.io 和 localhost 登記。要停用：把 `sw.js` 換成只取消登記自己的版本。
  - 整堂課（上課簡報、學生入口、錄音站）的離線版在 `../diwali-party/` 的入口頁「離線版」，一顆按鈕全部存好。
- 測試：`tests/offline.js`（存成檔案打開、從網址打開、關掉網路再打開）。`run_all.sh` 現在 19 組。
- 沒有做到：沒有在教室的電腦和真的 iPad 上試過安裝與離線；Impostor、Party Menu、Speed Round 的畫面還沒有換成同一個系列的舞臺。

## 開場影片、每一頁的 QR code、提醒視窗、量詞（115.12.13）
- **開場影片**（`intro.js`、`intro.css`，`build.py` 在 `<!--INTRO-->` 併入；影片 `welcome.mp4`、封面 `welcome.jpg` 放在這個資料夾）：
  - 什麼時候播：首頁（網址沒有 `#` 或 `#home`）**重新打開**的時候，而且是從網站或本機伺服器、在自己的視窗裡。其他頁、按「上一頁」回來、放在簡報的 iframe 裡、單一離線檔（`IS_FILE`）都不播。自動測試的瀏覽器（`navigator.webdriver`）也不播，要測就先設 `window.LBL_INTRO = true`（`tests/intro.js`）。
  - 瀏覽器不准自動有聲播放時先靜音播；點一下畫面＝全螢幕＋從頭有聲播放。「略過 ✕」或 Esc 直接進首頁。左上角標「AI 生成影片」。九秒內影片沒有開始（沒有網路、也沒有存好的那一份）就直接進首頁。
  - **過場**（`cut()`）：影片最後一格右上的光點飛到兩位老師手上的銀盤 → 鏡頭往盤子衝（`<video>` 放大）→ 盤子變成金色的圓盤長滿整個畫面（上面有轉動的花紋和金盞花瓣）→ 金色從派對桌的位置像光圈一樣打開，露出首頁，桌子正轉著慢下來（`LBLHome.whirl`）。光點、銀盤在畫面上的位置寫在 `SPARK`、`PLATE`（影片最後一格的比例）；**換影片要重新量**。系統設定「減少動態效果」時沒有過場，影片直接收掉。
  - 從觀課入口頁的影片接過來（`../diwali-party/index.html` 播完會寫 `sessionStorage` 的 `lbl.arrive` 再換頁）：不再播一次影片，只做後半段（整片金色 → 打開）。`<head>` 後面那一小段程式讓畫面從第一格就是金色（`html.arriving`）。
  - `sw.js`（`lbl-shell-v2`）安裝時把影片整個存下來；沒有網路時播放器要的片段（Range）從存好的那一份切。
  - 影片是 1280×720 的 AI 生成影片放大成 1920×1080 再輕微銳利化（ffmpeg `scale=…:flags=lanczos,cas=0.5,unsharp`，crf 25，約 7.5 MB）。**臉在原檔裡很小，放大只能清楚一點**；要真的清楚得重新生成一支解析度高、人拍得近的影片。
- **每一頁右上角的 QR code**（`#qrchip`，`paintQr`／`qrTarget`／`qrBox`；`vendor/qrcode.min.js`，MIT）：遊戲頁（Spin、Impostor、Party Menu、Speed、Catch、Pack、Build It、Check、結果卡）的 QR code 打開**同一頁**；其他頁（首頁、教師工具…）打開**學生入口** `../diwali-party/kids.html`，並帶上這台裝置存的 Wordwall 連結和座號姓名（和觀課入口頁的 QR code 同一種連結）。點一下放大（全班坐在位子上掃）。QR code 一律指向網站的網址，離線檔上也一樣。放在簡報的 iframe 裡時上方列不顯示，簡報自己有 QR code。
- **提醒視窗**（`popup()`，一次一個；Enter、空白鍵、Esc 或點外面關掉）：Party Menu 選滿三樣卻沒有印度食物 → 「請至少選一種印度食物」，下面列出三樣印度食物。
- **量詞**（`MEASURE`）：Build It、Check 答完後，數不出來的字多一行「要數，就加量詞：a bowl of rice 一碗飯」（rice／curry＝bowl 碗，cream＝cup 杯，cake／fish／chicken＝piece 塊，naan＝piece 片）。上課簡報「Can you count it?」那一頁有同一張表。
- **Spin**：轉兩圈多、3.6 秒；速度先慢慢起來再慢慢停（`spinEase`）。系統設定「減少動態效果」時仍然會轉（抽字本身就是這個轉動），改成慢慢轉一圈、不傾斜。
- 115.12.27：影片自己播完時不再接進首頁，改成直接到外師前 20 分鐘的簡報（`../diwali-party/class.html#elta`；`intro.js` 的 `o.after()`，`app.html` 設定）。按「略過」或影片播不出來仍然留在首頁。`window.LBL_AFTER=''` 可以改回接進首頁。播的時候右下角的「我的學習進度」會先收起來（不然會蓋住「略過」）。
- 測試：`tests/intro.js`（影片、略過、播完的過場、從入口頁接過來、減少動態）、`tests/qrpop.js`（每一頁的 QR code 用 jsQR 讀回來核對網址、姓名帶得過去、提醒視窗、量詞）、`tests/fit.js`（提醒視窗和 QR 視窗在五種大小都完整）、`tests/offline.js`（沒有網路時影片從存好的那一份播）。`run_all.sh` 現在 23 組。
- 沒有做到：沒有在教室的電腦和真的 iPad 上看過過場與掃過 QR code。

## 動漫風角色與特效
- 吉祥物 **Boxy**：原創角色（便當盒身體、盒蓋插一雙筷子、盒蓋中央是土城國小校徽、大眼睛），不是任何現有作品的角色。115.11.19 為避免和市面上粉紅貓耳造型的角色相似，改成橘色便當盒＋青綠色盒蓋＋盒蓋中央土城國小校徽＋一般笑嘴；管理者希望保留可愛的貓耳，所以貓耳改成和盒蓋同色（內耳粉色）並加鬍鬚，筷子移到右後方。115.11.19 管理者要求「不要橘色、要小孩喜歡的潮顏色」，改成**夢幻紫色盒身＋薄荷綠盒蓋與貓耳**（在深紫色簡報背景與米白色程式背景上都夠顯眼；備選配色寫在 `/tmp` 的 `pal.py`，A＝電光藍綠＋萊姆、C＝萊姆＋電光紫）。辨識度來自「便當盒造型＋校徽＋紫／薄荷綠配色」，不是粉紅貓。貓耳仍用 `m-ear` 的抖動動畫。SVG 手繪，CSS 動畫：呼吸、眨眼、耳朵抖動；答對時跳起來變星星眼，答錯時冒汗（`> <`），連續答對 3 次起有火焰，過關跳舞，首頁揮手。
- 特效：答對的漫畫擬聲字（POP! YUM! WOW!…）、星星粒子、集中線爆發、COMBO 橫幅；拿到印章時印章「蓋下來」。答錯只有溫和的 hmm?，不處罰。
- 接法：`app.html` 的 `sfx.good／bad／win`、`say()`、`stamp()` 各呼叫一次 `window.ANIME`；角色的氣泡只顯示鼓勵語與指令（不顯示單字或題目句，避免破壞「只聽不看字」）。
- 守則：全部 `aria-hidden`、不接收點擊、不可聚焦；手機寬度（<480px）不顯示；`prefers-reduced-motion` 開啟時不產生任何特效；「教師工具」有一鍵關閉動畫。特效短（約 1 秒）、不擋題目，是依 Mayer 的一致性原則，只做回饋、不增加分心。測試：`tests/anime.js`。
- 閒置提示：Catch、Impostor、Build It、Check 上停下超過 16 秒沒有操作，Boxy 會揮手並用氣泡顯示這一關自己的指令（Listen and catch! 等，只有氣泡、不出聲），最多三次，一操作就重新計時。食物選項的圖片會輕輕浮動，答對時像彈跳（擠壓與拉伸），答錯時搖頭；動的是圖片，不是按鈕，所以不影響點擊。
- 要改角色顏色或表情：改 `anime.js` 裡的 SVG 與 `anime.css` 的姿勢類別（`.p-cheer`、`.p-oops`、`.p-win`、`.p-wave`、`.fire`）。

## 教學理論與素養
- App 內「使用說明 → 為什麼這樣設計」有完整對照表（活動、素養導向任務、核心素養、理論、學習證據）；這裡放摘要和參考文獻。
- 素養導向的做法：真實任務（為 Ankita 的排燈節派對準備食物）、學習歷程可見（✔ △ ? 課前課後）、小組合作與口說（Party Menu、菜單分享）、文化理解（印度食物與臺灣食物）、給鷹架不給答案（只問 Can you count it?）、快速溫和的回饋。
- 小組表現觀察（議課用）：「學習證據」頁有 Party Menu 的觀察表，5 個項目（聽與選、說句子、合作、文化理解、自我調整，各對應英-E-B1、B1、C2、C3、A1）× A、B 兩組，用學生自己卡片上同一組的 ? △ ✔ 記錄（? 還需要幫忙、△ 大部分做到、✔ 做到並能教別人）。資料只存在這台裝置，會一起複製到文字摘要，「新的一節課」會清空。測試：`tests/rubric.js`。這是教學設計的建議，不是官方評量規準。
- 間隔重複／提取練習：Spin 標成「? 不熟」和「△」的字，在 Catch 與 Pack the Box 出現的機率較高（權重 3／2／1），其他字照常出現。
- 課綱核心素養（英-E-A1、B1、C2、C3）的文字，是從各校公開的英語課程計畫轉引的課綱條文，**沒有直接核對教育部原文**（本環境連不到教育部網站）；學習表現編號沒有查到可核對的原文，所以沒有列。正式引用請對照課綱原文。
- 參考文獻（依作者與年代整理，沒有逐篇重新取得原文，正式引用前請查證）：
  - Asher, J. J. (1969). The total physical response approach to second language learning. *The Modern Language Journal, 53*(1), 3–17.
  - Black, P., & Wiliam, D. (1998). Assessment and classroom learning. *Assessment in Education, 5*(1), 7–74.
  - Deci, E. L., & Ryan, R. M. (2000). The "what" and "why" of goal pursuits. *Psychological Inquiry, 11*(4), 227–268.
  - Dweck, C. S. (2006). *Mindset: The new psychology of success*. Random House.
  - Ellis, R. (2003). *Task-based language learning and teaching*. Oxford University Press.
  - Johnson, D. W., & Johnson, R. T. (1999). *Learning together and alone* (5th ed.). Allyn & Bacon.
  - Krashen, S. D. (1982). *Principles and practice in second language acquisition*. Pergamon.
  - Long, M. H. (1991). Focus on form: A design feature in language teaching methodology. In K. de Bot et al. (Eds.), *Foreign language research in cross-cultural perspective* (pp. 39–52). John Benjamins.
  - Mayer, R. E. (2009). *Multimedia learning* (2nd ed.). Cambridge University Press.
  - Paivio, A. (1986). *Mental representations: A dual coding approach*. Oxford University Press.
  - Roediger, H. L., & Karpicke, J. D. (2006). Test-enhanced learning. *Psychological Science, 17*(3), 249–255.
  - Schmidt, R. W. (1990). The role of consciousness in second language learning. *Applied Linguistics, 11*(2), 129–158.
  - Swain, M. (1985). Communicative competence: Some roles of comprehensible input and comprehensible output in its development. In S. Gass & C. Madden (Eds.), *Input in second language acquisition* (pp. 235–253). Newbury House.
  - Um, E., Plass, J. L., Hayward, E. O., & Homer, B. D. (2012). Emotional design in multimedia learning. *Journal of Educational Psychology, 104*(2), 485–498.
  - Vygotsky, L. S. (1978). *Mind in society*. Harvard University Press.
  - Willis, J. (1996). *A framework for task-based learning*. Longman.
  - Wood, D., Bruner, J. S., & Ross, G. (1976). The role of tutoring in problem solving. *Journal of Child Psychology and Psychiatry, 17*(2), 89–100.

## 補錄新單字（例如英語護照 512–523）
1. 用 ElevenLabs 同一個聲音（voice_id `hpp4J3VqNfWAUOO0d1Us`）錄「Word. / I like forms. / I want some forms.」，每句空一行。
2. ffmpeg silencedetect 找出最大的停頓切段，再用轉文字的字詞時間點核對切點。
3. 存成新的 `clips-xxx.js`（`Object.assign(window.LBL_CLIPS,{...})`，key 是完整句子含句點，例如 `"I like apples."`），重建、發布。
4. 同時把 `DEFAULT_WORDS` 換成新字，或在網頁「單字設定」→「一次貼上整份單字表」貼上。

注意：2026-11-09 測試時 ElevenLabs 帳戶只剩約 38 點，補錄前需要額度。


## 發音（ElevenLabs 語音）
- **管理者 115.11.19 指示：一律用 ElevenLabs，不要用裝置語音。** 115.11.19 實測走完 Spin／Catch／Party Menu／Impostor／Speed／Pack／Build／Check 八站，沒有任何一句退回裝置語音（只有使用者自己新加的字還沒有音檔）。
- ElevenLabs 產生的是**合成語音**，不是真人錄音；畫面與文件請寫「ElevenLabs 語音」。
- 目前 39 個必要片段（13 個預設單字各自的單字、複數句子與兩個句型）、7 句固定指令與鼓勵語，全部都是 ElevenLabs 語音（Bella，eleven_v4），沒有拼接，也不用裝置語音。2026-11-17 使用者升級 ElevenLabs Starter 後補錄最後 15 句（cream、hamburger、cake、fish、chicken），逐字轉錄核對與切點對時全部正確。
- 只有使用者自己在「單字設定」新加的字沒有錄音，會用裝置語音。要預錄新字：`python3 voice_tools.py plan` 看要錄的文字，用 ElevenLabs 錄好後 `python3 voice_tools.py ingest <mp3> <tag> "<第1句>" "<第2句>" ...`（空一行分句，會自動切句、嵌入、並做音量平衡），再 `python3 build.py`。
- `normalize_clips.py`：把所有錄音的說話音量平衡到同一水準（目標 -21 dB，差距 0.8 dB 以內，峰值不超過 -1 dB）；原檔備份在 `voice-raw/old/`；可重複執行，已平衡的不會再動。
- 補錄排程「Lunch Box Lab 自動補錄真人發音」已不需要，已停用。

## 圖片（實物照片）
- 預設是實物照片（`photos-src/*.png` → `make_photos.py` → `photos.js`，建置時嵌入）。16 張：13 個課程字＋tangyuan、diya、box。
- 來源：Canva `generate-image`（AI 生成的食物照片）＋ `remove-background`（透明底），原圖 200×200，轉成 256px WebP。
- 「單字設定」可切換：實物照片／黏土角色（`chars.js`）／Emoji。自己新加的字沒有照片時，用黏土角色或 emoji。
- 重新生成某張：用 Canva generate-image 產生、remove-background 去背，存成 `photos-src/<key>.png`，執行 `python3 make_photos.py && python3 build.py`。
- 注意：Canva 同時去背太多張會回 HTTP 409，一次一張就行。
- 文字外漏防護：`tests/leaks.js` 檢查每個畫面（桌機、iPad 直式／橫式、iPad mini）沒有露出 `${…}`、undefined、NaN、[object …]，卡片不需要左右捲動，單字表的字沒有被截斷。
- 撞名防護：`tests/classes.js` 檢查按鈕、Build It 區塊、圖片容器沒有被新 CSS 蓋掉（曾發生 `.ghost`、`.slot`、`.ph` 撞名）。

## 交付檔案（都在 /home/user，來源腳本在本資料夾與 /home/user/b1-en）
- `B1_Digital_Learning_Open_Class_Lesson_Plan_Tucheng_ES_Grade5A_English_Ankitas_Lunch_Box.docx`：縣府 B1 格式、全英文、16 頁（`python3 /home/user/b1-en/fill_en.py` 重建）。
- `Lunch_Box_Lab_Cards_printable.pdf`：可列印字卡／圖卡（`python3 make_cards.py <輸出路徑>`）。
- `Ankita_Lesson_Cheat_Sheet_1page.pdf`：講師一頁速查卡（`python3 make_cheatsheet.py <輸出路徑>`）。
- Claude Docs 中文簡化教案與腳本：https://claude.ai/artifact/KackNxrrDEiALuSsy1EDsc
- 測試：`bash tests/run_all.sh`（classes、leaks、axe、nostore、voice、review3、full、pack、speed、wheel、soak、stamps、review4，共 13 組，全部 ok 才可發布）。
- 無障礙：`tests/axe.js` 用 axe-core 掃每個畫面（iPad 橫式／直式、手機、淺色／深色），需要先 `cd tests && npm install axe-core --no-save`（沒裝會略過）。skip-link 規則關閉，因為 App 用 #hash 路由。

## GitHub 同步
- 程式碼放在 git，之後每次改完（build → `bash tests/run_all.sh` 全過 → 發布同一網址）都執行 `bash sync_github.sh "這次改了什麼"`，它會 commit 並推到 GitHub；沒有變更或還沒設定遠端時不會做事。
- 設定遠端：`git remote add origin <GitHub 網址>`，之後 `sync_github.sh` 會自動推送。
- 網站本身不放在 GitHub，仍由原本的發布網址提供；`build.py` 會把 `app.html` 加上圖片、錄音、QR code 組成單一檔案。

## 版本紀錄（重要）
- 2026-11-16 另一個工作階段發布了教案 v2（Ankita 簡報 20 分、中師四學 15 分、Ankita 遊戲 5 分；新增 Party Menu 站、首頁依上課順序排列、6 個印章、排燈節主題）。那一次只改了 `app.html`，沒有改圖片或錄音。
- 2026-11-17 本資料夾的 `app.html` 已改為那個版本的原始碼（由線上檔反推，重建後與線上檔逐字相同），再加上本次的真人錄音、音量平衡與說明文字更新，發布為 v27（線上版本號）。測試也已跟著更新（`soak.js` 改為 7 個階段，`voice.js` 加入 Party Menu）。
- 2026-11-18 另一個工作階段直接在 GitHub 倉庫改了 `app.html` 與 `index.html`（教案 v3）：Ankita 主教前 20 分鐘、中師主教後 20 分鐘，最後 5 分鐘由中師主持 Speed Round；首頁排成 1 → 5；Speed Round 只出 I want some ___. 並顯示兩組分數；拿掉護照塗星星（全程不用紙本）；`planV` 3；「為什麼這樣設計」加 Speed Round 一列、英-E-B2 與 Swain (1985)。搭配的上課簡報、腳本、教案在倉庫的 `diwali-party/`，簡報會用 iframe 開這個程式的 `#spin`、`#impostor`、`#speed`，所以這三個網址不要改名。另外，網站放在 GitHub Pages（網域以 `.github.io` 結尾）時，「教師工具」的學生網址與 QR code 會改指向 GitHub 的網址（`ON_PAGES`、`PAGES_QR`）；在 Claude 預覽版仍指向預覽網址。**下次從來源資料夾同步前，請先把倉庫版 `app.html` 的改動併回來源。**
- 對方那一次的測試檔不在這個資料夾。之後改動前先用 Artifact 工具讀線上最新版，確認沒有別人更新，避免覆蓋。

## 交給老師（handin.js）

上方列「📤 交給老師」：選這台是誰的 → 把這台裝置這節課的成果（Speed Round、Spin 自評、Party Menu、結果卡，以及同網域錄音站的錄音與判讀）包成一個網頁檔，用分享（AirDrop／LINE）或下載交給老師。檔案點開就能看；老師在 `../diwali-party/collect.html` 加入全班的檔案，看依回饋三問寫成的形成性評量說明。沒有伺服器、不上傳、檔案不含學生姓名。`handin.js` 由 `build.py` 的 `<!--HANDIN-->` 內嵌，`diwali-party` 的頁面直接載入同一份。

## 立體繪本 I Want Some, Too!（`book.html`，115.12.23）

8 頁的繪本（115.12.26 改版）：小猴子的午餐盒 Boxy 在排燈節晚上不見了，他戴上探險帽，一頁一頁走過雪山、叢林、海底、月球、沙漠去找，朋友一路加入，最後掀開紅布，發現 Boxy 一直跟在後面，因為他也餓了。管理者的要求：有故事結構（Once upon a time…、懸疑、轉折、結局），**每一句都要有字、也要有英文聲音**，像一本真的繪本。

- 故事都在 `book.js` 的 `TALE`（8 頁，每句 `[畫面第幾秒才說, 誰說的, 聲音檔, 字, 說完以前畫面最多走到第幾秒]`）和 `END`（餵完三樣以後）。改句子要一起換 `book-voice/` 的音檔、`VOICE` 的字詞秒數、`sw.js` 的 `BOOK`。主句 `I want some ___.` 每頁一次，食物只用這一節課的 13 個字；旁白用到的其他字（mountain、jungle、moon…）超出這一節課，是故事需要的。
- 正在說的那一句放大、逐字亮；整頁說完，這一頁的每一句都列出來（`#tale`），點哪一句再唸那一句，「慢慢聽」整頁慢慢唸。畫面會等聲音（`S.cap`）。小猴子（`A.monkey`、`travel()`、`rideLeaf()`）走進場、翻頁時在書頁上翻筋斗、說完走到前面招手，點他就到下一頁；朋友加入的頁數在 `JOIN`。
- **說出來的一律英文；中文只寫在提示裡；獎勵連字也用英文**（管理者 115.12.26）。
- `book.html`／`book.css`／`book.js`：畫面、三種讀法、聲音。`book3d.js`：3D 場景（three.js r160，`vendor/three.module.min.js`，MIT）。沒有 WebGL 的裝置自動改用平面圖。不經過 `build.py`。
- 三種讀法：**聽故事**（只有小猴子和句子可以點）、**一起唸**（說到主句停住、字先空著，孩子說完整句按「說完了」食物才飛來，故事接下去）、**找一找**（抓寶，見下面）。第 8 頁孩子說整句、選食物給 Boxy，三樣後放煙火、說結尾。
- **找一找＝抓寶**（115.12.26 管理者；`book-game.js` 規則、`book-cheer.js` 立體寶物）：
  - 第 2–6 頁每頁跳出一個線索（例如 `Find 3 hamburgers!`）→ 找到 → `Can you count it?` → **答對才有寶物**：立體的，可以拖著轉 360 度，飛進上面五個空格，自動翻頁。**答錯抓不到**，出現中文提示告訴他怎麼答（`HINT`），再換一個線索。不答也能翻頁，空格留空。五格都滿 → `YOU WIN!`，遊戲結束。
  - 線索在 `book.js` 的 `CLUES`，每頁三個（1 個／3 個／數不出來），其中一個藏在背面。點線索牌出現中文位置提示。抓到以後（和沒有寶物的頁）點什麼都問 `Can you count it?`；名字在 `T`、`F`，哪些東西叫什麼在 `book3d.js` 的 `NAMES`、`HUNT`。
  - 進度只在這一次打開時有，不存檔。**這一頁沒有「交給老師」**（管理者 115.12.26：不要太複雜）。
  - 轉動：拖畫面、左右兩顆 ↺ ↻（一次 45 度）、上面 🔄 自己轉一圈、鍵盤 `,` `.` `O`。找一找會停在轉到的地方；聽故事、一起唸放開 2.5 秒後自己回到正面。轉到側面、背面時，擋在鏡頭前面的高東西（山、樹、拱門）像立體書一樣壓平（`foldable`／`foldNear`），正面看的時候和原本一樣。
  - 小手：4.5 秒沒有人碰畫面，一隻小手會自己找一樣點得到的東西點一下示範（那樣東西跳一下），一碰畫面就躲起來（`cue`、`api.cue()`）。
- 聲音：每隻動物出場叫一聲（`call_*.mp3`，合成音效），點動物也會叫；八頁各有自己的背景聲（`amb_*.mp3`，合成音效），說話時自動變小聲；上面 🔊 可以關。
- 大螢幕：寬 1500、高 800 以上，工具列、字幕、按鈕整體放大（`--u`，1080p 約 1.4 倍、4K 約 2.8 倍）；很大的螢幕 3D 不畫到滿格（`resize` 裡的上限）。
- 鍵盤：→／空白鍵、← 翻頁，1／2／3 換讀法，R 再聽一次，T 老師提問。網址可帶 `?p=頁數&m=listen|say|find`。
- 情境（115.12.23 管理者要求更多元、幽默）：1 院子 → 2 雪山（雪是米飯，老鼠一頭栽進飯裡、長出飯鬍子）→ 3 叢林（猴子盪藤蔓進來，頭上頂蘋果塔）→ 4 海底（魚變得比貓大，貓騎魚）→ 5 太空（狗狗戴麵條假髮翻跟斗）→ 6 沙漠（咖哩角龍捲風疊成金字塔）→ 7 回到院子，Boxy 揭曉 → 8 餵 Boxy。風景裡還藏著另外八種食物（cream 雲、hamburger 蘑菇、cake 水母、dumpling 月亮、egg 太陽、naan 飛毯、curry 池塘、chicken 仙人掌），13 個字都出現。
- Boxy 每一頁都換偽裝躲著（桌子、雪屋、樹叢、藏寶箱、太空艙、帳篷），偷看一眼。場景在 `book3d.js` 的「五個世界」（`makeWorld`、`ENV` 天空與光、`HIDE` 躲的地方、`DIS` 偽裝）。
- `book-voice/`：每個角色一個聲音（老鼠、猴子、貓、狗、大象、Boxy、旁白共 7 個，都是合成語音），檔名 `<角色>_<食物>.mp3`；`some_*` 是別的角色嚇一跳；`count.mp3` 取自 `diwali-party/voice/`。每個字開始的秒數在 `book.js` 的 `VOICE`，換音檔要一起改。115.12.23 新增的句子（`*_yummy`、`monkey_count`、`cat_help`、`dog_like`、`all_uhoh`、`mouse_boxy`、`c_yes`／`c_no`／`c_1`／`c_123`）和 115.12.26 的故事 27 句（`s*`、`m1`～`m5`、`some_monkey`、`some_mouse`）用同一批角色的聲音，都用離線語音辨識（Whisper small.en）核對過字；`call_*.mp3` 是合成的動物叫聲，沒有辦法用辨識核對，也沒有人聽過。新檔案要加進 `sw.js` 的 `BOOK`。
- 頁面打開不寫 localStorage。`sw.js` 把繪本另存成 `./book.html`，不會蓋掉離線首頁；繪本改檔名時 `BOOK` 清單要一起改。
- 測試：`node tests/book.js [存畫面的資料夾]`（`run_all.sh` 有包含）。
