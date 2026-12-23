#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build script.html (the teaching script) from lines.json.

115.11.29: the lesson is taught in Chinese. English is kept for the target
language only (the 13 food words, "I want some ___.", "Can you count it?")
and for ten short classroom phrases the children already know.

lines.json holds everything that has a recording: words (voice/w_<id>.mp3,
voice/s_<id>.mp3) and phrases (voice/<id>.mp3). What the teacher says in
Chinese lives in STEPS below and needs no recording.

    python3 make_script.py        # writes script.html
"""
import json, os, html

HERE = os.path.dirname(os.path.abspath(__file__))
VERSION = "2026.11.30a"

# ---------------------------------------------------------------- choreography
# A row is (kind, text):
#   zh   what I say, in Chinese          en   one of the ten English phrases (text = phrase id)
#   key  what to press on the deck       do   what I do
#   st   what the students do            ank  Ankita's line
#   tip  a reminder to myself            chk  a checkbox (before class)
#   two  "label|text"                    h    a sub-heading      num  a numbered line
STEPS = [
 dict(id="pre", label="課前", kicker="12/28 之前", title="照順序打勾", note="全部打完勾，當天只要照著後面的分頁走。",
   rows=[
    ("chk", "<b>先上一節 20 分鐘「iPad 操作練習」</b>：用別的內容（例如上一課的單字），只練五個動作——掃 QR 開學生入口、點按鈕、拖曳、按 🎤 錄音再按停止、按左上角 &lt; 回來。<b>不用這節課的單字和活動</b>，觀課不預演。"),
    ("chk", "Wordwall 的指派作業連結已經設好；確認 Match up 有開單字朗讀（做法在 <a href=\"plan.html\">教案</a>「課前準備」）。錄音站是自己做的網頁，不用設定。"),
    ("chk", "<b>自動收成果（只做一次）</b>：用電腦打開 <a href=\"collect.html\">收成果</a>，照「第一次設定」把收集網址貼好、設定老師密碼，看到「✓ 自動收集中」就好了（要 LINE 通知，在同一頁貼上官方帳號的 token 和自己的使用者 ID）。之後六台 iPad 要<b>重新掃一次入口頁的 QR code</b>（網址會跟著 QR code 到 iPad），孩子的成果才會自動交過來。"),
    ("chk", "六台 iPad 掃入口頁 QR code，看得到 1、2、3 三個大按鈕。每台按 3 號錄音站，<b>等上面那一行變成「AI 會聽你的發音」</b>（第一次要下載約 50 MB，之後就存在 iPad 裡），再錄一次，讓 iPad 先允許麥克風，也看看回饋準不準；錄完到「老師看結果」按清除（忘了清，上課時也會換成當天的菜單）。課前 30 分鐘內試過 Party Menu 的 iPad，在菜單那一頁按「重新選一次」。側邊靜音關掉、音量開大。"),
    ("chk", "大螢幕用 Chrome 或 Edge 開 <a href=\"class.html\">上課簡報</a>，按 <kbd>F</kbd> 全螢幕，停在第 1 頁先點一下畫面。另開一個分頁登入 Wordwall 的「結果」頁。"),
    ("chk", "Spin 畫面按「🆕 新的一節課」兩下清掉舊紀錄；有人請假，到 Lunch Box Lab「教師工具」點掉座號。"),
    ("chk", "上課那台電腦的 Lunch Box Lab「教師工具 → 抽座號」六個座號下面都有名字（沒有就打開「座號的名字」填上；名字只存在那台電腦）。"),
    ("chk", "和 Ankita 對好：她講到 20:00，交棒句 <i>What food should we bring to the party?</i>；後 20 分鐘她當派對主人、發音示範、裁判。"),
   ]),
 dict(id="core", label="口令", kicker="整節課", title="10 句固定口令", core=True,
   note="這 10 句孩子平常就在聽，配上固定的動作，不用翻譯。按 ▶ 可以聽發音。", rows=[]),
 dict(id="words", label="單字", kicker="13 個食物", title="今天的字和句子", words=True,
   note="每個字有兩個按鈕：單字、整句。上課時孩子在 iPad 上聽到的是同一個聲音。", rows=[]),
 dict(id="s0", label="0:00 外師", kicker="0:00–20:00", title="Ankita 主教，我協助", note="她的簡報第 1–24 頁，我在旁協助。",
   rows=[
    ("do", "站在學生側後方：幫忙換頁、遞實物。孩子聽不懂時，我用動作、指圖片幫他，不出聲翻譯。"),
    ("do", "順便記下兩位最需要幫忙的孩子，22:00 學生自學時先走到他們旁邊。"),
    ("do", "<b>18:00</b> 向 Ankita 比「2」（還有兩分鐘）。<b>19:30</b> 把大螢幕換到上課簡報第 1 頁。"),
    ("ank", "What food should we bring to the party?（交棒句）"),
   ]),
 dict(id="s1", label="20:00 接棒", kicker="20:00", title="今天的任務", note="簡報第 1、2 頁・45 秒",
   rows=[
    ("key", "第 1 頁<b>按一下</b>：出現 Ankita 的問句。"),
    ("zh", "謝謝 Ankita 老師。她剛剛問大家：派對要帶什麼吃的去？"),
    ("key", "<b>按一下</b>到第 2 頁，再<b>按三下</b>，一次出現一張卡。"),
    ("zh", "所以今天的任務很簡單——幫 Ankita 老師的派對準備吃的。"),
    ("zh", "做三件事就好。第一，<b>聽</b>：聽得出是哪一種食物。第二，<b>說</b>：會說 <i>I want some ___.</i>。第三，<b>想</b>：這個東西數得出來嗎？"),
    ("tip", "每出現一張卡，指著卡片上的大字唸一次就好，不用多解釋。"),
   ]),
 dict(id="s2", label="20:45 Spin", kicker="20:45", title="教師導學｜先知道自己會多少", note="第 3 頁・到 22:00",
   rows=[
    ("key", "<b>按一下</b>到第 3 頁，再<b>按一下</b>：出現三個手勢。"),
    ("zh", "今天的字，都是我們自己英語護照裡的字。"),
    ("zh", "等一下看到每個字，先問自己：會了、有點熟、還是還不熟？用大拇指比給我看。不會沒關係，今天就是來練的。"),
    ("tip", "邊說邊做一次三個手勢：大拇指朝上是「會了」，朝旁邊是「有點熟」，朝下是「還不熟」（對應畫面上的 ✔ △ ?）。<b>SEL 自我覺察</b>：比「還不熟」不扣分，孩子才敢照實比。"),
    ("key", "<b>按一下</b>，再<b>按一下</b>：Spin 在簡報裡打開。"),
    ("en", "c22"),
    ("do", "轉 3 個字。每個字都照同一個順序：畫面先播發音 → 下面三句 → 看多數人的手勢按 ✔ △ ?（鍵盤 <kbd>3</kbd> <kbd>2</kbd> <kbd>1</kbd>）。"),
    ("en", "c06"), ("en", "c07"), ("en", "c09"),
    ("zh", "這個字是什麼？……對，米飯。（確認意思用中文，一句就好）"),
    ("ank", "Say it with me.（第二次由她帶，孩子聽外師的發音）"),
    ("key", "22:00 按右下角「下一頁 →」。"),
   ]),
 dict(id="s3", label="22:00 Wordwall", kicker="22:00", title="學生自學｜Wordwall 配對", note="第 4 頁・每人一台 iPad・倒數 3:00",
   rows=[
    ("key", "<b>按一下</b>：出現四個步驟和示範按鈕。"),
    ("zh", "接下來每個人自己練習。先不要動 iPad，看老師做一次。"),
    ("do", "點示範按鈕，Wordwall 在新分頁打開，拖一題給他們看。"),
    ("zh", "把英文單字拖到對的圖片上。不知道怎麼唸，按一下單字，它會唸給你聽。"),
    ("do", "切回簡報分頁。"),
    ("zh", "好，拿起 iPad，按 1 號。先打自己的座號，再按開始。"),
    ("key", "再<b>按一下</b>：出現 GO!，計時開始。"),
    ("st", "按入口的 <b>1</b> → 輸入座號 → 把單字拖到對的圖片上。"),
    ("do", "先走到那兩位孩子旁邊：手指點螢幕示範，不替他做。同時看 Wordwall 結果頁，記下最多人錯的一個字。"),
    ("ank", "蹲到孩子旁邊聽他唸、再示範：Say it with me."),
    ("zh", "剩 30 秒。"),
    ("en", "c14"),
    ("zh", "iPad 平放在桌上，手離開。"),
    ("zh", "老師剛剛看到，這個字最多人卡住。我們一起再唸兩次。"),
    ("en", "c07"),
    ("tip", "這 20 秒是整節課最重要的地方：我是看了每個人的結果，才決定再教哪一個字。議課時可以直接講這一段。"),
   ]),
 dict(id="s4", label="26:00 數數看", kicker="26:00", title="教師導學｜數得出來嗎？", note="第 5 頁・2 分鐘・都懂了才分組",
   rows=[
    ("zh", "字都認得了。等一下要用這些字說一句話，先學一個小祕訣。"),
    ("key", "<b>按一下</b>換到第 5 頁，再<b>按一下</b>：YES 那一欄。"),
    ("zh", "蘋果，數得出來嗎？"),
    ("en", "c19"),
    ("st", "全班一起回答 Yes。"),
    ("zh", "一顆、兩顆、三顆，數得出來，所以後面加 s，<i>apples</i>。"),
    ("key", "再<b>按一下</b>：NO 那一欄。"),
    ("zh", "那飯呢？數得出來嗎？……一粒一粒數不完，所以不加 s，就是 <i>rice</i>。"),
    ("zh", "誰可以用自己的話，把這個規則再說一次？"),
    ("tip", "規則讓孩子說，我只補一句：「數得出來加 s，數不出來不加。」這一小段大約 30 秒。"),
    ("key", "再<b>按一下</b>：量詞那一張（七樣數不出來的食物，英文、中文都寫在上面）。"),
    ("zh", "數不出來的東西，想要數怎麼辦？加上量詞。一碗飯，<i>a bowl of rice</i>；兩碗飯，<i>two bowls of rice</i>。"),
    ("zh", "s 加在哪裡？加在「碗」上面，<i>bowls</i>；<i>rice</i> 還是不加 s。"),
    ("st", "跟著說：a bowl of rice，two bowls of rice。"),
    ("tip", "量詞只帶 rice 這一個例子，大約 20 秒。其他六樣（curry、cream、cake、fish、chicken、naan）請孩子自己看圖，畫面上有英文和中文。"),
    ("key", "<b>按兩下</b>：Impostor 在簡報裡打開。"),
    ("zh", "現在來抓內鬼。先聽 Ankita 老師唸這一句。"),
    ("ank", "把畫面上的句子照唸（錯的也照唸）。"),
    ("zh", "（指著句子裡的食物）這個，數得出來嗎？用大拇指回答：數得出來朝上，數不出來朝下。"),
    ("en", "c19"),
    ("zh", "所以哪一個字怪怪的？要怎麼改？"),
    ("do", "請一位孩子說，我點那個字；整句都對就按「沒有內鬼」。抓 2 句，每句大約 25 秒。"),
    ("tip", "第 1 句做完如果已經超過 1 分 15 秒，第 2 句我直接講解。還不確定的孩子，等一下巡到他那一組時再個別帶。"),
    ("zh", "接下來三個人一組，幫派對選菜單。"),
    ("key", "28:00 按「下一頁 →」，直接到第 6 頁。"),
   ]),
 dict(id="s5", label="28:00 Menu", kicker="28:00", title="組內共學｜Party Menu", note="第 6 頁・一組一台 iPad・倒數 3:00",
   rows=[
    ("key", "（已經在第 6 頁）<b>按一下</b>：規則。再<b>按一下</b>：三個步驟（選、問、說）。"),
    ("zh", "現在是小組時間，一組一台 iPad。"),
    ("zh", "每一組幫派對選三樣吃的，其中一樣要是印度的食物。"),
    ("zh", "三個人輪流，每個人都做一樣的事。第一步，選一樣食物。第二步，大家一起問一句話。第三步，說出你的那一句，再把 iPad 傳給下一位。"),
    ("zh", "大家要一起問的，就是剛剛那一句——"),
    ("en", "c19"),
    ("key", "再<b>按一下</b>：GO!，計時開始。"),
    ("st", "座號最小的先拿 iPad，按入口的 <b>2</b>。三人輪流各選一種食物；再輪流選出對的句子，選之前大家一起問 <i>Can you count it?</i>。最後一人唸自己的一句，停在菜單那一頁，等老師說開始。"),
    ("tip", "孩子選錯時不講答案，只問 <i>Can you count it?</i>，等孩子自己回答。<b>SEL 人際技巧、承擔決定、社會覺察</b>：三人輪流、互相等待，一起決定菜單，一定要為客人準備一種印度食物。"),
    ("en", "c17"),
    ("ank", "What food is from India? … Yes! I love samosas!"),
    ("en", "c14"),
    ("zh", "iPad 平放。"),
   ]),
 dict(id="s6", label="32:00 錄音站", kicker="32:00", title="組間互學｜錄下來，給另一組聽", note="第 7 頁・倒數 2:30",
   rows=[
    ("key", "<b>按一下</b>換到第 7 頁，再<b>按一下</b>：A 組的句子、開啟錄音站的按鈕，計時開始。"),
    ("zh", "接下來，把你們的菜單錄下來，給另一組聽。一樣，先看老師做一次。"),
    ("do", "點「▶ 打開錄音站」，在大螢幕真的錄一次（大螢幕上沒有菜單，先按 ＋ 選一樣食物），邊做邊說下面這一句。"),
    ("zh", "你們的 iPad 上已經有剛剛選的三樣食物。按麥克風、說出那一句、按停止，AI 會告訴你說得怎麼樣。三個人都說完，等老師。"),
    ("zh", "按畫面上的「去錄音站」。一樣輪流，每個人說一句 <i>I want some ___.</i>"),
    ("st", "每組一台：從菜單那一頁按「去錄音站」（或回入口按 <b>3</b>），畫面已經帶入這一組選的三樣食物。一人按一個 🎤 說 → ■ 停止 → 看星星（少了 s 電腦會問 Can you count it?）→ iPad 傳給下一位。"),
    ("zh", "另一組錄好了，我們三個人一起聽，用大拇指告訴他們對不對。"),
    ("key", "<b>按一下</b>：B 組的回應句。"),
    ("zh", "我們先聽 A 組的。"),
    ("do", "A 組按「▶ 播給另一組聽」，iPad 音量開大，讓 B 組聽。"),
    ("zh", "B 組，你們聽到什麼食物？對不對，三個人一起比大拇指。"),
    ("st", "聽的那一組說出聽到的食物，每個人都比大拇指：對了就說 <i>Yummy! I like your ___.</i>；有疑問就問 <i>Can you count it?</i>"),
    ("key", "<b>按一下</b>：不確定時要問的那一句。"),
    ("en", "c19"),
    ("zh", "有錯的話，A 組改一下，再錄一次。然後換 B 組播放。"),
    ("tip", "有錯才重錄——這就是觀課表上的「依它組意見修改」。沒錯就換 B 組。<b>SEL 自我管理、人際技巧</b>：錯了願意再錄；聽的人先肯定，再提醒。"),
    ("ank", "Thank you!（每組聽完說一次）"),
   ]),
 dict(id="s7", label="35:00 Speed", kicker="35:00", title="教師導學｜Speed Round", note="第 8 頁・到 38:30・每個人至少開口一次",
   rows=[
    ("key", "<b>按一下</b>換到第 8 頁。再<b>按一下</b>：兩隊。再<b>按一下</b>：規則。再<b>按兩下</b>：Speed Round 在簡報裡打開。"),
    ("zh", "最後是比賽。1、3、5 號一隊，2、4、6 號一隊。"),
    ("zh", "抽到你的號碼就站起來，十秒內說一句 <i>I want some ___.</i>，說對就幫你的隊拿一分。"),
    ("en", "c22"),
    ("do", "按「🎲 抽一位」（空白鍵）→ 唸出座號和名字 → 說對按 ✓（鍵盤 <kbd>1</kbd>），沒說出來按 ✗（鍵盤 <kbd>2</kbd>）。"),
    ("zh", "（有人卡住時）沒關係，大家一起幫他。"),
    ("tip", "<b>SEL 自我管理</b>：說不出來不扣分，全班一起唸，再給他試一次。"),
    ("en", "c07"), ("en", "c18"),
    ("ank", "當裁判，把正確的句子重複一次：I want some samosas. Great!"),
    ("zh", "兩隊都很厲害，給自己拍拍手。（唸出畫面上的分數）"),
    ("key", "38:30 按「下一頁 →」。"),
   ]),
 dict(id="s8", label="38:30 結尾", kicker="38:30", title="回頭看，然後對 Ankita 說一句", note="第 9、10 頁・90 秒・離場那一句不能省",
   rows=[
    ("key", "第 9 頁<b>按三下</b>，一次一張卡。"),
    ("zh", "回頭看今天的三件事。第一，聽——聽得出食物的英文了嗎？用一樣的大拇指比給我看，和上課開始時比一比。"),
    ("en", "c09"),
    ("zh", "第二，說——會說 <i>I want some ___.</i> 了嗎？"),
    ("zh", "兩組各用一句話說說剛才的合作：在錄音站改了哪一句？是誰提醒的？"),
    ("zh", "（說出孩子具體做到的事）剛才 ○ 號先說 <i>Yummy!</i>，再問 <i>Can you count it?</i>，這就是會跟人合作；○ 號錄錯了願意再錄一次，很棒。"),
    ("tip", "<b>SEL 自我覺察、人際技巧</b>：和上課開始時的手勢比一比；稱讚要說出具體的行為，不只說「很棒」。"),
    ("zh", "第三，想——知道什麼時候要加 s 了嗎？"),
    ("zh", "還不熟的，下次上課我們再練，不用急。"),
    ("key", "<b>按一下</b>到第 10 頁，再<b>按兩下</b>：出現兩句對話。"),
    ("zh", "最後一件事。排隊，走到 Ankita 老師面前，跟她說你想吃什麼。"),
    ("st", "I want some ___!（每個人對 Ankita 說一句）"),
    ("ank", "Here you are! Happy Diwali!（和每個孩子擊掌）"),
    ("key", "再<b>按兩下</b>：回家任務和煙火。"),
    ("zh", "今天晚餐的時候，用英語跟家人說一次你想吃什麼。Happy Diwali！"),
   ]),
 dict(id="after", label="課後／省時", kicker="下課後", title="課後 5 分鐘與省時順序", note="學生不用操作。",
   rows=[
    ("chk", "打開 <a href=\"collect.html\">收成果</a>，看全班自動交來的錄音、分數與形成性評量說明（要去哪裡、現在在哪裡、下一步）；Lunch Box Lab「學習證據」看課前、課後的 ✔ △ ? 與每人開口次數，帶到議課。"),
    ("h", "時間不夠時，照這個順序省"),
    ("num", "1｜<b>Spin</b> 只轉 2 個字。"),
    ("num", "2｜<b>Impostor</b> 只抓 1 句。"),
    ("num", "3｜<b>錄音站</b> 只錄 A 組，B 組直接口頭說菜單。"),
    ("num", "4｜<b>回頭看</b> 只問第二件事（說）。"),
    ("tip", "<b>不能省</b>：離場那一句。每人對 Ankita 說一句 <i>I want some ___.</i>"),
   ]),
 dict(id="fix", label="應變", kicker="臨時狀況", title="出狀況就看這一頁", note="先處理孩子，不要停下來修機器。",
   rows=[
    ("two", "孩子聽不懂要做什麼|用中文再說一次，同時自己做一次給他看。"),
    ("two", "錄音站不能錄音|多半是麥克風沒允許：到「設定 → Safari → 麥克風」選允許再重新整理。來不及就全組直接說，我按 👍。電腦不給分（寫「不能辨識英語」）時照樣錄，我自己聽。"),
    ("two", "Wordwall 打不開|在大螢幕全班一起玩：我拖、孩子說，再進 Party Menu。"),
    ("two", "某台 iPad 沒聲音|看側邊靜音與音量；不行就和旁邊同學共用。"),
    ("two", "孩子回不到學生入口|按 Safari 左上角的 &lt;；還是不行重新掃 QR code。"),
    ("two", "Speed Round 說不出來|10 秒到全班一起唸，按 ✗ 再練，說 <i>Great try!</i>"),
    ("two", "簡報按太快|點畫面最左邊或按 <kbd>←</kbd>；數字鍵 <kbd>1</kbd>–<kbd>9</kbd>、<kbd>0</kbd> 跳頁。"),
    ("two", "孩子吵|按 <kbd>B</kbd> 出現「看老師」大畫面，等安靜再按一下回來。"),
   ]),
 dict(id="ai", label="科技怎麼講", kicker="議課用", title="被問到科技，我這樣回答", note="每一項都是這節課真的有用到的，照實講就好。",
   rows=[
    ("h", "這節課用了什麼、各自做什麼"),
    ("two", "AI 語音|13 個單字和 <i>I want some ___.</i> 的示範發音，是合成語音。好處是每個字發音一致、孩子可以自己重播。"),
    ("two", "自己做的教具|Spin、Party Menu、Impostor、Speed Round 是我和 AI 一起寫出來的網頁（Lunch Box Lab）。怎麼教是我決定的，AI 幫我把想法變成程式。紀錄只存在教室的 iPad 裡。"),
    ("two", "單字來源|學校自編教材「土城國小英語護照」Level 19 的食物字（No.513–522），加上 Ankita 帶來的三種印度食物。"),
    ("two", "Wordwall|學生自學。每個孩子做完，我在結果頁馬上看到誰、哪個字錯，當場決定再教哪個字。"),
    ("two", "錄音站|組間互學。這是我自己做的網頁：孩子錄一句，AI 馬上聽，給分數和星星；少了 s 會問 Can you count it?，沒說清楚的地方會用顏色標出來。AI 的判讀直接在 iPad 上算，只當第一次回饋，我會再聽。錄好播給另一組聽，另一組給意見，有錯就重錄；「老師看結果」看得到每個人第一次和最後的分數。"),
    ("two", "四學怎麼排|這 20 分鐘是科技輔助自主學習，四學都有。教師導學出現三次：一開始定目標（Spin）、學生自學之後教規則（Can you count it?）、最後總結（Speed Round 和回頭看）。中間是學生自學（Wordwall）、組內共學（Party Menu）、組間互學（錄音站）。規則放在小組之前，是因為這個班需要分步驟引導：先全班弄懂，再放手給小組。教育部《中小學數位教學指引 3.0 版》第 26 頁也寫，四學模式沒有固定的進行順序，教師依教學需求採用。"),
    ("two", "理論依據是什麼？|自主學習的依據是自我調節學習（Zimmerman, 2002）：學習前定目標，學習中自己監控，學習後自己評估。開頭的 Spin 自評和下課前再比一次手勢，就是前後這兩步。四學架構由何世敏提出，教育部的數位教學指引把它列為科技輔助自主學習的課堂模式。"),
    ("two", "成果怎麼收|孩子不用另外操作：iPad 上的錄音、分數、自評會自動交到我的「收成果」頁，只到我自己的雲端硬碟，不含姓名，要輸入我的密碼才看得到。我依形成性評量的三個問題整理：要去哪裡、現在在哪裡、下一步。依據是 Wiliam（2011）在任務中引出學習證據、Hattie 與 Timperley（2007）的回饋三問、Black 與 Wiliam（1998）用證據調整教學；孩子不用傳檔，是為了減少和學習無關的操作負荷（Sweller, 1988）。"),
    ("two", "SEL 怎麼講|這節課是科技輔助自主學習，也培養 SEL 五大能力：自我覺察、自我管理、社會覺察、人際技巧、承擔決定，沒有另外加活動，都在原本的流程裡：大拇指自評是自我覺察；錄錯重錄、說不出來不扣分是自我管理；認識排燈節、為客人準備印度食物是社會覺察；三人輪流、先說 Yummy! 再提醒是人際技巧；小組一起決定菜單是承擔決定。這也是教育部社會情緒學習中長程計畫說的「結合各領域/科目教學」。依據：Durlak 等人（2011）整合 213 個學校方案，社會情緒學習也讓學業成就提升約 11 個百分等級；學外語要降低開口的焦慮（Krashen, 1982；Horwitz 等人, 1986）。圖在說課簡報第 7 頁。"),
    ("two", "SEL 怎麼看得到|不評分，當作形成性回饋。看三樣：自評前後的變化（自我覺察）；錄音站錯了有沒有重錄改對（自我管理）；輪流和先肯定再提醒，我在課堂上看（人際技巧、承擔決定）。教案「伍之三」是 SEL 學習目標。"),
    ("h", "常被問的問題"),
    ("two", "科技的角色？|發音、計時、抽籤、記錄，這些交給科技。這樣我才有空做老師才能做的事：看著結果決定下一步教什麼，還有走到那個不敢開口的孩子旁邊。"),
    ("two", "會不會太多軟體？|學生的畫面只有 1、2、3 三個按鈕，每個工具只做一件事，而且我都先示範一次。"),
   ]),
 dict(id="ank", label="Ankita", kicker="For Ankita", title="Your lines after 20:00", note="You lead until 20:00. After that you are the party host. Short, slow sentences.", en=True,
   rows=[
    ("two", "20:00|What food should we bring to the party?"),
    ("two", "Spin|Lead the second repeat: Say it with me."),
    ("two", "Wordwall|Sit next to a child: Say it with me."),
    ("two", "Impostor|Read the sentence on the screen aloud, mistakes included."),
    ("two", "Party Menu|What food is from India? → Yes! I love samosas!"),
    ("two", "錄音站|After each team's recording: Thank you!"),
    ("two", "Speed Round|Judge. Repeat the correct sentence: I want some ___. Great!"),
    ("two", "At the door|Each child: I want some ___! You: Here you are! Happy Diwali!"),
   ]),
]

TAGS = {"zh": "我說", "key": "按鍵", "do": "我做", "st": "學生", "ank": "Ankita", "tip": "提醒"}


def build():
    L = json.load(open(os.path.join(HERE, "lines.json"), encoding="utf-8"))
    PH = {x["id"]: x for x in L["phrases"]}
    WORDS = L["words"]

    def en(pid):
        x = PH[pid]
        hint = x["zh"] + (("・" + x["do"]) if x.get("do") else "")
        return ('<div class="row say"><button class="play" data-a="%s" aria-label="播放 %s">▶</button>'
                '<div class="rt"><p class="en">%s</p><p class="zh">%s</p></div></div>'
                % (pid, html.escape(x["en"], True), html.escape(x["en"]), hint))

    def other(kind, text):
        if kind == "chk":
            return '<label class="row chk"><input type="checkbox"><span>%s</span></label>' % text
        if kind == "h":
            return '<h3 class="sub">%s</h3>' % text
        if kind == "num":
            return '<div class="row num"><span>%s</span></div>' % text
        if kind == "two":
            a, b = text.split("|", 1)
            return '<div class="row two"><b>%s</b><span>%s</span></div>' % (a, b)
        return ('<div class="row %s"><span class="tg">%s</span><div class="rt"><p>%s</p></div></div>'
                % (kind, TAGS[kind], text))

    tabs, panels, n_audio = [], [], set()
    for i, s in enumerate(STEPS):
        tabs.append('<button class="tab" role="tab" id="tab-%s" aria-controls="p-%s" aria-selected="%s" data-p="%s">'
                    '<small>%s</small><b>%s</b></button>'
                    % (s["id"], s["id"], "true" if i == 0 else "false", s["id"],
                       html.escape(s["kicker"]), html.escape(s["label"])))
        body, said = [], []
        if s.get("core"):
            body.append('<div class="cards">')
            for x in L["phrases"]:
                said.append(x["id"])
                body.append('<button class="card" data-a="%s"><span class="pl">▶</span>'
                            '<span class="ct"><b>%s</b><i>%s</i><u>%s</u></span></button>'
                            % (x["id"], html.escape(x["en"]), html.escape(x["zh"]), html.escape(x["do"])))
            body.append('</div>')
        elif s.get("words"):
            body.append('<div class="words">')
            for w in WORDS:
                form = w["pl"] or w["en"]
                said.append("w_" + w["id"])
                body.append(
                    '<div class="word"><div class="wt"><b>%s</b><i>%s</i><u class="%s">%s</u></div>'
                    '<div class="wb"><button class="play sm" data-a="w_%s" aria-label="播放 %s">▶</button>'
                    '<button class="sent" data-a="s_%s">▶ I want some %s.</button></div></div>'
                    % (html.escape(w["en"]), html.escape(w["zh"]), "c1" if w["count"] else "c0",
                       ("數得出來・加 s" if w["count"] else "數不出來・不加 s"),
                       w["id"], html.escape(w["en"], True), w["id"], html.escape(form)))
            body.append('</div>')
        else:
            body.append('<div class="rows">')
            for kind, text in s["rows"]:
                if kind == "en":
                    said.append(text)
                    body.append(en(text))
                else:
                    body.append(other(kind, text))
            body.append('</div>')
        n_audio.update(said)
        label = "▶ 13 個字聽一遍" if s.get("words") else "▶ 聽這一段的英語（%d 句）" % len(said)
        allbtn = ('<button class="seq" data-seq="%s">%s</button>' % (",".join(said), label)) if said else ""
        panels.append('<section class="panel%s" role="tabpanel" id="p-%s" aria-labelledby="tab-%s"%s>'
                      '<header class="ph"><div><h2>%s</h2><p>%s</p></div>%s</header>%s</section>'
                      % (" en" if s.get("en") else "", s["id"], s["id"], "" if i == 0 else " hidden",
                         html.escape(s["title"]), s["note"], allbtn,
                         '<div class="fit">' + "".join(body) + '</div>'))

    out = TPL.replace("{{TABS}}", "\n".join(tabs)).replace("{{PANELS}}", "\n".join(panels))
    out = out.replace("{{VER}}", VERSION)
    open(os.path.join(HERE, "script.html"), "w", encoding="utf-8").write(out)
    print("script.html  tabs=%d  %d bytes" % (len(STEPS), len(out)))
    # the offline copy lists this page by its contents: refresh it
    import subprocess, sys
    subprocess.run([sys.executable, os.path.join(HERE, "make_offline.py")], check=True)


TPL = r"""<!doctype html>
<!-- 著作權所有 © 2026 imacipadtw-lang，保留一切權利。本檔公開可見不代表授權，見倉庫根目錄 LICENSE。 -->
<html lang="zh-Hant"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow,noai,noimageai">
<meta name="apple-mobile-web-app-capable" content="yes">
<title>上課腳本｜Ankita's Diwali Party</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;800&family=Noto+Sans+TC:wght@500;700;900&display=swap" media="print" onload="this.media='all'">
<style>
:root{color-scheme:dark;
 --night:#140E3F;--deep:#0C0828;--panel:#221A63;--card:#2B2176;--line:rgba(255,255,255,.14);
 --ink:#FFF7E6;--mut:#C6BCEF;--gold:#FFC531;--pink:#FF8AC0;--mint:#5FE6D2;--teal:#2EDCA4;
 --f:"Baloo 2","Noto Sans TC","PingFang TC",system-ui,sans-serif;
 --zh:"Noto Sans TC","PingFang TC",system-ui,sans-serif}
