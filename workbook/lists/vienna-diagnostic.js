/* 《維也納篇・課前課後診斷遊戲（六年級）》的清單：單字、句型、課文、題目都在這裡。
   要加或改內容，只改這個檔，網頁不用動。照上面一筆的格式複製一行來改。 */
window.LESSON = {
id:'V',grade:'六年級',title:'維也納音樂之旅',sub:'Vienna ・ Free time & Transportation',
concepts:[
 {code:'M1',name:'by＋交通工具（不加 a / the）',
  clarify:'by 後面直接接交通工具：by bus、by tram、by bike。想加 a / the 就要換說法：take a bus、on the bus。用「by＋交通工具卡」快閃配對。',
  next:'交通卡牌接龍：抽到「by a / by the」的炸彈卡要喊 Boom! 丟掉。'},
 {code:'M2',name:'How 問「方法」',
  clarify:'How＝怎麼／用什麼方法；Where＝哪裡；What＝什麼。How can we go there? 的答案一定是方法（by tram / walk），不是時間或地點。',
  next:'答非所問偵探：聽問句，從三個答句中抓出真正回答的那一句。'},
 {code:'M3',name:'第三人稱單數動詞加 s',
  clarify:'主詞是 he / she / 一個人名時，一般動詞要加 s / es：write→writes、watch→watches、play→plays。可配合「s 小尾巴」手勢。',
  next:'s 尾巴大作戰：主詞卡＋動詞卡組合，三單忘了加 s 就被怪獸吃掉。'},
 {code:'M4',name:'問他/她用 does（後面動詞用原形）',
  clarify:'問「他／她／某人」做什麼 → What does he do? does 已經帶了 s，後面的動詞回到原形 do；問 I / you / we / they 才用 do。',
  next:'Do / Does 雙門：主詞跑出來，學生判斷要進 Do 門還是 Does 門。'},
 {code:'M5',name:'play the＋樂器／play＋球類',
  clarify:'課本用法：樂器前加 the（play the piano），球類運動不加 the、也不加 a（play baseball）。口訣：「樂器有 the，球類什麼都不加」。（美式口語有時說 play piano，可補充但以課本為準。）',
  next:'分類投籃：詞卡投進「樂器 the 籃」或「球類 空白籃」。'},
 {code:'M6',name:'所有格 my / his / her',
  clarify:'in ___ free time 空格要用所有格：I→my、he→his、she→her、they→their。不能放 he / she（主格）或 hers（所有格代名詞）。',
  next:'主人找寵物：主詞卡要配到正確的所有格，才能把寵物牽回家。'},
 {code:'M7',name:'on weekends（介系詞 on）',
  clarify:'週末、星期幾用 on：on weekends、on Sunday；in 用在月份、季節、in the morning。（英式英語也說 at weekends，本題不列入。）',
  next:'介系詞三國：on / in / at 三座城堡，時間卡要飛進正確的城堡。'},
 {code:'M8',name:'「看」的動詞：watch / look / see',
  clarify:'看電視、看比賽＝watch；叫人「你看！」＝Look!；「看到、看見」＝see。中文都是「看」，英文要分清楚。',
  next:'看看看情境卡：看圖選 watch / look / see，選錯會被眼睛怪追。'}
],
pre:{game:'gacha',name:'音樂寶箱轉蛋',en:'Music Treasure Gacha',icon:'🎁',
 rule:'答對就能挑一個寶箱抽卡，運氣好會抽到 SSR 黃金鋼琴！答錯只會開到莫札特的臭襪子 🧦',
 items:[
 {c:0,zh:'「我們可以搭公車去那裡。」',q:'We can go there ____.',o:[{t:'by bus',ok:1},{t:'by a bus',m:'以為交通工具前要加 a'},{t:'by the bus',m:'以為交通工具前要加 the'},{t:'on bus',m:'把 by 換成 on，卻沒加 the'}]},
 {c:1,zh:'你想問「我們要怎麼去」動物園？',q:'____ can we go to the zoo?',o:[{t:'How',ok:1},{t:'Where',m:'把「怎麼去」誤當成「去哪裡」'},{t:'What',m:'以為 What 也能問方法'},{t:'Who',m:'疑問詞意義不清（Who 問人）'}]},
 {c:2,zh:'「我爸爸休閒時間看電視。」',q:'My dad ____ TV in his free time.',o:[{t:'watches',ok:1},{t:'watch',m:'第三人稱單數沒有加 s / es'},{t:'watching',m:'少了 be 動詞，直接用 -ing'},{t:'is watch',m:'把 be 動詞和原形動詞放在一起'}]},
 {c:3,zh:'「你姊姊休閒時間做什麼？」',q:'What ____ your sister do in her free time?',o:[{t:'does',ok:1},{t:'do',m:'問第三人稱仍然用 do'},{t:'is',m:'以為一般動詞問句要用 be 動詞'},{t:'are',m:'以為一般動詞問句要用 be 動詞'}]},
 {c:4,zh:'「我週末打籃球。」',q:'I ____ on weekends.',o:[{t:'play basketball',ok:1},{t:'play the basketball',m:'以為球類也要加 the'},{t:'play a basketball',m:'以為球類要加 a'},{t:'do basketball',m:'不知道球類動詞用 play'}]},
 {c:5,zh:'「Mia 休閒時間看書。」',q:'Mia reads books in ____ free time.',o:[{t:'her',ok:1},{t:'she',m:'把主格 she 當所有格用'},{t:'he',m:'主格當所有格，性別也弄錯'},{t:'hers',m:'把所有格代名詞 hers 放在名詞前'}]},
 {c:6,zh:'「我們週末去爬山。」',q:'We go hiking ____ weekends.',o:[{t:'on',ok:1},{t:'in',m:'以為所有時間都用 in'},{t:'for',m:'時間介系詞不清楚'},{t:'to',m:'把方向的 to 用在時間'}]},
 {c:7,zh:'「我休閒時間看電視。」',q:'I ____ TV in my free time.',o:[{t:'watch',ok:1},{t:'see',m:'中文「看」直接對應 see'},{t:'look',m:'中文「看」直接對應 look'},{t:'read',m:'以為看電視用 read'}]}
 ]},
post:{game:'impostor',name:'樂團找內鬼',en:"Who's the Fake?",icon:'🕵️',
 rule:'四位團員各說一句話，只有一個「內鬼」說錯了英文！在時間內把內鬼投票踢出去 🚀',
 items:[
 {c:0,zh:'誰的交通說法是錯的？',fix:'I go to the park by bus.',o:[{t:'We can go there by tram.',m:'把正確的 by tram 當成錯的（以為要加冠詞）'},{t:'She goes to school by bike.',m:'把正確的 by bike 當成錯的'},{t:'I go to the park by a bus.',ok:1},{t:'They go to Taipei by train.',m:'把正確的 by train 當成錯的'}]},
 {c:1,zh:'有人問「How can we go there?」誰答非所問？',fix:'How 要回答方法，例如 By tram.',o:[{t:'We can go there by tram.',m:'沒發現 How 要回答「方法」'},{t:'By MRT.',m:'不知道簡答 By MRT. 也能回答 How'},{t:'We can walk there.',m:'不知道 walk 也是一種「方法」'},{t:'We can go there at three.',ok:1}]},
 {c:2,zh:'誰的動詞錯了？',fix:'Beethoven plays the piano.',o:[{t:'He writes music.',m:'以為三單 writes 是錯的'},{t:'Mozart writes music.',m:'以為人名當主詞不用加 s'},{t:'Beethoven play the piano.',ok:1},{t:'She watches TV.',m:'以為 watches 是錯的'}]},
 {c:3,zh:'誰的問句錯了？',fix:'What does he do in his free time?',o:[{t:'What does Mozart do in his free time?',m:'把正確的 does 問句當成錯的'},{t:'What does she do in her free time?',m:'把正確的 does 問句當成錯的'},{t:'What do you do in your free time?',m:'以為 you 也要用 does'},{t:'What do he do in his free time?',ok:1}]},
 {c:4,zh:'誰的 play 用錯了？',fix:'We play baseball.',o:[{t:'I play the piano.',m:'以為樂器不能加 the'},{t:'He plays baseball.',m:'以為球類要加 the'},{t:'We play the baseball.',ok:1},{t:'She plays the violin.',m:'以為樂器不能加 the'}]},
 {c:5,zh:'誰的所有格錯了？',fix:'She reads books in her free time.',o:[{t:'He writes music in his free time.',m:'把正確的 his 當成錯的'},{t:'I play games in my free time.',m:'把正確的 my 當成錯的'},{t:'She reads books in he free time.',ok:1},{t:'They sing in their free time.',m:'把正確的 their 當成錯的'}]},
 {c:6,zh:'誰的時間介系詞錯了？',fix:'He swims on weekends.',o:[{t:'I play baseball on weekends.',m:'以為 on weekends 是錯的'},{t:'We go hiking on Sundays.',m:'以為星期前不用 on'},{t:'He swims in weekends.',ok:1},{t:'They watch movies on weekends.',m:'以為 on weekends 是錯的'}]},
 {c:7,zh:'誰的「看」用錯了？',fix:'I watch TV after school.',o:[{t:'I watch TV in my free time.',m:'以為看電視不是用 watch'},{t:'Look! I play baseball.',m:'不懂 Look! 是叫人「你看」'},{t:'I see TV after school.',ok:1},{t:'Let me show you.',m:'把 show（展示給人看）和「看」混淆'}]}
 ]}
};
