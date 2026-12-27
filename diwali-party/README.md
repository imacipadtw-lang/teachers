> **著作權所有 © 2026 imacipadtw-lang，保留一切權利。** 本資料夾公開可見不代表授權，見倉庫根目錄 `LICENSE`。

# Diwali Party 公開觀課（115.12.28 五甲英語，中外師協同）

入口：https://imacipadtw-lang.github.io/teachers/diwali-party/

| 檔案 | 用途 |
|---|---|
| `index.html` | 入口頁（四個連結＋學生 iPad 用的 QR code，`qr-lab.svg`）。**一打開先蓋滿整個畫面播歡迎影片** `welcome.mp4`（15 秒，1920×1080，由原檔放大＋輕微銳利化，和 `../lunch-box-lab/welcome.mp4` 是同一個檔；`welcome.jpg` 是封面；角落標「AI 生成影片」，下方註明）：瀏覽器不准自動有聲播放時先靜音播，點一下（或 Enter／空白鍵／F）就從頭全螢幕＋有聲播放；**播完金色蓋滿畫面，接到 Lunch Box Lab 首頁**（`toLab()`，在這個分頁記 `lbl.arrive`，那一頁不再播影片，只從金色打開）；右下「略過」或 Esc 留在入口頁；按「上一頁」回來不會再自動播；頁面上「▶ 再看一次歡迎影片」可以重播（115.12.13） |
| `talk.html` | **說課簡報**（給來賓，15 頁）。**建置結果**：改 `talk.src.html` 後執行 `python3 build.py`。一直按 → 或空白鍵就能講完；第 7 頁把真的 Spin 開在簡報裡跑、第 4 頁播 AI 語音並畫出即時聲波、第 12 頁請來賓掃 QR code 玩 Party Menu、最後一頁粒子排出「謝謝聆聽」。按 `N` 開講稿視窗（同一台電腦會跟著換頁），手機直接開就是講稿。圖在 `talk-assets/`（四個教具的實際截圖） |
| `class.html` | 上課簡報（中師後 20 分鐘，10 頁）。**建置結果，不要直接改**：改 `class.src.html` 後執行 `python3 build.py` |
| `script.html` | 上課腳本（**書籤分頁、整頁不用下滑**）：16 個分頁，每一段按幾下、中師用**中文**說哪一句、哪幾句用英語、Ankita 做什麼；「單字」分頁 13 個字各有單字與整句的語音，「科技怎麼講」分頁是議課時的回答。**建置結果**：改 `make_script.py` 的 `STEPS`（中文台詞）或 `lines.json`（有音檔的英語）後執行 `python3 make_script.py` |
| `script-en.html` | **全英語版腳本（備用）**：115.11.22 的版本，73 句都有語音。由 `make_script_en.py` 讀 `lines.en.json` 產生 |
| `lines.json` | 中文教學版裡**有音檔的英語**：`words`（13 個字，`voice/w_<id>.mp3` 單字、`voice/s_<id>.mp3` 整句）與 `phrases`（10 句課堂口令，`voice/<id>.mp3`） |
| `lines.en.json` | 全英語版 73 句的正本（`make_script_en.py`、`make_voice.py` 讀這一份） |
| `voice/<id>.mp3` | 73 句的 ElevenLabs 語音（Emma - Bright Kids Educator，`eleven_multilingual_v2`）。**合成語音，不是真人錄音**，畫面與文件都要這樣寫 |
| `make_voice.py` | 語音流程：`plan` 分批並印出要錄的文字、`cut` 把錄好的批次切回每一句 |
| `kids.html` | 學生入口：只有 1 Wordwall、2 Party Menu、3 錄音站 三個大按鈕；Wordwall 連結預設是老師的指派作業連結，也可以從網址 `#w=…` 讀（入口頁「老師設定」產生 QR） |
| `record.src.html` → `record.html` | 組間互學錄音站（115.12.7 取代 Padlet，管理者：學生不太會用 Padlet）：一組一台 iPad，按 A／B 組 → ＋ 選食物 → 🎤 說 I want some ___. → ■ 停止 → 電腦用 `../pron/` 的發音回饋引擎在這台 iPad 上逐音評分（I／want／some 各 10／15／15、食物 40×清楚比例、加不加 s 20；3 顆星 90 分以上；有紅字最多 89 分。引擎載入不了才退回瀏覽器內建的語音辨識；做法與準確度見 `pron/README.md`），少了 s 會播 Can you count it?；全組說完按「▶ 播給另一組聽」（同時算完成，115.12.23 起沒有另外的 Publish 按鈕）。錄音只存在那台 iPad 的 IndexedDB，不上傳；不能辨識時改成只看有沒有說完整（畫面寫出來）。`record.html#teacher` 老師看每人第一次／最後分數、錄了幾次、重播。改原始檔後跑 `python3 build.py`；測試 `node diwali-party/tests/record.js`（假麥克風＋假語音辨識）。**沒有在真的 iPad 上試過**，課前一定要每台試錄一次 |
| `plan.html` | 教案（115.12.4 重寫；12.7 互學改錄音站；上方有「列印教案」，`plan.html#print` 直接跳出列印，Lunch Box Lab 首頁的「列印教案」就是連到這裡；列印時可填授課教師姓名，只存在那台電腦）：基本資料、設計理念、學生分析、課綱對應、學習目標、數位工具、教學活動（中師／外師／學生分欄）、評量、差異化、觀課焦點與兩張觀課表對照、課前準備。用第一人稱、平常的口氣寫；條文逐條對過教育部課綱原文。公開版不放老師姓名；有姓名的正式版在老師自己的 Claude 文件裡，兩邊內容要一起改 |
| `nantou/` | 南投縣主題式教學設計教案格式（公版）的 Word 產生器：`make_nantou.js`＋`nantou_content.json`（`DP_DESIGNER=姓名 NODE_PATH=$(npm root -g) node make_nantou.js 輸出.docx`；產出的檔有老師姓名，不進倉庫）。`check_refs.py` 核對引用與參考文獻（文獻清單逐字、每筆都有引用、每個引用都有文獻；加 `--fetch` 向 Crossref 查 DOI 的卷期頁碼，並到教育部網站下載《中小學數位教學指引 3.0 版》確認第 26、33 頁的引句）：`python3 diwali-party/nantou/check_refs.py --fetch diwali-party/plan.html diwali-party/download/*.docx`，改文獻先改裡面的 `REFS`。`check_indicators.py` 下載官方課綱文件，逐字核對教案引用的每一條指標（`python3 diwali-party/nantou/check_indicators.py --fetch diwali-party/plan.html`），改指標後必跑 |
| `padlet.html` | Padlet 組間互學看板的設計與建立步驟（115.12.11）：建好的樣子示意＋8 步、每格文字可一鍵複製。組間互學目前用錄音站，這是備案 |
| `ai_editor/` | **教案 AI 修改**（claude.ai Artifact，只有老師本人能開：https://claude.ai/artifact/SH17MJWTy8d23rPyXExoX3 ）：寫一句指令，AI 改好的段落用紅色刪除線、綠色底線標出，逐段採用、可還原、可下載 Word。`build_editor.py` 把 plan.html 與 29 條課綱原文嵌進 `editor.src.html`；採用的修改套回 plan.html 用 `apply_edits.py`。測試 `tests/ai_editor.js` |
| `download/` | 教案下載檔（`make_downloads.js` 產生）。**正式教案＝南投縣公版**：`diwali-plan-nantou.docx`（`nantou/fill_form.py` 填縣府原檔）與 `diwali-plan-nantou.pdf`（`nantou/make_pdf.py` 用 LibreOffice 轉；這台機器沒有標楷體，用 AR PL UKai 代替，分頁以老師的 Word 為準）。`diwali-plan.pdf`／`.docx` 是 plan.html 網頁版的排版。頁尾都有教案內碼 115-1-G5-EN-01 與頁碼 |
| `tests/path.js` | 當天那一條路從頭走一次（115.12.13）：Lunch Box Lab 首頁 1 → 6、Impostor 的句子、學生入口 2 → Party Menu →「去錄音站」→ 錄音站帶入菜單，以及 iPad 上留著課前試錄、舊菜單時的處理 |

