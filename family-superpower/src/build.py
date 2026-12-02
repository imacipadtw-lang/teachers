"""Builds the Slides deck files (project/...) and a standalone web version for GitHub Pages."""
import json, os, re, shutil
from cams import ASSETS, CAMS, size, crop_attr
from deco import deco, cover_deco
from deck_css import CSS

DECK = "/home/claude/deck/project"
TITLE = "家庭對我們有什麼重要性？"


def src(n):
    return f"/_blob/{ASSETS[n][1]}"


def hgt(n, w):
    W, H = size(n)
    return round(w * H / W)


def stage(n, w, alt, i=2, cls="in", extra=""):
    h = hgt(n, w)
    parts = [f'<img class="clip" style="position:absolute; left:0; top:0; width:{w}px; height:{h}px;" src="{src(n)}" alt="{alt}">']
    cams = CAMS.get(n, [])
    for (idx, fx, fy, z, lbl) in cams:
        a, _ = crop_attr(fx, fy, z)
        parts.append(f'<img class="cam fragment" data-fragment-index="{idx}" data-crop="{a}" '
                     f'style="position:absolute; left:0; top:0; width:{w}px; height:{h}px;" src="{src(n)}" alt="放大：{lbl}">')
    if cams:
        tw = max(len("放大看｜" + c[4]) for c in cams) * 28 + 64
        for (idx, fx, fy, z, lbl) in cams:
            parts.append(f'<p class="camtag fragment" data-fragment-index="{idx}" '
                         f'style="position:absolute; left:24px; top:24px; width:{tw}px;">放大看｜{lbl}</p>')
    c = f' class="stage {cls}"' if cls else ' class="stage"'
    return (f'<div{c} style="--i:{i}; position:relative; width:{w}px; height:{h}px;{extra}">' + "".join(parts) + "</div>")


def paper(inner, w, tilt="a", extra=""):
    return (f'<div class="paper pop-{tilt}" style="position:relative; width:{w}px;{extra}">{inner}'
            f'<div class="tape" style="position:absolute; left:36px; top:-18px;"></div>'
            f'<div class="tape tape-b" style="position:absolute; left:{w-190}px; top:-16px;"></div></div>')


def strip(text):
    return f'<div class="striprow"><h2 class="strip">{text}</h2></div>'


def head(tag, title):
    return (f'<div class="head"><p class="tag in" style="--i:0">{tag}</p>'
            f'<h2 class="in" style="--i:1">{title}</h2></div>')


def qa(q, a, idx, cls=""):
    return (f'<p class="q">{q}</p>'
            f'<p class="a fragment {cls}" data-fragment-index="{idx}">{a}</p>')


SLIDES = []


GOALS = {
    1: "學習目標 ①｜說出家庭給我們的 4 種支持",
    2: "學習目標 ②｜舉例說出家庭活動和它的好處",
    3: "學習目標 ③｜考量時間和喜好，討論出大家都滿意的活動",
}
GOAL_BG = {1: "#FFB627", 2: "#7FD08A", 3: "#7DBBF0"}


def goal_pill(n):
    t = GOALS[n]
    w = len(t) * 26 + 64
    return (f'<p class="goal" style="position:absolute; left:128px; top:976px; width:{w}px; '
            f'background:{GOAL_BG[n]};">{t}</p>')


def slide(sid, theme, body, notes, trans="fade", goal=None):
    d = cover_deco(sid) if theme == "cover" else deco(sid, theme)
    bg = "bg-sky" if theme == "cover" else f"bg-{theme}"
    if goal:
        body = body + "\n" + goal_pill(goal)
    SLIDES.append((sid, f'<section id="{sid}" class="{bg}" data-transition="{trans}">\n{d}\n{body}\n<aside>{notes}</aside>\n</section>\n'))


# ---------------- 開場 ----------------
slide("cover", "cover", f'''<div class="col" style="width:860px; gap:36px;">
<p class="eyebrow in" style="--i:0">社會課 ｜ 課本 P.52–55</p>
<h1 class="cover-title in" style="--i:1">家庭<br><span class="hl">超能力</span><br>大解密！</h1>
<p class="cover-lead in" style="--i:2">家庭對我們而言，有什麼重要性呢？</p>
</div>
<img class="stk stk-a" src="{src('c4')}" alt="課本漫畫裡笑著來接孫子的奶奶">
<img class="stk stk-b" src="{src('c2')}" alt="穿道服的男孩開心喊：奶奶，等我一下！">''',
      "開場：先不要講答案。問學生：「圖片裡的奶奶在做什麼？你覺得今天要上什麼？」讓 2–3 位學生猜，再翻下一頁看今天的學習目標。")

