#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build script.html (the teaching script) from lines.json.

115.12.26: rewritten for the new lesson (one sentence, "I want some ___.", eleven food
words; the children work with an AI learning partner). English recordings are used for the
food words, the target sentence and nine short classroom phrases.

lines.json holds everything that has a recording: words (voice/w_<id>.mp3,
voice/s_<id>.mp3) and phrases (voice/<id>.mp3). What the teacher says in
Chinese lives in STEPS below and needs no recording.

    python3 make_script.py        # writes script.html
"""
import json, os, html

HERE = os.path.dirname(os.path.abspath(__file__))
VERSION = "2026.12.26"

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
    ("chk", "六台 iPad 掃 <a href=\"./\">入口頁</a>的 QR code，<b>選自己的座號</b>，看得到 1 到 5 五個大按鈕。"),
    ("chk", "每台按 <b>2</b> 確認 Wordwall 打得開（是指派作業的連結，孩子打座號）。我的電腦另開一個分頁，登入 Wordwall 看「我的結果」。"),
    ("chk", "每台按 <b>4</b>，選三樣食物、按「去錄音站」，等畫面寫 AI 準備好了（第一次要下載約 50 MB，之後存在 iPad 裡），我自己按 🎤 試說一句，讓 iPad 先允許麥克風。"),
    ("chk", "我的電腦：到入口頁最下面按<b>「存好離線版」</b>。每台 iPad：打開學生入口，按上面的<b>「📥 存到這台 iPad」</b>，等四樣都打勾，再照畫面按「分享」、「加入主畫面」；之後從桌面的圖示打開一次，看到「✓ 離線可用」。網路不穩也能上課（Wordwall 除外）。"),
    ("chk", "大螢幕用 Chrome 開 <a href=\"class.html\">上課簡報</a>，按 <kbd>F</kbd> 全螢幕；到第 5 頁按「▶ 放影片！」，再按「🎤 歌唱模式」確認影片有聲音。"),
    ("chk", "另一個分頁（或手機）開 <a href=\"live.html\">全班即時進度</a>，輸入管理密碼；試做留下的紀錄按<b>「全部歸零」</b>。還沒設定同步網址時，這一頁只有這台裝置的紀錄：上課時改看每台平板右下角的個人進度和 Wordwall 結果頁。"),
    ("chk", "我的電腦上，六個座號旁邊都有名字（Lunch Box Lab「教師工具 → 抽座號」；名字只存在這台電腦）。"),
    ("chk", "和 Ankita 對好：她講到 20:00，交棒句 <i>What do you want?</i>；後 20 分鐘她當派對主人、發音示範、裁判；下課時她站在教室門口問 <i>What do you want?</i>，孩子回答了才出門，她回 <i>Here you are! Happy Diwali!</i>"),
    ("chk", "<a href=\"worksheet.html\">課後學習單</a>印 6 份（那一頁按「印全班 6 份」會寫好座號、姓名）。"),
   ]),
 dict(id="core", label="口令", kicker="整節課", title="9 句固定口令", core=True,
   note="這幾句孩子平常就在聽，配上固定的動作。按 ▶ 可以聽發音。", rows=[]),
 dict(id="words", label="單字", kicker="11 個食物", title="今天的字和句子", words=True,
   note="每個字有兩個按鈕：單字、整句。上課時孩子在 iPad 上聽到的是同一個聲音。", rows=[]),
 dict(id="s0", label="0:00 外師", kicker="0:00–20:00・20 分鐘", title="Ankita 主教，我協助", note="她的簡報共 50 頁，開在上課簡報裡（入口頁「🪔 外師」，或上課簡報按 A）；我在旁協助。",
   rows=[
    ("do", "站在學生側後方：幫忙換頁、遞實物。孩子聽不懂時，我用動作、指圖片幫他。"),
    ("do", "順便記下兩位最需要幫忙的孩子，21:00 讀繪本時先走到他們旁邊。"),
    ("do", "<b>18:00</b> 向 Ankita 比「2」（還有兩分鐘）。她講到第 50 頁（Thank you!）再按一下，大螢幕就接到上課簡報第 1 頁。"),
    ("ank", "What do you want?（交棒句）"),
   ]),
 dict(id="s1", label="20:00 任務", kicker="20:00–21:00・1 分鐘", title="教師導學｜今天的任務", note="簡報第 1、2 頁・1 分鐘",
   rows=[
    ("key", "第 1 頁<b>按一下</b>：出現 <i>What do you want?</i>"),
    ("zh", "謝謝 Ankita 老師。她問大家：你想要什麼？"),
    ("key", "<b>按一下</b>到第 2 頁，再<b>按三下</b>，一次出現一張卡。"),
    ("zh", "今天只學一句話：<i>I want some ___.</i> 等一下，每個人都要走到 Ankita 老師面前，親口跟她說。"),
    ("zh", "做三件事。<b>聽</b>：聽得懂這句話。<b>說</b>：自己會說。<b>用</b>：對 Ankita 老師說。"),
    ("ank", "I want some naan.（示範一次）"),
    ("en", "c07"),
    ("st", "跟著說 <i>I want some naan.</i>"),
    ("tip", "指著卡片上的大字唸一次就好，不多解釋。"),
   ]),
 dict(id="s2", label="21:00 繪本", kicker="21:00–25:00・4 分鐘", title="AI 共學｜和 AI 一起讀繪本", note="第 3 頁・到 25:00",
   rows=[
    ("key", "<b>按一下</b>到第 3 頁，再<b>按一下</b>：出現步驟。按畫面上的<b>「▶ 先看老師做」</b>：繪本在簡報裡打開。"),
    ("zh", "現在每個人有一位 AI 小老師，陪你讀一本書。先看我做一次。"),
    ("do", "示範 15 秒：聽一句 → 跟著唸 <i>I want some rice.</i> → 翻頁 → 按「中文」。"),
    ("zh", "聽到 <i>I want some</i>，就跟著唸。聽不懂，按「中文」，或再聽一次。"),
    ("key", "按右下角「下一頁 →」關掉示範，再<b>按一下</b>：GO!，計時 3 分 30 秒。"),
    ("en", "c22"),
    ("st", "按 <b>1</b>，自己聽、自己翻頁、跟著唸。"),
    ("do", "看<b>全班即時進度</b>：誰還在前兩頁，先走過去。蹲下來用手指示範，不幫他按。讀得快的孩子，請他切到「一起唸」。"),
    ("ank", "走到孩子旁邊，聽他跟讀。"),
    ("tip", "<b>SEL 自我管理</b>：具體說出來——「你照自己的速度讀到第 5 頁了。」"),
    ("en", "c14"),
   ]),
 dict(id="s3", label="25:00 Wordwall", kicker="25:00–28:00・3 分鐘", title="學生自學｜Wordwall 配對", note="第 4 頁・到 28:00",
   rows=[
    ("key", "按「下一頁 →」到第 4 頁，<b>按一下</b>：出現步驟。再<b>按一下</b>：GO!，計時 2 分 30 秒。"),
    ("zh", "回到第一頁，按 2，Wordwall。打上你的座號，按開始。"),
    ("zh", "把英文字拖到對的中文。做完看分數，可以再玩一次。"),
    ("st", "按 <b>2</b>，打座號，自己配對 10 個字。"),
    ("do", "另一個分頁開著 Wordwall 的<b>結果頁</b>：誰做完了、<b>哪個字最多人錯</b>。先走到還沒開始的孩子旁邊，用手指示範，不幫他拖。"),
    ("ank", "走到孩子旁邊，帶讀他配錯的字。"),
    ("tip", "記下答錯最多的三個字，下一段用「再練一次」馬上做成小遊戲。<b>SEL 自我管理</b>：「你自己做完了，還再玩一次。」"),
    ("en", "c14"),
   ]),
 dict(id="s4", label="28:00 聽歌", kicker="28:00–31:00・3 分鐘（再練一次 1 分鐘＋影片 2 分鐘）", title="教師導學｜聽歌按答案（音樂影片）", note="第 5 頁・到 31:00",
   rows=[
    ("key", "<b>按一下</b>到第 5 頁，按右上角<b>「🎯 錯最多的字」</b>：點 Wordwall 錯最多的三個字（或把結果頁「Results by question」的截圖、文字貼上，會自動挑出來）。選好的字留在大螢幕上。"),
    ("zh", "這幾個字比較難，我們馬上再練一次。回到第一頁，按 2 下面的「再練一次」。看大螢幕，點一樣的字，按開始。聽聲音，戳破對的氣球！每個字拿到兩顆星就過關。"),
    ("do", "每個孩子在自己的 iPad 練（第二次按「再練一次」會直接出現「▶ 開始」）；時間很趕時，改成我在大螢幕按「🎈 開始」，全班一起說、我來戳。每個字要第一次就戳對兩次才算熟悉（上面那一排星星）；戳錯的字會再出現，都熟悉了就結束。最多 1 分鐘，時間到會自己停，畫面列出還要再練的字。戳錯時會再唸一次，全班跟著再唸。大螢幕按<b>「← 回簡報」</b>，孩子按 <b>🏠 HOME</b>。"),
    ("tip", "這一步就是「依回饋給新任務」：Wordwall 的結果決定全班再練哪幾個字。時間不夠就只選一、兩個字。孩子的 iPad 也可以掃畫面上的 QR code，直接就是老師選的字。"),
    ("en", "c06"), ("en", "c07"),
    ("key", "回到簡報，<b>按一下</b>：出現步驟。"),
    ("zh", "回到第一頁，按 3。先不要按開始。等一下看影片，唱到什麼字，就按那個字。綠色，就是對了。"),
    ("zh", "我數 3、2、1，大家一起按「🔇 靜音開始」。3、2、1！"),
    ("key", "數到 1 的同時，按<b>「▶ 放影片！」</b>，再按畫面上第一顆<b>「🎤 歌唱模式」</b>：影片從大螢幕播出來（2 分鐘），右邊會跳出動作和歌詞。"),
    ("do", "我跟著右邊的提示帶動作：💪 握拳 Don't give up、🤲 雙手伸出來 I want some、😋 摸肚子 Yummy、🤝 擊掌 Let's share。"),
    ("st", "跟著唱、跟著做動作；自己的 iPad 字卡跳出來，就按聽到的字。"),
    ("ank", "跟著唱 <i>I want some ___.</i>"),
    ("zh", "（影片最後 Your turn!）選一樣，大聲說！<i>I want some ___.</i>"),
    ("tip", "影片播完，看全班即時進度每個人答對幾題。只再教一個字，不要每個字都重教。"),
   ]),
 dict(id="s5", label="31:00 說給 AI", kicker="31:00–35:00・4 分鐘（選菜單 1 分鐘＋錄音站 3 分鐘）", title="AI 互學｜選菜單，說給 AI 聽", note="第 6、7 頁・到 35:00",
   rows=[
    ("key", "按「下一頁 →」到第 6 頁，<b>按一下</b>：出現規則。再<b>按一下</b>：GO!（1 分鐘）。"),
    ("zh", "Ankita 老師的派對，你想帶什麼去？按 4，選三樣，其中一樣要是印度食物。選好了，按「去錄音站」。"),
    ("ank", "What food is from India?"),
    ("key", "<b>按一下</b>到第 7 頁，再<b>按兩下</b>：出現說明。按<b>「▶ 先看老師做」</b>：錄音站在簡報裡打開。"),
    ("do", "示範：按 🎤 → 看到「說完按我」→ 說 <i>I want some rice.</i> → 按 ■ → 看星星。"),
    ("zh", "把你選的三樣說給 AI 聽。AI 會給你星星。想要更多星星，就再說一次。做完的人按 5，轉一轉。"),
    ("key", "按「下一頁 →」關掉示範，再<b>按一下</b>：GO!，計時 2 分 50 秒。"),
    ("st", "說三句，看星星，再說一次。"),
    ("do", "看全班即時進度：<b>誰一直只有一顆星</b> → 走過去，面對面示範一次，請他再說。"),
    ("tip", "AI 的星星只是第一次回饋，我聽到的才算數。<b>SEL</b>：「你為 Ankita 老師選了 naan。」「你看了回饋又再說一次。」"),
    ("en", "c14"),
   ]),
 dict(id="s6", label="35:00 Speed", kicker="35:00–38:30・3 分 30 秒", title="教師導學｜Speed Round 抓寶對抗賽", note="第 8 頁・到 38:30",
   rows=[
    ("key", "<b>按一下</b>到第 8 頁，再<b>按三下</b>：兩隊和規則。按<b>「▶ 開始！」</b>：Speed Round 在簡報裡打開。"),
    ("zh", "iPad 平放。分兩隊：1、3、5 號是 A 隊，2、4、6 號是 B 隊。"),
    ("zh", "扭蛋抽到誰，誰站起來，十秒內說 <i>I want some ___.</i>。說對了，就可以抓寶。先抓到三隻的隊贏。"),
    ("do", "按「抽一位」（或空白鍵）→ 扭蛋 → 座號。孩子說完，Ankita 判定，我按 ✓ 或 ✗。說對了，請他上前按「抓」。"),
    ("ank", "裁判。複述正確的句子：<i>I want some ___. Great!</i>"),
    ("st", "被抽到的人站起來說；隊友加油。"),
    ("do", "說不出來：全班一起唸，再請他說一次，不扣分。"),
    ("en", "c18"), ("en", "c17"),
    ("tip", "<b>SEL 人際技巧</b>：稱讚幫隊友加油的孩子。<b>38:30 一定要收</b>，還沒分出勝負就說「目前領先的是…」。"),
   ]),
 dict(id="s7", label="38:30 收尾", kicker="38:30–40:00・1 分 30 秒", title="自評・門口回答 Ankita", note="第 9、10 頁・到 40:00",
   rows=[
    ("key", "按「下一頁 →」到第 9 頁，再<b>按兩下</b>：三個顏色。"),
    ("zh", "回到 iPad 第一頁。今天這句話，你會說了嗎？按一個顏色。"),
    ("zh", "綠色：我會說了。黃色：有點會。紅色：還需要幫忙。按哪一個都很好，老師想知道怎麼幫你。"),
    ("st", "按一個顏色。"),
    ("key", "<b>按一下</b>到第 10 頁，再<b>按兩下</b>：兩句對話。"),
    ("zh", "下課的通關密語：等一下到門口排隊。Ankita 老師問 <i>What do you want?</i>，你回答 <i>I want some ___!</i>，答完就可以下課。"),
    ("key", "再<b>按兩下</b>：回家任務和煙火。"),
    ("zh", "今天晚餐，用英語跟家人說一次。學習單帶回家。"),
    ("do", "請孩子把 iPad 放好、拿學習單，在<b>門內</b>排成一排。Ankita 站在門口。"),
    ("ank", "站在門口，一個一個問：<i>What do you want?</i>　孩子回答後：<i>Here you are! Happy Diwali!</i>"),
    ("st", "<i>I want some ___!</i>　說完走出教室。"),
    ("tip", "<b>不能省</b>：每個孩子在門口回答 Ankita 的那一句。說不出來，我在旁邊小聲提示，請他再說一次。<b>SEL 自我覺察、人際技巧</b>。"),
   ]),
 dict(id="after", label="課後", kicker="下課後・省時", title="下課後做三件事", note="議課會用到的資料都在全班即時進度。",
   rows=[
    ("chk", "<b>全班即時進度</b>拍一張（議課用）：每人讀到第幾頁、聽歌答對幾題、錄了幾句幾顆星、按了哪個顏色。"),
    ("chk", "還沒設定全班同步時：下課後把六台平板的<b>學生入口各拍一張</b>（每一格都標著成績），加上 Wordwall 結果頁，議課一樣有每位學生的資料。"),
    ("chk", "記下三件事，下一節先處理：Wordwall 最多人錯的字、一直只有一顆星的孩子、按紅色的孩子。"),
    ("chk", "學習單下一節收回，看第 5 關「我的派對菜單」畫的三樣食物與寫的三句。"),
    ("h", "當天時間不夠，照這個順序縮"),
    ("two", "Wordwall|作答縮成 2 分鐘。"),
    ("two", "錄音站|每人至少說一句。"),
    ("two", "Speed Round|先抓到兩隻的隊就贏。"),
    ("two", "不能省|每個孩子對 Ankita 說的那一句。"),
   ]),
 dict(id="fix", label="應變", kicker="臨時狀況", title="出狀況就看這一頁", note="先處理孩子，不要停下來修機器。",
   rows=[
    ("two", "孩子不知道要做什麼|走過去，自己做一次給他看。"),
    ("two", "錄音站不能錄音|多半是麥克風沒允許：到「設定 → Safari → 麥克風」選允許，再重新整理。來不及就請他直接對我或 Ankita 說。"),
    ("two", "AI 還在準備|照樣可以錄，只是回饋比較簡單；我自己聽、自己回饋。"),
    ("two", "Wordwall 打不開|在大螢幕開，全班一起做：我拖、孩子說。"),
    ("two", "影片和 iPad 沒對上|沒關係，iPad 的字卡跟著它自己的影片走；差太多就全班重新數 3、2、1。"),
    ("two", "某台 iPad 沒聲音|看側邊靜音與音量；不行就聽大螢幕，或換一台。"),
    ("two", "孩子回不到第一頁|按 Safari 左上角的 &lt;；還是不行重新掃 QR code。"),
    ("two", "選錯座號|點畫面角落的進度 →「換座號」。"),
    ("two", "要某個孩子重做|我的全班即時進度 → 那個座號的「歸零」按兩下。"),
    ("two", "網路斷了|繪本、影片、錄音站照常（已經存好離線版）；Wordwall 改成大螢幕口頭練習；即時進度等連上再看。"),
    ("two", "Speed Round 說不出來|全班一起唸，再請他說一次，說 <i>Great try!</i>"),
    ("two", "簡報按太快|按 <kbd>←</kbd> 回上一步。"),
   ]),
 dict(id="ai", label="AI 怎麼講", kicker="說課・議課用", title="被問到 AI，我這樣回答", note="每一項都是這節課真的有用到的，照實講就好。",
   rows=[
    ("two", "一句話|這節課，每個孩子都有一位 AI 學習夥伴：陪他讀、聽他說、馬上回應。"),
    ("two", "AI 共學|繪本。AI 語音一句一句唸，孩子自己翻頁、跟著唸，聽不懂可以看中文、再聽一次。原本的組內共學，我換成孩子和 AI 共讀。"),
    ("two", "AI 互學|錄音站。孩子對 iPad 說 <i>I want some ___.</i>，AI 馬上給星星，告訴他哪個字要再注意，他可以一直重來。原本的組間互學，我換成孩子和 AI 互動。"),
    ("two", "為什麼這樣調整|教育部數位教學指引 3.0 版第 26 頁：四學沒有固定順序，也不須全部採用。我們班 6 個人，小組輪流和互評會占掉說英語的時間；一人一台，每個人說的每一句都有回應。「AI 共學」「AI 互學」是我依班上情形調整的說法。"),
    ("two", "生成式 AI 用在哪|教材。示範語音、歌曲、音樂影片是我用生成式 AI 做的，每一句我都先聽過、看過才用。孩子不直接操作生成式 AI。"),
    ("two", "Wordwall|學生自學。每個孩子照自己的速度配對 10 個字，我在結果頁馬上看到誰、哪個字錯；下一段把錯最多的字點進「再練一次」，馬上變成聽聲音、戳破氣球的小遊戲：戳錯的字會再出現，都熟悉了才結束，最多 1 分鐘（依回饋給新任務：Black &amp; Wiliam, 1998；Hattie &amp; Timperley, 2007）。這是全節課唯一的外部平臺。"),
    ("two", "老師做什麼|我看 Wordwall 結果和全班即時進度：哪個字最多人錯、誰讀到第幾頁、誰一直一顆星。AI 做第一次回饋，我走到最需要的孩子旁邊。"),
    ("two", "AI 準不準|句子有沒有說完整，它判斷得比較可靠；說成別的食物、個別的音，不一定每一次都抓得到。所以星星只當練習的回饋，評量是我自己聽。"),
    ("two", "研究依據|國際期刊的後設分析：AI 輔助第二語言學習達大效果量（d = 1.167，15 篇研究；Xu, Yu &amp; Liu, 2026）；以聊天機器人練習口說達大效果量（g = 1.035，16 篇；Kansizoglu &amp; Kayhan, 2026）；回饋的平均效果量 0.79，約是一般教學的兩倍（Hattie &amp; Timperley, 2007）；行動載具輔助語言學習介於中效果量與大效果量之間（g = 0.722，80 篇；Chen et al., 2020）；教中小學生自主學習策略平均 0.69（Dignath &amp; Büttner, 2008）；數位遊戲學習第二語言字彙達大效果量（Tsai &amp; Tsai, 2018）；語音辨識回饋對發音 g = 0.69（Ngo et al., 2024）；用唱的比用唸的記得牢（Ludke et al., 2014）。這些是研究的整體結果，對象和我們班不完全一樣（我們的錄音站是聽發音給回饋，不是聊天機器人），我當作設計方向，成效看孩子當天的表現。"),
    ("two", "SEL 在哪裡|不另外加活動：看自己的進度、按三色鈕（自我覺察）；照自己的速度讀、看了回饋再說一次（自我管理）；為 Ankita 選一樣印度食物（社會覺察）；為隊友加油、對 Ankita 說（人際技巧）；自己決定菜單（承擔決定）。不評分。"),
    ("two", "SDG 怎麼講|對應 SDG 4 優質教育的細項目標 4.7：全球公民素養、欣賞文化多樣性。孩子認識 Ankita 老師的節日、和元宵節比一比、為她準備一樣印度食物；也是課綱的國際教育議題（國 E1、國 E4）。一節課能做的很小，先從認識一位老師的節日開始。"),
    ("two", "先故事再單字，是什麼教學法|故事本位教學（story-based），由整體到部分：先懂故事，再注意句型和字詞，最後運用。不是先講規則再練習的演繹式教學；方向上比較接近歸納，重點是老師引導（Cameron, 2001；Adair-Hauck &amp; Donato, 2002 的 PACE 模式：呈現、注意、共同建構、延伸）。"),
    ("two", "為什麼只教一句|20 分鐘讓每個孩子都說得出口。字照整句學，孩子先會說；其他的留到之後的課（Myles et al., 1998）。"),
    ("two", "資料去哪裡|不含姓名。錄音在 iPad 上分析；即時進度只到我自己的雲端空間，要我的密碼才看得到；座號旁的名字只存在教室的裝置。"),
   ]),
 dict(id="ank", label="Ankita", kicker="For Ankita", title="Your lines after 20:00", note="You lead until 20:00. After that you are the party host. Short, slow sentences.", en=True,
   rows=[
    ("two", "20:00|What do you want? (hand over to me)"),
    ("two", "Mission|Model once: I want some naan."),
    ("two", "Story 21:00|Sit next to a child and listen: Say it with me."),
    ("two", "Wordwall 25:00|Sit next to a child. Read the word they missed: Say it with me."),
    ("two", "Video 28:00|Sing along: I want some ___."),
    ("two", "Say it to AI 31:00|What food is from India? → Yes! I love samosas! Then model the sentence for a child who needs help."),
    ("two", "Speed Round 35:00|Judge. Repeat the correct sentence: I want some ___. Great!"),
    ("two", "The end 39:00|Stand at the door. The children line up inside. Ask each child: What do you want? Child: I want some ___! You: Here you are! Happy Diwali! Then the child goes out."),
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
                if x["id"] == "c19": continue   # 115.12.26：這一節不教數不數得出來
                said.append(x["id"])
                body.append('<button class="card" data-a="%s"><span class="pl">▶</span>'
                            '<span class="ct"><b>%s</b><i>%s</i><u>%s</u></span></button>'
                            % (x["id"], html.escape(x["en"]), html.escape(x["zh"]), html.escape(x["do"])))
            body.append('</div>')
        elif s.get("words"):
            body.append('<div class="words">')
            for w in WORDS:
                if w["id"] in ("apple", "fish"): continue   # 115.12.26：這兩個字留到之後的課
                form = w["pl"] or w["en"]
                said.append("w_" + w["id"])
                body.append(
                    '<div class="word"><div class="wt"><b>%s</b><i>%s</i></div>'
                    '<div class="wb"><button class="play sm" data-a="w_%s" aria-label="播放 %s">▶</button>'
                    '<button class="sent" data-a="s_%s">▶ I want some %s.</button></div></div>'
                    % (html.escape(form), html.escape(w["zh"]),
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
        label = "▶ 11 個字聽一遍" if s.get("words") else "▶ 聽這一段的英語（%d 句）" % len(said)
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
<script src="crestmark.js" data-push=".wrap>.top>h1" data-size="34" data-label="0" data-home="index.html" data-home-side="1"></script>
<script src="offlinekit.js"></script>
<script src=../ihc-mark.js defer></script>
</body></html>
"""

if __name__ == "__main__":
    build()
