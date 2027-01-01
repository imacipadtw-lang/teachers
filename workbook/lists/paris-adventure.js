/* 《巴黎迷路大冒險・五年級英語互動簡報》的清單：單字、句型、課文、題目都在這裡。
   要加或改內容，只改這個檔，網頁不用動。照上面一筆的格式複製一行來改。 */
const SCENES = {
 s3:{t:'Scene 1 ・ So hungry!',zh:'肚子餓了',bg:'linear-gradient(#ffe0b0,#ffd0e0)',deco:['🥐','🛒','🍰','🥖'],cast:['Teddy','Mia','Amber','Edison','Rocky'],L:[
  ['Teddy','I’m <b>hungry</b>.','我餓了。'],['Mia','Me, too.','我也是。'],['Amber','Let’s go to the <b>supermarket</b>.','我們一起去超市吧。'],
  ['Edison','Do you want some <b>cake</b>?','你想要一些蛋糕嗎？'],['Rocky','Yes, I do. <b>Thank you</b>.','是的。謝謝。']]},
 s5:{t:'Scene 2 ・ Off to the park',zh:'去公園',bg:'linear-gradient(#bfe9ff,#d9ffc9)',deco:['🌳','☀️','🦆','🌷'],cast:['Mia','Amber'],L:[
  ['Mia','<b>Where</b> are we going?','我們要去哪裡？'],['Amber','We’re <b>going</b> to the park.','我們要去公園。'],['Mia','Say <b>cheese</b>!','笑一個！']]},
 s7:{t:'Scene 3 ・ I’m lost!',zh:'迷路了',bg:'linear-gradient(#d8c8ff,#ffd9e6)',deco:['🏙️','🗼','🚏','❓'],cast:['Amber','Police Officer'],L:[
  ['Amber','Excuse me. I’m <b>lost</b>.','不好意思。我迷路了。'],['Police Officer','Where are you going?','你要去哪裡？'],
  ['Amber','I’m going to the <b>Louvre Museum</b>.','我要去羅浮宮博物館。'],['Police Officer','It’s on <b>Rivoli Street</b>. Turn <b>right</b> there.','它在里沃利街。在那邊右轉。']]},
 s10:{t:'Scene 4 ・ At the Louvre',zh:'羅浮宮',bg:'linear-gradient(#ffe9a8,#e0d4ff)',deco:['🏛️','🖼️','✨','🎨'],cast:['Abu + Rocky','Edison','Teddy','Abu','Old Lady'],L:[
  ['Abu + Rocky','Here we are!','我們到了！'],['Edison','Mona Lisa! She’s in my <b>art</b> book.','蒙娜麗莎！我的美術課本裡有。'],
  ['Teddy','You like art so much!','你真的非常喜歡藝術！'],['Abu','I’m Mona Abu!','我是 Mona Abu！'],['Old Lady','Wow! <b>Beautiful</b>!','哇！好漂亮！']]}
};

const V = [['😋','hungry','餓的','I’m hungry.'],['🛒','supermarket','超級市場','Let’s go to the supermarket.'],['🍰','cake','蛋糕','Do you want some cake?'],['🌳','park','公園','We’re going to the park.'],['🧀','cheese','起司','Say cheese!'],['😵‍💫','lost','迷路的','I’m lost.'],['👮','police officer','警察','Where are you going?'],['🏛️','museum','博物館','the Louvre Museum'],['🛣️','street','街道','Rivoli Street'],['↱','turn right','右轉','Turn right there.'],['🎨','art','藝術；美術','You like art so much!'],['🖼️','beautiful','美麗的','Wow! Beautiful!']];