slide("goals", "sun", '''<div class="col" style="height:824px; justify-content:center; gap:0;">
<p class="eyebrow in" style="--i:0">今天的學習目標</p>
<h2 class="in" style="--i:1; margin:12px 0 44px;">上完這節課，我能……</h2>
<div class="gcards">
<div class="gcard f-amber in" style="--i:2"><p class="g-num">目標 ①</p><p class="g-page">課本 P.52–53</p><p class="g-t">說出家庭給我們的 4 種支持：生活、照顧、學習、情感</p><p class="g-chk">過關檢核：情境配對</p></div>
<div class="gcard f-green in" style="--i:3"><p class="g-num">目標 ②</p><p class="g-page">課本 P.54</p><p class="g-t">舉例說出家人一起做的家庭活動，和它的好處</p><p class="g-chk">過關檢核：活動分類</p></div>
<div class="gcard f-blue in" style="--i:4"><p class="g-num">目標 ③</p><p class="g-page">課本 P.55</p><p class="g-t">考量每個人的時間和喜好、充分討論，規畫大家都滿意的活動</p><p class="g-chk">過關檢核：小組規畫任務</p></div>
</div>
<p class="date in" style="--i:5; margin-top:48px;">★ 每過一關，小組得 1 顆星！</p>
</div>''', "請全班一起念三個目標。告訴學生：每個目標後面都有一個「過關檢核」，最後還有出口卡，看看自己學會了沒有。課綱對應：目標①家E1、2c-Ⅱ-2、Bc-Ⅱ-2；目標②Bc-Ⅱ-1、家E11；目標③3c-Ⅱ-1、2b-Ⅱ-1、Da-Ⅱ-1、家E12。")

slide("precheck", "sky", '''<div class="col" style="height:824px; justify-content:center; gap:0;">
<p class="eyebrow in" style="--i:0">課前小測｜我現在知道多少？</p>
<h2 class="in" style="--i:1; margin:12px 0 44px;">先想一想，比一比！</h2>
<div class="row" style="align-items:stretch; gap:48px;">
<div class="scn in" style="--i:2; width:780px; box-sizing:border-box;"><p class="tag" style="align-self:flex-start;">第 1 題</p><p class="scn-t">家人為我們做了哪些事？<br>你說得出幾種？</p><p class="ans f-amber">用手指比出 0～4</p></div>
<div class="scn in" style="--i:3; width:836px; box-sizing:border-box;"><p class="tag" style="align-self:flex-start;">第 2 題</p><p class="scn-t">全家要出去玩，怎麼決定最好？</p><p class="small"><b>A</b>　爸爸或媽媽說了算<br><b>B</b>　誰最大聲就聽誰的<br><b>C</b>　考量每個人的時間和喜好，大家一起討論</p><p class="ans f-blue">比出 A、B、C</p></div>
</div>
<p class="body in" style="--i:4; margin-top:40px;">老師把人數記在黑板上，下課前用出口卡再比一次，看看我們進步多少！</p>
</div>''', "前測（先不公布答案）：第 1 題請學生比手指，記下說得出 0～1 種、2～3 種、4 種的各幾人；第 2 題記下 A、B、C 各幾人。寫在黑板角落，下課前出口卡再做一次比較，就是本節的學習成效。")

# ---------------- P.52 ----------------
slide("p52", "mint", f'''<div class="row" style="align-items:flex-start; gap:56px;">
<div class="col" style="width:420px; gap:28px;">
<p class="tag in" style="--i:0; align-self:flex-start;">目標 ①</p>
<h3 class="in" style="--i:1">先看課本<br>第 52 頁</h3>
<p class="body in" style="--i:2">這頁漫畫剪成 4 張剪報，我們一張一張當偵探！</p>
<p class="small in" style="--i:3">剪報 ① 大問題<br>剪報 ② 等我一下！<br>剪報 ③ 心裡的話<br>剪報 ④ 奶奶來了</p>
</div>
<img class="clip in" style="--i:2; width:1160px; height:660px;" src="{src('p52')}" alt="課本第52頁全頁漫畫：兩位穿道服的男孩，奶奶在門口來接人">
</div>''', "請學生翻開課本 P.52 對照。先給 20 秒自己看圖，再進入剪報。", goal=1)

slide("clip1", "sun", f'''{head("剪報 ① ／ 課本 P.52", "今天的大問題")}
<img class="clip in" style="--i:2; width:1600px; height:125px; margin-bottom:56px;" src="{src('c1')}" alt="課本問題：家庭對我們而言有什麼重要性呢？">
<p class="q in" style="--i:3; margin-bottom:28px;">先猜猜看：家，給了你什麼？（舉手搶答！）</p>
<div style="display:flex; gap:28px;">
<p class="a f-amber fragment">有飯吃、有地方住</p>
<p class="a f-pink fragment">生病有人照顧</p>
<p class="a f-blue fragment">有人教我功課</p>
<p class="a f-green fragment">一起玩很開心</p>
</div>''', "學生說出一個答案，按一下顯示一個泡泡。四個都出現後告訴學生：「你們猜的，等一下課本 P.53 都會出現喔！」", goal=1)

