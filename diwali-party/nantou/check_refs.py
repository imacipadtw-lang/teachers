#!/usr/bin/env python3
"""教案的引用與參考文獻核對（115.12.13 管理者：「所有的引用都必須要是有公信力的引用」「全部都要引用得專業一點」）

   python3 diwali-party/nantou/check_refs.py [--fetch] diwali-party/plan.html diwali-party/download/*.docx

每一個檔案檢查三件事：
  1. 文獻清單裡的每一筆，和下面 REFS 的文字一字不差（改文獻先改這裡）。
  2. 清單裡的每一筆，內文至少引用一次。
  3. 內文出現的每一個「（作者，年份）」都找得到對應的文獻。
加 --fetch 時另外上網核對：
  4. 有 DOI 的，向 Crossref（DOI 的登記機構）查作者、年份、卷期、頁碼。
  5. 教育部《中小學數位教學指引 3.0 版》：到教育部網站下載，確認教案引用的句子在第 25、26、33 頁。
  6. 教育部《社會情緒學習中長程計畫》：下載縣府轉發的附件，確認教案引用的句子在第 3、5、9、23 頁。
「（甲，年份，引自 乙，年份）」是二手引用：只要求乙在文獻清單裡（APA 第七版），甲不必列。

REFS 的來源（115.12.13 核對）：
  何世敏（2024）　出版社頁面（香港三聯：智能教育出版社，2024 年 4 月，ISBN 9789628904617）與博客來書目；國教署 CIRN 平臺有收錄。
                  只核對了書目與出版社的內容簡介，沒有讀到書的內文，所以教案只用它說明「四學架構由誰提出」。
  教育部（2025a）pads.moe.edu.tw 公告「教育部中小學數位教學指引3.0」的檔案（封面 2025 年 1 月）。
                  115.12.21 加了教育部的 SEL 計畫（也是 2025 年），同一作者同一年依書名排序加 a、b：「教育部中小學…」在前＝2025a，「教育部社會情緒學習…」＝2025b。
                  頁 26：「此四學模式並無固定進行順序，也不須全部採用，教師可依據教學需求採用。」
                  頁 33：「學生透過自我調節學習（Self-regulated learning）的訂定目標、選擇策略、執行策略、監控調節的歷程…」
  教育部資訊及科技教育司（無日期）　研習簡報第 44 頁：四學各對應自我調節、共同調節、社群共享調節、他者調節；
                  教師導學列四項（導入定標、提問回饋、點撥釐清、總結延伸），簡報註明出自何世敏（2014），沒有列完整書目。
                  頁 25：「教師常須根據學生特質與教學需求，將學生進行異質性或同質性分組」。
                  頁 26 的四學圖：學生自學、組內共學、教師導學(隨時) 三格的字是圖片（看圖抄讀，教案只轉述）；組間互學那一格抽得出文字。
  英文各篇　　　　Crossref 的登記資料；Zimmerman（2002）的三個階段另對過兩份二手摘要（沒有取得全文）。
  115.12.17 加的三篇（收成果的依據）：Hattie & Timperley（2007）、Sweller（1988）以 Crossref 核對；Wiliam（2011）核對出版社（Solution Tree Press）與圖書館書目，五項關鍵策略之二＝設計能引出學習證據的活動。
  115.12.13 加的四篇（分組、合作學習、同儕互評；管理者：「參考全世界比較有公信力的期刊跟研究…研究效果是好的，才根據那樣方式來做」）：
    Lou et al.（1996）　只讀到摘要：小組學習優於不分組（+0.17）、整體而言同質分組略優於異質（+0.12）。教案直接引用的只有前一句；
                  「3-4 人優於 5-7 人」「能力較弱的學生在異質小組學得較多」是 Gillies（2016，頁 42）對這篇的整理，教案寫「引自 Gillies, 2016」。
    Gillies（2016）　讀了全文（開放取用）：頁 42 整理 Lou 等人；頁 40-41、51 列合作學習五項要素，出處是 Johnson & F. Johnson（2009）→ 教案寫「引自」。
                  Crossref 的作者欄第一位誤登成機構名（University of Queensland），所以下面 family 是 [None, 'Gillies']。
    Kyndt et al.（2013）　只讀到摘要：合作學習對學習成就與態度有正向效果。效果量 0.54 是二手整理（TUM Clearinghouse）的數字，教案不寫數字。
    Double et al.（2020）　出版社頁面（開放取用）：同儕互評對學業表現 g = 0.31；各學習階段的差異不顯著。教案只寫方向，不寫數字。
    英國 EEF 的教學工具箱（3-5 人一組）沒有列入：它自己把這一項的證據強度評為低。
  115.12.17（晚上）加的五篇（社會情緒學習 SEL；管理者語音：「這節課有沒有辦法結合 SEL？」「有沒有相關的理論基礎，證實對英語的學習成效有幫助」）：
    CASEL（2020）　casel.org 的 PDF（網址 casel-sel-framework-11-2020，文件上沒有年份，年份取自網址）：五項能力的名稱與定義；
                  「Classrooms」一段列出明確教學、合作學習等教學實務、與語文等學科課程整合。教案只用這兩點。
    Durlak et al.（2011）　Crossref 摘要：213 個學校本位 SEL 方案、270,034 名學生；技能、態度、行為與學業表現顯著提升，學業成就 11 個百分等級。
    Horwitz et al.（1986）　Crossref 書目（作者欄是大寫）；只用「外語課堂焦慮是與外語課堂學習相關的特定焦慮、可能干擾學習」。
    Krashen（1982）　Pergamon 出版的專書（情意濾網假說）；沒有 DOI，只核對書目。
    Sung et al.（2016）　Crossref 書目；摘要（作者所屬臺師大的學術資料庫）：110 篇實驗與準實驗研究，平均效果量 0.523（中等）。教案寫「中等程度的正向效果」，不寫數字。
  115.12.21 加的一篇（管理者：「培養 SEL 五大能力：自我覺察、自我管理、社會覺察、人際技巧、承擔決定。要適切且專業的放進去」）：
    教育部（2025b）　《教育部社會情緒學習中長程計畫第一期五年計畫（114-118 年）》（封面：中華民國 114 年 1 月）。教育部網站找不到檔案本身，
                  用縣府轉發公文的附件（屏東縣萬巒國小網站 SEL_PDF，42 頁：前 2 頁是公文，計畫本文自印刷頁碼 1 起）全文核對。教案引用的四處：
                  頁 3：SEL 的自我覺察、自我管理 ↔ 核心素養「自主行動」；人際關係 ↔「溝通互動」；社會覺察與負責任的決定 ↔「社會參與」。
                  頁 5：CASEL 架構譯為自我覺察、自我管理、社會覺察、人際關係技巧、負責任的決定（管理者用的「人際技巧、承擔決定」，天下雜誌等也這樣寫；教案註明教育部的譯名）。
                  頁 9：各學科的素養導向教學…將社會情緒學習的理念與方法融入學校日常。
                  頁 23：實施策略 3-3「結合各領域/科目教學實施」。
"""
import html, json, re, subprocess, sys, tempfile, urllib.error, urllib.parse, urllib.request