*{box-sizing:border-box}
html,body{height:100%}
body{margin:0;overflow:hidden;color:var(--ink);font:500 16px/1.5 var(--zh);
 background:radial-gradient(900px 600px at 88% -5%,#4A34B8 0,transparent 62%),linear-gradient(165deg,#2A1E7A,var(--night) 55%,var(--deep));
 -webkit-tap-highlight-color:transparent}
.wrap{display:grid;grid-template-rows:auto auto minmax(0,1fr);height:100dvh;
 padding-left:max(10px,env(safe-area-inset-left,0px));padding-right:max(10px,env(safe-area-inset-right,0px));
 padding-top:max(8px,env(safe-area-inset-top,0px));padding-bottom:max(6px,env(safe-area-inset-bottom,0px))}

/* top strip */
.top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:2px 6px 8px}
.top h1{margin:0;font:800 19px/1.1 var(--f);letter-spacing:.2px}
.top h1 i{font-style:normal;color:var(--gold)}
.top .sp{flex:1 1 auto}
.sw{display:flex;align-items:center;gap:6px;background:rgba(255,255,255,.08);border:1px solid var(--line);
 border-radius:999px;padding:3px}
.sw button{appearance:none;border:0;background:transparent;color:var(--mut);font:700 13px/1 var(--zh);
 padding:7px 11px;border-radius:999px;cursor:pointer}