slide("clip2", "sky", f'''{head("剪報 ② ／ 課本 P.52", "偵探任務：等我一下！")}
<div class="row" style="align-items:flex-start;">
{stage("c2", 740, "穿道服、背紅色包包的男孩揮手喊：奶奶，等我一下！")}
<div class="col" style="width:800px; gap:20px;">
{qa("Q1 他們剛上完什麼課？", "穿道服、綁腰帶，是武術課！", 1)}
{qa("Q2 他在跟誰說話？", "「奶奶，等我一下！」奶奶來接他了！", 2)}
{qa("Q3 他的心情怎麼樣？怎麼看出來的？", "很開心——笑著揮手、快步跑過去", 3)}
</div>
</div>''', "每按一下，圖片會放大到線索的地方（道服 → 對話框 → 表情），同時出現答案。先讓學生猜，再按。", goal=1)

slide("clip3", "mint", f'''{head("剪報 ③ ／ 課本 P.52", "他心裡在想什麼？")}
<div class="row" style="align-items:flex-start;">
{stage("c3", 860, "另一位男孩看著同學，心裡想：每天可以看見奶奶真好，我要等到寒假才能跟她相聚")}
<div class="col" style="width:680px; gap:20px;">
{qa("Q1 他心裡說了什麼？", "每天可以看見奶奶真好，我要等到寒假才能跟她相聚……", 1)}
{qa("Q2 他是什麼心情？", "羨慕、想念奶奶", 2)}
<p class="q">Q3 你有很久才見一次的家人嗎？</p>
<p class="a f-amber fragment" data-fragment-index="3">請 2 位同學分享！</p>
</div>
</div>''', "第一下放大到心裡的話，請一位同學用想念的語氣念出來。第二下放大到他的表情。Q3 只邀請自願分享（有些學生家庭狀況特殊）。", goal=1)

slide("clip4", "pink", f'''{head("剪報 ④ ／ 課本 P.52", "奶奶來接你囉！")}
<div class="row" style="align-items:flex-start;">
<img class="clip in" style="--i:2; width:520px; height:544px;" src="{src('c4')}" alt="笑咪咪在門口招手的奶奶">
<div class="col" style="width:1060px; gap:28px;">
<p class="q">比手勢投票：平常誰最常接你放學？</p>
<div style="display:flex; gap:24px;">
<p class="a f-amber">比 1<br>爸爸媽媽</p>
<p class="a f-pink">比 2<br>爺爺奶奶</p>
<p class="a f-blue">比 3<br>其他家人</p>
<p class="a f-green">比 4<br>自己回家</p>
</div>
<p class="q fragment">有人等你、接你回家，心裡是什麼感覺？</p>
<p class="a fragment" style="align-self:flex-start;">安心、溫暖——這就是家人的力量！</p>
</div>
</div>''', "全班一起比手勢，老師快速數一數哪一個最多。最後連結到「安心、溫暖」，帶出下一頁的大問題討論。", goal=1)

slide("think", "sun", '''<div class="col" style="height:824px; justify-content:center; gap:0;">
<p class="eyebrow in" style="--i:0">小組討論｜30 秒</p>
<h2 class="in" style="--i:1; margin:16px 0 32px;">家庭對我們而言，<br>有什麼重要性？</h2>
<p class="body in" style="--i:2">用剛剛的 4 張剪報當線索，跟同組說出 1 個你的想法！</p>
<p class="body in" style="--i:3; margin-top:12px;"><b>句型：「家庭很重要，因為＿＿＿＿。」</b></p>
<div class="timer in" style="--i:4; margin-top:72px;"><div class="timer-fill"></div></div>
<p class="small in" style="--i:5; margin-top:16px;">黃色的時間條跑完，就換下一組分享！</p>
</div>''',
      "進到這頁，時間條就開始倒數 30 秒。時間到請 2–3 組用句型分享。", goal=1)

# ---------------- P.53 ----------------
slide("powers", "pink", '''<div class="col" style="height:824px; justify-content:center; gap:0;">
<p class="eyebrow in" style="--i:0">目標 ①｜課本 P.53</p>
<p class="big-statement in" style="--i:1; margin:20px 0 64px;">家人給我們的<br>4 種超能力</p>
<div class="badges">
<div class="badge f-amber in" style="--i:2"><p class="badge-n">1</p><p class="badge-t">守護力</p><p class="badge-d">生活的支持</p></div>
<div class="badge f-pink in" style="--i:3"><p class="badge-n">2</p><p class="badge-t">治癒力</p><p class="badge-d">生病時的照顧</p></div>
<div class="badge f-blue in" style="--i:4"><p class="badge-n">3</p><p class="badge-t">智慧力</p><p class="badge-d">學習的陪伴</p></div>
<div class="badge f-green in" style="--i:5"><p class="badge-n">4</p><p class="badge-t">連結力</p><p class="badge-d">情感的增進</p></div>
</div>
</div>''', "課本 P.53 的四張圖＝家庭給我們的四種支持。用「超能力」幫學生記：守護力＝生活、治癒力＝照顧、智慧力＝學習、連結力＝情感。", goal=1)