GUIDE_PAGE = 'https://pads.moe.edu.tw/news_detail.php?id=956'
SEL_PLAN_PDF = 'https://www.wtps.ptc.edu.tw/uploads/1741571709170Sky6PYUT.PDF'   # 縣府轉發公文的附件（教育部網站沒有檔案本身）
SEL_QUOTES = {3: ['社會情緒學習中的「自我覺察」與「自我管理」與核心素養中的「自主行動」的內涵概念相近', '社會情緒學習中「人際關係」與核心素養的「溝通互動」的內涵概念相近', '「社會覺察」與「負責任的決定」與核心素養中的「社會參與」的內涵概念相近'],
              5: ['包括自我覺察、自我管理、社會覺察、人際關係技巧、負責任的決定'],
              9: ['各學科的素養導向教學、班級經營策略及團體活動時間，將社會情緒學習的理念與方法融入學校日常'],
              23: ['結合各領域/科目教學實施', '結合各領域/科目與社會情緒學習']}
GUIDE_QUOTES = {25: ['教師常須根據學生特質與教學需求，將學生進行異質性或同質性分組'],
                26: ['其他組根據互評表重點，進行詢問溝通及概念釋疑', '課堂「四學模式」來培養自主學習能力', '此四學模式並無固定進行順序，也不須全部採用，教師可依據教學需求採用', '（定標）', '（擇策）', '（監評）', '（調節）'],
                33: ['學生透過自我調節學習（Self-regulatedlearning）的訂定目標、選擇策略、執行策略、監控調節的歷程']}