## 流程（單一事實來源，四個檔案與 Lunch Box Lab 的 `DEFAULT_PHASES` 要一致）
**115.12.12 起（管理者：四學不一定照順序，要可行好操作、有理論依據；要有完整的四學：學生自學、組內共學、組間互學、教師導學）**：0–20 Ankita 簡報 1–24 頁 → 20:00 交棒與任務 → 20:45 教師導學（定標）Spin → 22:00 學生自學 Wordwall（計時 3:00）→ 26:00 教師導學（點撥）Can you count it?＋Impostor → 28:00 組內共學 Party Menu（3:00，菜單頁有「去錄音站」）→ 32:00 組間互學 錄音站（帶入該組菜單）錄音互評、自動給星星（2:30）→ 35:00 教師導學（總結）Speed Round → 38:30 自我檢核＋對 Ankita 說離場句。各段長度沒有變，只是把「數得出來嗎？」從 33:00 移到分組之前（上課簡報第 5 頁；Party Menu 第 6 頁、錄音站第 7 頁）。教案的學習目標改成六項、附雙向細目表（見 `plan.html` 伍）。（115.11.30 管理者要求拿掉酷英網與因材網，各頁都不再提。）

## 上課簡報怎麼運作
- 1920×1080 舞台等比例縮放；一直按「下一步」（點畫面右側、→、空白鍵）。每頁的步驟用 `data-s`，計時頁 `data-timer`（秒）＋`data-go`（第幾步開始倒數），要開 Lunch Box Lab 的頁面 `data-lab`（`spin`／`impostor`／`speed`）。
- Lunch Box Lab 用同網域的 iframe 直接開在簡報裡（`../lunch-box-lab/index.html#站名`），所以紀錄仍存在同一個 localStorage，「學習證據」看得到。**這個做法只在 GitHub Pages（或同一個資料夾結構）有效**，claude.ai 的預覽版不能嵌入別的網頁。
- 吉祥物 Boxy、黏土食物角色、食物照片都是建置時從 `../lunch-box-lab/`（`anime.css`、`anime.js`、`chars.js`、`index.html` 裡的照片）取用的；那邊改了角色就重新 `python3 build.py`。
- 右下角「課堂時間」從 20:00 起算（離開第 1 頁自動開始，連點兩下歸零），超過下一頁的預定時間會變粉紅色。最下面一行小字是給觀課者看的設計說明（按 O 開關）。
- `B` 鍵或右下角 👀：整個畫面換成 Eyes on me!（班級經營用，計時不停）。換頁時有一道斜向色帶掃過。
- 動畫只放在開場、遊戲與結尾；學生作業的頁面只有步驟與計時器（Mayer 的一致性原則）。尊重 `prefers-reduced-motion`。
- 不放任何學生姓名（公開倉庫），只用座號與組別。
- 第 6 頁（組內共學）三張步驟卡（① 選 → ② 問 → ③ 說，115.12.23 起不設角色，三人輪流、每人步驟相同；小人只是步驟的圖）的左上角是會轉的 3D 小人（`roles3d.js`，115.12.21）：🍳 主廚（高帽子、平底鍋上跳著 samosa）、🎤 菜單主播（包包頭、麥克風、菜單、聲波）、🔍 數數偵探（獵鹿帽、披風、放大鏡、頭上繞著 1 2 3）。全部用 three.js 的基本形狀當場組出來，沒有用別人的圖或模型。自己慢慢轉；按一下轉一圈；可以拖著轉；按角色、拖角色都不會換頁。只在第 6 頁、角色卡出現後才畫，離開那一頁或簡報裡開著遊戲時就停；系統設成減少動態時不自己轉；沒有 WebGL 時顯示原本的圖示。three.js r160（MIT，`vendor/three.module.min.js`，授權在 `vendor/three-LICENSE.txt`）。測試 `node diwali-party/tests/roles3d.js`。