POWERS = [
    ("power1", "mint", "p1", "f-amber", "超能力 ① 守護力｜生活的支持", "努力工作的家人", "家人努力工作賺錢，讓我們不用為生活擔心。",
     "照片裡的家人在做什麼工作？", "開麵線攤，辛苦煮麵線賺錢", "我可以怎麼回報這份守護？", "珍惜東西、不浪費！", "古早味麵線攤裡，兩位家人認真工作"),
    ("power2", "sky", "p2", "f-pink", "超能力 ② 治癒力｜生病時的照顧", "生病時的照顧", "生病時，家人會細心照顧我們。",
     "媽媽為生病的孩子做了什麼？", "放冰毛巾、在床邊陪伴", "家人累了，我能做什麼？", "倒杯水，說聲「辛苦了」", "孩子發燒躺在床上，家人在旁邊照顧"),
    ("power3", "mint", "p3", "f-blue", "超能力 ③ 智慧力｜學習的陪伴", "陪我學習的家人", "放學後，家人可以提供課業指導，陪伴我們學習。",
     "照片裡的家人在做什麼？", "陪孩子一起寫功課", "遇到不會的題目，你會怎麼做？", "主動問、認真學！", "家人坐在孩子旁邊，指導他寫作業"),
    ("power4", "sky", "p4", "f-green", "超能力 ④ 連結力｜情感的增進", "一起玩的快樂時光", "透過休閒活動，增進彼此的感情。",
     "他們在玩什麼？", "全家一起玩桌遊卡牌", "你們家最愛一起做什麼？", "每人說 1 個！", "一家人圍著桌子開心地玩卡牌"),
]
for (sid, th, img, fc, tag, title, book, q1, a1, q2, a2, alt) in POWERS:
    slide(sid, th, f'''<div class="row">
{stage(img, 800, alt)}
<div class="col" style="width:780px; gap:20px;">
<p class="ptag {fc} in" style="--i:0">{tag}</p>
<h2 class="in" style="--i:1">{title}</h2>
<p class="book in" style="--i:2">課本：{book}</p>
{qa(q1, a1, 1)}
{qa(q2, a2, 2)}
</div>
</div>''', "第一下：圖片放大到重點，同時出現第一題答案。第二下：出現回報的方法，請學生說說看自己會怎麼做。最後請全班說出這一種支持的名稱（" + tag.split("｜")[-1] + "）。", goal=1)

slide("p53", "sky", f'''{head("課本 P.53", "四種超能力，全部解鎖！")}
<div class="grid4">
<div class="mini in" style="--i:2"><img class="clip" style="width:380px; height:272px;" src="{src('p1')}" alt="家人努力工作賺錢"><p class="mini-lbl f-amber">① 守護力</p></div>
<div class="mini in" style="--i:3"><img class="clip" style="width:380px; height:272px;" src="{src('p2')}" alt="生病時家人細心照顧"><p class="mini-lbl f-pink">② 治癒力</p></div>
<div class="mini in" style="--i:4"><img class="clip" style="width:380px; height:272px;" src="{src('p3')}" alt="家人陪伴學習"><p class="mini-lbl f-blue">③ 智慧力</p></div>
<div class="mini in" style="--i:5"><img class="clip" style="width:380px; height:272px;" src="{src('p4')}" alt="一起玩增進感情"><p class="mini-lbl f-green">④ 連結力</p></div>
</div>
<p class="a fragment" style="margin-top:48px; align-self:flex-start;">家人給我們：安心的生活、細心的照顧、學習的陪伴、快樂的回憶！</p>''',
      "回顧課本 P.53 四張圖，請全班一起念四種超能力。按一下出現總結。", goal=1)

slide("check1", "mint", f'''{head("過關檢核 ①", "這是家庭給我們的哪一種支持？")}
<div class="qgrid">
<div class="scn in" style="--i:2"><p class="scn-t">A　媽媽每天辛苦上班，讓我們有飯吃、有衣服穿</p><p class="ans f-amber fragment">① 守護力｜生活的支持</p></div>
<div class="scn in" style="--i:3"><p class="scn-t">B　我發燒時，爸爸整晚在床邊照顧我</p><p class="ans f-pink fragment">② 治癒力｜生病時的照顧</p></div>
<div class="scn in" style="--i:4"><p class="scn-t">C　哥哥放學後陪我一起寫數學作業</p><p class="ans f-blue fragment">③ 智慧力｜學習的陪伴</p></div>
<div class="scn in" style="--i:5"><p class="scn-t">D　週末全家一起玩桌遊，笑得好開心</p><p class="ans f-green fragment">④ 連結力｜情感的增進</p></div>
</div>
<div class="legend in" style="--i:6">
<p class="leg f-amber">比 1 守護力</p><p class="leg f-pink">比 2 治癒力</p><p class="leg f-blue">比 3 智慧力</p><p class="leg f-green">比 4 連結力</p>
</div>''', "評量（口語＋手勢）：老師念情境，全班同時比 1～4，再按一下揭曉。每題記下大約幾成答對；全班約八成以上答對就過關，否則請答對的同學說理由，再回到 P.53 對照一次。", goal=1)