# key = 內文引用時的（作者, 年份）；where='nantou' 表示只有南投縣公版用到
REFS = [
 dict(key=('何世敏', '2024'), text='何世敏（2024）。讓學生成為學習的主角：自主學習四學架構的理論創新與學校應用。智能教育出版社。'),
 dict(key=('教育部', '2014'), text='教育部（2014）。十二年國民基本教育課程綱要總綱（2021 年修正）。'),
 dict(key=('教育部', '2018'), text='教育部（2018）。十二年國民基本教育課程綱要　國民中小學暨普通型高級中等學校　語文領域－英語文。'),
 dict(key=('教育部', '2025a'), text='教育部（2025a）。教育部中小學數位教學指引 3.0 版。' + GUIDE_PAGE),
 dict(key=('教育部', '2025b'), text='教育部（2025b）。教育部社會情緒學習中長程計畫第一期五年計畫（114-118 年）。'),
 dict(key=('教育部資訊及科技教育司', '無日期'), text='教育部資訊及科技教育司（無日期）。數位學習工作坊（一）科技輔助自主學習：A1 科技輔助自主學習的推動目標與教學資源〔研習簡報〕。'),
 dict(key=('國家教育研究院', '2018'), where='nantou', text='國家教育研究院（2018）。十二年國民基本教育課程綱要　國民中小學暨普通型高級中等學校　語文領域－英語文課程手冊。'),
 dict(key=('國家教育研究院', '2020'), text='國家教育研究院（2020）。十二年國民基本教育課程綱要　國民中小學暨普通型高級中等學校　議題融入說明手冊。'),
 dict(key=('Adair-Hauck & Donato', '2002'),   # 沒有 DOI；115.12.27 以 ACTFL 的書目頁核對卷期頁碼
      text='Adair-Hauck, B., & Donato, R. (2002). The PACE model: A story-based approach to meaning and form for standards-based language learning. The French Review, 76(2), 265-276.'),
 dict(key=('Anderson & Krathwohl', '2001'), text="Anderson, L. W., & Krathwohl, D. R. (Eds.). (2001). A taxonomy for learning, teaching, and assessing: A revision of Bloom's taxonomy of educational objectives. Longman."),
 dict(key=('Bibauw et al.', '2022'),
      text='Bibauw, S., Van den Noortgate, W., François, T., & Desmet, P. (2022). Dialogue systems for language learning: A meta-analysis. Language Learning & Technology, 26(1), 1-24. https://hdl.handle.net/10125/73488'),
 dict(key=('Black & Wiliam', '1998'), doi='10.1080/0969595980050102', cr=dict(family=['Black', 'Wiliam'], volume='5', issue='1', page='7-74', year=1998),
      text='Black, P., & Wiliam, D. (1998). Assessment and classroom learning. Assessment in Education: Principles, Policy & Practice, 5(1), 7-74. https://doi.org/10.1080/0969595980050102'),
 dict(key=('Cameron', '2001'), doi='10.1017/CBO9780511733109', cr=dict(family=['Cameron'], year=2001),
      text='Cameron, L. (2001). Teaching languages to young learners. Cambridge University Press. https://doi.org/10.1017/CBO9780511733109'),
 dict(key=('Chen et al.', '2020'), doi='10.1007/s11423-020-09801-5', cr=dict(family=['Chen', 'Chen', 'Jia', 'An'], volume='68', issue='4', page='1769-1789', year=2020),
      text='Chen, Z., Chen, W., Jia, J., & An, H. (2020). The effects of using mobile devices on language learning: A meta-analysis. Educational Technology Research and Development, 68(4), 1769-1789. https://doi.org/10.1007/s11423-020-09801-5'),
 dict(key=('Cohen', '1988'), text='Cohen, J. (1988). Statistical power analysis for the behavioral sciences (2nd ed.). Lawrence Erlbaum Associates.'),   # 書，沒有 DOI；0.2／0.5／0.8 的參考值
 dict(key=('CASEL', '2020'), text="Collaborative for Academic, Social, and Emotional Learning. (2020). CASEL'S SEL framework: What are the core competence areas and where are they promoted? https://casel.org/casel-sel-framework-11-2020/"),
 dict(key=('Durlak et al.', '2011'), doi='10.1111/j.1467-8624.2010.01564.x', cr=dict(family=['Durlak', 'Weissberg', 'Dymnicki', 'Taylor', 'Schellinger'], volume='82', issue='1', page='405-432', year=2011),
      text="Durlak, J. A., Weissberg, R. P., Dymnicki, A. B., Taylor, R. D., & Schellinger, K. B. (2011). The impact of enhancing students' social and emotional learning: A meta-analysis of school-based universal interventions. Child Development, 82(1), 405-432. https://doi.org/10.1111/j.1467-8624.2010.01564.x"),
 dict(key=('Fitton et al.', '2018'), doi='10.3102/0034654318790909', cr=dict(family=['Fitton', 'McIlraith', 'Wood'], volume='88', issue='5', page='712-751', year=2018),   # 115.12.27 Crossref 核對
      text='Fitton, L., McIlraith, A. L., & Wood, C. L. (2018). Shared book reading interventions with English learners: A meta-analysis. Review of Educational Research, 88(5), 712-751. https://doi.org/10.3102/0034654318790909'),
 dict(key=('Good et al.', '2015'), doi='10.1177/0305735614528833', cr=dict(family=['Good', 'Russo', 'Sullivan'], volume='43', issue='5', page='627-640', year=2015),
      text='Good, A. J., Russo, F. A., & Sullivan, J. (2015). The efficacy of singing in foreign-language learning. Psychology of Music, 43(5), 627-640. https://doi.org/10.1177/0305735614528833'),
 dict(key=('Hattie & Timperley', '2007'), doi='10.3102/003465430298487', cr=dict(family=['Hattie', 'Timperley'], volume='77', issue='1', page='81-112', year=2007),
      text='Hattie, J., & Timperley, H. (2007). The power of feedback. Review of Educational Research, 77(1), 81-112. https://doi.org/10.3102/003465430298487'),
 dict(key=('Horwitz et al.', '1986'), doi='10.1111/j.1540-4781.1986.tb05256.x', cr=dict(family=['HORWITZ', 'HORWITZ', 'COPE'], volume='70', issue='2', page='125-132', year=1986),
      text='Horwitz, E. K., Horwitz, M. B., & Cope, J. (1986). Foreign language classroom anxiety. The Modern Language Journal, 70(2), 125-132. https://doi.org/10.1111/j.1540-4781.1986.tb05256.x'),
 dict(key=('Kirsch', '2016'), doi='10.1080/09571736.2012.733404', cr=dict(family=['Kirsch'], volume='44', issue='1', page='33-51', year=2016),   # 115.12.27 Crossref 核對
      text='Kirsch, C. (2016). Using storytelling to teach vocabulary in language lessons: Does it work? The Language Learning Journal, 44(1), 33-51. https://doi.org/10.1080/09571736.2012.733404'),
 dict(key=('Krashen', '1982'), text='Krashen, S. D. (1982). Principles and practice in second language acquisition. Pergamon Press.'),
 dict(key=('Kulik et al.', '1990'), doi='10.3102/00346543060002265', cr=dict(family=['Kulik', 'Kulik', 'Bangert-Drowns'], volume='60', issue='2', page='265-299', year=1990),   # 115.12.27 Crossref 核對；0.52 與「對較弱的學生效果較大」見摘要與內文
      text='Kulik, C.-L. C., Kulik, J. A., & Bangert-Drowns, R. L. (1990). Effectiveness of mastery learning programs: A meta-analysis. Review of Educational Research, 60(2), 265-299. https://doi.org/10.3102/00346543060002265'),
 dict(key=('Ludke et al.', '2014'), doi='10.3758/s13421-013-0342-5', cr=dict(family=['Ludke', 'Ferreira', 'Overy'], volume='42', issue='1', page='41-52', year=2014),
      text='Ludke, K. M., Ferreira, F., & Overy, K. (2014). Singing can facilitate foreign language learning. Memory & Cognition, 42(1), 41-52. https://doi.org/10.3758/s13421-013-0342-5'),
 dict(key=('Myles et al.', '1998'), doi='10.1111/0023-8333.00045', cr=dict(family=['Myles', 'Hooper', 'Mitchell'], volume='48', issue='3', page='323-364', year=1998),
      text='Myles, F., Hooper, J., & Mitchell, R. (1998). Rote or rule? Exploring the role of formulaic language in classroom foreign language learning. Language Learning, 48(3), 323-364. https://doi.org/10.1111/0023-8333.00045'),
 dict(key=('Ngo et al.', '2024'), doi='10.1017/S0958344023000113', cr=dict(volume='36', issue='1', page='4-21', year=2024),  # Crossref 的作者欄把姓和名登記在一起（115.12.27 回傳 family='Thi-Nhu Ngo'），所以不比姓
      text='Ngo, T. T.-N., Chen, H. H.-J., & Lai, K. K.-W. (2024). The effectiveness of automatic speech recognition in ESL/EFL pronunciation: A meta-analysis. ReCALL, 36(1), 4-21. https://doi.org/10.1017/S0958344023000113'),
 dict(key=('Pearson & Gallagher', '1983'), doi='10.1016/0361-476X(83)90019-X', cr=dict(family=['Pearson', 'Gallagher'], volume='8', issue='3', page='317-344', year=1983),
      text='Pearson, P. D., & Gallagher, M. C. (1983). The instruction of reading comprehension. Contemporary Educational Psychology, 8(3), 317-344. https://doi.org/10.1016/0361-476X(83)90019-X'),
 dict(key=('Ryan & Deci', '2000'), doi='10.1037/0003-066X.55.1.68', cr=dict(family=['Ryan', 'Deci'], volume='55', issue='1', page='68-78', year=2000),
      text='Ryan, R. M., & Deci, E. L. (2000). Self-determination theory and the facilitation of intrinsic motivation, social development, and well-being. American Psychologist, 55(1), 68-78. https://doi.org/10.1037/0003-066X.55.1.68'),
 dict(key=('Sailer & Homner', '2020'), doi='10.1007/s10648-019-09498-w', cr=dict(family=['Sailer', 'Homner'], volume='32', issue='1', page='77-112', year=2020),
      text='Sailer, M., & Homner, L. (2020). The gamification of learning: A meta-analysis. Educational Psychology Review, 32(1), 77-112. https://doi.org/10.1007/s10648-019-09498-w'),
 dict(key=('Sung et al.', '2016'), doi='10.1016/j.compedu.2015.11.008', cr=dict(family=['Sung', 'Chang', 'Liu'], volume='94', page='252-275', year=2016),
      text="Sung, Y.-T., Chang, K.-E., & Liu, T.-C. (2016). The effects of integrating mobile devices with teaching and learning on students' learning performance: A meta-analysis and research synthesis. Computers & Education, 94, 252-275. https://doi.org/10.1016/j.compedu.2015.11.008"),
 dict(key=('Sweller', '1988'), doi='10.1207/s15516709cog1202_4', cr=dict(family=['Sweller'], volume='12', issue='2', page='257-285', year=1988),
      text='Sweller, J. (1988). Cognitive load during problem solving: Effects on learning. Cognitive Science, 12(2), 257-285. https://doi.org/10.1207/s15516709cog1202_4'),
 dict(key=('Takacs et al.', '2014'), doi='10.3389/fpsyg.2014.01366', cr=dict(family=['Takacs', 'Swart', 'Bus'], volume='5', year=2014),   # 115.12.27 Crossref 核對
      text='Takacs, Z. K., Swart, E. K., & Bus, A. G. (2014). Can the computer replace the adult for storybook reading? A meta-analysis on the effects of multimedia stories as compared to sharing print stories with an adult. Frontiers in Psychology, 5, Article 1366. https://doi.org/10.3389/fpsyg.2014.01366'),
 dict(key=('Takacs et al.', '2015'), doi='10.3102/0034654314566989', cr=dict(family=['Takacs', 'Swart', 'Bus'], volume='85', issue='4', page='698-739', year=2015),   # 115.12.27 Crossref 核對
      text='Takacs, Z. K., Swart, E. K., & Bus, A. G. (2015). Benefits and pitfalls of multimedia and interactive features in technology-enhanced storybooks: A meta-analysis. Review of Educational Research, 85(4), 698-739. https://doi.org/10.3102/0034654314566989'),
 dict(key=('United Nations', '2015'), text='United Nations. (2015). Transforming our world: The 2030 Agenda for Sustainable Development (A/RES/70/1). https://sdgs.un.org/2030agenda'),
 dict(key=('Wiliam', '2011'), text='Wiliam, D. (2011). Embedded formative assessment. Solution Tree Press.'),
 dict(key=('Willis', '1996'), text='Willis, J. (1996). A framework for task-based learning. Longman.'),
 dict(key=('Xu et al.', '2026'), doi='10.1515/iral-2024-0213', cr=dict(family=['Xu', 'Yu', 'Liu'], volume='64', issue='2', page='905-937', year=2026),   # 2025 年 3 月先在線上刊出，2026 年收進第 64 卷第 2 期
      text='Xu, G., Yu, A., & Liu, L. (2026). A meta-analysis examining AI-assisted L2 learning. International Review of Applied Linguistics in Language Teaching, 64(2), 905-937. https://doi.org/10.1515/iral-2024-0213'),
 dict(key=('Zimmerman', '2002'), doi='10.1207/s15430421tip4102_2', cr=dict(family=['Zimmerman'], volume='41', issue='2', page='64-70', year=2002),
      text='Zimmerman, B. J. (2002). Becoming a self-regulated learner: An overview. Theory Into Practice, 41(2), 64-70. https://doi.org/10.1207/s15430421tip4102_2'),
]
AUTHORS = sorted({r['key'][0] for r in REFS}, key=len, reverse=True)
sq = lambda s: re.sub(r'\s+', '', s)