## 上課語言
115.12.13 起，教案、簡報、腳本與畫面都不談教學語言的安排。全英語備用腳本 `script-en.html`（72 句音檔）保留在倉庫裡，但不再從任何頁面連結。

## 說課簡報怎麼運作
- 1920×1080 舞台等比例縮放，黑底、白字、一個琥珀色。每頁 `data-steps` 是要按幾下；`data-s="n"` 的元素一開始是暗的、按到第 n 下變亮，`data-f="n"` 是「現在講這一項」的聚焦。所以少按一下內容也還在。
- 每頁要做的事寫在 `HOOK`：`paint(step)` 只畫畫面（往回按也會呼叫），`act(step)` 是往前按時才做一次的事（播聲音、轉轉盤）。
- 第 7 頁用同網域 iframe 開 `../lunch-box-lab/index.html#spin`，按下一步就替老師按「轉！」。載入後把 iframe 裡的 `Storage.prototype.setItem` 換成空函式，**說課時的示範不會寫進上課紀錄**（`tests/talk.js` 有檢查）。iframe 在前一頁就先載入，離開兩頁後卸載。
- 鍵盤：`→`／空白鍵下一步、`←` 上一步、`↓`／`↑` 直接跳一頁、`S` 切換 5 分鐘版（略過標了 `data-long` 的 7 頁；`?short` 也可以）、`F` 全螢幕、`N` 講稿視窗。每頁的 `data-k` 是「這一頁要讓來賓記得的一句話」，講稿最上面的骨架用它。
- 第 7 頁教具 9 秒內沒有載入時，畫面換成同一個教具的圖，文字不變（標題、說明都是在講這一段教學，不提「截圖」「在簡報裡跑」）。
- 簡報是給訪視委員看的（115.12.2 管理者要求）：投影畫面上只放教學內容，不放講簡報本身的話（「這不是截圖」「剛剛的聲音」「現場執行中」）、不放操作提示（按鍵提示列預設不出現，按 H 才叫出；切 5 分鐘版也不跳提示，講稿視窗看得到目前是哪一版）、不提「上課腳本」（老師自己練習用）。第 8 頁的格子是示意資料，只留「（示意資料）」四個字，避免被當成真的班級成績。
- 第 8 頁的格子是**示意資料**（畫面上有標），不要改成看起來像真實成績的樣子。
- 講稿寫在每一頁的 `<aside>`，`talk.html?notes` 把它們排成一頁；用 `BroadcastChannel('dp-talk')` 和簡報同步（只限同一台電腦同一個瀏覽器）。手機寬度小於 520 直接顯示講稿，`?deck` 可強制看簡報。
- **不放老師與學生姓名**；畫面上的數字（6 個孩子、13 個字、每人至少 3 次開口…）都對得上教案，改流程時要一起改。講稿用第一人稱、平常說話的口氣，不寫口號。