# ---------------- P.54（紙偶立體風） ----------------
slide("p54", "paper", f'''{strip("目標 ②｜課本 P.54　家庭活動的安排")}
{paper(f'<img class="clip" style="width:1300px; height:{hgt("q54t", 1300)}px;" src="{src("q54t")}" alt="課文：家人一同參與家庭活動，例如做家事、慶祝節日、規畫旅遊、參與文化活動等，不僅能夠增進家人情感，更能提升對家庭的向心力，讓氣氛更和樂。">', 1340)}
<div class="row" style="gap:56px; margin-top:40px; align-items:flex-start;">
{paper(f'<img class="clip" style="width:{round(300*958/742)}px; height:300px;" src="{src("p54")}" alt="課本第54頁全頁：課文與四張家庭活動照片">', round(300*958/742)+40, "b")}
<div class="col" style="width:1150px; gap:22px;">
<p class="q">課文說：家人可以一起做哪些活動？</p>
<div style="display:flex; gap:20px;">
<p class="chip f-amber fragment">做家事</p>
<p class="chip f-pink fragment">慶祝節日</p>
<p class="chip f-blue fragment">規畫旅遊</p>
<p class="chip f-green fragment">參與文化活動</p>
</div>
<p class="a fragment">好處：增進家人情感、提升對家庭的向心力，讓氣氛更和樂！</p>
</div>
</div>''', "請一位同學朗讀課文。每按一下出現一種活動，最後出現好處。接下來四頁是 P.54 的四張照片。", "push", goal=2)

ACTS = [
    ("act1", "q54_1", "f-amber", "活動 ①", "家人一起做家事", "照片裡的小女孩在幫忙做什麼？", "把衣服放進洗衣機！",
     "你在家負責哪一項家事？", "說出你的「家事任務」，比比看！", "課本：做家事是每一位家庭成員應盡的責任。", "爸爸、媽媽和小女孩一起把衣服放進洗衣機"),
    ("act2", "q54_2", "f-pink", "活動 ②", "一起慶祝節日", "他們在慶祝什麼節日？", "過年！拿紅包、互相祝福",
     "你家過年一定會做哪件事？", "圍爐、拜年、貼春聯……", "課本：家人一同慶祝節日，表達對彼此的感謝與祝福。", "一家三代穿著喜氣的衣服，拿著紅包慶祝過年"),
    ("act3", "q54_3", "f-blue", "活動 ③", "規畫旅遊、去露營", "全家露營，大家在做什麼？", "切西瓜、準備食物，一起分工",
     "你最想跟家人去哪裡玩？", "每組說出 1 個地點！", "課本：規畫野外露營等旅遊活動，聯絡家人情感。", "一家人在帳篷旁準備食物、切西瓜"),
    ("act4", "q54_4", "f-green", "活動 ④", "參與文化活動", "照片中的小朋友在做什麼？", "穿上傳統服裝，參加部落豐年祭",
     "還能和家人參加哪些文化活動？", "廟會、燈會、博物館……", "課本：參加原住民族部落活動，和家人一起體驗學習。", "小朋友穿著原住民族傳統服裝，手牽手跳舞參加豐年祭"),
]
for k, (sid, img, fc, tag, title, q1, a1, q2, a2, book, alt) in enumerate(ACTS):
    tilt = "a" if k % 2 == 0 else "b"
    slide(sid, "paper", f'''{strip("課本 P.54｜" + title)}
<div class="row" style="align-items:flex-start;">
{paper(stage(img, 1000, alt, cls=""), 1040, tilt)}
<div class="col" style="width:540px; gap:20px;">
<p class="ptag {fc}">{tag}</p>
{qa(q1, a1, 1)}
{qa(q2, a2, 2)}
<p class="book fragment" data-fragment-index="3">{book}</p>
</div>
</div>''', "第一下：照片放大到重點並出現答案。第二下：請學生分享自己的經驗。第三下：念出課本的重點句（這一種活動的好處）。", "push", goal=2)