def load(path):
    """→ (內文, 文獻清單的每一筆)"""
    if path.endswith('.docx'):
        import docx
        d = docx.Document(path); paras = [p.text for p in d.paragraphs]
        for t in d.tables:
            seen = []   # 合併儲存格會重複出現；留著元素本身比對，不能用 id()（lxml 的代理物件會被回收重用）
            for row in t.rows:
                for c in row.cells:
                    if any(c._tc is x for x in seen): continue
                    seen.append(c._tc); paras += [p.text for p in c.paragraphs]
        lines = [p.strip() for p in paras if p.strip()]
    else:
        s = open(path, encoding='utf-8').read()
        s = re.sub(r'<(script|style)\b.*?</\1>', '', s, flags=re.S)
        s = re.sub(r'<(div|section|p)[^>]*class="[^"]*noprint[^"]*".*?</\1>', '', s, flags=re.S)
        s = re.sub(r'</(p|li|h\d|tr|td|th|div)>|<br\s*/?>', '\n', s)
        lines = [html.unescape(re.sub(r'<[^>]+>', '', x)).strip() for x in s.split('\n')]
        lines = [x for x in lines if x]
    known = {sq(r['text']) for r in REFS}
    ref_start = re.compile(r'^(?:[一-鿿]{2,12}（(?:\d{4}|無日期)[^）]*）。|[A-Z][A-Za-zä\-]+, [A-Z]\..*\(\d{4}\)\.)')
    refs = [x for x in lines if sq(x) in known or ref_start.match(x)]
    body = [x for x in lines if x not in refs]
    return '\n'.join(body), refs