## 腳本與語音怎麼做
- 英文句子只改 `lines.json`。改完跑 `python3 make_script.py` 重建 `script.html`；句子有變就要補錄語音，不然按 ▶ 會聽到舊句子。
- 補錄：`python3 make_voice.py plan`（可只給幾個 id，例如 `plan c01 h04`）→ 用 ElevenLabs 連接器把每一批錄成一個檔，存成 `scratch/<bid>.mp3` → `python3 make_voice.py cut` 切回 `voice/`。`scratch/` 不進倉庫。
- **一次生成最長 23.719 秒，超過就被硬切掉尾巴**（而且每個過長的檔案都剛好是 397,093 位元組）。所以每批控制在 15 秒內；`cut` 會對超過 23 秒的批次示警。
- **一定要用 `eleven_multilingual_v2`**：只有它吃 `<break time="1.5s" />`，固定 1.5 秒的靜音才能準確切檔（`eleven_v4` 會把整批連著唸完）。
- 額度是管理者付費的（每字元 1 點），錄之前先 `account_get_usage`；生成失敗不要重打同一個呼叫（會再扣一次）。115.11.22 這 73 句共 2,748＋3,211 點。

## 離線版（115.12.13）
怕上課當天網路不通。教室的電腦：入口頁 `index.html#offline` 有一顆「存好離線版」，有網路時按一次。學生的 iPad（115.12.27）：學生入口 `kids.html` 上面的「📥 存到這台 iPad」（`offlinesave.js`）按一下存好四樣，視窗再教他按「分享 → 加入主畫面」（網頁不能自己把圖示放到 iPad 的主畫面）；從桌面的圖示打開時是另一個存放區，有網路就自己再存一次，存好顯示「✓ 離線可用」，這台的座號、Wordwall 連結、座號名字寫在那條網址裡一起帶過去。測試 `tests/kidsave.js`。入口頁那一顆存的是：

| 存什麼 | 誰存的 | 存在哪裡 |
|---|---|---|
| 入口頁、上課簡報、學生入口、錄音站、說課簡報、腳本、教案頁、所有語音、`../pron/` 的三支小程式 | `sw.js`（裝好時自動存，按鈕會補齊並回報幾個檔） | `dp-offline-<版本>` |
| Lunch Box Lab | `../lunch-box-lab/sw.js`（這裡的每一頁都會順便登記它） | `lbl-shell-v1` |
| 字型 | 入口頁算出這幾頁用到的字需要哪些字型檔，存起來；兩支 `sw.js` 都從這裡拿 | `lesson-fonts-v1` |
| 錄音站的發音回饋引擎（約 49 MB） | `../pron/pron.js` 自己存；按鈕會叫它下載 | `pron-v1` |