slide("check2", "paper", f'''{strip("過關檢核 ②｜這是哪一種家庭活動？有什麼好處？")}
<div class="qgrid">
<div class="scn"><p class="scn-t">A　中秋節，全家一起烤肉、賞月</p><div style="display:flex; gap:16px;"><p class="ans f-pink fragment" data-fragment-index="1">慶祝節日</p><p class="ans f-cream fragment" data-fragment-index="5">表達感謝與祝福</p></div></div>
<div class="scn"><p class="scn-t">B　星期六，全家一起大掃除</p><div style="display:flex; gap:16px;"><p class="ans f-amber fragment" data-fragment-index="2">做家事</p><p class="ans f-cream fragment" data-fragment-index="5">每個人都盡到責任</p></div></div>
<div class="scn"><p class="scn-t">C　暑假，全家一起去露營</p><div style="display:flex; gap:16px;"><p class="ans f-blue fragment" data-fragment-index="3">規畫旅遊</p><p class="ans f-cream fragment" data-fragment-index="5">聯絡家人情感</p></div></div>
<div class="scn"><p class="scn-t">D　和家人參加部落的豐年祭</p><div style="display:flex; gap:16px;"><p class="ans f-green fragment" data-fragment-index="4">參與文化活動</p><p class="ans f-cream fragment" data-fragment-index="5">一起體驗學習</p></div></div>
</div>
<p class="a fragment" data-fragment-index="6" style="margin-top:32px; align-self:flex-start;">一起參與家庭活動：增進家人情感、提升對家庭的向心力！</p>''', "評量（口語）：先請學生說出是哪一種活動（按 1～4 下逐一揭曉），再請學生說好處（第 5 下一起出現，對照 P.54 每張照片的說明）。能說出活動種類＋好處才算過關。", "push", goal=2)

# ---------------- P.55（紙偶立體風） ----------------
slide("p55", "paper", f'''{strip("目標 ③｜課本 P.55　安排活動前，先做什麼？")}
{paper(f'<img class="clip" style="width:1300px; height:{hgt("r55t", 1300)}px;" src="{src("r55t")}" alt="課文：在安排家庭活動前，須先考量每位家人的時間、喜好等，並經過充分的討論，了解彼此的想法，才能規畫出大家都喜歡的活動。">', 1340)}
<div class="row" style="gap:56px; margin-top:40px; align-items:flex-start;">
{paper(f'<img class="clip" style="width:{round(380*839/783)}px; height:380px;" src="{src("p55")}" alt="課本第55頁全頁：課文與兩組家人討論活動的漫畫">', round(380*839/783)+40, "b")}
<div class="col" style="width:1150px; gap:22px;">
<p class="q">安排家庭活動前，要先想到什麼？</p>
<div style="display:flex; gap:20px;">
<p class="chip f-amber fragment">每個人的時間</p>
<p class="chip f-pink fragment">每個人的喜好</p>
</div>
<p class="chip f-blue fragment" style="align-self:flex-start;">充分討論、了解彼此的想法</p>
<p class="a fragment">才能規畫出大家都喜歡的活動！</p>
</div>
</div>''', "請一位同學朗讀課文。每按一下出現一個關鍵詞。接下來三頁是 P.55 的漫畫。", "push", goal=3)

slide("plan1", "paper", f'''{strip("課本 P.55｜爸爸的決定")}
<div class="row" style="align-items:flex-start;">
{paper(stage("r55_1", 440, "爸爸說：我決定了，這次連假我們全家一起去爬山吧！", cls=""), 480, "a")}
<div class="col" style="width:1100px; gap:22px;">
{qa("Q1 爸爸說了什麼？", "「我決定了，這次連假我們全家一起去爬山吧！」", 1)}
{qa("Q2 他有先問過家人的想法嗎？", "沒有！他自己就決定了。", 2)}
<p class="q">Q3 猜猜看，其他家人心裡怎麼想？</p>
<p class="a f-sun fragment" data-fragment-index="3">翻下一頁看答案 →</p>
</div>
</div>''', "第一下放大爸爸的對話框，請一位同學用爸爸的語氣念。第二下放大爸爸的表情。Q3 讓學生先猜。", "push", goal=3)

slide("plan2", "paper", f'''{strip("課本 P.55｜每個人想的不一樣")}
<div class="row" style="align-items:flex-start;">
{paper(stage("r55_23", 880, "媽媽想：不知道體力夠不夠；孩子想：但我更想玩水", cls="") + f'<img class="clip" style="width:880px; height:{hgt("r55c5", 880)}px; margin-top:16px;" src="{src("r55c5")}" alt="課本說明5：如果堅持己見，就無法滿足每一位家人的喜好。">', 920, "b")}
<div class="col" style="width:660px; gap:22px;">
{qa("Q1 媽媽在擔心什麼？", "「不知道體力夠不夠……」", 1)}
{qa("Q2 孩子心裡想做什麼？", "「但我更想玩水……」", 2)}
<p class="book fragment" data-fragment-index="3">課本：如果堅持己見，就無法滿足每一位家人的喜好。</p>
</div>
</div>''', "第一下放大媽媽的心裡話，第二下放大孩子的心裡話。第三下帶出課本重點：只有一個人決定，別人可能不開心。", "push", goal=3)

