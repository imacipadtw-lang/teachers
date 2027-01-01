/* 《麻糬去旅行 Pet Pal Trip》的清單：單字、句型、課文、題目都在這裡。
   要加或改內容，只改這個檔，網頁不用動。照上面一筆的格式複製一行來改。
   這個網頁有配好的錄音：新加的英文要另外配音。 */
var DEFAULT_MATERIAL = [
'# 五年級 單元課文（示範教材）',
'# 格式：說話者: 英文句子 | zh=中文意思 | pic=圖卡 | tip=情境(中文) | wrong=錯誤選項1 / 錯誤選項2',
'',
'## 第1關 歡迎來到博物館',
'新朋友: Hi! Welcome! Where are you from? | zh=嗨！歡迎！你們從哪裡來？ | tip=有新朋友來到這裡，你想歡迎他們，並問他們從哪裡來，你會說…… | wrong=Where are you going? / Cool! Who\'s he?',
'孩子們: We\'re from Taiwan. | zh=我們來自臺灣。 | pic=taiwan | ask=新朋友問孩子們從哪裡來，他們是從哪裡來的？ | tip=外國朋友問你們從哪裡來，你們會說…… | wrong=We\'re going to school. / You\'re on a boat.',
'孩子們: Let\'s go to the museum. | zh=我們去博物館吧！ | pic=museum | tip=你想邀大家一起去博物館參觀，你會說…… | wrong=Look! Abu! / Where are we?',
'孩子們: Cool! Who\'s he? | zh=好酷！他是誰？ | noreply | tip=你在博物館看到一個很酷的雕像，想問「他」是誰，你會說…… | wrong=Where are you from? / By boat?',
'國王: I am the king of Egypt. | zh=我是埃及的國王。 | pic=king | tip=你在話劇中扮演埃及國王，向大家介紹自己，你會說…… | wrong=We\'re from Taiwan. / He goes to school by car.',
'',
'## 第2關 黑暗中的小船',
'孩子們: Wow, it\'s dark! | zh=哇，好暗！ | pic=dark | tip=燈突然全部關掉，四周黑漆漆的，你會說…… | wrong=Cool! Who\'s he? / Look! Abu!',
'孩子們: Where are we? | zh=我們在哪裡？ | tip=你們突然來到一個陌生的地方，想問現在在哪裡，你會說…… | wrong=Where are you from? / Where are you going?',
'船上的孩子: You\'re on a boat. | zh=你們在一艘船上。 | pic=boat | ask=孩子們問「我們在哪裡？」聽聽回答，他們現在在哪裡？ | wrongpic=car / school | wrong=We\'re going to school. / We\'re from Taiwan.',
'孩子們: Where are you going? | zh=你們要去哪裡？ | tip=你看到一群背著書包的小朋友，想問他們要去哪裡，你會說…… | wrong=Where are you from? / How do you go to school?',
'船上的孩子: We\'re going to school. | zh=我們要去上學。 | pic=school | ask=孩子們問對方要去哪裡，船上的孩子要去哪裡？ | wrongpic=museum / king | wrong=We\'re from Taiwan. / You\'re on a boat.',
'',
'## 第3關 怎麼去上學',
'孩子們: By boat? | zh=坐船去嗎？ | tip=你很驚訝他們竟然坐船去上學，想再確認一次，你會說…… | wrong=Cool! Who\'s he? / Where are we?',
'船上的孩子: Yes. How do you go to school? | zh=是的。你們怎麼去上學？',
'孩子: I go to school on foot. | zh=我走路去上學。 | pic=foot | ask=船上的孩子問「你怎麼去上學？」這個孩子是怎麼去上學的？ | wrongpic=car / boat | wrong=We\'re from Taiwan. / I am the king of Egypt.',
'孩子: He goes to school by car. | zh=他坐車去上學。 | pic=car | wrongpic=foot / boat',
'孩子們: Look! Abu! | zh=看！是 Abu！ | tip=你看到好朋友 Abu 出現了，想叫大家一起看，你會說…… | wrong=Cool! Who\'s he? / Wow, it\'s dark!'
].join('\n');

var DEFAULT_NOTES = [
 '原文的撇號有直式（\') 與彎式（’）混用，遊戲已統一為直式「\'」，發音與意思不變。',
 '原文「He is ...」句子沒有寫完（「...」後面應該是人名或身分），無法判斷正確答案，所以遊戲沒有用這一句出題。建議補上完整句子，例如課本上的名字，再到「老師設定」加入。',
 '因為「He is ...」不完整，「Cool! Who\'s he?」沒有出「選回應」題，只出情境題；「I am the king of Egypt.」單獨出圖卡、排句子與情境題。',
 '原文沒有標示說話者。遊戲依課文情境暫定為：新朋友、孩子們、國王、船上的孩子、孩子（只用中文標示，不加入新的英文單字）。若課本角色不同，可在「老師設定」直接修改。',
 '「I go to school on foot. He goes to school by car.」在遊戲中拆成同一位說話者的兩句，讓「How do you go to school?」的回答剛好是「I go to school on foot.」，並分別練習 on foot / by car。',
 '「How do you go to school?」問的是「你」，所以「He goes to school by car.」不列為正確回應，也沒有放進這題的錯誤選項，避免造成混淆。',
 '所有錯誤選項都取自本段課文，沒有加入課文以外的單字或句型。'
];