- `sw.js` 是 **`make_offline.py` 產生的，不要手改**。版本是清單上每個檔案內容的雜湊，所以**改了這個資料夾的任何網頁、語音、圖片都要重跑** `python3 make_offline.py`（`build.py`、`make_script.py` 會自動跑；手改 `index.html`、`kids.html`、`plan.html` 要自己跑）。`python3 make_offline.py --check` 會說有沒有過期，`tests/offline.js` 也會檢查。
- 新版的 `sw.js` 要把清單上每一個檔都存好才會接手；存到一半斷線就算安裝失敗，裝置上原本完整的那一份照舊可用，下次再接著存（115.12.13 實測發現：原本存到一半斷線，新版會帶著缺檔的那一份接手、把完整的舊版刪掉）。
- 有網路時一律拿網站上的（和沒有 `sw.js` 時一樣）；網站 5–8 秒沒回應或斷線，才用存好的那一份。聲音、影片要一段一段拿（Range），離線時從存好的整個檔切出來。
- 只在 github.io 和 localhost 登記。登記的那一小段在 `index.html`、`kids.html`、`class.src.html`、`talk.src.html`、`record.src.html`、`make_script.py`（`plan.html` 沒有放，但一樣存得到）。
- 「安裝到這台電腦」用 `manifest.webmanifest` 與 `icon-192/512.png`（自己畫的燈）。書籤列只能請老師自己拖或按 Ctrl＋D，網頁不能代勞。
- 做不到的：Wordwall 一定要有網路。iPad 的 Safari 太久沒開這個網站會清掉存好的資料，所以入口頁寫「上課前一天再按一次」。**沒有在教室的電腦和真的 iPad 上試過。**
- 要停用：把 `sw.js` 換成只取消登記自己的版本（寫在 `sw.js` 開頭的註解裡），並把 `make_offline.py` 從 `build.py`、`make_script.py` 拿掉。


### 離線版壓縮檔（電腦用，115.12.27）
每一個老師用的頁面有「⬇ 離線版」（學生的畫面和投影的簡報沒有）。按了以後，`offlinekit.js` 照 `offline-zip.json`（`make_offline.py` 一起產生）把整堂課的檔案抓下來，在瀏覽器裡包成 `diwali-party-offline.zip`（約 161 MB，不壓縮）。倉庫裡不放壓縮檔，所以下載到的永遠是網站上現在這一版。

- 壓縮檔裡：`START.bat` → `kit/server.ps1`（Windows 內建的 PowerShell 開 `http://localhost:28128/`，只有那台電腦看得到）、`OPEN-without-START.html`（不用伺服器的開法，立體繪本、錄音站的 AI 回饋、演講者視窗不能用）、`README.txt`、`site/`（網站的檔案）。來源在 `offline-kit/`。
- 離線版和線上版是不同的來源：座號名字、連結要再設定一次，或下載時勾「一起帶走」（預設不勾；勾了壓縮檔裡有學生名字，只放在自己的電腦或隨身碟）。
- 給 iPad 掃的 QR code 在離線版裡仍是線上版的網址。iPad 不能用壓縮檔，要用上面的「存好離線版」。Wordwall 一定要有網路。
- 測試：`NODE_PATH=$(npm root -g) PWSH=/path/to/pwsh node diwali-party/tests/offlinekit.js`。伺服器只在 Linux 的 PowerShell 7 測過；Windows 的 PowerShell 5.1、解壓縮、SmartScreen 沒有實機試過。

## 測試
`node diwali-party/tests/entry.js`（入口頁的影片：標示 AI 生成、略過留在入口頁、播完金色蓋滿畫面接到 Lunch Box Lab 首頁、那一頁從金色打開而且不再播一次、按上一頁回來不重播）。上課簡報每一頁右上角有 iPad 掃描用的 QR code（`#kq`，按 Q 放大；簡報裡開著遊戲時在下面那一列 `#lab-qr`），掃了是學生入口；第 5 頁多一步量詞（`tests/steps.js` 整節課 37 下）。

