/* 《維也納時空冒險・六年級英語互動簡報》的清單：單字、句型、課文、題目都在這裡。
   要加或改內容，只改這個檔，網頁不用動。照上面一筆的格式複製一行來改。 */
const SCENES = {
 s3:{t:'Scene 1 ・ Arrive in Vienna',zh:'抵達維也納',bg:'linear-gradient(#ffd0e0,#cde4ff)',deco:['🏰','☁️','🎻','⛪'],cast:['Amber','Teddy','Mia'],L:[
  ['Amber','Oh, <b>Vienna</b>!','喔，維也納！'],
  ['Teddy','It’s the city of <b>music</b>!','它是音樂之都！'],
  ['Mia','Let’s go to the <b>opera house</b>.','我們去歌劇院吧。']]},
 s4:{t:'Scene 2 ・ Take the tram',zh:'搭電車',bg:'linear-gradient(#bfe9ff,#e9ffd9)',deco:['🚋','🌳','☁️','🚏'],cast:['Rocky','Edison','Amber'],L:[
  ['Rocky','<b>How</b> can we go there?','我們要如何去那裡？'],
  ['Edison','We can go there <b>by tram</b>. Look!','我們可以搭電車去那裡。看！'],
  ['Amber','The music is beautiful. I love Mozart!','這音樂很美。我愛莫札特！']]},
 s6:{t:'Scene 3 ・ Meet Mozart',zh:'拜訪莫札特',bg:'linear-gradient(#ffe9a8,#ffd0e0)',deco:['🎼','🎹','🎻','✨'],cast:['Abu','Mia','Mozart','Beethoven'],L:[
  ['Abu','Let’s visit Mozart.','我們去拜訪莫札特吧。'],
  ['Mia','Hi, Mr. Mozart. We’re your <b>fans</b>.','嗨，莫札特先生。我們是你的粉絲。'],
  ['Mozart','Oh, welcome! This is Beethoven.','喔，歡迎！這是貝多芬。']]},
 s8:{t:'Scene 4 ・ Free time!',zh:'休閒時間',bg:'linear-gradient(#d8c8ff,#c6f3ff)',deco:['🎹','🎵','📜','🕯️'],cast:['Abu','Beethoven','Edison','Teddy'],L:[
  ['Abu','What do you do <b>in your free time</b>?','你休閒時間做什麼？'],
  ['Beethoven','I <b>play</b> the piano in my free time.','我休閒時間彈鋼琴。'],
  ['Edison','What does Mozart do in his free time?','莫札特休閒時間做什麼？'],
  ['Beethoven','He <b>writes</b> music in his free time.','他休閒時間作曲。'],
  ['Teddy','I <b>watch TV</b> in my free time.','我休閒時間看電視。']]},
 s10:{t:'Scene 5 ・ TV Magic!',zh:'電視魔法',bg:'linear-gradient(#a8f0ff,#ffe2f1)',deco:['📺','⚾','✨','🌟'],cast:['Beethoven','Abu','Rocky','Mozart'],L:[
  ['Beethoven','What is TV?','什麼是電視？'],
  ['Abu','Let me show you.','讓我展示給你看。'],
  ['Rocky','Look! I play baseball on <b>weekends</b>.','看！我週末打棒球。'],
  ['Mozart','Wow! <b>Magic</b>!','哇！真神奇！']]}
};

const V = [['🏰','Vienna','維也納','Oh, Vienna!'],['🎵','music','音樂','I love music.'],['🎭','opera house','歌劇院','Let’s go to the opera house.'],['🚋','tram','電車','We can go there by tram.'],['🤩','fans','粉絲','We’re your fans.'],['🛋️','free time','休閒時間','I play in my free time.'],['🎹','piano','鋼琴','I play the piano.'],['📺','TV','電視','I watch TV.'],['⚾','baseball','棒球','I play baseball.'],['📅','weekends','週末','On weekends!'],['✨','magic','魔法','Wow! Magic!'],['✍️','write','寫；作曲','He writes music.']];

const WH = [['play the piano','🎹','plays the piano'],['write music','✍️','writes music'],['watch TV','📺','watches TV'],['play baseball','⚾','plays baseball'],['read books','📚','reads books'],['ride a bike','🚲','rides a bike'],['play games','🎮','plays games'],['draw pictures','🎨','draws pictures']];