def citations(body):
    """內文裡所有帶年份的括號 → [(作者, 年份, 原文)]"""
    out = []
    for m in re.finditer(r'[（(]([^（）()]*?(?:(?:19|20)\d{2}(?!\s*年)|無日期)[^（）()]*?)[）)]', body):
        inner = m.group(1)
        if re.match(r'^\s*(?:(?:19|20)\d{2}|無日期)', inner):          # 敘述式：教育部（2025a，頁 33）
            before = body[max(0, m.start() - 14):m.start()]
            au = next((a for a in AUTHORS if before.endswith(a)), None)
            if au: out.append((au, re.match(r'^\s*((?:19|20)\d{2}[a-z]?|無日期)', inner).group(1), before[-len(au):] + m.group(0)))
            continue
        for item in re.split(r'[；;]', inner):
            if '引自' in item: item = item.split('引自', 1)[1]   # 二手引用：文獻清單只列實際讀到的那一筆
            mm = re.match(r'^\s*(.+?)[，,]\s*((?:19|20)\d{2}[a-z]?|無日期)(?![\w])', item.strip())
            if mm: out.append((mm.group(1).strip(), mm.group(2), '（' + item.strip() + '）'))
    return out


def check_file(path):
    body, refs = load(path); bad = []
    nantou = 'nantou' in path
    want = [r for r in REFS if nantou or r.get('where') != 'nantou']
    have = {sq(x) for x in refs}
    for r in want:
        if sq(r['text']) not in have: bad.append('文獻清單少了或文字不同：' + r['text'][:46])
    for x in refs:
        if sq(x) not in {sq(r['text']) for r in REFS}: bad.append('清單裡有 REFS 沒有的文獻：' + x[:60])
    cites = citations(body); keys = {r['key'] for r in REFS}
    used = {}
    for au, yr, raw in cites:
        if (au, yr) in keys: used[(au, yr)] = used.get((au, yr), 0) + 1
        else: bad.append('內文的引用找不到文獻：' + raw[:50])
    for r in want:
        if r['key'] not in used: bad.append('列了文獻但內文沒有引用：%s（%s）' % r['key'])
    print('● %s\n   文獻 %d 筆；內文引用 %d 處：%s' % (path.split('/')[-1], len(refs), len(cites), '、'.join('%s %s×%d' % (k[0], k[1], n) for k, n in sorted(used.items()))))
    for b in bad: print('   ✗ ' + b)
    return not bad