slide("plan3", "paper", f'''{strip("課本 P.55｜一起討論，大家都滿意！")}
{paper(stage("r55_6", 1380, "媽媽提議去公園騎腳踏車，爸爸說還能在草地上野餐，孩子想晚上去夜市打彈珠", cls=""), 1420, "a")}
<div style="display:flex; gap:24px; margin-top:36px;">
<p class="chip f-pink fragment" data-fragment-index="1">媽媽：去公園騎腳踏車</p>
<p class="chip f-blue fragment" data-fragment-index="2">爸爸：在草地上野餐</p>
<p class="chip f-amber fragment" data-fragment-index="3">孩子：晚上去夜市打彈珠</p>
</div>
<p class="a f-green fragment" data-fragment-index="4" style="margin-top:24px;">白天騎車＋野餐，晚上逛夜市——每個人的想法都排進去了！</p>''',
      "每按一下，放大一位家人的提議。第四下出現結論，連結課本說明 6：透過和家人充分討論、共同規畫，才能安排彼此都滿意的家庭活動。", "push", goal=3)

slide("apply3", "paper", f'''{strip("過關檢核 ③｜小組任務：幫小安家規畫週末")}
<div class="row" style="align-items:flex-start; gap:56px;">
{paper('<p class="pcard-h" style="margin-bottom:12px;">小安家的情況</p><p class="line">爸爸：星期六上午要上班</p><p class="line">媽媽：想運動，騎腳踏車</p><p class="line">哥哥：想吃好吃的小吃</p><p class="line" style="border-bottom:0;">小安：想玩水</p>', 660, "a", " padding:36px 40px;")}
<div class="col" style="width:940px; gap:20px;">
<p class="q">用 3 個步驟，小組討論出一個大家都滿意的計畫：</p>
<div style="display:flex; gap:16px;"><p class="chip f-amber">1 考量時間</p><p class="chip f-pink">2 考量喜好</p><p class="chip f-blue">3 充分討論</p></div>
<p class="a fragment" data-fragment-index="1">參考答案：星期日上午去河濱公園騎腳踏車，再到戲水區玩水</p>
<p class="a fragment" data-fragment-index="2">晚上一起逛夜市吃小吃——爸爸有空，每個人的喜好都照顧到！</p>
</div>
</div>
<div style="display:flex; gap:20px; margin-top:28px;"><p class="leg f-cream">評分：★ 有考量時間</p><p class="leg f-cream">★ 照顧到每個人的喜好</p><p class="leg f-cream">★ 說得出討論的理由</p></div>
<div class="timer" style="margin-top:20px; height:44px; border-width:5px;"><div class="timer-fill t180" style="height:34px;"></div></div>''', "實作評量：小組 3 分鐘（時間條跑完）把計畫寫在小白板，上台說明「為什麼這樣排」。依三顆星評分：考量時間、照顧每個人的喜好、說得出討論的理由。各組分享完再按出參考答案。", "push", goal=3)

slide("summary", "sky", f'''{head("統整", "今天學到的重點")}
<div class="sumgrid">
<div class="sumcard in" style="--i:2; background:#FFF3D6;"><p class="sum-h" style="background:#FFB627;">① 家庭給我們的支持</p><p class="sum-b fragment">生活的支持<br>生病時的照顧<br>學習的陪伴<br>情感的增進</p></div>
<div class="sumcard in" style="--i:3; background:#E5F7E8;"><p class="sum-h" style="background:#7FD08A;">② 一起參與家庭活動</p><p class="sum-b fragment">做家事、慶祝節日<br>規畫旅遊、文化活動<br>→ 增進情感<br>→ 提升向心力</p></div>
<div class="sumcard in" style="--i:4; background:#E3F0FF;"><p class="sum-h" style="background:#7DBBF0;">③ 安排家庭活動</p><p class="sum-b fragment">考量每個人的時間<br>考量每個人的喜好<br>充分討論<br>→ 大家都滿意</p></div>
</div>
<p class="a fragment" style="margin-top:36px; align-self:flex-start;">家庭很重要：給我們支持，也需要我們一起經營！</p>''', "提取練習：每一欄先請學生說出內容，說完再按出來對照。三欄說完，請全班一起念最後一句。")

