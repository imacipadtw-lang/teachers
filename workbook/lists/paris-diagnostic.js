/* 《巴黎篇・課前課後診斷遊戲（五年級）》的清單：單字、句型、課文、題目都在這裡。
   要加或改內容，只改這個檔，網頁不用動。照上面一筆的格式複製一行來改。 */
window.LESSON = {
id:'P',grade:'五年級',title:'巴黎迷路大冒險',sub:'Paris ・ Where are you going?',
concepts:[
 {code:'P1',name:'be 動詞＋形容詞（I’m hungry / I’m lost）',
  clarify:'說自己的狀態一定要有 be 動詞：I’m hungry.、I’m lost.。少了 am 會變成 I lost（我輸了／我弄丟了），意思完全不同。',
  next:'be 動詞救援隊：句子少了 am / is / are 就會垮掉，學生把 be 磚塊補回去。'},
 {code:'P2',name:'Me, too.（我也是）',
  clarify:'別人說肯定句（I’m hungry. / I like cake.），要表示「我也是」就說 Me, too.。Me, either. 用在否定句，國小階段先熟悉 Me, too.。',
  next:'我也是！快問快答：老師說一句，同樣情況的人搶答 Me, too! 並站起來。'},
 {code:'P3',name:'Do you want…? 用 do 回答',
  clarify:'用 Do 問，就用 do 答：Yes, I do. / No, I don’t.；用 Are you…? 問才用 am 答。簡答不說 Yes, I want.。',
  next:'問答照鏡子：問句卡和答句卡要用同一個助動詞，才能「照鏡子」成功。'},
 {code:'P4',name:'Let’s＋原形動詞',
  clarify:'Let’s 後面直接接原形動詞：Let’s go、Let’s visit。不加 -ing、不加 s、也不加 to。',
  next:'Let’s 火車：Let’s 車頭只能接「原形動詞」車廂，接錯會出軌。'},
 {code:'P5',name:'現在進行式 be＋V-ing（I’m going to…）',
  clarify:'表示「正要去」：I’m going、We’re going。be 動詞和 -ing 兩個零件都要有，少一個都不行。',
  next:'雙零件組裝：be 零件和 -ing 零件都裝上，機器人才走得動。'},
 {code:'P6',name:'Where 問地點',
  clarify:'Where 問地點，答案是地點（to the park）；What 問東西、Who 問人、How 問方法。',
  next:'疑問詞射門：看到答句，把球踢進正確的疑問詞球門。'},
 {code:'P7',name:'Excuse me 的使用情境',
  clarify:'要跟陌生人說話、引起注意時先說 Excuse me.；Thank you 是道謝，Say cheese! 是拍照，Here we are! 是「我們到了」。',
  next:'情境角色卡：抽情境（問路、借過、拍照、收到禮物），說出正確的第一句話。'},
 {code:'P8',name:'方向：turn right / turn left',
  clarify:'right＝右（也有「對的」意思），left＝左。用身體動作邊說邊做 Turn right / Turn left / Go straight。',
  next:'人體導航：一人戴眼罩，同學只能用 Go straight / Turn left / Turn right 帶路。'}
],
pre:{game:'kart',name:'巴黎卡丁車',en:'Paris Kart Dash',icon:'🏎️',
 rule:'答對就噴射加速 🔥，答錯會踩到香蕉皮打滑 🍌！答得又快又對，就能第一個衝過艾菲爾鐵塔終點！',
 items:[
 {c:0,zh:'「我好餓。」',q:'Which one is correct?',o:[{t:'I’m hungry.',ok:1},{t:'I hungry.',m:'漏了 be 動詞 am'},{t:'I’m hunger.',m:'把名詞 hunger 當形容詞'},{t:'I have hungry.',m:'用 have 取代 be 動詞'}]},
 {c:1,zh:'Teddy：I like cake.　你也喜歡，要說「我也是」：',q:'Teddy: I like cake.  You: ____',o:[{t:'Me, too.',ok:1},{t:'Me, either.',m:'在肯定句後面用 either'},{t:'You, too.',m:'把「你也是（回祝福）」當成「我也是」'},{t:'Too me.',m:'字序顛倒'}]},
 {c:2,zh:'有人問你要不要牛奶，你想要：',q:'Do you want some milk?',o:[{t:'Yes, I do.',ok:1},{t:'Yes, I am.',m:'Do 問句卻用 be 動詞回答'},{t:'Yes, I want.',m:'中文「我要」直譯，簡答不完整'},{t:'Yes, you do.',m:'回答時人稱用錯'}]},
 {c:3,zh:'「我們去公園吧！」',q:'Let’s ____ to the park.',o:[{t:'go',ok:1},{t:'going',m:'Let’s 後面加 -ing'},{t:'goes',m:'Let’s 後面動詞加 s'},{t:'to go',m:'Let’s 後面多加 to'}]},
 {c:4,zh:'「我正要去動物園。」',q:'I’m ____ to the zoo.',o:[{t:'going',ok:1},{t:'go',m:'有 be 動詞卻沒加 -ing'},{t:'goes',m:'有 be 動詞卻用三單動詞'},{t:'went',m:'用過去式表示「正要去」'}]},
 {c:5,zh:'回答是「我要去圖書館」，問句應該用：',q:'____ are you going? — I’m going to the library.',o:[{t:'Where',ok:1},{t:'What',m:'以為 What 可以問地點'},{t:'Who',m:'以為 Who 可以問地點'},{t:'How',m:'把問地點和問方法混淆'}]},
 {c:6,zh:'你在街上想問陌生人問題，第一句先說：',q:'You want to ask a stranger a question. You say: ____',o:[{t:'Excuse me.',ok:1},{t:'Thank you.',m:'把道謝用語當開場白'},{t:'Say cheese!',m:'情境用語混淆（拍照用語）'},{t:'Me, too.',m:'情境用語混淆'}]},
 {c:7,zh:'看箭頭 ➡️↱：「在那邊右轉。」',q:'Turn ____ there.  ↱',o:[{t:'right',ok:1},{t:'left',m:'左右方向混淆'},{t:'straight',m:'把轉彎和直走混淆'},{t:'back',m:'方向詞意義不清'}]}
 ]},
post:{game:'ninja',name:'可頌忍者',en:'Croissant Ninja',icon:'🥐',
 rule:'正確答案會跟著麵包一起飛上來，用手指（或滑鼠）一刀切開正確的那個！切錯會爆炸 💣',
 items:[
 {c:0,zh:'Amber：「不好意思，我迷路了。」',q:'Excuse me. ____',o:[{t:'I’m lost.',ok:1},{t:'I lost.',m:'漏了 be 動詞（I lost＝我輸了／我弄丟了）'},{t:'I’m lose.',m:'把動詞 lose 當形容詞'},{t:'I have lost.',m:'用 have 取代 be 動詞，句子不完整'}]},
 {c:1,zh:'Mia：I’m hungry.　Teddy 也餓了：',q:'Mia: I’m hungry.  Teddy: ____',o:[{t:'Me, too.',ok:1},{t:'Me, either.',m:'在肯定句後面用 either'},{t:'You, too.',m:'把「你也是（回祝福）」當成「我也是」'},{t:'Too me.',m:'字序顛倒'}]},
 {c:2,zh:'有人問你要不要餅乾，你不想要：',q:'Do you want some cookies?',o:[{t:'No, I don’t. Thank you.',ok:1},{t:'No, I’m not. Thank you.',m:'Do 問句卻用 be 動詞回答'},{t:'No, I don’t want.',m:'中文直譯，簡答不完整'},{t:'No, you don’t.',m:'回答時人稱用錯'}]},
 {c:3,zh:'「我們去參觀博物館吧！」',q:'Let’s ____ the museum.',o:[{t:'visit',ok:1},{t:'visiting',m:'Let’s 後面加 -ing'},{t:'visits',m:'Let’s 後面動詞加 s'},{t:'to visit',m:'Let’s 後面多加 to'}]},
 {c:4,zh:'「我們正要去超市。」',q:'We’re ____ to the supermarket.',o:[{t:'going',ok:1},{t:'go',m:'有 be 動詞卻沒加 -ing'},{t:'goes',m:'有 be 動詞卻用三單動詞'},{t:'went',m:'用過去式表示「正要去」'}]},
 {c:5,zh:'答句是「我們要去公園」，切出正確的問句：',q:'____ — We’re going to the park.',o:[{t:'Where are we going?',ok:1},{t:'What are we going?',m:'以為 What 可以問地點'},{t:'Who are we going?',m:'以為 Who 可以問地點'},{t:'How are we going?',m:'把問地點和問方法混淆'}]},
 {c:6,zh:'你迷路了，想請警察幫忙，第一句：',q:'You are lost. You say to a police officer:',o:[{t:'Excuse me. I’m lost.',ok:1},{t:'Thank you. I’m lost.',m:'把道謝用語當開場白'},{t:'Say cheese! I’m lost.',m:'情境用語混淆（拍照用語）'},{t:'Here we are! I’m lost.',m:'情境用語混淆（到達用語）'}]},
 {c:7,zh:'博物館在你的「右邊」路口，警察會說：',q:'The museum is on your right. ____',o:[{t:'Turn right there.',ok:1},{t:'Turn left there.',m:'左右方向混淆'},{t:'Go straight there.',m:'把轉彎和直走混淆'},{t:'Turn back there.',m:'方向詞意義不清'}]}
 ]}
};