def get(url, binary=False):
    req = urllib.request.Request(url, headers={'User-Agent': 'check_refs/1.0 (lesson-plan reference check)'})
    for wait in (0, 15, 30, 60):   # Crossref 連續查詢會回 429，等一下再試
        try:
            import time; time.sleep(wait)
            data = urllib.request.urlopen(req, timeout=90).read(); break
        except urllib.error.HTTPError as e:
            if e.code != 429 or wait == 60: raise
    return data if binary else data.decode('utf-8', 'ignore')


def fetch_checks():
    ok = True
    print('● Crossref（DOI 登記資料）')
    for r in REFS:
        if 'doi' not in r: continue
        m = json.loads(get('https://api.crossref.org/works/' + urllib.parse.quote(r['doi'], safe='/')))['message']
        fam = [a.get('family') for a in m.get('author', [])]
        yr = (m.get('published-print') or m.get('published') or m.get('issued'))['date-parts'][0][0]
        got = dict(family=fam, volume=m.get('volume'), issue=m.get('issue'), page=m.get('page'), year=yr)
        diff = [k for k, v in r['cr'].items() if got.get(k) != v]
        title = (m.get('title') or [''])[0]
        if sq(title).lower().replace('&amp;', '&').replace('\u2019', "'") not in sq(r['text']).lower(): diff.append('title')   # Crossref 用彎的撇號（’），文獻用直的
        print('   %s %s（%s）：%s' % ('✓' if not diff else '✗', r['key'][0], r['key'][1], '相符' if not diff else '不符 %s → %s' % (diff, got)))
        ok &= not diff
    print('● 教育部中小學數位教學指引 3.0 版（教育部網站）')
    page = get(GUIDE_PAGE)
    links = [html.unescape(x) for x in re.findall(r'href="(/download_file\.php\?file=[^"]+)"', page) if '3.0' in urllib.parse.unquote(x) and '.pdf' in x]
    if not links: print('   ✗ 公告頁找不到 3.0 版的 PDF'); return False
    with tempfile.NamedTemporaryFile(suffix='.pdf') as f:
        f.write(get('https://pads.moe.edu.tw' + links[-1], binary=True)); f.flush()
        n = int(re.search(r'Pages:\s+(\d+)', subprocess.run(['pdfinfo', f.name], capture_output=True, text=True).stdout).group(1))
        found = {}
        for p in range(1, n + 1):
            t = subprocess.run(['pdftotext', '-f', str(p), '-l', str(p), '-layout', f.name, '-'], capture_output=True, text=True).stdout
            nums = re.findall(r'^\s*(\d{1,3})\s*$', t, flags=re.M)
            if nums: found[int(nums[-1])] = sq(t)
    for pg, quotes in GUIDE_QUOTES.items():
        for q in quotes:
            hit = sq(q) in found.get(pg, '')
            print('   %s 頁 %d：%s' % ('✓' if hit else '✗', pg, q)); ok &= hit
    print('● 教育部社會情緒學習中長程計畫第一期五年計畫（114-118 年）（縣府轉發附件）')
    with tempfile.NamedTemporaryFile(suffix='.pdf') as f:
        f.write(get(SEL_PLAN_PDF, binary=True)); f.flush()
        n = int(re.search(r'Pages:\s+(\d+)', subprocess.run(['pdfinfo', f.name], capture_output=True, text=True).stdout).group(1))
        found = {}; cover = False
        for p in range(1, n + 1):
            t = subprocess.run(['pdftotext', '-f', str(p), '-l', str(p), '-layout', f.name, '-'], capture_output=True, text=True).stdout
            raw = subprocess.run(['pdftotext', '-f', str(p), '-l', str(p), '-raw', f.name, '-'], capture_output=True, text=True).stdout   # 頁 23 是表格：-layout 會把欄位交錯，內容用 -raw
            cover |= '社會情緒學習中長程計畫' in t and '中華民國 114 年 1 月' in t
            nums = re.findall(r'^\s*(\d{1,3})\s*$', t, flags=re.M)
            if nums and cover: found.setdefault(int(nums[-1]), sq(t) + sq(raw))
    print('   %s 封面：中華民國 114 年 1 月' % ('✓' if cover else '✗')); ok &= cover
    for pg, quotes in SEL_QUOTES.items():
        for q in quotes:
            hit = sq(q) in found.get(pg, '')
            print('   %s 頁 %d：%s' % ('✓' if hit else '✗', pg, q)); ok &= hit
    return ok


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    good = all([check_file(p) for p in args])
    if '--fetch' in sys.argv: good = fetch_checks() and good
    print('總結：', '全部相符' if good else '有不符，請看上面 ✗')
    sys.exit(0 if good else 1)