slide("exit", "pink", f'''{head("出口卡", "我學會了嗎？")}
<div class="row" style="align-items:flex-start; gap:48px;">
<div class="col" style="width:760px; gap:18px;">
<p class="q">自我評量：圈一圈</p>
<p class="rate">目標 ① 我能說出家庭給我們的 4 種支持<br>○ 還要加油　○ 差一點　○ 我會了</p>
<p class="rate">目標 ② 我能舉例說出家庭活動和它的好處<br>○ 還要加油　○ 差一點　○ 我會了</p>
<p class="rate">目標 ③ 我能考量時間、喜好，和大家討論<br>○ 還要加油　○ 差一點　○ 我會了</p>
</div>
<div class="col" style="width:856px; gap:18px;">
<p class="q">寫一寫</p>
<p class="rate">1　家庭很重要，因為＿＿＿＿＿＿＿＿。</p>
<p class="rate">2　我和家人一起做過＿＿＿＿，<br>　　好處是＿＿＿＿＿＿。</p>
<p class="rate">3　安排家庭活動前，要先考量＿＿＿和<br>　　＿＿＿，再＿＿＿＿＿＿。</p>
</div>
</div>
<p class="a f-sun fragment" style="margin-top:32px; align-self:flex-start;">再比一次課前小測：全家出去玩，怎麼決定最好？比 A、B、C！</p>''', "後測：發小紙條或寫在習作空白處（約 5 分鐘）。參考答案：1 任一種支持（生活、照顧、學習、情感）；2 任一種家庭活動＋課本說的好處；3 時間、喜好、充分討論。最後再比一次課前小測第 2 題，和黑板上的課前人數比較——選 C 的人數增加，就是這節課的學習成效。收回出口卡，標出還不會的同學，下次課前補救。")

# ---------------- 挑戰與行動 ----------------
slide("mycard", "pink", '''<div class="row" style="align-items:center; height:824px;">
<div class="pcard in" style="--i:0">
<p class="pcard-h">家人超能力卡</p>
<p class="line">我的家人：＿＿＿＿＿＿</p>
<p class="line">他的超能力：＿＿＿＿＿</p>
<p class="line">他為我做了：＿＿＿＿＿</p>
<p class="line">我想對他說：謝謝你！</p>
</div>
<div class="col" style="width:780px; gap:28px;">
<p class="eyebrow in" style="--i:1">行動實踐｜把學到的做出來</p>
<h2 class="in" style="--i:2">做一張<br>家人超能力卡</h2>
<p class="num-list in" style="--i:3">1　選一位你想感謝的家人<br>2　寫下他的超能力和為你做的事<br>3　畫上他的樣子，送給他！</p>
</div>
</div>''', "發下小卡（或用學習單）。完成後邀請 2–3 位同學上台分享。")

slide("homework", "sun", '''<div class="col" style="height:824px; justify-content:center; gap:0;">
<p class="date in" style="--i:0">115 年 12 月 2 日（三）</p>
<h2 class="in" style="--i:1; margin:24px 0 40px;">回家任務</h2>
<div class="col" style="gap:28px;">
<div class="task in" style="--i:2"><p class="task-n">1</p><p class="task-t">把「家人超能力卡」送給家人，說一聲謝謝（目標 ①）</p></div>
<div class="task in" style="--i:3"><p class="task-n">2</p><p class="task-t">用 3 個步驟和家人規畫一個週末活動，記下每個人的想法（目標 ③）</p></div>
<div class="task in" style="--i:4"><p class="task-n">3</p><p class="task-t">主動做 1 件家事，請家人簽名（目標 ②）</p></div>
</div>
<p class="body in" style="--i:5; margin-top:40px;"><b>家，是我們永遠的超能力基地！</b></p>
</div>''', "提醒學生明天把簽名帶回來。家，是我們永遠的超能力基地！")


ORDER = [s for s, _ in SLIDES]
SECTIONS = {
    "s1": {"description": "開場：學習目標與課前小測", "start": "cover"},
    "s2": {"description": "目標①：課本 P.52 漫畫拆成 4 張剪報，讀圖找線索", "start": "p52"},
    "s3": {"description": "目標①：課本 P.53 家庭給我們的 4 種支持＋過關檢核①", "start": "powers"},
    "s4": {"description": "目標②：課本 P.54 家庭活動與好處＋過關檢核②（紙偶立體風）", "start": "p54"},
    "s5": {"description": "目標③：課本 P.55 安排活動前先考量與討論＋小組規畫任務", "start": "p55"},
    "s6": {"description": "統整、出口卡、行動實踐與回家任務", "start": "summary"},
}


def write_deck():
    os.makedirs(DECK + "/slides", exist_ok=True)
    deck = json.load(open(DECK + "/deck.json"))
    deck["order"] = ORDER
    deck["sections"] = SECTIONS
    deck["title"] = TITLE
    json.dump(deck, open(DECK + "/deck.json", "w"), ensure_ascii=False)
    open(DECK + "/deck.css", "w").write(CSS.strip() + "\n")
    for sid, html in SLIDES:
        open(f"{DECK}/slides/{sid}.html", "w").write(html)
    print("deck:", len(SLIDES), "slides")


if __name__ == "__main__":
    write_deck()
    for sid, html in SLIDES:
        n = len(re.findall(r"<(?:div|p|h1|h2|h3|img|svg|span|br)\b", html))
        print(sid, len(html), "elements~", n)