`node diwali-party/tests/offline.js`（離線版：自己開一個小伺服器，按「存好離線版」後關掉網路，逐頁打開、發音引擎、聲音、字型；也檢查 `sw.js` 有沒有過期）。其他測試：在倉庫根目錄 `python3 -m http.server 8791 &`，再執行 `node diwali-party/tests/talk.js`（說課簡報：只按下一步走完 15 頁、文字不出界、教具真的在簡報裡轉、示範不寫進紀錄、QR、講稿同步；`SHOTS=資料夾` 會存每一頁的圖）、`node diwali-party/tests/script.js`（上課腳本：句子與音檔對得上、各尺寸整頁看得完、播放順序）與 `node diwali-party/tests/steps.js`（要 Playwright）：核對每一頁的步數、計時、要開哪一站，並只用「下一步」鍵從第 1 頁走到最後（一般與減少動態兩種模式），按鍵總數要等於 `script.html` 寫的 36 下。**簡報增減步驟時，`tests/steps.js` 的 `EXPECT` 和 `script.html` 的「按鍵」說明要一起改。**

115.11.18 測過：10 頁在 1180×820、1366×768、1280×720、1920×1080 逐頁檢查無破版與錯誤；三個站在 iframe 內開啟並可操作；Lunch Box Lab 載不進來時 7 秒後出現說明與「再試一次／另開分頁」，恢復後可重試；計時器開始與重設；重新整理後回到原頁；`index.html`、`script.html`、`plan.html` 在 390 寬不左右捲動。**沒有在真的教室大螢幕與 iPad Safari 上測過。**

115.11.22 測過 `script.html`：1512×860、1280×800、1180×820（iPad 橫）、820×1180（iPad 直）、1024×768 五種尺寸，14 個分頁都整頁看得完、不用捲動（內容太多時自動等比例縮到最小 0.68）；390 寬不左右捲動，只有最長的四個分頁要上下捲；單句播放、整段依序播放、0.75×、跟著唸、課前打勾的記憶、`←``→` 換頁、網址 `#分頁` 都正常；73 句音檔全部對得上 `lines.json`。

## 自動收成果與課程架構圖（115.12.17）

- **收成果** `collect.html`：學生的 iPad 有新成果（錄音站的錄音與判讀、Lunch Box Lab 的 Speed Round、Spin 自評、Party Menu、結果卡）就自動送出，學生不用按按鈕；老師的收成果頁每 10 秒取回，依回饋三問寫成形成性評量說明（`../lunch-box-lab/handin.js` 的 `report()`／`lblReport()`）。
  - 送到哪裡：老師自己 Google 帳號裡的 Apps Script（`collect-server.gs`，一次設定，步驟在收成果頁）。存在她雲端硬碟的「Lunch Box Lab 收成果」資料夾，一台裝置一個檔；不收姓名。看全班要「老師密碼」（第一次在收成果頁設定，之後任何裝置輸入密碼就能看；忘記：刪指令碼屬性 `PW_HASH`）。可以設定 LINE 通知：貼上官方帳號的 Channel access token 與自己的使用者 ID（只存在那個 Apps Script 的指令碼屬性），有新成果時等安靜 3 分鐘、兩則至少隔 10 分鐘，傳一則不含姓名與錄音的摘要；收成果頁也能手動傳全班總表。第 2 版（115.12.21）。
  - 網址怎麼到 iPad：收成果頁存在 `dp.links.c`，入口頁、上課簡報、Lunch Box Lab 的學生 QR code 都會帶 `c=`，`kids.html` 存進 iPad。**設定後 iPad 要重新掃一次 QR code。**
  - 沒有設定網址時什麼都不送；仍可用「📤 交給老師」傳檔案（AirDrop／LINE）。
  - 理論依據寫在收成果頁、教案「捌」與說課講稿：Wiliam (2011)、Hattie & Timperley (2007)、Black & Wiliam (1998)、Sweller (1988)；收成果頁另有 Siemens & Long (2011)。
  - 測試 `node diwali-party/tests/collect.js`（在 Node 裡用模擬的 Google 服務真的執行 `collect-server.gs`）。
- **課程架構圖** `make_architecture.py`：一份程式產生黑底（`talk-assets/architecture-dark.svg`，`build.py` 嵌進說課簡報第 6 頁）、白底（`download/architecture.svg`，教案圖 1）、`architecture.png`／`architecture-rot.png`（Word 用，轉 90 度單獨一頁）、`architecture.pdf`（A4 橫式）。**改了教案的流程、目標或文獻，要改這支程式再跑**，然後 `build.py`、`make_downloads.js`。