.sw button[aria-pressed=true]{background:var(--gold);color:#241700}
.top a.lk{color:var(--mint);text-decoration:none;font-weight:700;font-size:13px;border-bottom:1px dashed rgba(95,230,210,.5)}

/* bookmark tabs */
.rail{display:flex;gap:4px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;padding:0 2px;
 margin-bottom:-1px;position:relative;z-index:2;
 -webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 30px),transparent);
 mask-image:linear-gradient(90deg,#000 calc(100% - 30px),transparent)}
.rail::-webkit-scrollbar{display:none}
.tab{flex:0 0 auto;appearance:none;cursor:pointer;text-align:left;min-width:92px;
 background:rgba(255,255,255,.06);border:1px solid var(--line);border-bottom-color:transparent;
 border-radius:14px 14px 0 0;padding:8px 13px 10px;color:var(--mut);font-family:var(--zh);
 transition:transform .12s ease,background .12s ease}
.tab small{display:block;font:700 10.5px/1.2 var(--zh);opacity:.75;letter-spacing:.3px}
.tab b{display:block;font:700 15px/1.25 var(--zh);white-space:nowrap}
.tab:hover{background:rgba(255,255,255,.12);transform:translateY(-2px)}
.tab[aria-selected=true]{background:var(--panel);color:var(--ink);border-color:var(--line);
 box-shadow:0 -3px 0 var(--gold) inset}
.tab[aria-selected=true] small{color:var(--gold);opacity:1}
.tab:focus-visible{outline:3px solid var(--mint);outline-offset:2px}

/* panel */
.panel{min-height:0;overflow:auto;overscroll-behavior:contain;
 background:var(--panel);border:1px solid var(--line);border-radius:0 16px 16px 16px;padding:14px 16px 18px}
.ph{display:flex;align-items:flex-start;gap:12px;flex-wrap:wrap;margin:0 0 12px}
.ph h2{margin:0;font:800 20px/1.2 var(--zh)}
.ph p{margin:3px 0 0;color:var(--mut);font-size:13.5px;max-width:62ch}
.ph .seq{margin-left:auto}
.seq{appearance:none;cursor:pointer;border:0;border-radius:999px;background:var(--gold);color:#241700;
 font:700 14px/1 var(--zh);padding:11px 16px;box-shadow:0 3px 0 #C8920F}
.seq:active{transform:translateY(2px);box-shadow:0 1px 0 #C8920F}
.seq[data-on=1]{background:var(--mint);box-shadow:0 3px 0 #2A9E8F}
h3.sub{margin:16px 0 8px;font:800 16px/1.3 var(--zh);color:var(--gold)}

.fit{transform-origin:0 0}
.rows{display:grid;gap:7px}
@media (min-width:900px){
 .rows{display:block;column-count:2;column-gap:16px}
 .rows>*{break-inside:avoid;margin-bottom:7px}
 .rows>h3.sub{column-span:all}
}
.row{display:grid;grid-template-columns:auto 1fr;gap:11px;align-items:start;
 background:rgba(255,255,255,.05);border:1px solid var(--line);border-radius:12px;padding:9px 12px}
.row p{margin:0}
.rt .en{font:800 19px/1.3 var(--f);letter-spacing:.2px}
.rt .zh{margin-top:2px;color:var(--mut);font-size:13px}
.row.say{background:rgba(255,197,49,.1);border-color:rgba(255,197,49,.34)}
.row.zh{background:rgba(255,255,255,.09);border-color:rgba(255,255,255,.26)}
.row.zh .tg{background:var(--ink);color:#241700}
.row.zh .rt p{font:700 17.5px/1.5 var(--zh)}
.row.zh .rt p i{font:800 18.5px/1.3 var(--f)}
.play{appearance:none;cursor:pointer;border:0;width:40px;height:40px;border-radius:50%;
 background:var(--gold);color:#241700;font:700 15px/1 var(--f);padding-left:2px;flex:0 0 auto}
.play:active{transform:scale(.94)}
.play[data-on=1]{background:var(--mint);animation:pulse 1s ease-in-out infinite}
@keyframes pulse{50%{transform:scale(1.07)}}
.tg{display:inline-block;min-width:54px;text-align:center;border-radius:999px;padding:5px 8px;
 font:700 12px/1.2 var(--zh)}
.row.key .tg{background:rgba(95,230,210,.18);color:var(--mint)}
.row.do .tg{background:rgba(255,138,192,.18);color:var(--pink)}
.row.st .tg{background:rgba(255,255,255,.14);color:var(--ink)}
.row.ank .tg{background:rgba(167,139,250,.22);color:#D6C6FF}
.row.tip .tg{background:rgba(255,197,49,.18);color:var(--gold)}
.row.key .rt p,.row.do .rt p,.row.st .rt p,.row.tip .rt p{font-size:14.5px}
.row.ank .rt p{font:700 16px/1.35 var(--f)}
.row.chk{grid-template-columns:auto 1fr;cursor:pointer}
.row.chk input{width:22px;height:22px;accent-color:var(--gold);margin:2px 0 0}
.row.chk span{font-size:14.5px}
.row.chk:has(input:checked){opacity:.55}
.row.chk:has(input:checked) span{text-decoration:line-through}
.row.num{grid-template-columns:1fr;font-size:14.5px}
.row.two{grid-template-columns:minmax(96px,150px) 1fr;align-items:center}
.row.two b{font:700 14px/1.3 var(--zh);color:var(--gold)}
.row.two span{font-size:14.5px}
.panel.en .row.two b{color:var(--mint)}
.panel.en .row.two span{font:600 16px/1.35 var(--f)}
.row a{color:var(--mint)}
kbd{font:700 12px/1 var(--f);background:rgba(255,255,255,.16);border:1px solid var(--line);
 border-radius:5px;padding:2px 5px}
i{font-style:normal;color:var(--gold)}
.row.two i,.panel.en i{color:inherit}

/* the 22 commands */
.cards{display:grid;gap:8px;grid-template-columns:repeat(auto-fill,minmax(270px,1fr))}
.card{display:grid;grid-template-columns:auto 1fr;gap:9px;align-items:center;text-align:left;cursor:pointer;
 background:rgba(255,255,255,.06);border:1px solid var(--line);border-radius:12px;padding:8px 10px;color:var(--ink)}
.card:hover{background:rgba(255,255,255,.13)}
.card .pl{display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:var(--gold);
 color:#241700;font:700 12px/1 var(--f);padding-left:2px}
.card[data-on=1] .pl{background:var(--mint)}
.card b{display:block;font:800 18px/1.25 var(--f)}
.card i{display:block;font-style:normal;color:var(--ink);font-size:13.5px;font-family:var(--zh)}
.card u{display:block;text-decoration:none;color:var(--mut);font-size:12px;font-family:var(--zh)}
.words{display:grid;gap:8px;grid-template-columns:repeat(auto-fill,minmax(214px,1fr))}
.word{display:grid;gap:8px;background:rgba(255,255,255,.06);border:1px solid var(--line);border-radius:12px;padding:10px 12px}
.word .wt b{display:block;font:800 22px/1.15 var(--f)}
.word .wt i{display:inline-block;margin-right:8px;color:var(--ink);font-size:14px}
.word .wt u{text-decoration:none;font-size:11.5px;border-radius:999px;padding:2px 8px;white-space:nowrap}
.word .wt u.c1{background:rgba(95,230,210,.18);color:var(--mint)}
.word .wt u.c0{background:rgba(255,138,192,.18);color:var(--pink)}
.word .wb{display:flex;gap:8px;align-items:center}
.play.sm{width:34px;height:34px;font-size:13px}
.sent{appearance:none;cursor:pointer;flex:1 1 auto;min-width:0;text-align:left;border:1px solid rgba(255,197,49,.4);
 background:rgba(255,197,49,.1);color:var(--ink);border-radius:999px;padding:8px 12px;font:700 13.5px/1.2 var(--f);
 white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sent[data-on="1"]{background:var(--mint);color:#06302A;border-color:var(--mint)}
.foot{display:none}

.bar{display:flex;align-items:center;gap:8px;justify-content:space-between;padding:5px 8px 0;
 color:var(--mut);font-size:11.5px}
.bar kbd{font-size:11px}
@media (max-width:640px){
 .top h1{font-size:16px}.ph h2{font-size:17px}.rt .en{font-size:17px}
 .panel{padding:12px 12px 16px;border-radius:0 14px 14px 14px}
 .row.two{grid-template-columns:1fr;gap:3px}
 .ph .seq{margin-left:0;width:100%}
 .bar .hid{display:none}
}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
@media print{
 body{overflow:visible;background:#fff;color:#000}
 .wrap{display:block;height:auto}.rail,.top .sw,.bar,.seq,.play,.card .pl{display:none}
 .panel{display:block!important;background:#fff;border:0;padding:0 0 18px;page-break-inside:avoid}
 .panel[hidden]{display:block!important}
 .row{background:#fff;border:1px solid #bbb}.rt .en,.card b{color:#000}
 .rt .zh,.card i,.ph p{color:#333}.tg{border:1px solid #999;color:#000!important;background:#eee!important}
 i,.row.two b,h3.sub,.ph h2{color:#000}
}
</style></head><body>
<div class="wrap">
 <div class="top">
  <h1>上課腳本 <i>12/28 五甲</i></h1>
  <div class="sw" role="group" aria-label="播放速度">
   <button id="sp75" aria-pressed="false">0.75×</button>
   <button id="sp10" aria-pressed="true">1×</button>
  </div>
  <div class="sw" role="group" aria-label="跟讀模式">
   <button id="echo" aria-pressed="false">🔁 跟著唸</button>
  </div>
  <span class="sp"></span>
  <a class="lk" href="talk.html">說課簡報</a>
  <a class="lk" href="class.html">上課簡報</a>
  <a class="lk" href="plan.html">教案</a>
  <a class="lk" href="./">入口頁</a>
 </div>
 <div class="rail" role="tablist" aria-label="腳本分頁">
{{TABS}}
 </div>
{{PANELS}}
 <div class="bar">
  <span><span class="hid"><kbd>←</kbd> <kbd>→</kbd> 換分頁・<kbd>空白</kbd> 聽這一段的英語・</span>聲音是合成語音（不是真人錄音）</span>
  <span>v{{VER}}</span>
 </div>
</div>
<script>
(function(){
 var $=function(s,r){return (r||document).querySelector(s)},
     $$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
 var tabs=$$('.tab'),panels=$$('.panel'),rate=1,echo=false;
 try{var v=localStorage.getItem('dp.rate');if(v)rate=parseFloat(v)||1;
     echo=localStorage.getItem('dp.echo')==='1';}catch(e){}

 /* ---- shrink to fit: the whole page must be visible without scrolling ---- */
 function fit(p){
  var f=$('.fit',p);if(!f)return;
  f.style.transform='';f.style.width='';f.style.height='';
  p.scrollTop=0;
  var pr=p.getBoundingClientRect(),fr=f.getBoundingClientRect(),
      pb=parseFloat(getComputedStyle(p).paddingBottom)||0,
      avail=pr.bottom-pb-fr.top-2,k=1,nat=f.scrollHeight;
  for(var i=0;i<5&&nat&&nat*k>avail+0.5;i++){
   k=Math.max(0.68,avail/nat);
   f.style.transform='scale('+k.toFixed(3)+')';
   f.style.width=(100/k).toFixed(2)+'%';
   nat=f.scrollHeight;               /* wider box: the two columns rebalance */
   if(k<=0.68)break;
  }
  /* a transform does not shrink the layout box, so give it the painted height */
  if(k<1)f.style.height=Math.ceil(nat*k)+'px';
 }
 function fitNow(){var p=panels.find(function(x){return !x.hidden;});if(p)fit(p);}
 var rz;addEventListener('resize',function(){clearTimeout(rz);rz=setTimeout(fitNow,120);});
 if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fitNow);

 /* ---- tabs ---- */
 function show(id,push){
  tabs.forEach(function(t){var on=t.dataset.p===id;t.setAttribute('aria-selected',on?'true':'false');
   if(on)t.scrollIntoView({block:'nearest',inline:'nearest'});});
  panels.forEach(function(p){p.hidden=p.id!=='p-'+id;if(!p.hidden){p.scrollTop=0;fit(p);}});
  stop();
  if(push&&location.hash!=='#'+id)history.replaceState(null,'','#'+id);
 }
 tabs.forEach(function(t){t.onclick=function(){show(t.dataset.p,true);};});
 function move(d){var i=tabs.findIndex(function(t){return t.getAttribute('aria-selected')==='true';});
  var n=Math.min(tabs.length-1,Math.max(0,i+d));if(n!==i){show(tabs[n].dataset.p,true);tabs[n].focus();}}

 /* ---- audio ---- */
 var au=new Audio(),cur=null,seq=null,qi=0,timer=0;
 au.preload='auto';
 function mark(el,on){if(el)el.dataset.on=on?'1':'';}
 function stop(){clearTimeout(timer);au.pause();au.currentTime=0;mark(cur,false);cur=null;
  if(seq){mark(seq,false);seq=null;}
  $$('.seq').forEach(function(b){b.dataset.on='';b.textContent=b.dataset.lbl||b.textContent;});}
 function play(id,el){
  clearTimeout(timer);mark(cur,false);cur=el;mark(el,true);
  au.src='voice/'+id+'.mp3';au.playbackRate=rate;
  au.play().catch(function(){mark(el,false);});
 }
 au.onended=function(){
  var wait=echo?(au.duration||1.2)*1000/rate+450:350;
  if(!seq){timer=setTimeout(function(){mark(cur,false);cur=null;},echo?wait:0);return;}
  timer=setTimeout(next,wait);
 };
 function next(){
  var list=seq.dataset.seq.split(',');
  mark(cur,false);
  if(qi>=list.length){stop();return;}
  var id=list[qi++],el=$('[data-a="'+id+'"]',seq.closest('.panel'));
  if(el&&el.scrollIntoView)el.scrollIntoView({block:'nearest',behavior:'smooth'});
  play(id,el);
 }
 document.addEventListener('click',function(e){
  var b=e.target.closest('[data-a]');
  if(b){var same=cur===b&&!au.paused;stop();if(!same)play(b.dataset.a,b);return;}
  var s=e.target.closest('.seq');
  if(s){var on=seq===s;stop();if(on)return;
   seq=s;qi=0;s.dataset.lbl=s.dataset.lbl||s.textContent;s.dataset.on='1';s.textContent='■ 停止播放';next();}
 });

 /* ---- controls ---- */
 function setRate(r){rate=r;au.playbackRate=r;
  $('#sp75').setAttribute('aria-pressed',r===0.75?'true':'false');
  $('#sp10').setAttribute('aria-pressed',r===1?'true':'false');
  try{localStorage.setItem('dp.rate',r);}catch(e){}}
 $('#sp75').onclick=function(){setRate(0.75);};
 $('#sp10').onclick=function(){setRate(1);};
 function setEcho(v){echo=v;$('#echo').setAttribute('aria-pressed',v?'true':'false');
  try{localStorage.setItem('dp.echo',v?'1':'0');}catch(e){}}
 $('#echo').onclick=function(){setEcho(!echo);};
 setRate(rate);setEcho(echo);

 /* ---- checkboxes remember ---- */
 $$('.row.chk input').forEach(function(c,i){
  var k='dp.chk3.'+i;
  try{if(localStorage.getItem(k)==='1')c.checked=true;}catch(e){}
  c.onchange=function(){try{localStorage.setItem(k,c.checked?'1':'0');}catch(e){}};
 });

 /* ---- keys ---- */
 document.addEventListener('keydown',function(e){
  if(/^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName||''))||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==='ArrowRight'){move(1);e.preventDefault();}
  else if(e.key==='ArrowLeft'){move(-1);e.preventDefault();}
  else if(e.key===' '){var p=panels.find(function(x){return !x.hidden;});var s=p&&$('.seq',p);
   if(s){s.click();e.preventDefault();}}
  else if(e.key==='Escape'){stop();}
 });
 function fromHash(){
  var h=(location.hash||'').replace('#','');
  if(h&&tabs.some(function(t){return t.dataset.p===h;}))show(h,false);
  else show(tabs[0].dataset.p,false);
 }
 addEventListener('hashchange',fromHash);
 fromHash();
})();
</script>
<script>/* 離線版：這台裝置存一份，沒有網路時也打得開（sw.js 由 make_offline.py 產生；Lunch Box Lab 的那一份在它自己的資料夾） */
(function(){try{var h=location.hostname;if(!('serviceWorker' in navigator)||!/^https?:$/.test(location.protocol)||!(/\.github\.io$/.test(h)||h==='localhost'||h==='127.0.0.1'))return;
navigator.serviceWorker.register('sw.js').catch(function(){});navigator.serviceWorker.register('../lunch-box-lab/sw.js').catch(function(){});}catch(e){}})();</script>
<script src="seatnames.js"></script>
</body></html>
"""

if __name__ == "__main__":
    build()