const Q = [
 {q:'Vienna is the city of ____ !',zh:'維也納是什麼之都？',o:['music 🎵','pizza 🍕','robots 🤖','snow ⛄'],a:0,e:'Teddy: “It’s the city of music!” 🎶'},
 {q:'How can they go to the opera house?',zh:'他們怎麼去歌劇院？',o:['By plane ✈️','By tram 🚋','By boat 🚤','By rocket 🚀'],a:1,e:'Edison: “We can go there by tram.” 記得 by + 交通工具！'},
 {q:'What does Beethoven do in his free time?',zh:'貝多芬休閒時間做什麼？',o:['He watches TV.','He plays baseball.','He plays the piano.','He sleeps.'],a:2,e:'Beethoven: “I play the piano in my free time.”'},
 {q:'Mozart ____ music in his free time.',zh:'選出正確動詞（他 → 加 s）',o:['write','writes','writing','to write'],a:1,e:'主詞是 He，動詞要加 s：writes ✍️'},
 {q:'Who says “I play baseball on weekends”?',zh:'誰週末打棒球？',o:['Mia','Abu','Rocky','Amber'],a:2,e:'Rocky: “Look! I play baseball on weekends.”'},
 {q:'Beethoven asks: “What is ____?” Why is it magic?',zh:'貝多芬問什麼東西？',o:['a tram','a piano','TV 📺','a fan'],a:2,e:'他第一次看到電視，所以大喊 “Wow! Magic!” ✨'},
 {q:'你想問朋友的休閒活動，你會問：',zh:'生活情境題',o:['Where is your free time?','What do you do in your free time?','How is your free time?','Who is free time?'],a:1,e:'What do you do in your free time? 就是「你休閒時間做什麼？」'}
];

const NOTES_T = {
 0:['開場 2 分鐘','讓學生先看動畫、猜猜「今天要去哪個城市？」，用英文複誦 “Welcome to Vienna!”。'],
 1:['學習目標 2 分鐘','三個任務對應：交通方式問答、休閒活動問答、跨文化分享。學生點完任務卡可口頭複述目標。'],
 2:['單字暖身 4 分鐘','先看圖猜意思→點卡片聽發音→全班跟讀。建議 3 輪：聽讀、看圖說、比賽搶答。'],
 3:['場景 1：聽讀對話','每次點「下一句」出現一句，先請學生「聽」再跟讀，最後遮中文（右下按鈕）做回憶。'],
 4:['場景 2：重點句型','How can we go there? / We can go there by ___. 教學重點：by + 交通工具（不加冠詞）。'],
 5:['交通遊戲 5 分鐘','請學生到台前點選交通工具，並說完整句子。可延伸到校外教學路線討論，連結生活情境。'],
 6:['場景 3：拜訪莫札特','融入音樂與藝術人文：Vienna 為音樂之都。可追問：Who is your favorite singer?'],
 7:['音樂律動 3 分鐘','Do Re Mi 的跨領域連結（音樂）。莫札特確實寫過〈小星星〉主題的變奏曲，可作為文化小知識。'],
 8:['場景 4：核心句型','What do you do in your free time? I ___ in my free time. 第三人稱單數 He writes / plays：請學生自己發現加 s。'],
 9:['休閒轉盤 6 分鐘','轉到什麼就用句型回答，再請同桌回答 “What does he/she do…?”，練習第三人稱。'],
 10:['場景 5：電視魔法','透過「貝多芬不認識電視」的幽默情境，讓學生理解 Let me show you. 與 on weekends 的使用。'],
 11:['句子重組 4 分鐘','練習語序與句子架構，可分組比賽。學生完成後請聽正確答案並跟讀。'],
 12:['闖關測驗 6 分鐘','涵蓋聽、讀、文法、情境題。答錯不扣分，鼓勵再試，答對看解析。'],
 13:['素養任務 8 分鐘','小記者訪問、介紹台灣生活、規劃交通路線。對應：溝通互動、跨文化理解、生活情境運用。'],
 14:['總結','請學生各說一句今天學會的句子。可作為出口卡（exit ticket）。']
};

const TP = [['🚋','tram'],['🚌','bus'],['🚲','bike'],['🚕','taxi'],['🚇','MRT']];

const BS = [['我們可以搭電車去那裡。','We can go there by tram.'],['你休閒時間做什麼？','What do you do in your free time?'],['他休閒時間作曲。','He writes music in his free time.'],['我週末打棒球。','I play baseball on weekends.']];