const Q = [
 {q:'Teddy says: “I’m ____.”',zh:'Teddy 的肚子怎麼了？',o:['hungry 😋','lost 😵‍💫','happy 😄','tired 😴'],a:0,e:'Teddy: “I’m hungry.” 他肚子餓了！'},
 {q:'Amber: “We’re going to the ____.”',zh:'他們要去哪裡？',o:['park 🌳','airport ✈️','school 🏫','library 📚'],a:0,e:'Amber: “We’re going to the park.”'},
 {q:'Edison: “Do you want some cake?” The polite answer is:',zh:'有禮貌的回答',o:['Yes, I do. Thank you.','Give me!','Cake? No!','I’m lost.'],a:0,e:'有禮貌就說 Yes, I do. Thank you.（或 No, I don’t. Thank you.）'},
 {q:'Amber is lost. She says: “Excuse me. I’m ____.”',zh:'Amber 迷路了',o:['hungry','lost','Mona','right'],a:1,e:'I’m lost. = 我迷路了。'},
 {q:'Where is Amber going?',zh:'Amber 要去哪裡？',o:['The supermarket','The park','The Louvre Museum','Rivoli Street'],a:2,e:'Amber: “I’m going to the Louvre Museum.”'},
 {q:'The Louvre is on ____ Street. Turn right there.',zh:'羅浮宮在哪條街？',o:['Mona','Rivoli','Cheese','Art'],a:1,e:'警察說：It’s on Rivoli Street.'},
 {q:'Who says “I’m Mona Abu!”?',zh:'誰變成名畫？',o:['Edison','Teddy','Abu','Mia'],a:2,e:'Abu: “I’m Mona Abu!” 😆'},
 {q:'你迷路了，想問警察怎麼走，第一句最適合說：',zh:'生活情境題',o:['Say cheese!','Excuse me. I’m lost.','Here we are!','Me, too.'],a:1,e:'先說 Excuse me 引起注意，再說 I’m lost.'}
];

const NT = {
 0:['開場 2 分鐘','先問：Where is this city? 猜 Paris。讓學生看動畫後說 “Lost in Paris!”。'],
 1:['學習目標','三個任務：禮貌回應、迷路求助與指路、用現在進行式說要去哪裡。'],
 2:['單字暖身 4 分鐘','看圖猜詞→翻卡聽發音→跟讀。人名地名 Louvre、Rivoli 建議由老師真人示範。'],
 3:['場景 1','重點：Do you want some ___? Yes, I do. Thank you. 注意先聽再跟讀。'],
 4:['禮貌點心遊戲','同一個問題兩種回答都可以，但都要加 Thank you，培養生活禮儀。'],
 5:['場景 2','Where are we going? We’re going to the ___. 用 be + V-ing 表示「正要去」。Say cheese! 為拍照用語。'],
 6:['拍照小遊戲','請全班一起倒數並喊 cheese，練習生活用語，也可以延伸到班級合照。'],
 7:['場景 3 核心對話','Excuse me. I’m lost. / Where are you going? / It’s on ___ Street. Turn right there.'],
 8:['地圖指路 6 分鐘','學生指揮 Amber：Go straight / Turn left / Turn right。可請學生上台當警察用英文下指令。'],
 9:['地點句型','比較 I’m going to 與 We’re going to；Where are you going? 與 Where are we going?'],
 10:['場景 4','Mona Lisa 為著名畫作，可連結美術領域；Here we are! 為到達的慣用語。'],
 11:['Mona Abu 創作','發揮想像力與幽默，讓學生說 Wow! Beautiful! 並描述他們的作品。'],
 12:['句子重組','練習語序，建議小組搶答。'],
 13:['闖關測驗','涵蓋聽、讀、情境應用；答錯可重答。'],
 14:['素養任務 8 分鐘','迷路演練、校園導遊、禮貌分享，對應生活情境溝通與跨文化禮儀。'],
 15:['總結','請每位學生說一句今天學會的句子。']};

const FD = [['🍰','cake'],['🍎','apples'],['🍕','pizza'],['🍪','cookies'],['🥛','milk'],['🍌','bananas']];

const LV = [{s:[0,4,0],t:[0,1],z:'Level 1：一直往前走到羅浮宮！'},{s:[0,4,0],t:[4,4],z:'Level 2：先右轉，再一直走！'},{s:[0,4,0],t:[4,2],z:'Level 3：先直走，在路口右轉，再直走！'}];

const PL = [['🛒','supermarket'],['🌳','park'],['🏛️','Louvre Museum'],['🥐','bakery'],['📚','library'],['🏫','school']];

const BS = [['不好意思。我迷路了。','Excuse me. I’m lost.'],['你要去哪裡？','Where are you going?'],['我要去羅浮宮博物館。','I’m going to the Louvre Museum.'],['在那邊右轉。','Turn right there.'],['你想要一些蛋糕嗎？','Do you want some cake?']];
