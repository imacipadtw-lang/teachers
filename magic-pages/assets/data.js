/* Magic Pages @ Tucheng 土城魔法書城 — 課程資料（唯一正本）
   教案頁、每日簡報、遊戲都讀這一份。改課程只改這裡。
   公開倉庫：這裡不放老師與學生姓名，只寫角色。 */
(function () {
  var MP = (window.MP = window.MP || {});
  MP.ver = '2026.12.31c';

  MP.camp = {
    title: 'Magic Pages @ Tucheng',
    zh: '土城魔法書城',
    sub: '跨領域英語創作與數位出版課程',
    who: '國小一至六年級混齡一班（20 人、5 個編輯部，每部 4 人，都有低、中、高年級）',
    size: 20, classes: 1, perClass: 20, groups: 5, books: '每人一本（也可以兩人合寫一本），共 10–20 本',
    total: '15 天 × 每天 4 節 × 40 分鐘＝60 節（下午）；每節一位主教、兩位副教',
    times: ['13:10–13:50', '14:00–14:40', '15:00–15:40', '15:50–16:30'],
    product: '每位小作家出版一本自己的英語繪本（一、二年級也可以兩人合寫一本，最多兩人）：共同題目是「孤單的小水母把垃圾當成朋友」，每本的水母、垃圾、朋友和結尾都不一樣；一本 8 頁的準預測性繪本（QPP）：一個魔法句重複五次、第 7 頁意想不到、每一頁都藏著小祕密，還有一個讓讀者笑出來的地方。圖是孩子自己畫的、英文句子是自己寫的、聲音是自己錄的；每個人的書都是一本會說話、會動、會唱的電子書，書的後頁有孩子自己設計的 Scratch 英語小遊戲 QR Code；每個人也會拿到一冊印出來的、自己的英語繪本。'
  };

  /* 四位教師（公開頁面只寫角色；姓名可在首頁「老師設定」存在自己的裝置上） */
  MP.T = {
    EN: { role: '英語教師', short: '英語', icon: '🗣️', color: '#ff7f9c', soft: '#ffe3ea', job: '每節 20 分鐘 PPT（真實照片學單字、句型）＋20 分鐘遊戲；帶孩子把故事寫成英文、朗讀與錄音' },
    ART: { role: '美術教師', short: '美術', icon: '🎨', color: '#ffa63d', soft: '#fff0d9', job: '小水母的故事創作：角色設計、縮圖分鏡、小假書、原畫與封面；不想畫的孩子有海底任務單' },
    PUB: { role: '數位出版教師', short: '數位出版', icon: '📱', color: '#5b8cff', soft: '#e2ebff', job: '用 iPad 把畫、字、聲音做成電子書，加上小水母動畫與主題曲，校對與出版' },
    CODE: { role: '資訊教師', short: '程式', icon: '🧩', color: '#22b8a0', soft: '#d8f5ef', job: 'Scratch 小遊戲設計，產生 QR Code 放在書的後頁' }
  };

  /* 17 項永續發展目標（中文名稱採國內通用譯名；kid 是給孩子的說法） */
  MP.SDG = [
    [1, '終結貧窮', 'No Poverty', '#E5243B', '🤲', '每個人都有足夠的東西生活'],
    [2, '消除飢餓', 'Zero Hunger', '#DDA63A', '🍚', '每個人都吃得飽，不浪費食物'],
    [3, '健康與福祉', 'Good Health and Well-being', '#4C9F38', '💗', '大家都健康、快樂'],
    [4, '優質教育', 'Quality Education', '#C5192D', '📚', '每個孩子都能好好學習'],
    [5, '性別平權', 'Gender Equality', '#FF3A21', '⚖️', '男生女生一樣重要'],
    [6, '淨水及衛生', 'Clean Water and Sanitation', '#26BDE2', '💧', '大家都有乾淨的水'],
    [7, '可負擔的潔淨能源', 'Affordable and Clean Energy', '#FCC30B', '☀️', '用乾淨的能源，隨手省電'],
    [8, '合適的工作及經濟成長', 'Decent Work and Economic Growth', '#A21942', '💼', '大人都有好工作'],
    [9, '工業化、創新及基礎建設', 'Industry, Innovation and Infrastructure', '#FD6925', '💡', '用新點子把事情做得更好'],
    [10, '減少不平等', 'Reduced Inequalities', '#DD1367', '🤝', '公平對待每一個人'],
    [11, '永續城鄉', 'Sustainable Cities and Communities', '#FD9D24', '🏘️', '我們住的地方安全又舒服'],
    [12, '責任消費及生產', 'Responsible Consumption and Production', '#BF8B2E', '♻️', '東西重複用，不浪費'],
    [13, '氣候行動', 'Climate Action', '#3F7E44', '🌡️', '一起讓地球不要再變熱'],
    [14, '保育海洋生態', 'Life Below Water', '#0A97D9', '🐟', '保護大海和海裡的朋友'],
    [15, '保育陸域生態', 'Life on Land', '#56C02B', '🌳', '保護森林和陸地上的動植物'],
    [16, '和平、正義及健全制度', 'Peace, Justice and Strong Institutions', '#00689D', '🕊️', '和平相處，遵守約定'],
    [17, '多元夥伴關係', 'Partnerships for the Goals', '#19486A', '🌐', '大家一起合作完成目標']
  ].map(function (a) { return { n: a[0], zh: a[1], en: a[2], color: a[3], e: a[4], kid: a[5] }; });

  /* 六組單字（多數選自本校英語護照 700 字，播放核對過的真人發音；jellyfish crab shark whale octopus dolphin lonely net 8 個字沒有真人錄音，用合成語音） */
  function ws(list) { return list.map(function (a) { return { w: a[0], zh: a[1], e: a[2] }; }); }
  MP.SETS = {
    s1: { name: 'Sea Animals', zh: '海洋動物', pat: 'I am a ___.', words: ws([['jellyfish', '水母', '🪼'], ['fish', '魚', '🐟'], ['turtle', '海龜', '🐢'], ['crab', '螃蟹', '🦀'], ['shark', '鯊魚', '🦈'], ['whale', '鯨魚', '🐋'], ['octopus', '章魚', '🐙'], ['dolphin', '海豚', '🐬']]) },
    s2: { name: 'By the Sea', zh: '大海與天氣', pat: 'I see a ___.', words: ws([['sea', '海', '🌊'], ['beach', '海灘', '🏖️'], ['boat', '船', '⛵'], ['sun', '太陽', '☀️'], ['moon', '月亮', '🌙'], ['cloud', '雲', '☁️'], ['rain', '雨', '🌧️'], ['water', '水', '💧']]) },
    s3: { name: 'Feelings', zh: '心情', pat: 'I feel ___.', words: ws([['happy', '開心的', '😄'], ['sad', '難過的', '😢'], ['angry', '生氣的', '😠'], ['scared', '害怕的', '😨'], ['tired', '累的', '😴'], ['excited', '興奮的', '🤩'], ['hungry', '餓的', '😋'], ['lonely', '孤單的', '🥺']]) },
    s4: { name: 'Trash in the Sea', zh: '海裡的垃圾', pat: 'Hello, ___! Are you my friend?', words: ws([['trash', '垃圾', '🗑️'], ['bag', '袋子', '🛍️'], ['bottle', '瓶子', '🧴'], ['can', '罐子', '🥫'], ['cup', '杯子', '🥤'], ['box', '箱子', '📦'], ['paper', '紙', '📄'], ['net', '網子', '🥅']]) },
    s5: { name: 'Actions', zh: '行動', pat: 'I can ___.', words: ws([['help', '幫忙', '🤝'], ['clean', '清理', '🧹'], ['pick', '撿', '🤏'], ['swim', '游泳', '🏊'], ['play', '玩', '⚽'], ['eat', '吃', '🍽️'], ['find', '找到', '🔎'], ['reuse', '重複使用', '♻️']]) },
    s6: { name: 'Book Makers', zh: '做一本書', pat: 'This is my book.', words: ws([['book', '書', '📕'], ['picture', '圖畫', '🖼️'], ['word', '字', '🔤'], ['name', '名字', '🏷️'], ['color', '上色', '🎨'], ['draw', '畫', '✏️'], ['read', '讀', '📖'], ['write', '寫', '✍️']]) }
  };
  /* 句型按鈕唸的例句（都有錄音） */
  MP.PATEX = { 'I am a ___.': 'I am a fish.', 'Are you a ___?': 'Are you a crab?', 'Is it a ___?': 'Is it a turtle?', 'I see a ___.': 'I see a boat.', 'This is ___.': 'This is Jelly!', 'I feel ___.': 'I feel happy.', 'Jelly is ___.': 'Jelly is happy.', 'Hello, ___! Are you my friend?': 'Hello, bag!|Are you my friend?', 'A ___ is not a friend.': 'A bag is not a friend.', 'I can ___.': 'I can help.', 'I can help! I am a ___.': 'I can help!|I am a fish.', 'Help! I can help!': 'Help!|I can help!', 'This is my ___.': 'This is my book.', 'This is my book. I am ___.': 'This is my book.', 'My magic sentence is ___.': 'Are you my friend?', 'It can ___!': 'It can swim!', 'I like your ___.': 'I like your book!', 'I am a crab. The sea!': 'I am a crab.|The sea!' };
  /* 每日 PPT 的句型代換：[單字（取真實照片）, 整句, 第二句（可省略）]；每一句都有錄音 */
  MP.DRILL = {
    am: [['jellyfish', 'I am a jellyfish.'], ['fish', 'I am a fish.'], ['turtle', 'I am a turtle.'], ['crab', 'I am a crab.'], ['shark', 'I am a shark.'], ['whale', 'I am a whale.'], ['octopus', 'I am an octopus.'], ['dolphin', 'I am a dolphin.']],
    isit: [['turtle', 'Is it a turtle?', 'Yes, it is.'], ['shark', 'Is it a whale?', "No, it isn't."], ['octopus', 'Is it an octopus?', 'Yes, it is.'], ['jellyfish', 'Is it a fish?', "No, it isn't."], ['dolphin', 'Is it a shark?', "No, it isn't."], ['crab', 'Is it a crab?', 'Yes, it is.'], ['bag', 'Is it a jellyfish?', "No, it isn't."], ['whale', 'Is it a dolphin?', "No, it isn't."]],
    see: [['sea', 'I see the sea.'], ['beach', 'I see a beach.'], ['boat', 'I see a boat.'], ['sun', 'I see the sun.'], ['moon', 'I see the moon.'], ['cloud', 'I see a cloud.'], ['rain', 'I see rain.'], ['water', 'I see water.']],
    feel: [['happy', 'I feel happy.'], ['sad', 'I feel sad.'], ['angry', 'I feel angry.'], ['scared', 'I feel scared.'], ['tired', 'I feel tired.'], ['excited', 'I feel excited.'], ['hungry', 'I feel hungry.'], ['lonely', 'I feel lonely.']],
    hello: [['bag', 'Hello, bag!', 'Are you my friend?'], ['bottle', 'Hello, bottle!', 'Are you my friend?'], ['cup', 'Hello, cup!', 'Are you my friend?'], ['can', 'Hello, can!', 'Are you my friend?'], ['net', 'Hello, net!', 'Are you my friend?'], ['box', 'Hello, box!', 'Are you my friend?'], ['paper', 'Hello, paper!', 'Are you my friend?'], ['trash', 'Hello, trash!', 'Are you my friend?']],
    notf: [['bag', 'A bag is not a friend.', 'It is trash.'], ['bottle', 'A bottle is not a friend.', 'It is trash.'], ['cup', 'A cup is not a friend.', 'It is trash.'], ['can', 'A can is not a friend.', 'It is trash.'], ['net', 'A net is not a friend.', 'It is trash.'], ['box', 'A box is not a friend.', 'It is trash.'], ['paper', 'Paper is not a friend.', 'It is trash.'], ['trash', 'Trash is not a friend.']],
    can: [['help', 'I can help.'], ['clean', 'I can clean the beach.'], ['trash', 'I can pick up trash.'], ['swim', 'I can swim.'], ['play', 'I can play.'], ['eat', 'I can eat.'], ['find', 'I can find a friend.'], ['reuse', 'I can reuse a bag.']],
    book: [['book', 'This is my book.'], ['picture', 'This is my picture.'], ['name', 'This is my name.'], ['draw', 'I can draw.'], ['color', 'I can color.'], ['read', 'I can read.'], ['write', 'I can write.']],
    twist: [['net', 'Help!'], ['fish', 'I can help! Are you my friend?'], ['jellyfish', 'Yes, I am!'], ['fish', 'Are you my friend, too?']]
  };
  MP.PHRASES = [
    { en: 'pick up trash', zh: '撿垃圾', e: '🗑️' }, { en: 'reuse bags', zh: '重複用袋子', e: '🛍️' },
    { en: 'save water', zh: '節約用水', e: '🚰' }, { en: 'turn off the light', zh: '隨手關燈', e: '💡' },
    { en: 'ride a bike', zh: '騎腳踏車', e: '🚲' }, { en: 'plant a tree', zh: '種一棵樹', e: '🌱' }
  ];

  /* ───────────── 準預測性繪本（QPP） ─────────────
     依據：黃惠玲副教授「準預測性繪本（QPP）閱讀藍圖」工作坊簡報與學員手冊（2026.12.16）。
     每位小作家寫一本 8 頁 QPP 小書：一個魔法句重複五次、第 7 頁轉折、第 8 頁留問題給讀者。 */
  MP.QPP = {
    /* 四大指標（給孩子的說法＋給老師的說法）；評析、互評、自評都用這四項 */
    stars: [
      { k: 'fs', e: '🔁', zh: '一個魔法句', en: 'One Magic Sentence', kid: '全書只用一個魔法句，重複五次；聽兩三頁就能跟著說。', t: '程式化語塊與重複（FS & Repetition）', q: '全書是不是只有一個主要句型？第 3 頁左右，聽的人能跟著說嗎？' },
      { k: 'kw', e: '👫', zh: '老朋友單字', en: 'Old Friend Words', kid: '多用學過的字，每頁換一個；新字最多 5 個。', t: '分級關鍵字與循環（Keywords & Recycling）', q: '學過的字有沒有一直出現？新字有沒有超過 5 個？' },
      { k: 'ex', e: '🔍', zh: '藏起來的小祕密', en: 'Hidden Secrets', kid: '每一頁的圖都藏一個小祕密，讓讀者找一找、說一說。', t: '可擴展元素（Expandable Elements）', q: '每一頁的圖都有可以多看、多說的細節，並配好三層提問嗎？' },
      { k: 'st', e: '😮', zh: '哇！意想不到', en: 'Wow! A Surprise', kid: '第 7 頁打破預期，讓讀者忍不住開口。', t: '故事元素：驚奇、懸疑、好奇（Story Elements）', q: '轉折頁會讓人想開口嗎？不用新句型也成立嗎？' }
    ],
    /* 互評時另外檢查的兩題 */
    extra: ['最後一頁的字會不會太多，中年級讀得完？', '魔法句是不是來自我們學過的句型？'],
    /* 8 頁結構 */
    pages: [
      { p: 1, e: '📕', zh: '封面', kid: '書名＋小水母' },
      { p: 2, e: '1️⃣', zh: '魔法句第 1 次', kid: '讀者第一次聽到' },
      { p: 3, e: '2️⃣', zh: '魔法句第 2 次', kid: '換一個老朋友單字' },
      { p: 4, e: '3️⃣', zh: '魔法句第 3 次', kid: '讀者開始跟著說' },
      { p: 5, e: '4️⃣', zh: '魔法句第 4 次', kid: '再換一個字' },
      { p: 6, e: '5️⃣', zh: '魔法句第 5 次', kid: '為轉折鋪路' },
      { p: 7, e: '😮', zh: '轉折頁', kid: '哇！意想不到' },
      { p: 8, e: '❓', zh: '結尾頁', kid: '留一個問題給讀者' }
    ],
    /* 轉折的三種來源 */
    twists: [
      { k: 'pic', e: '🖼️', zh: '圖文落差', kid: '字照常，圖卻出人意料', ex: '小水母說 I am happy!，圖裡的光卻快熄了' },
      { k: 'feel', e: '💗', zh: '情感轉折', kid: '心情突然變了，讓人想問「為什麼？」', ex: '小水母從開心變成 Help!' },
      { k: 'flip', e: '🔄', zh: '角色反轉', kid: '問的人和被問的人換過來', ex: '第一次有人回答，還反過來問：Are you my friend?（示範書用的就是這一種）' }
    ],
    /* 三層提問：同一頁，不同程度的孩子都有事做 */
    q3: [
      { k: 'point', e: '👉', zh: '指認層', kid: '用手指回答', ex: 'Where is the fish?' },
      { k: 'word', e: '🔤', zh: '單字層', kid: '用一個字回答', ex: 'What is it? — A bag.' },
      { k: 'sent', e: '💬', zh: '句子層', kid: '用整句魔法句回答', ex: 'What does Jelly say? — Are you my friend?' }
    ],
    /* 學習三階段：整體記憶 → 拆解分析 → 創意重組 */
    stages: [
      { k: 'whole', e: '🎵', zh: '整體記憶', en: 'Holistic Memorization', days: 'Day 1–8（英語課 PPT）', how: '全英語朗讀示範書，配上動作與錄音，全班反覆跟讀；從第 3 頁起就能接著說 Are you my friend?。' },
      { k: 'part', e: '🧩', zh: '拆解分析', en: 'Analytical Learning', days: 'Day 3–6', how: '排出故事圖卡的順序、把句子和圖配對、用三層提問討論藏起來的小祕密，再從整句裡拆出單字。' },
      { k: 'new', e: '✨', zh: '創意重組', en: 'Creative Manipulation', days: 'Day 3–15', how: '換一個字造新句，寫成自己的 8 頁 QPP 小書，再讀給別組聽、錄成電子書。' }
    ]
  };

  /* 魔法句選單：每人選一個，當全書唯一的主要句型（都來自營隊六組單字的句型） */
  MP.QPAT = [
    { k: 'hi', e: '👋', zh: '你好！', q: 'Hello, ___!', a: 'Are you my friend?', yes: '', set: 's4', ex: ['Hello, bag!', 'Are you my friend?'], tip: '示範書用的就是這一句，最好上口。' },
    { k: 'see', e: '👀', zh: '我看到…！', q: 'I see a ___!', a: 'Are you my friend?', yes: '', set: 's4', ex: ['I see a bottle!', 'Are you my friend?'], tip: '小水母先發現、再游過去，適合遠近變化大的畫面。' },
    { k: 'oh', e: '😮', zh: '哇，是…！', q: 'Oh! A ___!', a: 'Are you my friend?', yes: '', set: 's4', ex: ['Oh! A cup!', 'Are you my friend?'], tip: '適合每一頁都突然冒出一樣大東西。' },
    { k: 'come', e: '🫶', zh: '過來這裡，…！', q: 'Come here, ___!', a: 'Are you my friend?', yes: '', set: 's4', ex: ['Come here, can!', 'Are you my friend?'], tip: '小水母越來越急，讀者會越來越擔心。' },
    { k: 'like', e: '💗', zh: '我喜歡你，…！', q: 'I like you, ___!', a: 'Are you my friend?', yes: '', set: 's4', ex: ['I like you, box!', 'Are you my friend?'], tip: '說得越真心，讀者越捨不得。' }
  ];

  /* 營隊自編示範書：小水母很孤單，把垃圾當朋友（共同題目由美術教師提出）
     張力的做法：① 垃圾從不回答 ② 每交一個「朋友」，小水母的光就暗一點、海也暗一點，只有讀者發現
     ③ 垃圾一個比一個危險，最後是漁網 ④ 真正的朋友從封面就躲在每一頁 ⑤ 第 7 頁第一次有人回答
     items：[圖, 左%, 上%, 大小（畫面寬的%）, { hid 躲起來的小魚, fl 漂浮, flip 翻面, rot 角度, z 圖層 }]；'@' 開頭是 assets/jelly.js 畫的圖
     q3：[指認層, 單字層, 句子層]，「—」後面是參考答案 */
  MP.BOOK = {
    title: "Jelly's New Friends", zh: '小水母的新朋友', sdg: [14, 12],
    note: '小水母 Jelly 很孤單，在大海裡找朋友。牠遇到袋子、瓶子、杯子、罐子和漁網，每一次都開心地問 Are you my friend?，可是從來沒有人回答。每交一個「新朋友」，牠身上的光就暗一點，海也暗一點，只有讀者發現。第 6 頁漁網把牠纏住；第 7 頁，從封面就一直跟著牠的那條小魚，第一次回答了牠。',
    words: ['jellyfish', 'fish', 'bag', 'bottle', 'cup', 'can', 'net', 'sea', 'help'],
    pages: [
      { p: 1, kind: 'cover', bg: 'sea', lines: [], zh: '封面：小水母在大海裡找朋友。', light: 1,
        items: [['@jelly:1:lonely', 48, 57, 36, { fl: 1 }], ['@coral', 86, 80, 20], ['@fish', 87, 66, 8, { hid: 1 }], ['@weed', 11, 78, 18], ['@bub', 24, 44, 4, { fl2: 1 }], ['@bub', 76, 40, 3, { fl: 1 }]],
        hide: '封面的珊瑚後面，就有一條小魚在看牠。', q3: ['Where is the little fish?', 'What is it? — A jellyfish.', 'How does Jelly feel? — Jelly is lonely.'] },
      { p: 2, kind: 'rep', bg: 'sea', lines: [['@jelly:0.9:hope', 'Hello, bag!'], ['@jelly:0.9:hope', 'Are you my friend?']], zh: '「你好，袋子！你是我的朋友嗎？」（袋子沒有回答）', light: .9,
        items: [['@jelly:0.9:hope', 28, 46, 27, { fl: 1 }], ['@bag', 70, 42, 27, { fl2: 1, rot: 8 }], ['@rock', 88, 84, 18], ['@fish', 92, 74, 7.5, { hid: 1 }], ['@bub', 50, 20, 4, { fl2: 1 }]],
        hide: '袋子在水裡飄，看起來跟水母好像；小魚躲在石頭後面。', q3: ['Where is the bag?', 'What is it? — A bag.', 'What does Jelly say? — Hello, bag! Are you my friend?'] },
      { p: 3, kind: 'rep', bg: 'd1', lines: [['@jelly:0.72:happy', 'Hello, bottle!'], ['@jelly:0.72:happy', 'Are you my friend?']], zh: '「你好，瓶子！你是我的朋友嗎？」（瓶子沒有回答）', light: .72,
        items: [['@jelly:0.72:happy', 30, 42, 26, { fl: 1 }], ['@bag', 12, 60, 15, { rot: -14 }], ['@bottle', 70, 46, 28, { fl2: 1, rot: 22 }], ['@weed', 90, 78, 18], ['@fish', 88, 58, 7.5, { hid: 1, z: 2 }]],
        hide: '小水母帶著袋子一起游。小魚躲在水草裡，想說話又不敢。', q3: ['Where is the bottle?', 'What is it? — A bottle.', 'What does Jelly say? — Hello, bottle! Are you my friend?'] },
      { p: 4, kind: 'rep', bg: 'd2', lines: [['@jelly:0.52:happy', 'Hello, cup!'], ['@jelly:0.52:happy', 'Are you my friend?']], zh: '「你好，杯子！你是我的朋友嗎？」（杯子沒有回答）', light: .52,
        items: [['@jelly:0.52:happy', 34, 40, 25, { fl: 1 }], ['@bag', 13, 58, 15, { rot: -14 }], ['@bottle', 30, 72, 15, { rot: 60 }], ['@cup', 73, 44, 28, { fl2: 1, rot: -10 }], ['@fish', 90, 24, 7.5, { hid: 1 }]],
        hide: '小水母的光變暗了！小魚游得更近一點，牠發現了。', q3: ['Where is the cup?', 'Is it happy or sad? — Happy.', 'What does Jelly say? — Hello, cup! Are you my friend?'] },
      { p: 5, kind: 'rep', bg: 'd3', lines: [['@jelly:0.32:sleepy', 'Hello, can!'], ['@jelly:0.32:sleepy', 'Are you my friend?']], zh: '「你好，罐子！你是我的朋友嗎？」（罐子沒有回答）', light: .32,
        items: [['@jelly:0.32:sleepy', 38, 42, 24], ['@bag', 15, 50, 15, { rot: -14 }], ['@bottle', 20, 74, 15, { rot: 60 }], ['@cup', 42, 76, 14, { rot: 24 }], ['@can', 74, 48, 27, { fl2: 1, rot: 14 }], ['@fish', 60, 18, 7.5, { hid: 1, flip: 1 }]],
        hide: '東西越帶越重，小水母好累。小魚在牠頭上揮手，牠沒有看到。', q3: ['Where is the can?', 'How many? One, two, three, four — Four.', 'How does Jelly feel? — Jelly is tired.'] },
      { p: 6, kind: 'rep', bg: 'd4', lines: [['@jelly:0.14:scared', 'Hello, net!'], ['@jelly:0.14:scared', 'Are you my friend?']], zh: '「你好，網子……你是我的朋友嗎？」（網子好大，沒有回答）', light: .14,
        items: [['@jelly:0.14:scared', 30, 48, 22], ['@bag', 12, 62, 14, { rot: -14 }], ['@bottle', 24, 78, 14, { rot: 60 }], ['@cup', 40, 76, 13, { rot: 24 }], ['@net', 74, 44, 58, { z: 4 }], ['@fish', 9, 24, 7.5, { hid: 1, flip: 1 }]],
        hide: '網子大到超出頁面。小魚急著想把小水母拉走。', q3: ['Where is the net?', 'Is it big or small? — Big!', 'What does Jelly say? — Hello, net! Are you my friend?'] },
      { p: 7, kind: 'twist', bg: 'd5', lines: [['@jelly:0.06:scared', 'Help!'], ['@fish', 'I can help! Are you my friend?']], zh: '「救命！」「我可以幫你！你是我的朋友嗎？」第一次，有人說話了。', light: .06,
        items: [['@jelly:0.06:scared', 40, 50, 28], ['@net', 40, 48, 62, { z: 4 }], ['@fish', 80, 46, 21, { hid: 1, z: 6 }], ['@bub', 70, 26, 4, { fl2: 1 }]],
        hide: '從封面就跟著牠的小魚，終於游出來了！這次換小魚問：你是我的朋友嗎？', q3: ['Who can help?', 'What is Jelly in? — A net.', 'What does the fish say? — I can help! Are you my friend?'] },
      { p: 8, kind: 'end', bg: 'sun', lines: [['@jelly:1:happy', 'Yes, I am!'], ['@fish', 'Are you my friend, too?']], zh: '「是，我是！」小魚轉過來問讀者：「你也是我的朋友嗎？」', light: 1,
        items: [['@jelly:1:happy', 34, 44, 34, { fl: 1 }], ['@fish', 66, 46, 20, { fl2: 1, flip: 1, hid: 1, z: 5 }], ['@turtle', 87, 32, 13, { fl: 1 }], ['@crab', 84, 82, 12], ['@bag', 12, 84, 12, { rot: 80 }], ['🙌', 50, 90, 17, { z: 6 }]],
        hide: '小水母又發光了，比第一頁還亮。最下面那雙手，就是讀者你。', q3: ['Where are your hands?', 'How does Jelly feel? — Happy!', 'Are you my friend, too? — Yes, I am!'] }
    ]
  };
  /* 小水母的光：張力的主線（每一頁一格；給美術課的色彩計畫、任務單共用） */
  MP.LIGHTS = [[2, .9, 'hope', '好亮'], [3, .72, 'happy', '亮'], [4, .52, 'happy', '有點暗'], [5, .32, 'sleepy', '好累'], [6, .14, 'scared', '快熄了'], [7, .06, 'scared', '只剩一點點'], [8, 1, 'happy', '最亮']];
  /* 海底任務單（jelly-sheets.html）：美術課今天不想畫的孩子，在旁邊做同一主題的任務；15 節各一張 */
  MP.WS = ['心情線：替小水母量心情', '水母身分證', '找不同：假水母在哪裡', '海底密碼', '海底紋理賓果', '照片填字', '故事骰子', '排排看：八格故事', '避開垃圾迷宮', '對話泡泡', '單字搜尋', '海灘淨灘統計', '點點連連看', '真朋友，假朋友', '寫信給小水母'];

  /* 共同題目、每個人不一樣的書：孩子自己做的六個決定 */
  MP.THEMES = [
    { en: 'My Jelly', zh: '我的小水母長什麼樣子？', tag: '傘的形狀、花紋、觸手，還有牠的光是什麼顏色' },
    { en: 'Five "Friends"', zh: '牠把哪五樣垃圾當成朋友？', tag: '從小到大、從可愛到危險，最後一樣最可怕' },
    { en: 'Why?', zh: '牠為什麼會認錯？', tag: '長得像、會跟牠一起搖、裡面有牠的倒影……讀者看了會笑，也會擔心' },
    { en: 'The Real Friend', zh: '真正的朋友是誰？躲在哪裡？', tag: '從封面就藏在每一頁，越來越靠近' },
    { en: 'The Twist', zh: '第 7 頁發生什麼事？', tag: '誰第一次回答？怎麼救牠？' },
    { en: 'The Last Question', zh: '最後要問讀者什麼？', tag: '看著讀者，留一個讓人想回答的問題' }
  ];

  /* 句子積木用的句子（每一句都有錄音） */
  MP.SENT = [
    { en: 'Are you my friend?', zh: '你是我的朋友嗎？', e: '@jelly:0.9:hope' },
    { en: 'I feel lonely.', zh: '我覺得孤單。', e: '@jelly:0.6:lonely' },
    { en: 'I see a boat.', zh: '我看到一艘船。', w: 'boat' },
    { en: 'A bag is not a friend.', zh: '袋子不是朋友。', w: 'bag' },
    { en: 'I can pick up trash.', zh: '我可以撿垃圾。', w: 'trash' },
    { en: 'I can find a friend.', zh: '我可以找到朋友。', e: '@fish' },
    { en: 'I can clean the beach.', zh: '我可以清理海灘。', w: 'beach' },
    { en: 'Are you my friend, too?', zh: '你也是我的朋友嗎？', e: '@fish' },
    { en: 'This is my book.', zh: '這是我的書。', w: 'book' },
    { en: 'I can reuse a bag.', zh: '我可以重複使用袋子。', w: 'reuse' }
  ];

  MP.SDGQ = [
    { en: 'Pick up trash on the beach.', zh: '在海邊撿垃圾', e: '🏖️', ok: 14, no: [4, 7], why: '垃圾不流進海裡，海洋朋友才安全。' },
    { en: 'Plant a tree.', zh: '種一棵樹', e: '🌱', ok: 15, no: [6, 5], why: '樹是很多動物的家。' },
    { en: 'Save water.', zh: '節約用水', e: '🚰', ok: 6, no: [15, 8], why: '乾淨的水很珍貴，大家都需要。' },
    { en: 'Turn off the light.', zh: '隨手關燈', e: '💡', ok: 7, no: [14, 2], why: '省下的電，就是省下的能源。' },
    { en: 'Reuse bags and bottles.', zh: '重複使用袋子和瓶子', e: '🛍️', ok: 12, no: [3, 16], why: '東西重複用，垃圾就變少。' },
    { en: 'Ride a bike. Walk to school.', zh: '騎腳踏車、走路上學', e: '🚲', ok: 13, no: [2, 5], why: '少排一點廢氣，地球不會越來越熱。' },
    { en: 'Share food. Do not waste food.', zh: '分享食物、不浪費', e: '🍱', ok: 2, no: [14, 9], why: '食物不浪費，更多人吃得飽。' },
    { en: 'Read books. Go to school.', zh: '讀書、上學', e: '📚', ok: 4, no: [6, 13], why: '每個孩子都應該有機會學習。' },
    { en: 'Wash your hands.', zh: '洗手', e: '🧼', ok: 3, no: [15, 7], why: '洗手可以讓自己和別人不生病。' },
    { en: 'Work together with friends.', zh: '和朋友一起合作', e: '🤝', ok: 17, no: [12, 14], why: '大家合作，目標才做得到。' },
    { en: 'Boys and girls play together.', zh: '男生女生一起玩、一樣公平', e: '⚽', ok: 5, no: [7, 15], why: '每個人都一樣重要。' },
    { en: 'Keep our town clean and safe.', zh: '讓我們住的地方乾淨又安全', e: '🏘️', ok: 11, no: [14, 4], why: '舒服安全的家園，要大家一起維護。' }
  ];

  /* 社會情緒學習（SEL）五大能力：名稱和 12/28 公開授課一致（CASEL, 2020；教育部譯名見教育部，2025b，頁 5）。
     kid＝給孩子的說法；where＝營隊裡在哪裡練；look＝看得到的行為（觀察記錄，不列入成績）；
     std＝對應的核心素養（依教育部，2025b，頁 3 的對應，是教學者的對照）。 */
  MP.SEL = [
    { k: 'aw', zh: '自我覺察', en: 'Self-awareness', e: '🪞', color: '#ff7f9c', kid: '我知道自己的心情，也知道自己會了什麼',
      where: ['每天最後一節：大拇指回顧', 'Day 2 設定表：畫出四種心情的光', 'Day 3 用 I feel ___. 說出自己的心情', 'Day 7–8 聽自己的錄音，決定哪一句再錄一次', 'Day 15 營隊自評'],
      look: '能說出自己此刻的心情；能如實比出「會了／有點熟／還不熟」，知道自己下一步要練什麼。', std: ['E-A1', '英-E-A1'] },
    { k: 'mg', zh: '自我管理', en: 'Self-management', e: '🧭', color: '#ffa63d', kid: '錄錯了、畫壞了，我願意再試一次',
      where: ['Day 6–7 照順序完成 8 頁：打稿、描邊、上色', 'Day 7–8 錄音闖關：沒過關再錄一次', 'Day 13 除錯：一次只改一個地方', 'Day 3 戶外約定：跟著隊伍、不摘花草'],
      look: '能照順序完成自己的 8 頁；錄錯、畫錯願意重來；能遵守戶外與數位約定。', std: ['E-A1', '6-Ⅱ-2', '6-Ⅲ-2'] },
    { k: 'so', zh: '社會覺察', en: 'Social awareness', e: '🌏', color: '#22b8a0', kid: '我看得見別人的心情，也看得見大海需要幫忙的地方',
      where: ['Day 1 看圖說出小水母為什麼孤單', 'Day 3 How does Jelly feel? 讀出角色的心情', 'Day 4 真朋友，假朋友：說出垃圾對海洋動物的影響', 'Day 5 翻頁測試：看讀者哪裡擔心、哪裡看不懂', 'Day 14 故事散步：讀給別人聽，看讀者哪裡卡住'],
      look: '能說出故事角色的心情與原因；能說出一件大海或身邊需要幫忙的事；朗讀時會想到聽的人聽不聽得懂。', std: ['E-C1', 'E-C2', '國E12'] },
    { k: 'rel', zh: '人際技巧', en: 'Relationship skills', e: '🤝', color: '#5b8cff', kid: '我會主動問候、會傾聽，先說優點再給建議',
      where: ['Day 1 朋友握手：走過去問 Are you my friend?', 'Day 5 救援接力：Help! — I can help!', 'Day 5、Day 11 互評：先送一顆星，再給一個願望', 'Day 13 交換試玩、填試玩回饋單', 'Day 15 交換水母卡'],
      look: '能主動開口、也能請夥伴幫忙；回饋時先說一個優點，再給一個具體的建議；聽完別人的意見再決定怎麼改。', std: ['E-C2', '英-E-C2', '藝-E-C2'] },
    { k: 'dec', zh: '承擔決定', en: 'Responsible decision-making', e: '🌱', color: '#9b6cff', kid: '我自己做決定，也把它完成',
      where: ['Day 4 為自己的書做六個決定', 'Day 5 承諾卡：寫下一件自己做得到的事', 'Day 6 書名大賽：聽完大家的意見，自己決定', 'Day 10 動畫導演：決定水母怎麼動、滿不滿意', 'Day 11 編輯部決定主題曲的感覺', 'Day 15 說出自己做了哪些決定'],
      look: '能說出「為什麼選這個」；決定之後自己完成；寫下的承諾是自己做得到的行動。', std: ['E-A3', 'E-C1'] }
  ];
  MP.SELHABIT = [
    { e: '👍', zh: '大拇指回顧', how: '每天最後一節收尾，對照當天的任務比大拇指：朝上＝會了、朝旁邊＝有點熟、朝下＝還不熟。教師依多數孩子的手勢決定隔天要多練哪裡。', sel: 'aw' },
    { e: '⭐', zh: '先送一顆星，再給一個願望', how: '所有互評（草稿、版面、試玩）都先說一個優點，再給一個具體的建議；被評的人讀完回饋，自己決定採用哪一項。', sel: 'rel' },
    { e: '🎬', zh: '說理由再決定', how: '選魔法句、選轉折、選小水母的動作時，先和夥伴說說理由，再自己決定；兩人合寫的書兩人表決；決定了就完成，不滿意就說出原因再改一次。', sel: 'dec' }
  ];

  /* 帶孩子寫出故事的五步（英語教師帶領；美術教師同步帶角色與分鏡）。q＝教師怎麼問；low／mid／high＝一、二年級／三、四年級／五、六年級做什麼 */
  MP.WRITE = [
    { n: 1, e: '🌱', zh: '故事種子', days: 'Day 1–2', q: 'How does Jelly feel? Why?', how: '讀示範書、看真的水母照片，說出「孤單的時候會做什麼」，把自己的想法變成小水母的想法。',
      low: '用畫的、用動作說出心情', mid: '說出一個小水母孤單的原因', high: '說出讀者看得到、小水母卻不知道的事', out: '心情小圖、我的水母設定表' },
    { n: 2, e: '🖐️', zh: '六個決定', days: 'Day 3–4', q: 'What trash? Why is it a "friend"? Who is the real friend?', how: '題目一樣，每本書都不一樣：自己決定水母、五樣垃圾、認錯的理由、真正的朋友、轉折和最後的問題。先和同學討論，再自己選。',
      low: '用圖卡排出五樣垃圾（可以和一位夥伴合寫）', mid: '寫下五個英文單字與一個理由', high: '排出「越來越危險」的順序', out: '六個決定單' },
    { n: 3, e: '🔁', zh: '魔法句與小假書', days: 'Day 4–5', q: 'What does your Jelly say again and again?', how: '全書只用一個魔法句 Are you my friend?，每頁換一樣垃圾；開場白從五種裡選一種。摺 8 頁小假書看翻頁效果。',
      low: '跟讀魔法句，在小假書畫上垃圾', mid: '把字填進句型條', high: '檢查每一頁只換一個字', out: '8 頁小假書' },
    { n: 4, e: '❗', zh: '轉折與最後的問題', days: 'Day 5–6', q: 'Who answers first? What do you ask the reader?', how: '第 7 頁第一次有人回答；第 8 頁看著讀者問一個問題。給夥伴只看圖、不看字測試一次。',
      low: '用動作演出轉折', mid: '說出轉折頁哪裡不一樣', high: '寫出第 7、8 頁的句子', out: '小假書第 7、8 頁' },
    { n: 5, e: '✍️', zh: '寫成英文、修改、定稿', days: 'Day 6–7', q: 'Can a first grader read it with you?', how: '孩子直接用英文寫：先找單字卡與句型條；單字卡上沒有的字才用翻譯軟體查，查到的新字請教師確認（全書最多 5 個）。讀給夥伴聽，改一次再定稿。',
      low: '在句型條上貼圖卡、跟著讀', mid: '抄寫句子、檢查大寫與標點', high: '查新字、幫夥伴檢查', out: '定稿單' }
  ];

  MP.LEVELS = [
    { k: 'low', zh: '一、二年級', e: '🐣', eng: '聽、指、說、跟讀', story: '說出、畫出想法，跟讀魔法句；可以兩人合寫一本（最多兩人）', art: '畫自己的頁、撕貼紋理背景；不想畫時做海底任務單', voice: '錄魔法句（副教陪著錄）', code: '畫造型、錄音、試玩', pub: '拍自己的畫，請夥伴或副教陪著打字' },
    { k: 'mid', zh: '三、四年級', e: '🐥', eng: '換字造句、抄寫句子', story: '從單字卡挑字，填進句型條，自己寫一本', art: '畫 8 頁、藏好真正的朋友；或寫任務單當文字作者', voice: '錄全書 8 頁', code: '拼積木、測試', pub: '打自己的句子、放錄音' },
    { k: 'high', zh: '五、六年級', e: '🦅', eng: '寫完整句子、查新字、檢查拼字', story: '自己寫一本，可以多寫一句回應句，幫學弟妹想點子', art: '畫 8 頁，轉折頁做出強烈對比', voice: '錄全書，轉折頁換一種聲音', code: '寫程式、除錯，幫夥伴除錯', pub: '排版、校對，帶學弟妹操作' }
  ];
  /* 學生用的工具：每人一台 iPad。學生使用的 AI 只有因材網 e度；AI 動畫與主題曲由教師操作 */
  MP.TOOLS = [
    { e: '📱', zh: '每人一台 iPad', who: '學生', how: '拍自己的畫、錄自己的聲音、做自己的電子書與小遊戲、讀別人的書；兩人合寫的書共用一台。教師準備好 12 頁的電子書範本，每個人只要把畫、字、聲音放進去。' },
    { e: '🤖', zh: '因材網 AI 學習夥伴 e度', who: '學生（唯一使用的 AI）', how: '以教育雲端帳號登入。想故事、卡住時問 e度，它用提問引導，不直接給答案；教師可在因材網看到使用紀錄。只用來想點子與討論句子，不用來畫圖（圖一律手繪）。' },
    { e: '✏️', zh: '觸控筆與耳機麥克風', who: '學生', how: '5 支觸控筆（每個編輯部一支輪流）：線稿翻拍後在 iPad 繪圖 App 上色、修圖，畫遊戲角色與封面；6 副耳機麥克風（每個編輯部一副輪流，另備一副）：錄音、讓遊戲角色說英語、聽自己的書；兩組翻拍站同時翻拍原畫（每站 10 人）。' },
    { e: '🌐', zh: '翻譯軟體', who: '學生', how: '查單字卡上沒有的字，以及把寫好的英文句子翻回中文、確認意思；查到的新字由教師確認，每本書最多 5 個。' },
    { e: '🎬', zh: 'AI 動畫、AI 音樂', who: '教師操作', how: 'Day 10 教師把孩子手繪的小水母做成動畫、Day 11 把編輯部的句子做成主題曲；孩子決定動作、選歌的感覺、決定要不要重來。作者頁標註哪些是孩子做的、哪些是 AI 協助的。' }
  ];
  /* AI 素養：依教育部（2026）臺灣中小學教師與學生 AI 素養框架的四個學生構面；營隊在「取得理解」層次 */
  MP.AILIT = [
    { k: 'eth', zh: 'AI 倫理', where: 'Day 8 只用自己的圖和聲音；Day 10 作品標註：哪些是我做的、哪些是 AI 協助的；Day 12 版權頁；不把臉、姓名交給 AI 工具。' },
    { k: 'base', zh: 'AI 基礎與技術', where: 'Day 2 分辨照片、手畫和 AI 生成的圖；水母畫成全身、觸手張開，電腦才認得出來；Day 6 用翻譯軟體查字，發現它也會出錯；Day 10 比較我畫的和電腦動起來的有什麼不同。' },
    { k: 'learn', zh: 'AI 賦能學習', where: 'Day 4–6 用因材網 e度 的提問想故事、用翻譯軟體查新字，最後由自己決定要不要採用。' },
    { k: 'sys', zh: 'AI 系統設計', where: '國小營隊不以此為目標；Day 8–15 的 Scratch 小遊戲（如果…就…、廣播、變數）讓孩子先體會「把規則告訴電腦」。' }
  ];

  /* 一班 20 人、5 個編輯部（每部 4 人）。依計畫規定，每堂課 16 名以上學生至多由 1 位講師搭配 2 位助理講師
     （10 至 15 名只能 1 位），所以每節一位主教（那一科的教師）、兩位副教（助理講師）。
     每位教師主教 15 節、副教 30 節；每一節都有英語教師在場（數位出版教師也是英語教師） */
  MP.CLASSES = [{ k: 'A', zh: '全班', n: 20 }];
  /* 助教排法（115.12.31 依英語、美術教師的意見）：
     Day 1–7 英語、美術教師主教，資訊、數位出版教師整個下午四節都當副教；
     Day 9–15 資訊、數位出版教師主教，英語、美術教師整個下午四節都當副教，不會一天只來兩節；Day 8 是交接日。 */
  MP.HELP = {
    EN: { by: ['CODE', 'PUB'], how: { CODE: '開簡報、管理 iPad 與計時；遊戲時當關主，陪一、二年級跟讀。', PUB: '用英語和孩子對話、示範發音；錄音時陪低年級，記錄口語與 SEL 觀察。' } },
    ART: { by: ['CODE', 'PUB'], how: { CODE: '發材料、收作品；陪今天不想畫的孩子做海底任務單。', PUB: '檢查留字區與四邊留白；拍下作品進度，為翻拍做準備。' } },
    CODE: { by: ['EN', 'ART'], how: { EN: '看遊戲裡的英文說明與發音；試玩時用英語問孩子怎麼玩。', ART: '幫忙把畫去背、換造型；看遊戲的顏色與畫面，陪低年級操作。' } },
    PUB: { by: ['EN', 'ART'], how: { EN: '檢查英文句子、陪孩子重錄；帶三層提問與朗讀。', ART: '看版面、封面與顏色，幫忙修圖與打樣檢查。' } }
  };

  MP.CLASSEN = {
    EN: ['Listen.', 'Say it with me.', 'Your turn.', 'One more time.', 'Show me.', 'Good job!'],
    ART: ['Draw a big circle.', 'Color it in.', 'Outline it in black.', 'Leave space for the words.', 'Let it dry.', 'Wash your brush.'],
    CODE: ['Tap the green flag.', 'Drag the block.', 'Try again.', 'Find the bug.', 'It works!', 'Save your game.'],
    PUB: ['Take a photo.', 'Hold it still.', 'Tap record.', 'Turn the page.', 'Check the spelling.', 'Save your book.']
  };
  /* 小作家旅程：國際上帶孩子做出一本書的做法，對應到營隊的日子 */
  MP.PROCESS = [
    { n: 1, e: '👀', zh: '像作家一樣讀', en: 'Read Like a Writer', days: 'Day 1–2', how: '先讀示範書，看作者怎麼做：重複的句子、越來越暗的光、躲在每一頁的小魚；再看真的水母和真的垃圾照片。', src: 'Ray & Cleaveland, 2004；Ellis & Brewster, 2014' },
    { n: 2, e: '🗣️', zh: '說出來、演出來', en: 'Tell It', days: 'Day 1–4', how: '跟著錄音配上動作反覆讀示範書，演小水母和不回答的垃圾，先能說，再寫。', src: 'Corbett & Strong, n.d.' },
    { n: 3, e: '🔁', zh: '換一換', en: 'Innovate', days: 'Day 3–4', how: '題目和魔法句一樣，換自己的水母、自己的五樣垃圾、自己的真朋友，做六個決定。', src: 'Corbett & Strong, n.d.' },
    { n: 4, e: '📒', zh: '縮圖、小假書與翻頁測試', en: 'Plan & Dummy', days: 'Day 4–5', how: '一頁先畫三種小縮圖再選一種，摺一本 8 頁小假書，請讀者只看圖翻一次，看他在哪裡擔心、哪裡鬆一口氣。', src: 'Shulevitz, 1985；Detrow, 2026' },
    { n: 5, e: '✍️', zh: '寫、會談、修改', en: 'Draft & Conference', days: 'Day 6–7', how: '用句型寫出 8 頁英文；教師和每個人做一分鐘作家會談，讀給夥伴聽，改一次再定稿。', src: 'Graves, 1983' },
    { n: 6, e: '🎨', zh: '圖和字一起說故事', en: 'Words & Pictures', days: 'Day 6–10', how: '圖說字沒說的事：字很開心，光卻越來越暗；再錄下自己有表情的聲音。', src: 'Nikolajeva & Scott, 2001；Highlights Foundation, 2019' },
    { n: 7, e: '📚', zh: '出版與分享', en: 'Publish & Share', days: 'Day 11–15', how: '做成電子書與紙本書，故事散步讀給真正的讀者聽，校對後出版，放進學校圖書館。', src: 'Graves, 1983；Ray & Cleaveland, 2004' }
  ];

  MP.FRAME = [
    { pg: '封面', qpp: 1, spine: '', decide: '書名、小水母、作者名字', pat: 'Title by ___', tip: '小水母看著遠方，真正的朋友已經躲在封面。' },
    { pg: '作者頁', qpp: 0, spine: '', decide: '作者頭像、自我介紹、承諾句', pat: 'I am ___. I can ___.', tip: '放 Day 8 的作者頭像與 Day 5 的承諾句。' },
    { pg: '第 2 頁', qpp: 2, spine: 'Once upon a time…', decide: '小水母在哪裡、遇到第一樣垃圾', pat: 'Hello, ___! Are you my friend?', tip: '光最亮，垃圾最小、最可愛。' },
    { pg: '第 3–5 頁', qpp: 3, spine: 'Every day…', decide: '每頁換一樣垃圾，沒有人回答', pat: '同一個魔法句，換一個字', tip: '光一頁比一頁暗，垃圾越帶越多：讀者知道，小水母不知道。' },
    { pg: '第 6 頁', qpp: 6, spine: 'Every day…（最後一次）', decide: '最大、最危險的一樣', pat: '同一個魔法句', tip: '右邊露出一截網子，讀者就想翻頁。' },
    { pg: '第 7 頁', qpp: 7, spine: 'But one day…', decide: '第一次有人回答，真正的朋友出現', pat: 'Help! / I can help! Are you my friend?', tip: '整頁最暗，只有朋友是亮的。' },
    { pg: '第 8 頁', qpp: 8, spine: 'Until finally…', decide: '問讀者一個問題，邀請讀者行動', pat: 'Yes, I am! / Are you my friend, too?', tip: '光又亮起來；角色看著讀者，連到自己的承諾。' },
    { pg: '讀者挑戰頁', qpp: 0, spine: '', decide: '找小祕密、三層提問', pat: 'Can you find the ___?', tip: '一、二年級的讀者也有事做。' },
    { pg: '版權頁、封底', qpp: 0, spine: '', decide: '書名、作者、繪者、出版者、出版年月、作品標註；封底 QR Code', pat: 'Scan and play! / Scan and listen!', tip: '寫清楚哪些是孩子做的、哪些是 AI 協助的。' }
  ];
  /* 讓讀者笑、讓讀者想翻頁的方法（範例電子書裡都有例子） */
  MP.FUN = [
    { k: 'irony', e: '🙈', zh: '讀者知道、主角不知道', kid: '圖裡藏著主角沒看到的東西，讀者會大喊', ex: '小魚從封面就跟著小水母（Jelly’s New Friends）' },
    { k: 'three', e: '3️⃣', zh: '重複三次再打破', kid: '一樣的事發生三次，第四次不一樣', ex: '一直回答 No，終於有一個說 Yes!（Are You a Monster?）' },
    { k: 'big', e: '🐘', zh: '誇張', kid: '大到不可能、多到不可能', ex: '網子大到整頁裝不下（Jelly’s New Friends）' },
    { k: 'wrong', e: '❓', zh: '好笑的猜錯', kid: '主角一直猜錯，讀者都知道答案', ex: '把袋子看成水母朋友（Jelly’s New Friends）' },
    { k: 'sound', e: '💥', zh: '狀聲詞與大字', kid: 'Grrr…、Zzz…、Oops! 寫得大大的', ex: '肚子叫 Grrr…（How Do You Feel?）' },
    { k: 'face', e: '😮', zh: '表情會說話', kid: '眉毛和嘴巴就能說心情', ex: '小熊的表情每一頁都不一樣' },
    { k: 'turn', e: '👉', zh: '翻頁的停頓', kid: '右邊露出一角，讀者就想翻頁', ex: '網子大到超出頁面（Jelly’s New Friends）' },
    { k: 'call', e: '🔄', zh: '最後一頁回呼', kid: '最後一頁回到開頭，問讀者', ex: '回到開頭：Are you my friend, too?（Jelly’s New Friends）' }
  ];
  /* 受歡迎的遊戲模式（at：放在哪一節的第幾步，0 起算） */
  MP.MODES = [
    { k: 'level', e: '⭐', zh: '闖關升級', kid: '作家護照：完成任務就蓋章升級，Lv1 見習作家到 Lv5 出版作家', why: '把 15 天的大任務切成看得見的小目標，孩子知道自己走到哪裡。', at: [['小水母的心事', 3], ['翻頁測試', 3], ['封面與完稿', 3], ['紙本打樣：我的書', 3], ['出版', 3]] },
    { k: 'gacha', e: '🎰', zh: '故事轉盤', kid: '轉出地點、奇怪的垃圾、認錯的理由，找故事靈感', why: '想不出來的孩子也有起點；轉到的只是靈感，最後自己決定。', at: [['故事的六個決定', 2]] },
    { k: 'catch', e: '🫧', zh: '單字抓寶', kid: '聽到單字就抓住那個泡泡，收進自己的圖鑑', why: '聽辨單字、反覆聽而不無聊；圖鑑讓孩子想收集更多。', at: [['大海有什麼？', 2]] },
    { k: 'who', e: '🕵️', zh: '猜猜我是誰', kid: '一個一個問，猜出藏起來的海洋動物', why: '在遊戲裡大量說出問句。', at: [['海洋朋友', 2]] },
    { k: 'draw', e: '✏️', zh: '只看圖猜故事', kid: '讀者只看你的圖，說出每一頁發生什麼事', why: '檢查圖會不會說故事（QPP 的「圖文配合」）。', at: [['翻頁測試', 2]] },
    { k: 'find', e: '🔍', zh: '找找看', kid: '真正的朋友躲在每一頁，讀者一直找', why: '讓讀者停下來多看、多說，也是三層提問的材料。', at: [['小水母在找誰？', 2], ['角色、垃圾和躲起來的朋友', 3], ['故事散步', 2]] },
    { k: 'impostor', e: '🚨', zh: '真朋友，假朋友', kid: '聽一句、看一張照片，判斷是朋友還是垃圾，跳到對的那一邊', why: '用身體回答，聽懂才跳得對。', at: [['真朋友，假朋友', 2]] },
    { k: 'cards', e: '🃏', zh: '水母卡牌', kid: '自己的小水母做成卡牌：名字、光的顏色、心情超能力，和同學交換收集', why: '角色前後一致，也練習說出自己的情緒能力。', at: [['會說話的光', 2], ['魔法共讀', 2]] },
    { k: 'rhythm', e: '🎵', zh: '節奏舞台', kid: '跟著編輯部的主題曲邊唱邊做動作', why: '唱出自己的句子，記得牢、也敢開口。', at: [['我們的書會唱歌', 2], ['我們的書會唱歌', 3]] },
    { k: 'platform', e: '🕹️', zh: '闖關小遊戲', kid: '自己的小水母在遊戲裡收集、計時、過關', why: '孩子熟悉的遊戲規則，變成自己能寫的程式。', at: [['遊戲規則', 2], ['計時與過關', 2]] },
    { k: 'escape', e: '🔐', zh: '校對密室', kid: '找到 5 個錯才拿到出版鑰匙', why: '出版前的校對有挑戰感，也練習幫夥伴檢查。', at: [['校對密室', 0], ['校對密室', 2]] }
  ];

  MP.GUIDE = {
    EN: { title: '英語課：前 20 分鐘 PPT，後 20 分鐘遊戲', flow: ['PPT 單字（10 分鐘）：一次看一張真實照片，先聽、再說、再換另一張照片說一次', 'PPT 句型（10 分鐘）：照片換一張，句子就換一個字；教師說、全班說、換人說', '遊戲一（10 分鐘）：iPad 遊戲，人人有得玩', '遊戲二（10 分鐘）：站起來玩，最後一分鐘每人說一句才下課'],
      tips: ['同一個字有兩張不同的真實照片，按「換一張」就換，孩子不會看膩，也不會只認得一張圖', '說錯先不糾正：教師用正確的句子再說一次給他聽', '一、二年級指、說、跟讀；三、四年級換字；五、六年級問答、寫完整句子', '遊戲的規則一句話講完，先玩一次再補充', '單字卡上沒有的字才查翻譯軟體，每本書最多 5 個新字'],
      src: 'Corbett & Strong, n.d.；Ellis & Brewster, 2014；Graves, 1983' },
    ART: { title: '美術課：照繪本創作的順序，一步一步來', flow: ['觀察：看真實照片與示範書，說出看到什麼、感覺到什麼', '示範：教師示範一種做法（10 分鐘以內），只教今天用得到的', '創作：每人做自己的書；今天不想畫的孩子做同一主題的海底任務單', '分享：說出一個自己做的決定，作品收進資料夾'],
      tips: ['題目一樣，答案不一樣：不給範本照抄，只問「你的小水母會怎麼做？」', '先畫三個小縮圖再選一個，比直接畫一張大的更有想法', '光的亮暗是這本書的情緒：每一頁先決定光有多亮，再決定顏色', '四邊留 1 公分、下方留字區；圖要說字沒說的事', '不想畫不勉強：任務單寫出來的點子，一樣可以放進自己的書，或和一位愛畫的同學合作一本'],
      src: 'Shulevitz, 1985；Nikolajeva & Scott, 2001；Highlights Foundation, 2019' },
    CODE: { title: '把故事做成小遊戲的教學流程', flow: ['試玩：先玩教師的範例，說出規則', '示範：教師拼一組積木，邊拼邊用英語說（Tap the green flag.）', '動手做：每人拼自己的小水母與規則，一次只改一個地方', '交換試玩：夥伴玩一次，給一個願望'],
      tips: ['遊戲裡的角色與聲音只用自己的畫、自己的錄音', '一、二年級畫造型、錄音；三、四年級拼積木；五、六年級除錯並幫夥伴', '卡住時先說出「我想要它做什麼」，再找積木', '遊戲裡的英文就是書裡的句子，玩的時候也在讀'],
      src: '教育部，2018（資訊教育議題）；Resnick, 2017' },
    PUB: { title: '數位出版的教學流程', flow: ['看樣書：比較電子書和紙本書各自的好處', '示範：教師示範一個步驟（放圖、放字、錄音、排版）', '動手做：每人做自己的書；副教陪低年級操作', '檢查與分享：用清單檢查，讀給夥伴聽'],
      tips: ['一次只教一個步驟，做完再教下一個', '每一頁都要有圖、字、聲音三樣', '版權頁寫清楚：哪些是孩子做的、哪些是 AI 協助的', '校對用兩兩交換：一人讀、一人看'],
      src: 'Graves, 1983；Ray & Cleaveland, 2004；教育部，2025a' }
  };
  /* 作家護照：五個等級（闖關升級） */
  MP.PASS = [
    { lv: 1, zh: '見習作家', en: 'Junior Writer', day: 'Day 1', how: '讀過示範書，畫出孤單的海' },
    { lv: 2, zh: '故事作家', en: 'Story Writer', day: 'Day 5', how: '小假書完成，通過兩位讀者的翻頁測試' },
    { lv: 3, zh: '繪本畫家', en: 'Picture Maker', day: 'Day 8', how: '8 頁原畫與封面完成，全書錄好' },
    { lv: 4, zh: '數位作家', en: 'Digital Author', day: 'Day 12', how: '電子書有字、有聲音、會動、會唱，紙本打樣看過' },
    { lv: 5, zh: '出版作家', en: 'Published Author', day: 'Day 15', how: '校對過關，書和遊戲一起出版' }
  ];
  /* 畫材與紙張：適合掃描、印刷與電子書翻拍 */
  MP.ARTKIT = {
    paper: [
      ['正式原畫', 'A4 橫式厚畫紙（220 磅以上，用廣告顏料建議 300 磅）：不透、上色不皺，掃描平整。原畫比印出來的大，印成 A5 後線條更細緻。'],
      ['版面', '四邊留 1 公分不畫重要的東西；下方留一條留字區，原畫不寫字，英文句子在排版時放進去，紙本與電子書都清楚。'],
      ['草稿', 'A4 影印紙摺小假書；四開圖畫紙畫表情、角色草圖與垃圾速寫。'],
      ['自然物與撕貼', '用口紅膠或白膠整片抹平，不要疊太厚（掃描會有陰影）；只用素色紙與自己拓印的紋理紙。']
    ],
    use: [
      ['2B 鉛筆、軟橡皮', '打稿要輕，描邊乾了再擦。', '全部'],
      ['防水黑色簽字筆 0.5、0.8', '粗的描外框、細的畫表情；掃描最清楚。', '全部'],
      ['粉蠟筆（含白色）', '顏色飽和、低年級好握；搭配淡顏料做排水效果。', '一、二年級起'],
      ['色鉛筆', '要用力、往同一個方向塗滿，淡淡的掃描會不見。', '三年級起'],
      ['廣告顏料（學校現有）', '不透明、顏色鮮豔，掃描最漂亮；一層乾了才畫下一層。', '中、高年級'],
      ['撕貼、紋理拓印、海綿蓋印', '背景很快就完成，低年級也做得到（色紙、海綿用學校現有的）。', '全部'],
      ['iPad 繪圖 App＋觸控筆', '線稿翻拍後在 iPad 上色、修圖，也用來畫遊戲角色與封面；每個編輯部一支筆輪流。', '三年級起（低年級由教師或高年級夥伴協助）']
    ],
    avoid: [
      ['亮粉、金銀色、螢光筆', '掃描與印刷會變色或變灰。'],
      ['立體貼紙、毛根、厚紙片', '掃描有陰影，紙本也不平。'],
      ['只有鉛筆線、很淡的顏色', '翻拍後幾乎看不見。'],
      ['擦擦筆', '遇熱字跡會消失，護貝或高溫就不見。'],
      ['印有圖案的雜誌、包裝紙、別人的貼紙', '是別人的圖，出版會有著作權問題。']
    ],
    digitize: ['電子書：iPad 架在原畫正上方翻拍，光線均勻、沒有影子（Day 8）。', '紙本：教師課後用掃描器以 300 dpi 掃描原畫，再排版送印。', '自然物會乾、會變色：貼好當天就翻拍。']
  };
  /* 兩個版本：每人一本電子書；每人一冊紙本 */
  MP.EDITIONS = {
    ebook: ['每一頁：孩子的原畫、英文句子、點一下就播放孩子自己的朗讀', '封面或轉折頁：小水母動畫（教師以 AI 工具協助）', '第一頁：編輯部的主題曲與 15 秒新書預告', '封底：Scratch 小遊戲的 QR Code', '可以在 iPad、電腦、手機閱讀，也能分享連結給家人'],
    print: ['每位小作家一冊自己的書（兩人合寫的書，兩人各一冊），共 20 冊精裝；另印精裝 2 冊放學校圖書室，平裝 9 冊給授課教師（4 冊）與贈閱備用（5 冊）', 'A5 橫式（21 × 14.8 公分，和 A4 原畫同比例）、全彩、12 頁、精裝（硬殼封面），封面上光；營隊最後一天送印，約兩週後送到', '字放在留字區，用大字體排版（不小於 18 點）；版權頁寫明作者、繪者、出版者、出版年月與作品標註；封底印 QR Code：聽我讀這本書、玩我的遊戲'],
    pages: ['封面（QPP 第 1 頁）', '作者頁', '故事 7 頁（QPP 第 2–8 頁）', '讀者挑戰頁', '版權頁', '封底（QR Code）']
  };

  /* 故事轉盤：水母的樣子＋地點＋五樣垃圾＋認錯的理由＋真正的朋友＋最後的問題 */
  MP.SPIN = {
    place: [['sea', '大海中間', '🌊'], ['beach', '海灘旁邊', '🏖️'], ['boat', '一艘船下面', '⛵'], ['rain', '下大雨的海', '🌧️'], ['moon', '月光下的海', '🌙']],
    kind: [['An umbrella jelly', '像雨傘的水母', '☂️'], ['A mushroom jelly', '像蘑菇的水母', '🍄'], ['A lamp jelly', '像檯燈的水母', '💡'], ['A strawberry jelly', '像草莓的水母', '🍓'], ['A spaceship jelly', '像飛碟的水母', '🛸']],
    trash: [['bag', '袋子', '@bag'], ['bottle', '瓶子', '@bottle'], ['cup', '杯子', '@cup'], ['can', '罐子', '@can'], ['net', '網子', '@net'], ['box', '箱子', '@box'], ['paper', '紙', '@paper']],
    why: [['It dances like me.', '它會跟我一樣跳舞', '💃'], ['It hugs me.', '它一直抱著我', '🤗'], ['I see my face in it.', '裡面有我的臉', '🪞'], ['It is quiet.', '它都安靜聽我說話', '🤫'], ['It shines.', '它跟我一樣會發光', '✨']],
    friend: [['fish', '小魚', '@fish'], ['turtle', '海龜', '@turtle'], ['crab', '螃蟹', '@crab'], ['octopus', '章魚', '🐙'], ['dolphin', '海豚', '🐬']],
    end: [['Are you my friend, too?', '你也是我的朋友嗎？', '🙌'], ['Can you help?', '你可以幫忙嗎？', '🙌'], ['What can you do?', '你可以做什麼？', '🙌']]
  };
  MP.GAMES = {
    cards: { zh: '魔法單字卡', en: 'Magic Cards', e: '🃏', how: ['點卡片翻面', '聽聲音跟著唸', '八張都看完'] },
    match: { zh: '照片配對', en: 'Match Up', e: '🧠', how: ['翻兩張牌', '照片和字配成一對', '唸出來才算數'] },
    listen: { zh: '聽音點照片', en: 'Listen & Tap', e: '👂', how: ['聽一聽', '點對的照片', '答對拿星星'] },
    build: { zh: '句子積木', en: 'Sentence Blocks', e: '🧱', how: ['看中文意思', '把字照順序點出來', '讀一遍句子'] },
    sdg: { zh: 'SDG 任務分類', en: 'SDG Mission', e: '🌍', how: ['看這個好行動', '它幫到哪個目標？', '點對的目標'] },
    voice: { zh: '聲音魔法', en: 'Voice Magic', e: '🎤', how: ['聽單字', '按麥克風大聲說', '點亮魔法書'] },
    story: { zh: '故事轉盤', en: 'Story Spinner', e: '🎰', how: ['按下轉盤', '讀出轉到的故事', '找靈感寫自己的'] },
    quiz: { zh: '總複習闖關', en: 'Big Review', e: '🏆', how: ['聽一聽', '點對的圖', '挑戰全部答對'] },
    book: { zh: '魔法書共讀', en: 'Read the Book', e: '📖', how: ['翻頁、點句子聽', '跟著唸', '找出躲起來的小魚'] },
    order: { zh: '故事排排站', en: 'Story Order', e: '🔢', how: ['看八張圖', '照故事順序點', '全部排好拿星星'] },
    pair: { zh: '句子配圖', en: 'Read & Match', e: '🖼️', how: ['讀句子', '找出對的那一頁', '四選一'] },
    who: { zh: '猜猜我是誰', en: 'Guess Who', e: '🕵️', how: ['點一張卡問 Are you a ___?', '答 No 就翻下去', '用最少次猜到'] },
    catch: { zh: '單字抓寶', en: 'Word Catch', e: '🫧', how: ['聽一個單字', '抓住對的泡泡', '收進我的圖鑑'] }
  };

  /* ───────────── 十五天課程 ─────────────
     每節固定四步：暖身 → 學一學 → 做一做／玩一玩 → 收尾。
     步驟格式：[分鐘, 類型, 名稱, 學生看到的任務, 教學說明, 附加]
     類型 warm 暖身｜learn 學一學｜do 做一做｜play 玩一玩｜move 動一動（戶外）｜share 分享｜wrap 收尾
     附加 g／g2 遊戲（代碼:單字組）｜w 單字組｜pat 句型｜sdg 顯示 17 目標｜mic 聲音魔法表
          book 示範書（read 有字｜pic 只看圖｜find 找小魚；at 從第幾頁開始）｜qpp QPP 卡片（stars 四顆星｜pages 8 頁結構｜twist 三種轉折｜q3 三層提問｜pat 魔法句選單） */
  var D = [];
  function day(d, zh, en, phase, sdg, big, out, periods) { D.push({ d: d, zh: zh, en: en, phase: phase, sdg: sdg, big: big, out: out, periods: periods }); }
  function P(t, zh, en, goals, steps, assess, mat, outdoor) {
    return { t: t, zh: zh, en: en, goals: goals, assess: assess, mat: mat, outdoor: !!outdoor,
      steps: steps.map(function (s) { return { m: s[0], k: s[1], n: s[2], kid: s[3], how: s[4], x: s[5] || {} }; }) };
  }

  /* ── 第一階段：探索與寫作（Day 1–5，英語、美術） ── */
  day(1, '孤單的小水母', 'Lonely Jelly', 1, [], '讀小水母的故事，認識海洋動物，看出牠為什麼孤單', '作家護照（Lv1）、心情小圖、水母觀察畫', [
    P('EN', '海洋朋友', 'Sea Friends', ['我能看真實照片說出八種海洋動物', '我能用 I am a ___. 說出我是誰'], [
      [10, 'learn', 'PPT 單字：真的海洋動物', '看照片、聽一聽、大聲說', '一次一張真實照片：先看三秒、聽發音、全班說兩次，再按「換一張」用另一張照片說一次；最後遮住字，看照片直接說。jellyfish 最後出現，問：牠看起來開心還是孤單？', { w: 's1' }],
      [10, 'learn', 'PPT 句型：I am a ___.', '照片換了，句子就換一個字', '按照片換句子：教師說、全班說、換人說。octopus 前面用 an。說完做一個那種動物的動作。', { dr: 'am', pat: 'I am a ___.' }],
      [10, 'play', '遊戲一：猜猜我是誰', '用 Are you a ___? 猜出躲起來的動物', '每人一台 iPad。電腦藏了一隻海洋動物，一個一個問 Are you a ___?，答 No 的就翻下去；猜中再玩一次。低年級和夥伴一起玩，高年級負責大聲問。', { g: 'who:s1', pat: 'Are you a ___?' }],
      [10, 'play', '遊戲二：海洋大風吹', '聽到你的動物，就快換位子！', '每人拿一張動物照片卡圍成一圈。中間的人說 I am a crab.，拿到螃蟹的人換位子；說 The sea! 就全部換。最後一分鐘每人說一句 I am a ___. 才下課。', { en: 'I am a crab. The sea!' }]
    ], '口語觀察：能看照片說出五種以上海洋動物，能說出 I am a ___.。', 'iPad、動物照片卡（從網站列印）、椅子圍一圈'),
    P('EN', '小水母在找誰？', 'Who Is Jelly Looking For?', ['我能聽懂一本全英語的繪本', '我能跟著說 Are you my friend?'], [
      [10, 'learn', 'PPT 故事：第一次見到 Jelly', '看圖聽故事：牠在找誰？', '全英語朗讀 Jelly’s New Friends，不翻譯，靠圖、聲音和動作讓孩子聽懂。每翻一頁先停一下，讓孩子看圖；問完 Are you my friend? 安靜三秒，讓孩子發現：沒有人回答。', { book: 'read' }],
      [10, 'learn', 'PPT 句型：Are you my friend?', '全班當小水母，一起問', '第二次讀，全班接著說 Hello, ___! 和 Are you my friend?。問：小水母的光有沒有變？先不說答案，讓孩子自己發現光越來越暗。', { dr: 'hello', pat: 'Are you my friend?' }],
      [10, 'play', '遊戲一：找小魚', '每一頁都躲著一條小魚，找到牠！', '用 iPad 翻示範書，點到小魚就會亮起來，找齊八頁。找到時說 Here it is!。提示：越後面越靠近。', { g: 'book', en: 'Here it is!' }],
      [10, 'play', '遊戲二：朋友握手', '走過去問：Are you my friend?', '放音樂時在教室走動，音樂停就找最近的人問 Are you my friend?，對方回答 Yes, I am! 並擊掌；手上拿到垃圾照片卡的人不能說話，問到他的人說 Oh, no! 再換下一位。', { pat: 'Yes, I am!' }]
    ], '口語觀察：第二次朗讀時能跟著說 Are you my friend?（記下大約幾成的孩子跟上，作為 QPP 學習紀錄的起點）。', 'iPad、示範書（簡報）、垃圾照片卡、音樂'),
    P('ART', '小水母的心事', 'What Is Jelly Thinking?', ['我能從圖裡找到字沒有說的事', '我能畫出「孤單」是什麼樣子'], [
      [5, 'warm', '只看圖，不看字', '這一頁發生了什麼事？', '投影示範書第 2 頁和第 6 頁，遮住字。問：你看到什麼？牠知道自己有危險嗎？你怎麼看出來的？', { book: 'look', at: 6 }],
      [10, 'learn', '插畫家的三個秘密', '光的亮暗、東西的大小、誰躲在旁邊', '前後對照示範書：光一頁比一頁暗、垃圾一頁比一頁大、小魚一頁比一頁近。字說「我好開心」，圖卻讓讀者擔心，這就是繪本的張力。', { li: 1 }],
      [20, 'do', '畫一個孤單的地方', '如果孤單有顏色，會是什麼顏色？', '每人畫一張「孤單的海」：只能用兩種顏色，小水母要畫得很小或畫在角落。不寫字，讓別人看圖就感覺得到。今天不想畫的孩子做海底任務單 1。', { ws: 1 }],
      [5, 'wrap', '領作家護照', '說說你的圖：孤單在哪裡？', '輪流指出圖裡最孤單的地方。每人領作家護照，蓋上 Lv1 見習作家。']
    ], '作品與口語：能說出圖裡一個字沒有寫的線索；圖或任務單能表現孤單的心情。', '圖畫紙、蠟筆、作家護照、海底任務單 1'),
    P('ART', '水母的樣子', 'Look at Real Jellyfish', ['我能仔細觀察真的水母', '我能用蠟筆和顏料畫出發光的感覺'], [
      [5, 'warm', '真的水母長這樣', '看照片，說出三個發現', '放大看兩張水母的真實照片：傘的邊緣、觸手的長短、透過去的光。先用手指在空中畫一次。', { ph: ['jellyfish', 'jellyfish2'] }],
      [10, 'learn', '蠟筆排水法', '先畫蠟筆，再刷顏料，光就跑出來', '示範：用白色和淺色蠟筆用力畫傘和觸手，再刷上調稀的深藍色顏料，蠟筆的地方不吃水，就像在黑暗裡發光。'],
      [20, 'do', '發光水母實驗', '試三種傘的形狀', '每人畫三隻：圓的、扁的、像鈴鐺的，再刷上海水色。這是實驗，不怕畫壞，之後可以剪下來當拼貼。今天不想畫的孩子做海底任務單 2。', { ws: 2 }],
      [5, 'wrap', '哪一隻最像你？', '選一隻，說 This is Jelly!', '選一隻最喜歡的，說出牠哪裡特別。作品放平晾乾。', { en: 'This is Jelly!' }]
    ], '作品：畫出傘、花紋與觸手，看得出發光效果；或完成任務單 2。', '圖畫紙、白色與淺色蠟筆、繪畫顏料、刷子、海底任務單 2')
  ]);

  day(2, '真的還是假的？', 'Real or Not?', 1, [], '看照片找證據，設計只屬於我的小水母', '真假線索、我的水母設定表、水母卡', [
    P('EN', '真照片偵探', 'Photo Detectives', ['我能用 Is it a ___? 問答', '我能說出一張圖是照片、手畫，還是 AI 做的'], [
      [10, 'learn', 'PPT 單字：只看到一小角', '放大的照片是誰？', '照片先放大到只剩一小角、字先遮住，全班猜；點一下照片就揭曉並唸出來。每種動物都有兩張不同的真實照片，複習昨天八個字。', { w: 's1', zoom: 1, hide: 1 }],
      [10, 'learn', 'PPT 句型：Is it a ___?', 'Yes, it is. 還是 No, it isn’t.？', '看照片聽問題，用大拇指回答，再說整句。第七張是海裡的袋子：Is it a jellyfish? — No, it isn’t. 讓孩子發現，袋子在水裡真的很像水母，海龜也會認錯。', { dr: 'isit', pat: 'Is it a ___?' }],
      [10, 'play', '遊戲一：聽音點照片', '聽到哪個字，就點哪張照片', '每人一台 iPad，題目用真實照片，每次出現的照片不一定一樣。答完看自己的得分，再挑戰一次。', { g: 'listen:s1' }],
      [10, 'play', '遊戲二：真的還是 AI？', '站起來＝照片，蹲下＝手畫，比圈＝AI', '教師秀出課前準備並記下來源的三種圖（照片、孩子手畫、AI 生成），全班用身體投票，再說一個理由。提醒三個線索：文字和手指、光和影子、背景。用了 AI 要說出來、標出來。', { pat: 'Is it real or AI?' }]
    ], '口語觀察：能回答 Yes, it is. / No, it isn’t.；能說出一個判斷真假的理由。', 'iPad、三種比較圖（教師課前準備並標示來源）'),
    P('EN', '大海有什麼？', 'I See the Sea', ['我能看照片說出八個大海與天氣的字', '我能用 I see ___. 說出看到的東西'], [
      [10, 'learn', 'PPT 單字：大海與天氣', '看照片、配動作、大聲說', '八張真實照片，每個字配一個動作：sea 雙手波浪、rain 手指下雨、moon 比圓圈。換另一張照片再說一次。', { w: 's2' }],
      [10, 'learn', 'PPT 句型：I see ___.', '一句一張照片', '全班說、分組輪流說、兩人互指互說。sun、moon、sea 前面說 the；rain、water 前面不用加。', { dr: 'see', pat: 'I see a ___.' }],
      [10, 'play', '遊戲一：單字抓寶', '聽到字，抓住那張照片', '每人一台 iPad，抓到的字收進自己的圖鑑，看誰先收滿八個。', { g: 'catch:s2' }],
      [10, 'move', '遊戲二：操場尋字跑', '聽到字，跑到那張照片旁邊', '到操場或走廊，八張照片貼在不同位置。教師說 I see a boat!，全隊跑過去摸照片並一起說一次；最後一輪請學生出題。集合喝水。', { en: 'I see a boat!' }]
    ], '遊戲紀錄與口語觀察：能聽辨六個以上單字，能說出 I see ___.。', 'iPad、八張大張照片（從網站列印）、紙膠帶', true),
    P('ART', '我的水母誕生', 'My Own Jelly', ['我能設計一隻和別人不一樣的水母', '我能用剪影檢查角色認不認得出來'], [
      [5, 'warm', '剪影猜一猜', '只有黑色影子，你猜得出是誰嗎？', '投影幾個海洋動物的剪影。好角色塗成全黑也認得出來。'],
      [10, 'learn', '三個特徵', '傘像什麼？花紋是什麼？觸手呢？', '示範把傘換成別的東西的形狀：雨傘、蘑菇、檯燈、草莓、飛碟。加上一種花紋，再加上一種特別的觸手（捲捲的、像麵條、像緞帶）。'],
      [20, 'do', '畫三隻，選一隻', '先畫三隻不一樣的，再選最像你的', '每人先畫三隻小草圖，塗黑其中一隻看剪影，再選一隻畫大、幫牠取英文名字。不給範本照抄，只問：你的水母會怎麼做？今天不想畫的孩子做海底任務單 3。', { ws: 3 }],
      [5, 'wrap', '介紹我的水母', 'This is ___. 牠最特別的是…', '和旁邊的人互相介紹，用英文說名字、用中文說特徵。', { pat: 'This is ___.' }]
    ], '作品：角色有三個清楚的特徵，塗成剪影也認得出來。', '圖畫紙、鉛筆、簽字筆、海底任務單 3'),
    P('ART', '會說話的光', 'A Light That Talks', ['我能用光和表情表現心情', '我能完成角色設定表'], [
      [5, 'warm', '關燈看光', '光變小了，你的心情怎麼樣？', '拉上窗簾，用手電筒照在布上，慢慢變亮、變暗，請孩子說感覺。'],
      [10, 'learn', '光就是心情', '開心、期待、好累、害怕', '看示範書七種亮度。示範：開心時光又大又暖，害怕時只剩一圈細細的邊；眉毛和嘴巴只要動一點點，表情就不一樣。', { li: 1 }],
      [20, 'do', '水母設定表和水母卡', '同一隻水母，四種心情', '設定表正面畫全身站姿（觸手張開、輪廓粗、不畫背景，之後會動起來），背面畫四種心情和光的顏色。做完做一張水母卡：名字、光的顏色、一句 I feel ___.。今天不想畫的孩子做海底任務單 4。', { ws: 4, pat: 'I feel ___.' }],
      [5, 'wrap', '交換水母卡', '我的水母，認識你的水母', '兩人交換看水母卡，猜猜牠現在的心情。']
    ], '作品：設定表有全身圖與四種心情，光的亮暗和心情相符。', '設定表、厚畫紙、色筆、手電筒、海底任務單 4')
  ]);

  day(3, '孤單是什麼感覺？', 'How Does Jelly Feel?', 1, [], '說出八種心情，蒐集海底的紋理，畫出看起來像朋友的垃圾', '心情句、紋理紙、五種垃圾速寫', [
    P('EN', '你的心情是什麼？', 'How Do You Feel?', ['我能看照片裡的表情說出八種心情', '我能用 I feel ___. 說出自己的心情'], [
      [10, 'learn', 'PPT 單字：真的表情', '看照片裡的表情，猜心情', '真實照片一張一張看：先不說字，全班學那個表情，再聽、再說。lonely 放在最後，連回小水母。', { w: 's3' }],
      [10, 'learn', 'PPT 句型：I feel ___.', '用那種心情的聲音說', '同一句話用不同心情說：I feel sad. 慢慢說，I feel excited! 跳起來說。', { dr: 'feel', pat: 'I feel ___.' }],
      [10, 'play', '遊戲一：聲音魔法', '用心情的聲音點亮小精靈', '每人一台 iPad，看照片大聲說出單字。戴耳機麥克風，兩人輪流。', { g: 'voice:s3' }],
      [10, 'play', '遊戲二：表情演員', '我演你猜：You feel ___!', '一人抽照片卡演出來，同隊猜；猜對換人。最後每人說一句自己真正的心情再下課，不想說的可以指照片。', { en: 'You feel happy!' }]
    ], '口語觀察：能看照片說出五種以上心情，能用 I feel ___. 說自己。', 'iPad、耳機麥克風、心情照片卡'),
    P('EN', '小水母的心情', 'How Does Jelly Feel?', ['我能說出小水母每一頁的心情', '我能用 Jelly is ___. 說一句話'], [
      [10, 'learn', 'PPT 故事：停下來問一問', 'How does Jelly feel?', '重讀示範書，每一頁停下來問 How does Jelly feel?，用單字、整句回答都可以。第 5 頁問：牠說牠很開心，牠的光也這樣說嗎？', { book: 'read', pat: 'How does Jelly feel?' }],
      [10, 'learn', 'PPT 句型：Jelly is ___.', '孤單、開心、害怕，連成一條線', '全班用手比高低，跟著故事畫出「心情線」。教師在黑板畫下來，找出最低的一頁，就是故事最緊張的地方。', { jel: 1, pat: 'Jelly is ___.' }],
      [10, 'play', '遊戲一：句子配圖', '聽一句，找出是哪一頁', '每人一台 iPad，聽示範書的句子，從四張圖裡選出對的那一頁。', { g: 'pair' }],
      [10, 'play', '遊戲二：心情溫度計', '跑到你覺得的那個溫度', '地上貼 1 到 5 的線。教師翻一頁，學生跑到小水母心情的位置，說 Jelly is ___.；站在不同位置的人說說為什麼，沒有標準答案。', { en: 'Jelly is lonely.' }]
    ], '口語觀察：能用一個字或一句話說出小水母的心情，並指出圖裡的線索。', 'iPad、示範書（簡報）、紙膠帶'),
    P('ART', '海底走一走', 'Textures of the Sea', ['我能找到像海底的紋理', '我能把紋理變成自己的拼貼材料'], [
      [5, 'warm', '海底探險三約定', '跟著隊伍、輕輕摸、不摘花草', '說明範圍與集合訊號。問：哪一種紋理像沙灘？哪一種像珊瑚？'],
      [10, 'move', '找海底紋理', '樹皮像礁石，地磚像沙', '到校園指定範圍，兩人一組（高年級帶低年級）找三種像海底的紋理，先用手摸、再說像什麼。主教與副教分區照看。', { en: 'I see the sea!' }],
      [20, 'do', '印下來、剪下來', '用蠟筆把紋理印在紙上', '每人印三到四張紋理，再加上昨天的發光水母實驗紙，剪出水草、礁石、泡泡。這些都是自己做的材料，之後貼進書裡。今天不想畫的孩子做海底任務單 5，邊走邊找。', { ws: 5 }],
      [5, 'wrap', '我的材料袋', '哪一張最像海底？', '選一張說出它像什麼，全部收進作家資料夾。洗手、喝水。']
    ], '作品：三種以上紋理，並能說出用在海底的什麼地方。', '蠟筆、白紙、剪刀、作家資料夾、海底任務單 5', true),
    P('ART', '垃圾也有臉', 'Trash with a Face', ['我能觀察真的物品再畫', '我能讓垃圾看起來像朋友'], [
      [5, 'warm', '袋子會跳舞', '袋子在水裡，看起來像什麼？', '把一個乾淨的透明袋子放進水盆輕輕晃，請孩子說看起來像什麼。小水母不是笨，是真的很像。'],
      [10, 'learn', '為什麼像朋友？', '像我、跟我一起搖、裡面有我', '示範同一個罐子畫兩次：第一次照真的畫，第二次讓反光看起來像一張臉、讓拉環看起來像在微笑。不直接畫眼睛嘴巴，讓讀者自己看出來，更有趣也更讓人擔心。', { ph: ['bag', 'bottle', 'can', 'cup', 'net'] }],
      [20, 'do', '五種垃圾速寫', '看著真的東西畫', '桌上放洗乾淨的瓶罐、袋子、杯子、紙盒、網袋。每人選至少三樣畫速寫，再想一想：小水母為什麼會認錯它？寫或說一個理由。今天不想畫的孩子做海底任務單 6。', { ws: 6 }],
      [5, 'wrap', '最會騙人的朋友', '哪一樣最像朋友？', '全班投票，選出最會騙人的垃圾，說出理由。']
    ], '作品：三樣以上物品速寫，能說出小水母認錯的理由。', '洗乾淨的瓶罐、袋子、杯子、紙盒、網袋（自備回收物）、水盆、速寫紙、海底任務單 6')
  ]);

  day(4, '你是我的朋友嗎？', 'Are You My Friend?', 1, [], '用魔法句問垃圾，做出自己這本書的六個決定', '六個決定單、8 頁縮圖', [
    P('EN', '海裡的垃圾', 'Trash in the Sea', ['我能看照片說出八種垃圾', '我能用 Hello, ___! Are you my friend? 說話'], [
      [10, 'learn', 'PPT 單字：真的在海邊拍到的', '看照片說出它是什麼', '照片都是真的物品。說完單字問 Where is it? 指出它在哪裡。can 在這裡是罐子，明天 I can 的 can 是「可以」，先讓孩子發現聲音一樣。', { w: 's4' }],
      [10, 'learn', 'PPT 句型：Hello, ___!', '全班當小水母，對垃圾說話', '每一張照片說兩句：Hello, bag! Are you my friend?，說完安靜三秒，等它「不回答」。孩子會笑，也會開始擔心。', { dr: 'hello', pat: 'Hello, ___! Are you my friend?' }],
      [10, 'play', '遊戲一：照片配對', '找到一樣的字和照片', '每人一台 iPad，翻牌找出單字和照片的配對。', { g: 'match:s4' }],
      [10, 'play', '遊戲二：垃圾釣魚', '釣起來，說出它的名字', '用磁鐵釣竿釣垃圾照片卡，釣到說 Hello, ___!，再丟進分類籃。先釣完一組的隊伍幫別隊加油。最後一分鐘大家把地上的卡片撿乾淨。', { en: 'Hello, bottle!' }]
    ], '遊戲紀錄與口語觀察：能說出六種以上垃圾，能說完整兩句魔法句。', 'iPad、磁鐵釣竿、迴紋針、垃圾照片卡'),
    P('EN', '真朋友，假朋友', 'Friend or Trash?', ['我能說 A bag is not a friend.', '我能聽一句話判斷是朋友還是垃圾'], [
      [10, 'learn', 'PPT 複習：遮住字', '只看照片，說得出來嗎？', '八張垃圾照片遮住字快速複習，再混進海洋動物照片：是垃圾就說名字，是動物就揮手說 Hi!。', { w: 's4', hide: 1 }],
      [10, 'learn', 'PPT 句型：A bag is not a friend.', '換一張照片，換一個字', '兩句一組：A bag is not a friend. It is trash.。paper 和 trash 前面不用加 a。全班邊說邊搖手指。', { dr: 'notf', pat: 'A ___ is not a friend.' }],
      [10, 'play', '遊戲一：聽音點照片', '聽清楚，點對的垃圾', '每人一台 iPad，答錯的題目會再出現。', { g: 'listen:s4' }],
      [10, 'move', '遊戲二：跳到對的那一邊', '朋友跳左邊，垃圾跳右邊', '到走廊或操場，地上分兩邊。教師秀照片說 Is it a friend?，學生跳過去並說 Yes! 或 No, it is trash!。最後由學生出題。', { en: 'No, it is trash!' }]
    ], '口語觀察：能判斷並說出 ___ is not a friend. 或 It is trash.。', 'iPad、大張照片、紙膠帶', true),
    P('ART', '故事的六個決定', 'Six Decisions', ['我能為自己的書做六個決定', '我能說出故事為什麼越來越緊張'], [
      [5, 'warm', '緊張是怎麼來的？', '讀者知道，小水母不知道', '翻示範書第 5、6 頁問：你想對小水母喊什麼？讀者想喊，就是有張力。', { book: 'look', at: 5 }],
      [10, 'learn', '一樣的題目，不一樣的書', '水母、垃圾、理由、真朋友、轉折、最後的問題', '說明六個決定，並用兩個完全不同的例子示範：一隻草莓水母在下雨的港口；一隻檯燈水母在黑黑的深海。五樣垃圾要從可愛排到危險。', { th: 1 }],
      [20, 'play', '轉一轉，選一選', '轉盤給靈感，決定權在你', '先用「故事轉盤」轉兩次找靈感，再和一位同學說一說，自己填完六個決定單。喜歡轉到的就用，不喜歡就改。不想畫的孩子當文字作者，也可以和一位愛畫的同學合作一本（最多兩人）；任務單 7 可以幫忙想點子。', { g: 'story', ws: 7 }],
      [5, 'wrap', '一句話說故事', '我的水母在＿＿，牠把＿＿當朋友', '每人用一句話說出自己的故事，教師記下需要個別會談的孩子。']
    ], '六個決定單：六項都有答案，五樣垃圾由小到大、越來越危險。', 'iPad、六個決定單（學習單）、海底任務單 7'),
    P('ART', '三個小縮圖', 'Three Tiny Sketches', ['我能用小縮圖比較三種畫法', '我能安排遠近和大小'], [
      [5, 'warm', '同一件事，三種畫法', '哪一張讓你最緊張？', '投影同一個畫面的三種構圖：水母很大、水母很小、只看到網子的一角。'],
      [10, 'learn', '縮圖的規則', '一格三十秒，只畫大形狀', '示範小縮圖：不畫細節、不用橡皮擦。說明越後面，垃圾越大、水母越小、真朋友越近。'],
      [20, 'do', '8 頁縮圖', '每頁先畫小小的，選最好的一張', '每人在縮圖單畫 8 頁；第 2、6、7 頁各畫三種再選一種。標上每一頁的光有多亮（1 到 5）。今天不想畫的孩子做海底任務單 8。', { ws: 8 }],
      [5, 'wrap', '哪一頁最緊張？', '指給同學看', '和同學互看，指出最緊張的一頁，說出為什麼。']
    ], '作品：8 頁縮圖完成，第 7 頁和前面明顯不一樣。', '縮圖單（學習單）、鉛筆、海底任務單 8')
  ]);

  day(5, '誰可以幫忙？', 'Who Can Help?', 1, [], '說出 I can 的句子，摺一本小假書，找讀者測試', '行動承諾句、8 頁小假書（Lv2）', [
    P('EN', '我可以！', 'I Can!', ['我能看照片說出八個動作', '我能用 I can ___. 說出我會做的事'], [
      [10, 'learn', 'PPT 單字：真的在做事的人', '看照片，跟著做動作', '看照片先做動作、再說字。reuse 用環保袋的照片說明：同一個袋子一直用。', { w: 's5' }],
      [10, 'learn', 'PPT 句型：I can ___.', '一句一個動作', '全班邊做邊說，再兩人輪流加一句。提醒昨天的 can 是罐子，今天的 can 是可以。', { dr: 'can', pat: 'I can ___.' }],
      [10, 'play', '遊戲一：句子積木', '把字拼成一句話', '每人一台 iPad，把打散的字拼成句子，拼好就會聽到錄音。', { g: 'build' }],
      [10, 'play', '遊戲二：老師說', 'Jelly says, swim!', '玩 Simon says：說 Jelly says 才能做。做錯的人不出局，換他當下一位出題的人。', { en: 'Jelly says, swim!' }]
    ], '口語觀察：能說出四句以上 I can ___.。', 'iPad'),
    P('EN', '救命！我可以幫忙', 'Help! I Can Help!', ['我能演出第 7 頁的轉折', '我能說出一個我做得到的行動'], [
      [10, 'learn', 'PPT 故事：第一次有人回答', '為什麼這一頁不一樣？', '從第 6 頁讀到第 8 頁。第 7 頁停下來：前面五次都沒有人回答，這一次有人說話了。全班分兩邊，演 Jelly 和小魚。', { book: 'read', at: 6, pat: 'I can help!' }],
      [10, 'learn', 'PPT 句型：Can you help?', 'I can pick up trash. 我真的做得到', '看照片說出真的做得到的行動：I can pick up trash. I can reuse a bag. I can clean the beach.。每人選一句寫在承諾卡上，之後放進作者頁。', { dr: 'twist', pat: 'I can ___.' }],
      [10, 'play', '遊戲一：故事排排站', '把八頁排成對的順序', '每人一台 iPad，聽句子排順序，注意光的變化。', { g: 'order' }],
      [10, 'move', '遊戲二：救援接力', 'Help! — I can help!', '到走廊或操場分隊：一人躲在繩圈（網子）裡喊 Help!，下一位跑過去說 I can help!，一起拿著一樣「垃圾」跑回來放進回收籃。全隊回來就完成。', { en: 'Help! I can help!' }]
    ], '口語與書寫：能說出 I can help!，並完成一句自己做得到的承諾。', 'iPad、跳繩或繩圈、乾淨的回收物、回收籃、承諾卡', true),
    P('ART', '小假書', 'My Dummy Book', ['我能摺一本 8 頁的小假書', '我能安排翻頁前後的變化'], [
      [5, 'warm', '翻頁有什麼魔法？', '翻過去之前，先讓人猜', '拿示範書翻得很慢，停在第 6 頁：你覺得下一頁是什麼？'],
      [10, 'learn', '摺書和翻頁', '右邊丟問題，翻過去給答案', '示範一張紙摺成 8 頁小書。說明每一頁留一點線索露在邊邊（一小截網子、一條尾巴），讀者就想翻。'],
      [20, 'do', '做我的小假書', '把縮圖畫進小假書', '每人把選好的縮圖畫進小假書，寫上每一頁的垃圾單字，再把真正的朋友藏進每一頁，一頁比一頁近。今天不想畫的孩子做海底任務單 9，或替合作的同學寫每一頁的字。', { ws: 9 }],
      [5, 'wrap', '自己翻三次', '哪一頁想改？', '自己從頭翻三次，在想改的那一頁貼便利貼。']
    ], '作品：8 頁小假書完成，每頁有一樣垃圾、有躲起來的朋友。', '紙張、鉛筆、便利貼、海底任務單 9'),
    P('ART', '翻頁測試', 'Page-Turn Test', ['我能看出讀者哪裡緊張、哪裡看不懂', '我能依照回饋改一個地方'], [
      [5, 'warm', '好讀者怎麼看', '只看、只指，先不說對錯', '說明規則：作者不能說話，讀者看圖說故事。'],
      [10, 'learn', '三個問題', '哪裡最擔心？朋友在哪裡？第 7 頁有嚇到嗎？', '教師用自己的小假書示範一次測試，把讀者說的話記在便利貼上。'],
      [20, 'share', '只看圖猜故事', '請兩位同學讀你的小假書', '每人找兩位同學測試。讀者只看圖說出每一頁發生的事，作者記下他們說對和說不出來的地方，再改一個地方。今天不想畫的孩子做海底任務單 10，也可以當小讀者。', { ws: 10 }],
      [5, 'wrap', '升級：故事作家', '我改了哪裡？', '說出一個改變。作家護照蓋上 Lv2 故事作家。']
    ], '小假書：經過兩位讀者測試，至少改一個地方。', '小假書、便利貼、作家護照、海底任務單 10')
  ]);

  /* ── 第二階段：創作（Day 6–8） ── */
  day(6, '寫字，也畫大圖', 'Words and Big Pictures', 2, [], '寫好 8 頁英文，把小假書放大成正式的圖', '8 頁英文定稿單、鉛筆稿與描邊', [
    P('EN', '寫第 2 到第 6 頁', 'Write Pages 2 to 6', ['我能用魔法句寫出五頁', '我能每一頁只換一個字'], [
      [10, 'learn', 'PPT 單字：我的五樣垃圾', '找出你的書要用的字', '垃圾和大海的照片快速複習，每人說出自己書裡的五樣。單字卡上沒有的字先記下來，等一下用翻譯軟體查，查到的請教師確認。', { w: 's4', hide: 1 }],
      [10, 'learn', 'PPT 句型：五種開場白', 'Hello! / I see… / Oh! / Come here! / I like you!', '示範五種開場白，每種都接 Are you my friend?。每人選一種，五頁都用同一種，讀者才能跟著讀。', { qpp: 'pat', pat: 'Are you my friend?' }],
      [10, 'play', '遊戲一：句型條接龍', '貼上字卡，拼出你的五頁', '每人拿五條句型條，像拼圖一樣貼上自己的五樣垃圾，拼好就抄到定稿單。低年級貼照片卡，高年級檢查大寫和標點。'],
      [10, 'play', '遊戲二：讀給水母聽', '夥伴演垃圾，不可以笑', '兩人一組：一人唸自己的五頁，一人當垃圾不能說話也不能笑；笑了就換人。唸不順的地方記下來改。', { en: 'Are you my friend?' }]
    ], '定稿單：第 2 到第 6 頁完成，每頁只換一個字，能自己讀出來。', '句型條、照片字卡、定稿單、iPad（翻譯軟體查字）'),
    P('EN', '轉折與最後的問題', 'The Twist and the Last Question', ['我能寫出第 7 頁和第 8 頁', '我能說出三種書的結尾問題'], [
      [10, 'learn', 'PPT 故事：第 7、8 頁', '誰第一次回答？', '回看示範書第 7、8 頁，再看其他結尾問題：Are you my friend, too? / Can you help? / What can you do?，討論哪一個最讓人想回答。', { book: 'read', at: 7, pat: 'Are you my friend, too?' }],
      [10, 'learn', 'PPT 句型：轉折的四句話', 'Help! — I can help!', '跟著錄音說四句，換成自己書裡真正的朋友：I can help! I am a turtle.。', { dr: 'twist', pat: 'I can help! I am a ___.' }],
      [10, 'play', '遊戲一：句子積木', '拼出結尾，抄進定稿單', '先玩句子積木找到想用的句子，再把第 7、8 頁寫進定稿單。教師和每人一分鐘作家會談。', { g: 'build' }],
      [10, 'play', '遊戲二：書名大賽', '哪個書名讓你最想翻開？', '每人寫兩個書名（例如 Lonely Jelly、Who Is My Friend?），貼在牆上，大家用圓點貼紙投票，作者自己決定用哪一個。']
    ], '定稿單：8 頁與書名完成；第 7 頁有人第一次回答，第 8 頁是問讀者的問題。', 'iPad、定稿單、圓點貼紙'),
    P('ART', '放大打稿', 'Big Pencil Drawings', ['我能把小縮圖放大成正式的圖', '我能留下寫字的位置'], [
      [5, 'warm', '大不等於滿', '大海很空，水母就更孤單', '比較兩張圖：東西塞滿的海、空空的海。空白也會說話。'],
      [10, 'learn', '放大三步驟', '先畫大形狀，再畫角色，最後畫垃圾', '示範用淡淡的鉛筆把縮圖放大：四邊留 1 公分，下方留字區；對照設定表，讓水母每一頁都一樣。'],
      [20, 'do', '8 頁鉛筆稿', '一頁兩到三分鐘，先求完整', '每人用厚畫紙畫 8 頁鉛筆稿，先把 8 頁都畫完再補細節；想用 iPad 畫的孩子可以用觸控筆畫。今天不想畫的孩子做海底任務單 11，或和合作的同學分頁完成。', { ws: 11 }],
      [5, 'wrap', '排成一長條', '8 頁排在地上看', '8 頁排成一列，看水母有沒有越來越小、垃圾有沒有越來越大。']
    ], '作品：8 頁鉛筆稿，角色前後一致，留有寫字的位置。', '厚畫紙、鉛筆、設定表、iPad 觸控筆、海底任務單 11'),
    P('ART', '描邊和剪影', 'Lines and Shapes', ['我能用粗細不同的線', '我能讓重要的東西最清楚'], [
      [5, 'warm', '瞇起眼睛看', '你第一眼看到誰？', '瞇眼看一張圖，第一眼看到的就是主角。'],
      [10, 'learn', '粗線、細線、不描線', '近的粗，遠的細，發光的不描黑線', '示範：前面的東西用粗線，遠的用細線；水母的光用蠟筆畫，不描黑線，看起來才會亮。'],
      [20, 'do', '描邊，貼上紋理', '把前幾天做的材料貼進來', '用簽字筆描邊，再把紋理紙剪成礁石、水草、垃圾貼上去。完成的人幫同學檢查漏描的地方。今天不想畫的孩子做海底任務單 12。', { ws: 12 }],
      [5, 'wrap', '找主角', '同學第一眼看到誰？', '請同學瞇眼看，說出第一眼看到的東西，記下要調整的頁。']
    ], '作品：8 頁描邊完成，主角清楚，至少一頁用了自己的紋理。', '簽字筆、紋理紙、剪刀、口紅膠、海底任務單 12')
  ]);

  day(7, '大海變暗了', 'The Sea Gets Dark', 2, [], '上顏色，讓光說出心情；練習朗讀並開始錄音', '8 頁上色原畫、第一批錄音', [
    P('EN', '做書的單字', 'Book Makers', ['我能說出八個做書的字', '我能用 This is my ___. 介紹作品'], [
      [10, 'learn', 'PPT 單字：做一本書', '看照片，說出我們正在做的事', '八張真實照片，對照孩子自己的作品說字：book、picture、name…。', { w: 's6' }],
      [10, 'learn', 'PPT 句型：This is my ___.', '拿著自己的作品說', '每人拿起一張自己的圖說 This is my picture.，再加一句 I can draw. 或 I can write.。', { dr: 'book', pat: 'This is my ___.' }],
      [10, 'play', '遊戲一：照片配對', '做書的字，配對成功', '每人一台 iPad，翻牌配對；先完成的人換一組複習。', { g: 'match:s6' }],
      [10, 'play', '遊戲二：作品快閃展', '走一走，說一說，換一個人', '一半的人當作者、一半的人當參觀者，兩分鐘換一位。參觀者問 What is it?，作者說 This is my ___.。', { en: 'What is it?' }]
    ], '口語觀察：能用 This is my ___. 介紹自己的作品。', 'iPad、自己的原畫'),
    P('EN', '朗讀小水母', 'Read It with Feeling', ['我能用不同的心情讀自己的書', '我能錄下前四頁'], [
      [10, 'learn', 'PPT 朗讀：同一句，五種心情', '開心、期待、好累、害怕、小聲', 'Are you my friend? 在每一頁都一樣，聲音卻不一樣。跟著示範書五頁，一次比一次小聲、慢一點。', { li: 1, pat: 'Are you my friend?' }],
      [10, 'learn', 'PPT 朗讀：停頓三秒', '問完，等一等', '示範問完停三秒再翻頁；第 7 頁 Help! 要短、要急。兩人一組互相聽一遍，說出一個優點。', { book: 'read', at: 6 }],
      [10, 'play', '遊戲一：聲音挑戰', '說清楚，小精靈就亮起來', '每人一台 iPad 練習單字發音，戴耳機麥克風；同時輪流到錄音角。', { g: 'voice:s4' }],
      [10, 'play', '遊戲二：錄音闖關', '錄好一頁，蓋一格', '每人錄前四頁，一頁過關蓋一格；沒過關可以再試，選自己最喜歡的一次。安靜等待的人幫錄音的人舉「安靜」牌。', { en: 'Quiet, please!' }]
    ], '錄音檔：前四頁完成，聽得出心情的變化。', 'iPad、耳機麥克風、定稿單、安靜牌'),
    P('ART', '會變暗的海', 'From Bright to Dark', ['我能用顏色表現故事的緊張', '我能調出由亮到暗的海'], [
      [5, 'warm', '七張色紙排排看', '哪一張是最害怕的海？', '把七張藍色由亮到暗的色卡打亂，請孩子照故事順序排好。', { li: 1 }],
      [10, 'learn', '調出七種海', '每一頁加一點點深藍', '示範同一杯顏料，每一頁多加一點深藍；第 8 頁換回最亮的暖色。先刷背景，避開水母的光。'],
      [20, 'do', '8 頁背景上色', '從最亮刷到最暗，最後一頁變亮', '每人照順序刷 8 頁背景。色彩不一定要藍色：你的海也可以是紫色、綠色，只要越來越暗。顏料放平晾乾。今天不想畫的孩子做海底任務單 13。', { ws: 13 }],
      [5, 'wrap', '一起看變化', '8 頁排開，看顏色說故事', '排成一列，只看顏色，猜猜哪一頁最可怕。']
    ], '作品：背景由亮到暗，第 8 頁明顯變亮。', '繪畫顏料、大刷子、調色盤、抹布、海底任務單 13'),
    P('ART', '角色、垃圾和躲起來的朋友', 'Color and Hide', ['我能讓主角比背景更清楚', '我能把真正的朋友藏進每一頁'], [
      [5, 'warm', '藏在哪裡最好玩？', '看得到一點點，才會想找', '看示範書八頁小魚的位置，找出最難找和最好笑的一頁。', { book: 'look', at: 3 }],
      [10, 'learn', '亮對暗、暖對冷', '背景暗，水母就亮', '示範暖色的主角放在冷色的海裡會跳出來；反光留一點白，垃圾看起來就是真的。'],
      [20, 'do', '上色，藏朋友', '水母、垃圾、朋友，照順序上色', '先上水母，再上垃圾，最後把朋友藏進每一頁，一頁比一頁近。完成的人請同學找找看。今天不想畫的孩子做海底任務單 14。', { ws: 14 }],
      [5, 'wrap', '找找看', '十秒內找到，就太簡單囉', '交換作品找躲起來的朋友，決定要不要藏得更好。']
    ], '作品：8 頁上色完成，每頁都有躲起來的朋友。', '色鉛筆、彩色筆、粉蠟筆、繪畫顏料、海底任務單 14')
  ]);

  day(8, '畫好了，也錄好了', 'Art and Voices Done', 2, [], '封面完稿、錄好全部聲音，原畫翻拍，第一次走進 Scratch', '封面與 8 頁原畫（Lv3）、全部錄音、翻拍照片、會動的 Scratch 水母', [
    P('EN', '錄音棚', 'Recording Studio', ['我能錄完整本書', '我能在遊戲裡複習全部的字'], [
      [10, 'learn', 'PPT 單字：48 張照片總複習', '看到照片，搶先說', '六組單字各看幾張，用最快的速度說；說不出來的字記下來，下課前再說一次。', { w: 's4', hide: 1 }],
      [10, 'learn', 'PPT 朗讀：第 5 到第 8 頁', '最害怕，到最開心', '示範後四頁的聲音：越來越小聲，第 7 頁急，第 8 頁亮起來。最後一句看著讀者說。', { book: 'read', at: 5, pat: 'Yes, I am!' }],
      [10, 'play', '遊戲一：總複習闖關', '六組單字，你收集了幾個？', '每人一台 iPad 玩總複習，等錄音的時間也在練習。', { g: 'quiz:all' }],
      [10, 'play', '遊戲二：錄音闖關', '錄好後四頁、書名和作者頁', '每人錄後四頁、書名和 This is my book. I am ___.。還沒錄完的人，由副教陪著利用下課前補錄。', { mic: 1, pat: 'This is my book. I am ___.' }]
    ], '錄音檔：8 頁、書名與作者頁完整，轉折頁聽得出情緒。', 'iPad、耳機麥克風、定稿單、作家護照'),
    P('ART', '封面與完稿', 'Cover and Final Check', ['我能畫出讓人想翻開的封面', '我能用檢查表檢查 8 頁'], [
      [5, 'warm', '封面的工作', '封面要讓人「好想翻開」', '看示範書和幾本繪本的封面：大大的主角、清楚的書名、封面就藏著真正的朋友。', { book: 'look', at: 1 }],
      [10, 'learn', '封面不能說破', '只給問題，不給答案', '示範封面三件事：書名大又清楚、小水母看著遠方、角落露出一點點線索。發下完稿檢查表：邊緣乾淨、顏色飽滿、角色一樣、留字區乾淨、光有變化。'],
      [20, 'do', '我的封面、封底和完稿檢查', '畫封面，再檢查 8 頁', '每人完成封面；封底畫一個小小的結局，例如垃圾進了回收桶；作者頁畫自己的小頭像。最後用檢查表檢查 8 頁。今天不想畫的孩子做海底任務單 15，寫的信可以放進書的最後一頁。', { ws: 15 }],
      [5, 'wrap', '升級：繪本畫家', '原畫完成，作家護照升一級', '原畫照順序收進作家資料夾等翻拍，蓋上 Lv3 繪本畫家。']
    ], '作品：封面、封底與 8 頁原畫完成，完稿檢查表各項目都打勾。', '厚畫紙、繪畫用具、完稿檢查表、作家護照、海底任務單 15'),
    P('CODE', 'Scratch 初體驗', 'Hello, Scratch!', ['我知道程式是「給電腦的指令」', '我能用積木讓角色動起來'], [
      [5, 'warm', '機器人遊戲', '同學當機器人，照指令走', '到走廊進行不插電活動：一人下指令（walk、turn、pick），一人當機器人撿起紙球，體會指令要清楚、有順序。', { en: 'Walk. Turn. Pick!' }],
      [10, 'learn', '認識 Scratch', '舞台、角色、積木', '介紹介面三區；示範「當角色被點一下 → 說 Hello!」。平板沒有鍵盤，營隊一律使用「點一下角色」與「跟著手指移動」的積木。'],
      [20, 'do', '讓角色動起來', '三個小挑戰', '每人用自己的 iPad 完成：① 點一下說 Hello! ② 點一下移動 ③ 跟著手指走；旁邊的高年級當小老師。'],
      [5, 'wrap', '分享發現', '你發現了哪個好玩的積木？', '請兩三位學生分享。']
    ], '實作觀察：完成三個小挑戰中的兩個以上。', 'iPad、紙球', true),
    P('PUB', '畫作數位化', 'Photograph the Art', ['我能把圖畫拍得方正、明亮、清楚', '我能把照片照頁碼整理好'], [
      [5, 'warm', '找不同', '這兩張翻拍照，哪張比較好？', '教師現場拍兩張（歪斜有影子／方正明亮）讓學生比較。'],
      [10, 'learn', '翻拍三訣', '正上方、光線均勻、填滿畫面', '示範翻拍：畫平放桌面、iPad 在正上方保持平行、避開自己的影子、拍完放大檢查清晰度。'],
      [20, 'do', '翻拍自己的畫', '每人拍自己的 8 頁與封面', '分兩站、每站 10 人輪流，等待的人先把原畫照頁碼排好；每人用自己的 iPad 到翻拍站拍自己的 8 頁與封面（拍完放大檢查，不清楚再重拍），時間內沒拍完的由副教接著補拍，作者頭像與小水母的全身站姿（白底、單獨一張，Day 10 讓小水母動起來用）也要拍；照片照頁碼放進自己 iPad 的相簿。紙本版用的原畫，課後由教師以掃描器 300 dpi 掃描。'],
      [5, 'wrap', '檢查清單', '每一頁都有照片了嗎？', '用清單逐項打勾；原畫收進作品夾保存。']
    ], '個人相簿：每頁一張方正清楚的照片，依頁碼排列。', 'iPad、翻拍站（桌面、均勻光線）、作品夾')
  ]);

  /* ── 第三階段：製作與出版（Day 9–15，程式、數位出版） ── */
  day(9, '數位出版開工', 'Go Digital!', 3, [], '小水母走進遊戲、開口說英語；畫放進自己的電子書', '會說英語的 Scratch 小水母、12 頁電子書範本放入 8 頁原畫', [
    P('CODE', '小水母進遊戲', 'Jelly in the Game', ['我能把自己畫的小水母放進 Scratch', '我能換上故事的背景'], [
      [5, 'warm', '小水母搬家', '小水母要從畫紙搬進遊戲了', '展示教師自製範例：手繪角色在 Scratch 裡動起來。'],
      [10, 'learn', '上傳角色與背景', '把翻拍的圖變成角色', '示範用翻拍好的小水母（Day 2 設定表正面的全身圖），上傳成角色、修掉白邊、換上場景背景。'],
      [20, 'do', '建立遊戲場景', '小水母＋背景＋一個「問題物品」', '每人在自己的 iPad 上傳自己的小水母、背景與一個問題物品（例如垃圾），讓小水母可以跟著手指移動；兩人合寫的書共用一個遊戲。'],
      [5, 'wrap', '存檔', '專案名稱：自己的名字加 game', '存檔。']
    ], '作品：專案裡有自己的小水母、背景與一個物品。', 'iPad、水母設定表'),
    P('CODE', '小水母會說英語', 'Jelly Says Hello', ['我能讓小水母說出我們的魔法句', '我能錄下自己的聲音放進遊戲'], [
      [5, 'warm', '小水母開口了', '點一下，小水母說什麼？', '教師示範：點一下小水母，小水母說出示範書的魔法句 Are you my friend?，同時播放錄音。'],
      [10, 'learn', '說話積木與聲音積木', '說…（秒）、播放聲音', '示範「當角色被點一下 → 說 ___ 2 秒」與「播放聲音」；在聲音分頁按錄音鍵錄下一句。'],
      [20, 'do', '讓小水母說我們的魔法句', '每個人錄一句，放進遊戲', '每人讓自己的小水母說出書裡的魔法句，並錄下自己的聲音放進遊戲（低年級由副教陪著錄）。', { pat: 'My magic sentence is ___.' }],
      [5, 'wrap', '點點看', '點點看', '編輯部裡互相點一下小水母，聽聽看。']
    ], '作品：小水母被點一下會說出魔法句，並播放自己錄的聲音。', 'iPad、耳機'),
    P('PUB', '電子書是什麼', 'What Is an E-book?', ['我能說出電子書和紙本書不一樣的地方', '我知道只用自己的圖和自己的聲音'], [
      [5, 'warm', '會說話的書', '這本書有什麼魔法？', '教師展示一本自製的互動電子書範例（會翻頁、點了會發聲），請學生說出發現。'],
      [10, 'learn', '三種魔法住在同一頁', '圖、字、聲音', '說明我們的電子書每一頁都有：自己的畫、英文句子、自己的錄音。討論數位約定：只用自己畫的圖、自己的聲音，尊重別人的作品。'],
      [20, 'do', '建立我的書', '放進封面和第一張畫', '每人用教師準備的範本建立自己的書（12 頁：封面、作者頁、7 頁故事、讀者挑戰頁、版權頁、封底），放入封面畫作，調整大小與位置（操作由教師現場示範帶領）；兩人合寫的書共用一台 iPad。'],
      [5, 'wrap', '存檔約定', '作品名稱：自己的名字加書名', '確認存檔與命名方式。']
    ], '實作觀察：能放入圖片並調整位置；能說出一項數位約定。', 'iPad、翻拍照片、示範電子書'),
    P('PUB', '把畫放進書裡', 'Pictures into Pages', ['我知道好版面的三個原則', '我能把 8 頁照順序排好'], [
      [5, 'warm', '排版找碴', '哪一頁看起來比較舒服？', '比較兩個版面（擠在一起／有留白）。'],
      [10, 'learn', '版面三原則', '圖要大、字要清楚、四邊留白', '示範版面安排與放文字的位置。'],
      [20, 'do', '放入第 2–8 頁', '8 頁都放好，順序正確', '每人把 8 頁照順序放進自己的書，對照小假書核對順序；魔法句頁的字放在同一個位置，讀者更容易跟著讀。'],
      [5, 'wrap', '翻翻看', '從頭翻到尾檢查一次', '和夥伴交換翻一次，檢查頁序。']
    ], '作品：8 頁圖片順序正確，版面有留白。', 'iPad、分鏡')
  ]);

  day(10, '書和遊戲一起長大', 'Pages and Points', 3, [], '遊戲會動、會得分；每一頁有字有聲音，小水母動起來', '會得分的遊戲、8 頁文字與錄音、小水母動畫', [
    P('CODE', '點一下就動', 'Tap to Move', ['我能用「重複」讓小水母一直動', '我能讓小水母換造型，看起來在游泳'], [
      [5, 'warm', '重複的魔法', '拍手三下，重複三次', '全班跟著教師拍手、跺腳，體會「重複」：同一組動作做很多次。'],
      [10, 'learn', '重複與換造型', '重複 10 次：移動、下一個造型', '示範「重複」積木讓小水母左右游、碰到邊緣就反彈；用兩個造型（畫兩張動作不一樣的小水母）做出游泳的感覺。'],
      [20, 'do', '小水母動起來', '點一下，小水母游來游去', '每人完成：點一下小水母，小水母重複移動並換造型；物品被點一下會出現或消失。低年級可以和夥伴一起做：高年級拼積木，低年級畫第二個造型、拍照上傳、測試好不好玩。'],
      [5, 'wrap', '動作秀', '每人秀一個動作', '編輯部裡輪流展示，說出用了哪一個積木。']
    ], '作品：小水母會重複移動並換造型。', 'iPad、畫紙'),
    P('CODE', '遊戲規則', 'Game Rules', ['我能說出好玩的遊戲需要什麼', '我能做出「碰到就得分」'], [
      [5, 'warm', '真人版遊戲', '到走廊玩一次：撿到紙球就得分', '到走廊玩真人版：一人當小水母，在 30 秒內撿起地上的紙球，撿到一顆，全班數一分。回教室討論這個遊戲的目標、規則、回饋。'],
      [10, 'learn', '碰到就得分', '如果碰到…就…；分數', '示範「如果小水母碰到垃圾 → 垃圾消失、分數加 1、播放聲音」。'],
      [20, 'do', '做出得分規則', '小水母清除海裡的垃圾', '每人完成碰撞得分，物品會隨機出現在新位置。進階：加入第二種物品（像闖關遊戲一樣越來越難）。'],
      [5, 'wrap', '交換試玩', '玩一下夥伴的遊戲', '互玩一分鐘。']
    ], '作品：遊戲能計分。', 'iPad、紙球', true),
    P('PUB', '字和聲音住進來', 'Words and Voices', ['我能正確輸入英文句子', '我能把錄音放進對的頁面'], [
      [5, 'warm', '打字熱身', '找到大寫鍵、句點、驚嘆號', '鍵盤小挑戰。'],
      [10, 'learn', '打字與放聲音', '字要清楚，聲音按鈕放哪裡', '示範輸入英文句子與加入錄音（操作由教師帶領）。'],
      [20, 'do', '每頁放上句子與錄音', '照著定稿單輸入', '每人把 8 頁打上句子、放進自己的錄音（低年級由高年級夥伴或副教陪著打字），對照定稿單校對拼字。'],
      [5, 'wrap', '點點看', '每個聲音都播得出來嗎？', '和夥伴互相測試。']
    ], '作品：8 頁文字與定稿單一致，錄音可播放。', 'iPad、定稿單'),
    P('PUB', '讓小水母動起來', 'Bring Jelly to Life', ['我能當動畫導演：決定小水母怎麼動', '我知道書裡哪些是我們做的、哪些是電腦幫忙的'], [
      [5, 'warm', '動畫導演試鏡', '站起來！用身體演出小水母的動作', '全班離開座位，教師說 swim、turn、jump、dance 並做動作，學生跟著演；每人想一想：我的小水母在封面或轉折頁，最適合哪一個動作？', { en: "Let's swim!" }],
      [10, 'learn', '我們畫，電腦幫忙動', '哪些是我們做的？哪些是電腦做的？', '教師在大螢幕示範：把一張學生手繪的小水母（Day 8 翻拍的全身站姿）交給 AI 動畫工具，選一個動作讓它動起來。工具由教師操作，學生不直接使用生成式 AI。和學生一起比較：畫、顏色、句子、聲音都是我們做的，讓圖動起來是電腦幫忙的；書的作者頁會寫清楚哪些是孩子做的、哪些是 AI 協助的。'],
      [20, 'do', '導演時間', '選動作 → 看成果 → 自己決定', '教師課前先把每個人的小水母做好三種動作；每人當導演，從三段裡選一段，用大拇指自己判斷「像不像我的小水母、和故事合不合」，不合就請教師換一個動作再試（最多三次）。滿意的那一段放進封面或轉折頁，每本書一段。等待的人和夥伴用三層提問卡互考，或為轉折頁加一個「出現」的簡單動態。'],
      [5, 'wrap', '首映會', '播放每個人會動的小水母', '投影大家的小水母動畫，大家說出小水母在做什麼（It can swim!）；護眼休息、存檔。', { pat: 'It can ___!' }]
    ], '作品：每本書一段小水母動畫，動作和故事相符；能說出選這個動作的理由，以及書裡哪些是自己做的、哪些是 AI 協助的。', 'iPad、教師電腦、大型觸控顯示器、小水母全身站姿照片')
  ]);

  day(11, '會唱歌的書', 'Singing Books', 3, [], '遊戲有計時與轉折；編輯部的書有主題曲，互相回饋', '有計時與轉折的遊戲、編輯部主題曲、Padlet 回饋', [
    P('CODE', '計時與過關', 'Timer and Win', ['我能用變數記錄分數和時間', '我能做出「分數到了就過關」'], [
      [5, 'warm', '倒數十秒', '全班一起倒數', '全班倒數 10 到 1，討論：遊戲有時間限制，會更緊張、更好玩。'],
      [10, 'learn', '變數與如果', '分數到 5 → 過關', '示範建立「分數」與「時間」兩個變數：時間每秒減 1；如果分數到 5，就說 Hooray! 並停止；時間到了還沒過關，就說 Try again!。', { pat: 'Hooray! Try again!' }],
      [20, 'do', '加上計時與過關', '30 秒內收集 5 個', '每人把計時與過關加進遊戲；主教與副教巡視，提醒分數要在遊戲開始時歸零。低年級和夥伴一起試玩、數分數。'],
      [5, 'wrap', '誰先過關', '互玩一分鐘', '和夥伴交換玩一分鐘，說出一個好玩的地方。']
    ], '作品：遊戲有分數、時間與過關訊息。', 'iPad'),
    P('CODE', '遊戲裡的轉折', 'Game Twist', ['我能讓遊戲像繪本一樣有轉折', '我能用「廣播」讓角色互相通知'], [
      [5, 'warm', '書和遊戲哪裡一樣', '繪本第 7 頁的轉折，遊戲也能有嗎？', '翻到示範書第 7 頁：Help! — I can help!。討論：遊戲玩到一半，也可以出現意想不到的事。', { book: 'read', at: 7 }],
      [10, 'learn', '廣播積木', '分數到 3 → 廣播「轉折」', '示範：分數到 3 時廣播「轉折」，背景換成另一個場景、出現一個需要幫忙的角色（像示範書被困住的小魚）。'],
      [20, 'do', '做出我們的轉折', '和自己書裡的第 7 頁一樣', '每人照自己書裡的第 7 頁，在遊戲裡做一個轉折：換背景、出現新角色，或物品變多。先和夥伴說說想法，再自己決定、完成。'],
      [5, 'wrap', '轉折預告', '說說看你們的轉折', '編輯部裡每人用一句話說出遊戲的轉折。']
    ], '作品：遊戲中有一個和書裡第 7 頁呼應的轉折。', 'iPad、自己的小假書'),
    P('PUB', '我們的書會唱歌', 'Our Book Song', ['我能從自己的故事裡選出歌詞', '我能跟著我們的歌唱出魔法句'], [
      [5, 'warm', '書也能唱歌嗎？', '魔法句唱起來是什麼樣子？', '全班用不同的節奏念示範書的魔法句（拍手、跺腳、像說唱），感受句子變成歌的感覺。'],
      [10, 'learn', '歌詞從書裡來', '魔法句當副歌，每一頁換的字當歌詞', '說明歌詞全部來自自己的書：魔法句當副歌、每頁換的那個字填進歌詞、結尾問句當最後一句；示範把示範書改成四行歌詞。每個編輯部投票選歌的感覺（開心、輕快、溫柔）。'],
      [20, 'do', '寫歌詞、做成歌、學唱', '每人貢獻一句，編輯部合成一首歌', '每人從自己的書選一句（通常是自己的魔法句），編輯部合成四到六行歌詞並定稿；教師用 AI 音樂工具把每個編輯部的歌詞做成一首歌（工具由教師操作，學生不直接使用），播放後跟著節奏邊唱邊做動作，討論要不要改一句。主題曲放進每個人書的第一頁，新書預告也用它。'],
      [5, 'wrap', '第一次合唱', '跟著我們的歌唱', '全班跟著主題曲合唱一次；作者頁加上作品標註：歌詞是孩子寫的，曲子是 AI 協助產生的。', { mic: 1 }]
    ], '作品：每個編輯部一首歌，每人貢獻一句（全部取自自己的書）；能跟著主題曲唱出魔法句。', 'iPad、教師電腦、喇叭'),
    P('PUB', '互評畫廊', 'Gallery Walk', ['我能在線上給具體又善意的回饋', '我能讀懂別人給我們的建議'], [
      [5, 'warm', '好回饋長這樣', '具體、善意、有幫助', '複習「兩顆星一個願望」和魔法書四顆星。', { qpp: 'stars' }],
      [10, 'learn', '線上畫廊', '在 Padlet 看夥伴的書並留言', '示範在 Padlet 版面上觀看每本書的截圖並留下回饋（教師事先建好版面）：用四顆星的說法寫，哪一顆星最亮、哪一顆還可以更亮。'],
      [20, 'do', '互評', '看兩本書，各留一則回饋', '每人至少回饋兩本書；教師即時瀏覽留言，引導寫得更具體。'],
      [5, 'wrap', '讀回饋', '我們收到什麼建議？', '每人讀回饋，圈出要採用的一項。']
    ], 'Padlet 留言：每人兩則，內容具體、語氣善意。', 'iPad、Padlet 版面')
  ]);

  day(12, '一本書兩個樣子', 'Two Kinds of Books', 3, [], '遊戲加上英語挑戰與說明畫面；特別頁完成，檢查紙本打樣', '有英語挑戰與說明畫面的遊戲、作者頁與版權頁、紙本打樣', [
    P('CODE', '英語小挑戰', 'English Challenge', ['我能在遊戲裡加入聽英語、點圖片的挑戰', '我能用自己錄的單字當題目'], [
      [5, 'warm', '聽到就點', '老師說單字，你指圖片', '教師說出書裡的老朋友單字，學生指向畫面上的圖。'],
      [10, 'learn', '聽音點圖', '播放單字 → 點對了得分', '示範：播放一個單字錄音，三個物品裡點對的那一個就得分、點錯就說 Try again!。'],
      [20, 'do', '加入英語挑戰', '用自己的聲音出三題', '每人錄自己書裡的三個老朋友單字，做成三題聽音點圖，並測試每一題都點得到。'],
      [5, 'wrap', '考考夥伴', '用你的題目考夥伴', '編輯部裡互考一題。']
    ], '作品：遊戲裡有三題用自己聲音出的聽音點圖。', 'iPad、耳機'),
    P('CODE', '開始與結束畫面', 'Start and End Screens', ['我能用英文寫遊戲說明', '我能做出開始和結束畫面'], [
      [5, 'warm', '遊戲怎麼玩？', '沒有說明，別人會玩嗎？', '玩一個沒有說明的範例遊戲，討論：玩的人需要知道什麼？'],
      [10, 'learn', '英文說明', 'Help Jelly! Tap the trash!', '示範開始畫面文字 Help Jelly! Tap the trash! 與結束訊息 Hooray!；也可以錄下自己的英文語音放進去。說明只用書裡學過的字。', { pat: 'Help Jelly! Tap the trash!' }],
      [20, 'do', '做開始與結束畫面', '一句英文說明、一個開始按鈕', '每人做開始畫面（遊戲名稱＋一句英文說明＋開始按鈕）與結束畫面；低年級畫按鈕、錄音，打字請夥伴或副教幫忙。'],
      [5, 'wrap', '存檔', '專案名稱：自己的名字加 game', '存檔。']
    ], '作品：遊戲有英文說明的開始畫面與結束畫面。', 'iPad'),
    P('PUB', '修訂與特別頁', 'Revise and Add', ['我能依回饋修訂作品', '我能完成作者頁、讀者挑戰頁與版權頁'], [
      [5, 'warm', '修訂清單', '今天要改的三件事', '每人寫下修訂清單。'],
      [10, 'learn', '特別頁怎麼做', '作者頁、讀者挑戰頁、版權頁', '示範三個特別頁：作者頁（作者頭像＋I am ___.＋自己的承諾句）、讀者挑戰頁（找小祕密＋三層提問）、版權頁（書名、作者、繪者、出版者、出版年月與作品標註：圖、句子、聲音是孩子做的，小水母動畫與主題曲的曲子是教師用 AI 工具協助的）。'],
      [20, 'do', '修訂＋特別頁', '改好自己的書，完成三個特別頁', '每人依回饋修訂自己的書，並完成三個特別頁；兩人合寫的書，作者頁放兩位作者。'],
      [5, 'wrap', '存檔', '修訂完成打勾', '存檔。']
    ], '作品：採用至少一項回饋完成修訂。', 'iPad、作者頭像照片、承諾句、三層提問卡'),
    P("PUB", "紙本打樣：我的書", "Print Proof", ["我知道紙本書和電子書不一樣的地方", "我能檢查自己這本書的打樣"], [
      [5, "warm", "一本書兩個樣子", "電子書會動會唱，紙本書可以翻、可以收藏", "投影一本書的電子版，再拿出教師用學校印表機印好的打樣，請學生說出兩個版本各自的好處。"],
      [10, "learn", "我的書的樣子", "每人一冊：12 頁", "說明每位小作家都會拿到一冊自己的紙本書（兩人合寫的書，兩人各一冊）：封面、作者頁、7 頁故事、讀者挑戰頁、版權頁，封底印 QR Code 連到會說話的電子書與遊戲。示範檢查打樣的三件事：顏色對不對、字有沒有太靠邊、QR Code 掃不掃得到。"],
      [20, "do", "檢查我的打樣", "有問題的地方貼上便利貼", "每人拿到自己這本書的打樣，用 iPad 掃 QR Code，對照電子書一頁一頁檢查，有問題的地方貼便利貼；檢查完和編輯部夥伴交換，再幫對方檢查一次。"],
      [5, "wrap", "第一次翻自己的書", "我的書，印出來了！", "每人翻一次自己的打樣，和夥伴交換讀一篇。"]
    ], "打樣檢查：三件事都檢查，問題標上頁碼。", "iPad、打樣（學校彩色印表機）、便利貼")
  ]);

  day(13, '試玩與預告', 'Play Test and Trailer', 3, [], '交換試玩、修好小蟲；新書預告與校對密室', '修好的遊戲、新書預告、校對清單', [
    P('CODE', '交換試玩', 'Play Test', ['我能當試玩員，給別組具體的回饋', '我能讀懂別組給我們的回饋'], [
      [5, 'warm', '試玩員守則', '輕輕點、先說一個讚、再說一個建議', '說明試玩員守則：先說一個好玩的地方，再說一個卡住的地方。'],
      [10, 'learn', '試玩回饋單', '好玩嗎？看得懂嗎？哪裡卡住？', '示範填寫「試玩回饋單」：三個問題各打勾，再寫或畫一個建議（低年級可以畫笑臉、畫箭頭）。'],
      [20, 'play', '兩組互測', '玩別組的遊戲，填回饋單', '編輯部裡兩兩交換 iPad 互測（各 8 分鐘），填好試玩回饋單交給作者。'],
      [5, 'wrap', '讀回饋', '我們收到什麼建議？', '每人讀回饋，圈出下一節要修的一項。']
    ], '試玩回饋單：每人收到兩項以上具體回饋。', 'iPad、試玩回饋單'),
    P('CODE', '一次改一個地方', 'Fix One Bug at a Time', ['我知道 bug 是什麼', '我能依回饋一次改一個地方，改完就測試'], [
      [5, 'warm', '找蟲時間', 'Bug 是什麼？', '說明除錯：找到問題，一次只改一個地方，改完馬上試。'],
      [10, 'learn', '除錯三步', '找到 → 改一個 → 試一次', '教師現場示範修一個常見的 bug（分數沒有歸零、角色跑出畫面），每改一處就按綠旗試一次。'],
      [20, 'do', '修好我們的遊戲', '照回饋單一項一項修', '每人依試玩回饋單修正，修好一項打一個勾；修完的人替遊戲藏一個小祕密角色（像繪本每頁藏的小魚）。'],
      [5, 'wrap', '我修好了…', '說出修好的一個 bug', '每人說出修好的一項。']
    ], '作品：回饋單上至少一項已修正並測試。', 'iPad、試玩回饋單'),
    P("PUB", "新書預告", "Book Trailer", ["我能用三個畫面介紹我的故事", "我能完成一支 15 秒的新書預告"], [
      [5, "warm", "預告是什麼", "用 15 秒讓人想看這個故事", "看一段教師自製的示範預告。"],
      [10, "learn", "三個鏡頭", "魔法句兩次 → 停在第 6 頁 → 用問號結尾", "示範用 iMovie 把三張畫面加上字卡與配音做成短片：先放兩頁魔法句，停在第 6 頁，不揭曉轉折，用一個問號結尾，讓人想翻開。第 10 天做好的小水母動畫可以放進來，背景音樂用編輯部的主題曲。"],
      [20, "do", "製作新書預告", "三張圖加一句話", "每人完成 15 秒新書預告，放進書的第一頁（兩人合寫的書一起做）。"],
      [5, "wrap", "預告時間", "在編輯部裡播放", "編輯部裡輪流播放，夥伴說：我最想看哪一頁？"]
    ], "作品：15 秒預告，有魔法句、停在轉折之前，用一句英文問句結尾。", "iPad（iMovie）"),
    P("PUB", "校對密室", "Proofreading Escape Room", ["我知道校對要檢查哪五件事", "我能幫夥伴找出要修的地方"], [
      [5, "warm", "密室任務", "找到 5 個錯，才拿得到出版鑰匙", "說明今天的密室：教師在示範書的電子版藏了 5 個錯（拼字、標點、聲音、圖片、頁序），全班找到 5 個就打開第一道鎖；發下校對清單。"],
      [10, "learn", "交叉校對", "自己的錯，自己最難發現", "說明編輯部裡兩兩交換校對的做法：一人讀、一人看，對照定稿單，在清單上記頁碼與問題。"],
      [20, "do", "交換校對", "校對夥伴的書，找出要修的地方", "兩兩交換 iPad 校對，每找到一個問題就在清單上記一格；清單交回給作者，作者確認後在作家護照上拿到「出版鑰匙」貼紙。"],
      [5, "wrap", "交回清單", "把清單交給作者", "交回清單，說一句 Thank you, editor!。", {"pat": "Thank you, editor!"}]
    ], "校對清單：五個項目都檢查並記錄。", "iPad、校對清單、鑰匙貼紙")
  ]);

  day(14, '帶著書去散步', 'Story Walk', 3, [], '遊戲做成 QR Code；帶著書讀給別人聽，最後一次校對', '遊戲 QR Code、讀者卡住的地方、定版的書', [
    P('CODE', '遊戲封面與作者', 'Game Cover and Credits', ['我能幫遊戲做一張封面', '我能寫出遊戲的作者與作品說明'], [
      [5, 'warm', '遊戲的封面', '一眼就想玩', '看幾個遊戲的縮圖：主角大、名字清楚。'],
      [10, 'learn', '封面與作品說明', '遊戲名稱、作者、哪些是我們做的', '示範做遊戲封面（小水母＋遊戲名稱），在說明欄寫作者（自己的英文名字）與作品說明：角色是我們畫的、聲音是我們錄的、程式是我們寫的。'],
      [20, 'do', '完成封面與說明', '做封面，寫作者與說明', '每人完成遊戲封面與說明（低年級打字請夥伴幫忙）；完成的人把遊戲從頭玩一次。'],
      [5, 'wrap', '遊戲展示牆', '投影大家的遊戲封面', '投影每個人的遊戲封面。']
    ], '作品：遊戲有封面、作者與作品說明。', 'iPad'),
    P('CODE', '分享遊戲與 QR Code', 'Share with a QR Code', ['我知道 QR Code 裡面藏著網址', '我能做出我們遊戲的 QR Code'], [
      [5, 'warm', 'QR Code 是什麼', '黑白小方塊裡藏著網址', '用 iPad 掃一個示範 QR Code。'],
      [10, 'learn', '分享專案', '遊戲連結變成 QR Code', '教師以自己管理的帳號分享每個人的專案並取得連結；示範把連結做成 QR Code 圖片。'],
      [20, 'do', '製作我們的 QR Code', '做好之後，互相掃掃看', '每人拿到自己的 QR Code 圖片並互掃測試，寫一句英文說明 Scan and play!', { pat: 'Scan and play!' }],
      [5, 'wrap', '交給數位出版教師', 'QR Code 要放在書的後頁', '把 QR Code 圖片交給數位出版教師，出版日放進書的後頁。']
    ], '作品：QR Code 能開啟自己的遊戲。', 'iPad'),
    P('PUB', '故事散步', 'Story Walk', ['我能帶著電子書，把我的書讀給別人聽', '我能用三層提問考聽眾，並記下讀者卡住的地方'], [
      [5, 'warm', '三層提問', '用手指、用一個字、用一整句', '用示範書第 2 頁示範三層提問：Where is the bag?（指一指）、What is it?（一個字）、What does Jelly say?（整句）。每人在「三層提問卡」替自己書裡的兩頁寫好三個問題。', { qpp: 'q3' }],
      [10, 'move', '找到我們的角落', '帶著 iPad 到自己的角落，先合讀一次', '各編輯部帶著存好電子書的 iPad 到指定角落（樹下、穿堂、司令台邊…）站定，每人播放自己的書，跟著錄音讀一次。'],
      [20, 'share', '故事交換', '讀給來訪的夥伴聽，再考考他們', '編輯部輪流互訪（7 個部，有一部當兩次主人）：主人部每人翻自己的電子書讀給一位客人聽，再挑兩頁用三層提問考客人；客人回答後說一句 I like your ___.。作者記下讀者卡住的地方（字看不清楚、聲音太小、哪一頁看不懂）。每 6 分鐘換一站，共三站。', { pat: 'I like your ___.' }],
      [5, 'wrap', '回教室', '喝水，交出讀者卡住的地方', '回教室；每人說出一個讀者卡住的地方，寫進修訂清單。']
    ], '口語觀察：能完整朗讀；能提出三層提問；記下聽眾在指認、單字、句子三層的回答情形與讀者卡住的地方。', 'iPad（存好電子書）、三層提問卡（學習單 6）、校對清單', true),
    P('PUB', '全書校對（二）', 'Proofreading 2', ['我能依清單一項一項修訂', '我能確認我的書可以出版了'], [
      [5, 'warm', '眼睛休息操', '到走廊看遠方、轉轉眼睛', '到走廊遠眺，做護眼操。'],
      [10, 'learn', '怎麼修', '一項一項改，改完打勾', '示範依校對清單與故事散步時讀者卡住的地方，一項一項修訂。'],
      [20, 'do', '最後修訂', '完成所有修訂', '每人修訂；主教與副教逐頁終審英文文字。'],
      [5, 'wrap', '定版', '我們的書定版了', '宣布每一本書定版。']
    ], '作品：清單所列問題全部修訂完成。', 'iPad、校對清單')
  ]);

  day(15, '魔法書出版日', 'Publish Day', 3, [], '遊戲住進書裡，出版紙本與電子版，全班共讀', '每人一本英語電子繪本（含遊戲 QR Code，Lv5）、每人一冊紙本送印、作者頁 AI 標示、營隊自評', [
    P('CODE', '遊戲試玩會', 'Game Time', ['我能用一句英文介紹我們的遊戲', '我能給別組的遊戲一個讚美'], [
      [5, 'warm', '試玩約定', '輕輕點、給讚美', '說明輪替方式。'],
      [10, 'share', '我的遊戲怎麼玩', '每人 30 秒介紹', '每人用一句英文加中文介紹自己遊戲的玩法（編輯部內輪流）。'],
      [20, 'play', '輪流試玩', '掃 QR Code 玩每一組的遊戲', '每人用自己的 iPad 輪流試玩，在回饋牆貼上讚美貼紙。'],
      [5, 'wrap', '最想再玩', '投票選最想再玩的遊戲', '每人投一票，說出原因。']
    ], '口語觀察與回饋牆：能介紹玩法並給予讚美。', 'iPad、回饋牆、貼紙'),
    P('CODE', '遊戲住進書裡', 'Games in the Book', ['我能掃電子書後頁的 QR Code 打開我們的遊戲', '我能說出我學會的程式概念'], [
      [5, 'warm', '最後一次掃描', '書後頁的 QR Code 掃得到嗎？', '每人用自己的 iPad 掃書後頁的 QR Code（紙本打樣或電子書）。'],
      [10, 'learn', '最後檢查', '打得開、玩得動、有說明', '說明最後檢查三件事：QR Code 打得開、是最新版、開始畫面有英文說明。'],
      [20, 'do', '最後測試與修正', '每一組的遊戲都試一次', '每人在自己的 iPad 上把編輯部每一本書後頁的遊戲都試一次，發現問題當場回報；資訊教師更新分享版本。'],
      [5, 'wrap', '程式回顧', '我學會了…', '每人說一項學會的程式概念（重複、如果、廣播、變數）。']
    ], '實作觀察：每個人的 QR Code 都能開啟最新版遊戲；能說出一項程式概念。', 'iPad、電子書'),
    P('PUB', '出版', 'Publish!', ['我能把遊戲 QR Code 放進書的後頁', '我能用自己的 iPad 打開我們出版的書'], [
      [5, 'warm', '最後一塊拼圖', '把遊戲頁放進書裡', '投影全書目前的樣子。'],
      [10, 'learn', '遊戲頁', '書的後頁：Scan and play!', '示範把自己遊戲的 QR Code 放進書的封底，旁邊寫 Scan and play!；封底還有聽故事的 QR Code。'],
      [20, 'do', '放入 QR Code 與匯出', '完成遊戲頁，全書匯出', '每人把自己的 QR Code 放進書的後頁；教師匯出每一本書的電子版並產生閱讀連結，每人用自己的 iPad 開啟確認；每一本書的紙本檔案送印。'],
      [5, 'wrap', '出版了！', '我們做到了！', '作家護照蓋上「Lv5 出版作家」，全班歡呼。', { mic: 1, pat: 'We did it!' }]
    ], '作品：全書可正常開啟，QR Code 可掃描。', 'iPad、投影'),
    P('PUB', '魔法共讀', 'Read Together', ['我能讀完我們一起做的書', '我能說出我的書想告訴讀者什麼'], [
      [5, 'warm', '找個舒服的位置', '樹下，或教室的一個角落', '到樹下或教室安靜的角落。'],
      [10, 'share', '共讀我們的書', '從封面讀到 The End', '每人用自己的 iPad 打開書，兩人一組共讀，聽每一章的錄音；讀完一章，就用三層提問互考一題。', { qpp: 'q3' }],
      [20, 'do', '預想、行動、反思', '我做了哪些決定？', '每人說出自己的書在說什麼：為什麼小水母會認錯、哪裡用了 AI、讀者看了會有什麼感受，以及自己做了哪些決定、下次想怎麼改；用自己的魔法句換一個字，說一句書裡沒有的新句子（創意重組）；和同學交換水母卡，收集全班的小水母；完成營隊自評表，再讀一次自己的承諾。', {}],
      [5, 'wrap', '謝謝小星球', '跟小星球說再見', '回到 3D 小星球，全班說 Thank you!', { pat: 'Thank you! See you!' }]
    ], '營隊自評表；每人能說出自己的書想告訴讀者什麼、哪裡用了 AI，以及自己做了哪些決定。', 'iPad、點數卡、水母卡、營隊自評表', true)
  ]);

  /* 每一節練到的 SEL 能力（依節次名稱，對照 MP.SEL；每天最後一節另有大拇指回顧＝自我覺察） */
  var SELTAG = {
    "小水母在找誰？": ["rel"],
    "小水母的心事": ["so"],
    "真照片偵探": ["dec"],
    "會說話的光": ["aw", "rel"],
    "你的心情是什麼？": ["aw", "so"],
    "小水母的心情": ["so"],
    "海底走一走": ["mg"],
    "垃圾也有臉": ["so"],
    "真朋友，假朋友": ["so"],
    "故事的六個決定": ["dec"],
    "救命！我可以幫忙": ["dec", "rel"],
    "翻頁測試": ["rel", "so"],
    "寫第 2 到第 6 頁": ["mg"],
    "轉折與最後的問題": ["dec"],
    "放大打稿": ["mg"],
    "描邊和剪影": ["mg"],
    "朗讀小水母": ["aw", "mg"],
    "會變暗的海": ["mg"],
    "角色、垃圾和躲起來的朋友": ["so", "rel"],
    "封面與完稿": ["aw", "mg"],
    "錄音棚": ["aw", "mg"],
    "Scratch 初體驗": ["rel"],
    "畫作數位化": ["mg"],
    "遊戲規則": ["rel"],
    "遊戲裡的轉折": ["dec"],
    "讓小水母動起來": ["dec"],
    "我們的書會唱歌": ["rel", "dec"],
    "交換試玩": ["rel"],
    "互評畫廊": ["rel"],
    "修訂與特別頁": ["dec"],
    "紙本打樣：我的書": ["so"],
    "一次改一個地方": ["mg"],
    "新書預告": ["so"],
    "校對密室": ["rel"],
    "遊戲試玩會": ["rel"],
    "故事散步": ["so", "rel"],
    "全書校對（二）": ["mg"],
    "出版": ["dec"],
    "魔法共讀": ["aw", "dec"]
  };
  D.forEach(function (d) { d.periods.forEach(function (p, i) { p.sel = (SELTAG[p.zh] || []).slice(); if (i === 3 && p.sel.indexOf('aw') < 0) p.sel.push('aw'); }); });
  MP.DAYS = D;
  MP.PHASES = [
    null,
    { n: 1, zh: '探索與寫作', en: 'Explore & Write', days: 'Day 1–5', color: '#ff7f9c', e: '🔎', txt: '看真實照片學單字、讀小水母的故事，為自己的書做六個決定，畫縮圖、摺 8 頁小假書，請讀者測試' },
    { n: 2, zh: '畫圖與發聲', en: 'Paint & Voice', days: 'Day 6–8', color: '#ffa63d', e: '🎨', txt: '寫好 8 頁英文，打稿、描邊、上色，讓光說出心情；錄下自己的朗讀，原畫翻拍，走進 Scratch' },
    { n: 3, zh: '製作與出版', en: 'Make & Publish', days: 'Day 9–15', color: '#5b8cff', e: '📱', txt: '做成會說話、會動、會唱的電子書與紙本書，完成英語小遊戲，故事散步後出版' }
  ];
  /* 教室掌控：60 節都用同一套做法（115.12.29 管理者：「看起來很專業，但是其實很好操作、好掌控」）
     依據：Emmer, Evertson, & Anderson (1980)、Simonsen et al. (2008)；教師照著做，不用每一節重新設計。 */
  MP.OPS = [
    { e: '🔔', zh: '開始', how: '上課前 5 分鐘：主教開好這一節的簡報；副教把材料籃放到各編輯部，iPad 螢幕朝下放在座位上。鐘響按下簡報右上角的計時器，第一個活動開始。' },
    { e: '✋', zh: '收心', how: '主教舉手說 One, two, three, eyes on me!，學生回 One, two, eyes on you!，停手、看老師、iPad 螢幕朝下。全營隊只用這一個訊號，四位教師都一樣。' },
    { e: '⏱️', zh: '換步驟', how: '按 → 換到下一步，再按一次計時器。每一步開頭只交代三件事：做什麼、做多久、做完放哪裡。計時器變紅就收。' },
    { e: '🧺', zh: '材料', how: '每個編輯部一個材料籃，籃子裡的東西每天一樣（畫材、句型條、作品資料夾）；由編輯部裡年級最高的同學拿、還。' },
    { e: '📱', zh: 'iPad', how: '每人一台、貼座號。螢幕朝下代表聽老師說；簡報出現 QR Code 才拿起來掃；下課前放回充電車。' },
    { e: '🐬', zh: '音量', link: '../sleepy-dolphin/', how: '做一做時在大螢幕旁開「睡覺的海豚」音量小幫手：海豚醒來代表太大聲，全班降低音量讓牠再睡著，教師不用一直提醒。錄音的節次先關掉。' },
    { e: '⭐', zh: '點數卡', how: '每節收尾，出口卡做到的同學在點數卡貼一格。每天約 5 位同學換一份獎勵文具，由主教與副教依當天的點數與進步情形決定。' },
    { e: '🙋', zh: '卡住時', how: '先問編輯部的夥伴，還不會再舉手；副教先過去，主教留在全班看得到的位置。' },
    { e: '⏳', zh: '時間不夠', how: '收尾一定保留（英語課是遊戲二的最後一分鐘，每人說一句）。做一做沒完成的放進作品資料夾，下一節或隔天同一科接著做；學一學可以只示範一次。' },
    { e: '🤝', zh: '下課後', how: '主教與副教花 5 分鐘交接：誰沒完成、誰需要幫忙、明天先準備什麼，寫在共用表單。' }
  ];
  MP.OPSWHY = '每一節都用同一套開始、收心、換步驟與收尾的做法，學生很快就知道下一步要做什麼，教師也能把力氣放在教學上。研究指出，學年初就清楚教導並一致執行例行程序的教師，整學期的班級秩序較好（Emmer, Evertson, & Anderson, 1980）；有實證支持的班級經營做法，包括建立可預測的結構與例行程序、教導並提醒期望行為、讓學生有大量可觀察的參與機會，以及肯定適當行為（Simonsen et al., 2008）。';
  /* 每一步的時鐘時間：第 i 節（0 起算）→ ['13:10–13:15', …] */
  MP.clock = function (i, steps) {
    var t = MP.camp.times[i].split('–')[0].split(':'), m = (+t[0]) * 60 + (+t[1]);
    var f = function (x) { return Math.floor(x / 60) + ':' + ('0' + (x % 60)).slice(-2); };
    return steps.map(function (s) { var a = m; m += s.m; return f(a) + '–' + f(m); });
  };
  /* 教學說明拆成一步一步（以句號、分號分開，括號與引號裡的不拆） */
  MP.acts = function (s) {
    var out = [], d = 0, cur = '';
    Array.from(s).forEach(function (ch) {
      if ('「（('.indexOf(ch) >= 0) d++;
      if ('」）)'.indexOf(ch) >= 0) d = Math.max(0, d - 1);
      cur += ch;
      if (d === 0 && (ch === '。' || ch === '；')) { out.push(cur.replace(/[。；]$/, '').trim()); cur = ''; }
    });
    if (cur.trim()) out.push(cur.trim());
    return out.filter(Boolean);
  };
  /* 教材教具拆成準備清單 */
  MP.prep = function (s) { return s.split(/、(?![^（(]*[）)])/).map(function (x) { return x.trim(); }).filter(Boolean); };
  /* 一天要準備的東西（四節合併、不重複） */
  MP.dayPrep = function (d) {
    var L = [], base = function (x) { return x.replace(/（.*$/, ''); };
    d.periods.forEach(function (p) { MP.prep(p.mat).forEach(function (x) { var k = -1; L.forEach(function (y, i) { if (base(y) === base(x)) k = i; }); if (k < 0) L.push(x); else if (x.length > L[k].length) L[k] = x; }); });
    return L;
  };

  MP.KIND = {
    warm: { zh: '暖身', e: '🌤️', c: '#ffb703' }, learn: { zh: '學一學', e: '💡', c: '#5b8cff' }, 'do': { zh: '做一做', e: '✋', c: '#22b8a0' },
    play: { zh: '玩一玩', e: '🎮', c: '#b07bff' }, move: { zh: '動一動', e: '🏃', c: '#3fbf6f' }, share: { zh: '分享', e: '💬', c: '#ff7f9c' }, wrap: { zh: '收尾', e: '⭐', c: '#ff9f43' }
  };

  /* 評量規準（四個面向 × 三個等級） */
  MP.RUBRIC = [
    { k: '英語表達', a: '能獨立、清楚、有感情地朗讀自己的句子，並能換一個字說出書裡沒有的新句子', b: '在提示下能讀出自己的句子，大致清楚', c: '需要帶讀才能讀出句子' },
    { k: '故事設計（QPP 四顆星）', a: '全書只用一個魔法句，轉折頁不需新句型就讓人想開口，每頁都有小祕密與三層提問', b: '四顆星做到三顆', c: '在協助下完成 8 頁，四顆星做到一、兩顆' },
    { k: '美感創作', a: '畫面構圖有變化，角色前後一致，轉折頁有明顯對比，能用色彩表現情緒', b: '能完成 8 頁與封面，角色大致一致', c: '需要協助才能完成頁面' },
    { k: '數位製作', a: '能獨立完成圖、文、聲音的配置並主動校對', b: '在示範後能完成配置', c: '需要同伴或教師協助操作' },
    { k: '社會情緒學習與媒體 AI 素養（SEL／MAIL）', a: '能如實說出自己的學習狀況並主動調整；回饋時先說優點再給具體建議；能分辨真的與 AI 做的並說出理由，在作者頁標示 AI 協助的地方；能說出自己做了哪些決定', b: '能完成自己的書、參與回饋，能說出一張圖是不是 AI 做的', c: '在提醒下參與小組工作與回饋' }
  ];

  /* 教材教具與獎勵品申請清單（一班 20 人、5 個編輯部；單價是估價，申請前請以廠商報價為準）
     cat：mat 教學材料費｜print 印刷費｜prize 學生獎勵品；days：用到的日子 */
  /* 附件2、附件3 的用途說明要寫「單元名稱」（116 年說明會手冊）：每一項用在哪幾個單元 */
  MP.UNITNAME = { "01": "魔法書開箱與英雄單字", "02": "寫我的魔法書與錄音棚", "03": "角色設計與小假書", "04": "繪本原畫與封面", "05": "英雄進遊戲", "06": "我的英語小遊戲", "07": "會說話的電子書", "08": "校對與出版" };
  MP.MATUNITS = {"兒童耳機麥克風": "02、05、06、07", "iPad 繪圖觸控筆": "04、05", "平板俯拍支架": "07", "LED 補光燈": "07", "厚畫紙 A4 300 磅": "04", "四開圖畫紙": "03", "粉蠟筆 24 色": "03、04", "色鉛筆 24 色": "03、04", "彩色筆 24 色": "03、04", "黑色防水簽字筆組": "03、04", "我的英語繪本精裝本": "08", "我的英語繪本平裝本": "08", "影印費（學習單、作家護照與表單）": "all", "觸控筆替換筆尖": "04、05"};
  MP.unitText = function (u) { if (u === "all") return "01 至 08"; return u ? u.split("、").map(function (k) { return k + " " + MP.UNITNAME[k]; }).join("、") : ""; };
  MP.MAT = [
    ["mat", "兒童耳機麥克風", "英語朗讀錄音、遊戲角色配音及有聲書聆聽使用；5 個編輯部各 1 副，另備 1 副，共 6 副。頭戴式、降噪收音、限制音量，接頭依學校 iPad 型號（USB-C 或 Lightning）", 6, "副", 500, "2–15"],
    ["mat", "iPad 繪圖觸控筆", "繪本線稿上色、修圖及繪製遊戲角色使用；5 個編輯部各 1 支，共 5 支。iPad 專用，具防手掌誤觸及傾斜感應功能，購買前核對學校 iPad 型號", 5, "支", 900, "6–15"],
    ["mat", "平板俯拍支架", "固定 iPad 翻拍學生原畫，製作電子繪本使用；設 2 個翻拍站，20 人分兩站輪流，每站 10 人", 2, "組", 600, "8–9"],
    ["mat", "LED 補光燈", "翻拍學生原畫時補光，使光線均勻、畫面清晰；2 個翻拍站各 1 盞", 2, "盞", 600, "8–9"],
    ["mat", "厚畫紙 A4 300 磅", "繪製繪本原畫與封面使用；20 人 × 每人 5 張，另備 5 張，共 105 張", 105, "張", 6, "5–8"],
    ["mat", "四開圖畫紙", "角色設計草圖及表情練習使用；20 人 × 每人 1 張，另備 5 張，共 25 張", 25, "張", 4, "1–5"],
    ["mat", "粉蠟筆 24 色", "繪本上色、蠟筆排水及拓印技法使用；5 個編輯部各 1 盒，共 5 盒", 5, "盒", 130, "1–8"],
    ["mat", "色鉛筆 24 色", "分鏡繪製及繪本上色使用；5 個編輯部各 1 盒，共 5 盒", 5, "盒", 160, "3–8"],
    ["mat", "彩色筆 24 色", "角色設計、表情練習及作者頭像繪製使用；5 個編輯部各 1 盒，共 5 盒", 5, "盒", 150, "1–5"],
    ["mat", "黑色防水簽字筆組", "繪本描邊及表情繪製使用；20 人每 2 人 1 組，共 10 組，每組含 0.5 mm 與 0.8 mm 各 1 支", 10, "組", 40, "1–8"],
    ["mat", "觸控筆替換筆尖", "觸控筆耗材，磨損時更換使用；1 包（4 入）", 1, "包", 300, "6–15"],
    ["print", "我的英語繪本精裝本", "學生自編作品，非採購圖書；學生每人 1 冊共 20 冊（兩人合寫者各 1 冊），學校圖書室典藏 2 冊，共 22 冊。A5 橫式、全彩、12 頁、精裝硬殼封面，由印刷廠數位印刷", 22, "冊", 370, "15"],
    ["print", "我的英語繪本平裝本", "學生自編作品，非採購圖書；授課教師 4 冊，贈閱備用 5 冊，共 9 冊。A5 橫式、全彩、12 頁、平裝騎馬釘，由印刷廠數位印刷", 9, "冊", 90, "15"],
    ["print", "影印費（學習單、作家護照與表單）", "學習單、作家護照、出口卡及試玩回饋單影印；黑白 750 張 × 1 元、彩色 100 張 × 5 元，共 1,250 元。碳粉匣、資料影印與印刷費視為同一項，未重複編列", 1, "批", 1250, "1–15"],
    ["prize", "獎勵文具", "每份 50 元，每日約獎勵 5 位學生，共 15 天（5 份 × 15 天＝75 份）；依點數卡、互評與試玩回饋表現發給", 75, "份", 50, "1–15"],
    ["prize", "標籤機獎勵卡用紙", "標籤機專用貼紙用紙（數捲），製作學生點數卡、進度貼紙與讚美貼紙；依 20 人估價 2,000 元", 1, "批", 2000, "1–15"],
    ["misc", "作品資料夾", "每人一個：原畫、小假書、學習單", 20, "個", 20, "1–15"],
    ["misc", "學生文具組", "每人一組（2B 鉛筆、軟橡皮、兒童安全剪刀、口紅膠），計畫編列、不由學生自備", 20, "組", 60, "1–15"],
    ["misc", "冷氣使用費", "上課教室 15 天的冷氣電費，依實核支（手冊：冷氣使用費納入雜支項下核實編列）", 1, "式", 603, "1–15"],
    ["misc", "運費", "材料與繪本寄送", 1, "式", 300, "15"]
  ].map(function (a) { return { cat: a[0], name: a[1], spec: a[2], qty: a[3], unit: a[4], price: a[5], days: a[6], units: MP.MATUNITS[a[1]] || "", sum: a[3] * a[5] }; });
  /* 經費申請表（國教署線上表單的項目）：[經費項目, 單價, 數量, 單位, 說明, 備註]；單價 null＝由附件或公式算出 */
  MP.FORM = [
    ["鐘點費A（藝師有傳統藝師）", 1500, 0, "節", "", ""],
    ["鐘點費B（專家學者）", 800, 0, "節", "", ""],
    ["鐘點費C（一般師資）", 486, 60, "節", "(60)節：60 節 × 每節 1 位講師", ""],
    ["鐘點費D（助理講師）", 243, 120, "節", "(120)節：60 節 × 每節 2 位助理講師", "16名以上學生至多由1位講師搭配2位助理講師"],
    ["補充保費", null, 1, "式", "以講師及助理講師(助教)補充保費合計2.11%計算。", ""],
    ["勞保及勞退費", 0, 0, "式", "本校教師，免列", ""],
    ["學生活動交通費", 0, 0, "", "在校內上課，免列", ""],
    ["保險費", 30, 20, "人", "營隊期間學生平安保險，共 20 人，依實際人數核實投保", "依實核支"],
    ["代理教師或非公教人員保險費", 33, 2, "人", "營隊期間代理教師及非公教人員保險，共 2 人，依實際人數核實投保", "依實核支"],
    ["教學材料費", null, 1, "批", "詳附件2：課程教具、繪畫用紙及畫材等 11 項", ""],
    ["印刷費", null, 1, "批", "詳附件3：學生自編英語繪本 31 冊、學習單及表單影印", ""],
    ["非偏遠地區學校弱勢學生午餐費", 120, 45, "個", "(15)天：3 位弱勢學生 × 15 天 × 每餐 120 元，依實際錄取人數核實", "不逾總核定經費 30%"],
    ["講師(含助教)午餐費", 120, 45, "個", "(15)天：3 位講師（含助教）及承辦人員 × 15 天 × 每餐 120 元", "得在總核定經費不變下編列"],
    ["學生獎勵品", null, 1, "式", "獎勵文具 3,750 元（每份 50 元 × 每日 5 位 × 15 天）、標籤機獎勵卡用紙 2,000 元", "依實核支"],
    ["行政費", 40, 0, "節", "不編", ""],
    ["雜支", null, 1, "式", "資料夾、文具用品、冷氣使用費及運費", "不逾總核定經費 10%，依實核支"]
  ];
  MP.FORMCAP = 103000; /* 方案三 60 節：每班最高核定金額 */
  MP.MATCAT = { mat: '教學材料費（教材教具）', print: '印刷費', prize: '學生獎勵品', misc: '雜支（文具用品、紙張、資料夾、運費、冷氣使用費）' };
  MP.MATCAP = 42000; /* 方案三 60–69 節：每班教學材料費上限（每班總經費上限 103,000 元） */

  /* 課綱對應（每一條都用 tools/check_standards.py 和國教院公布的原文逐字比對過；要改先改這裡再跑一次檢查）
     src：g 總綱｜e 英語文領綱｜a 藝術領綱｜i 議題融入說明手冊 */
  MP.STD = /*STD*/{
    "general": [
      {"c": "E-A1", "t": "具備良好的生活習慣，促進身心健全發展，並認識個人特質，發展生命潛能。", "src": "g"},
      {"c": "E-A3", "t": "具備擬定計畫與實作的能力，並以創新思考方式，因應日常生活情境。", "src": "g"},
      {"c": "E-B1", "t": "具備「聽、說、讀、寫、作」的基本語文素養，並具有生活所需的基礎數理、肢體及藝術等符號知能，能以同理心應用在生活與人際溝通。", "src": "g"},
      {"c": "E-B2", "t": "具備科技與資訊應用的基本素養，並理解各類媒體內容的意義與影響。", "src": "g"},
      {"c": "E-B3", "t": "具備藝術創作與欣賞的基本素養，促進多元感官的發展，培養生活環境中的美感體驗。", "src": "g"},
      {"c": "E-C1", "t": "具備個人生活道德的知識與是非判斷的能力，理解並遵守社會道德規範，培養公民意識，關懷生態環境。", "src": "g"},
      {"c": "E-C2", "t": "具備理解他人感受，樂於與人互動，並與團隊成員合作之素養。", "src": "g"}
    ],
    "core": [
      {"c": "英-E-A1", "t": "具備認真專注的特質及良好的學習習慣，嘗試運用基本的學習策略，強化個人英語文能力。", "src": "e"},
      {"c": "英-E-B1", "t": "具備入門的聽、說、讀、寫英語文能力。在引導下，能運用所學、字詞及句型進行簡易日常溝通。", "src": "e"},
      {"c": "英-E-B2", "t": "具備使用各種資訊科技媒材進行自我學習的能力，以增進英語文聽說讀寫綜合應用能力及文化習俗之理解。", "src": "e"},
      {"c": "英-E-C2", "t": "積極參與課內英語文小組學習活動，培養團隊合作精神。", "src": "e"},
      {"c": "藝-E-A1", "t": "參與藝術活動，探索生活美感。", "src": "a"},
      {"c": "藝-E-B1", "t": "理解藝術符號，以表達情意觀點。", "src": "a"},
      {"c": "藝-E-B2", "t": "識讀科技資訊與媒體的特質及其與藝術的關係。", "src": "a"},
      {"c": "藝-E-C1", "t": "識別藝術活動中的社會議題。", "src": "a"},
      {"c": "藝-E-C2", "t": "透過藝術實踐，學習理解他人感受與團隊合作的能力。", "src": "a"}
    ],
    "engPerf": [
      {"c": "1-Ⅱ-7", "t": "能聽懂課堂中所學的字詞。", "src": "e", "st": 2},
      {"c": "2-Ⅱ-6", "t": "能以正確的發音及適切的語調說出簡易句型的句子。", "src": "e", "st": 2},
      {"c": "4-Ⅱ-4", "t": "能臨摹抄寫課堂中所學的句子。", "src": "e", "st": 2},
      {"c": "5-Ⅱ-3", "t": "能以正確的發音及適切的速度朗讀簡易句型的句子。", "src": "e", "st": 2},
      {"c": "6-Ⅱ-2", "t": "積極參與各種課堂練習活動。", "src": "e", "st": 2},
      {"c": "1-Ⅲ-6", "t": "能聽懂課堂中所學的字詞。", "src": "e", "st": 3},
      {"c": "2-Ⅲ-9", "t": "能以正確的發音及適切的語調說出簡易句型的句子。", "src": "e", "st": 3},
      {"c": "4-Ⅲ-5", "t": "能正確使用大小寫及簡易的標點符號。", "src": "e", "st": 3},
      {"c": "4-Ⅲ-6", "t": "能書寫課堂中所學的句子。", "src": "e", "st": 3},
      {"c": "5-Ⅲ-5", "t": "能以正確的發音及適切的速度朗讀簡易句型的句子。", "src": "e", "st": 3},
      {"c": "6-Ⅲ-2", "t": "樂於參與課堂中各類練習活動，不畏犯錯。", "src": "e", "st": 3},
      {"c": "9-Ⅲ-2", "t": "能將事件依故事的發展加以排序。", "src": "e", "st": 3}
    ],
    "engCont": [
      {"c": "Ac-Ⅱ-3", "t": "第二學習階段所學字詞。", "src": "e", "st": 2},
      {"c": "B-Ⅱ-1", "t": "第二學習階段所學字詞及句型的生活溝通。", "src": "e", "st": 2},
      {"c": "Ac-Ⅲ-4", "t": "國小階段所學字詞（能聽、讀、說300字詞，其中必須拼寫180字詞）。", "src": "e", "st": 3},
      {"c": "Ad-Ⅲ-1", "t": "簡易標點符號。", "src": "e", "st": 3},
      {"c": "Ad-Ⅲ-2", "t": "簡易、常用的句型結構。", "src": "e", "st": 3},
      {"c": "Ae-Ⅲ-2", "t": "繪本故事、兒童短劇。", "src": "e", "st": 3},
      {"c": "D-Ⅲ-2", "t": "故事發展的排序。", "src": "e", "st": 3}
    ],
    "artPerf": [
      {"c": "1-Ⅱ-2", "t": "能探索視覺元素，並表達自我感受與想像。", "src": "a", "st": 2},
      {"c": "1-Ⅱ-3", "t": "能試探媒材特性與技法，進行創作。", "src": "a", "st": 2},
      {"c": "1-Ⅱ-6", "t": "能使用視覺元素與想像力，豐富創作主題。", "src": "a", "st": 2},
      {"c": "2-Ⅱ-5", "t": "能觀察生活物件與藝術作品，並珍視自己與他人的創作。", "src": "a", "st": 2},
      {"c": "1-Ⅲ-2", "t": "能使用視覺元素和構成要素，探索創作歷程。", "src": "a", "st": 3},
      {"c": "1-Ⅲ-3", "t": "能學習多元媒材與技法，表現創作主題。", "src": "a", "st": 3},
      {"c": "1-Ⅲ-6", "t": "能學習設計思考，進行創意發想和實作。", "src": "a", "st": 3},
      {"c": "3-Ⅲ-5", "t": "能透過藝術創作或展演覺察議題，表現人文關懷。", "src": "a", "st": 3}
    ],
    "artCont": [
      {"c": "視E-Ⅱ-1", "t": "色彩感知、造形與空間的探索。", "src": "a", "st": 2},
      {"c": "視E-Ⅱ-2", "t": "媒材、技法及工具知能。", "src": "a", "st": 2},
      {"c": "視E-Ⅱ-3", "t": "點線面創作體驗、平面與立體創作、聯想創作。", "src": "a", "st": 2},
      {"c": "視E-Ⅲ-1", "t": "視覺元素、色彩與構成要素的辨識與溝通。", "src": "a", "st": 3},
      {"c": "視E-Ⅲ-2", "t": "多元的媒材技法與創作表現類型。", "src": "a", "st": 3},
      {"c": "視E-Ⅲ-3", "t": "設計思考與實作。", "src": "a", "st": 3}
    ],
    "issue": [
      {"c": "環E1", "t": "參與戶外學習與自然體驗，覺知自然環境的美、平衡、與完整性。", "src": "i", "g": "環境教育"},
      {"c": "環E2", "t": "覺知生物生命的美與價值，關懷動、植物的生命。", "src": "i", "g": "環境教育"},
      {"c": "環E16", "t": "了解物質循環與資源回收利用的原理。", "src": "i", "g": "環境教育"},
      {"c": "環E17", "t": "養成日常生活節約用水、用電、物質的行為，減少資源的消耗。", "src": "i", "g": "環境教育"},
      {"c": "資E3", "t": "應用運算思維描述問題解決的方法。", "src": "i", "g": "資訊教育"},
      {"c": "資E5", "t": "使用資訊科技與他人合作產出想法與作品。", "src": "i", "g": "資訊教育"},
      {"c": "資E6", "t": "認識與使用資訊科技以表達想法。", "src": "i", "g": "資訊教育"},
      {"c": "資E9", "t": "利用資訊科技分享學習資源與心得。", "src": "i", "g": "資訊教育"},
      {"c": "資E12", "t": "了解並遵守資訊倫理與使用資訊科技的相關規範。", "src": "i", "g": "資訊教育"},
      {"c": "戶E1", "t": "善用教室外、戶外及校外教學，認識生活環境（自然或人為）。", "src": "i", "g": "戶外教育"},
      {"c": "戶E3", "t": "善用五官的感知，培養眼、耳、鼻、舌、觸覺及心靈對環境感受的能力。", "src": "i", "g": "戶外教育"},
      {"c": "閱E12", "t": "培養喜愛閱讀的態度。", "src": "i", "g": "閱讀素養教育"},
      {"c": "國E12", "t": "觀察生活中的全球議題，並構思生活行動策略。", "src": "i", "g": "國際教育"}
    ]
  }/*END*/;


  /* 115.12.29 核心架構：MAIL 為核心理念、SEL 為故事主題、英語為學習媒介、數位繪本為成果 */
  MP.CORE = [
    { e: '🔍', zh: '媒體與 AI 素養', en: 'MAIL', role: '核心理念', how: '分辨真實照片與 AI 生成的圖片並說出理由；看教師用 AI 讓自己畫的水母動起來、做成主題曲，判斷要不要重做；在作者頁標示 AI 協助的地方。學生只使用因材網 AI 學習夥伴 e度。' },
    { e: '💛', zh: '社會情緒學習', en: 'SEL', role: '故事主題', how: '以孤單、交朋友與求助為主題；說出小水母的情緒與需要；互評先說優點；為自己的書做決定。' },
    { e: '🗣️', zh: '英語聽說讀寫', en: 'English Literacy', role: '學習媒介', how: '每節 20 分鐘 PPT（真實照片學單字與句型）、20 分鐘遊戲；用魔法句寫 8 頁故事、錄音朗讀、讀給讀者聽。' },
    { e: '🧭', zh: '學生能動性', en: 'Student Agency', role: '學習方式', how: '同一個題目，自己做六個決定；規劃小假書，自評與修改，說出自己做了哪些決定（預想、行動、反思）。' }
  ];
  MP.AAR = [
    { zh: '預想', en: 'Anticipation', how: '做六個決定、畫縮圖、摺小假書規劃 8 頁', days: 'Day 1 至 5' },
    { zh: '行動', en: 'Action', how: '寫、畫、錄音、做遊戲、出版', days: 'Day 5 至 15' },
    { zh: '反思', en: 'Reflection', how: '每天收尾自評、編輯部互評、校對，說出自己做了哪些決定、下次想怎麼改', days: '每天第 4 節、Day 12 至 15' }
  ];
  /* 小工具 */
  MP.selName = function (k) { for (var i = 0; i < MP.SEL.length; i++) if (MP.SEL[i].k === k) return MP.SEL[i].zh; return ''; };
  MP.gameUrl = function (code) { var a = code.split(':'); return 'play.html?g=' + a[0] + (a[1] ? '&s=' + a[1] : ''); };
  /* 某一天的節次順序（只有一班，照 periods 的順序；保留這個函式，以後若分兩班可以在這裡改） */
  MP.order = function () { return [0, 1, 2, 3]; };
  /* 第 slot 節：上哪一節、誰主教、誰副教 */
  MP.slot = function (d, slot) {
    return MP.CLASSES.map(function (c) { var i = MP.order(d, c.k)[slot], p = d.periods[i]; return { cls: c.k, i: i, p: p, lead: p.t, help: MP.HELP[p.t].by.slice() }; });
  };
  /* 每位教師的主教、副教節數 */
  MP.staffCount = function () {
    var o = { EN: { lead: 0, help: 0 }, ART: { lead: 0, help: 0 }, PUB: { lead: 0, help: 0 }, CODE: { lead: 0, help: 0 } };
    D.forEach(function (d) { for (var s = 0; s < 4; s++) MP.slot(d, s).forEach(function (x) { o[x.lead].lead++; x.help.forEach(function (h) { o[h].help++; }); }); });
    return o;
  };
  /* 這一步用到哪一種遊戲模式 */
  MP.modeAt = function (title, j) { for (var i = 0; i < MP.MODES.length; i++) { var m = MP.MODES[i]; for (var k = 0; k < m.at.length; k++) if (m.at[k][0] === title && m.at[k][1] === j) return m; } return null; };
  /* 這一天在小作家旅程的哪幾站 */
  MP.stationsOf = function (dn) { return MP.PROCESS.filter(function (x) { var a = x.days.replace('Day ', '').split('–'); return dn >= +a[0] && dn <= +(a[1] || a[0]); }); };
  MP.count = function () { var c = { EN: 0, ART: 0, PUB: 0, CODE: 0 }; D.forEach(function (d) { d.periods.forEach(function (p) { c[p.t]++; }); }); return c; };
})();
