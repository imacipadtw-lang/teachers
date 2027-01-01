/* 《麻糬養成闖關 Pet Pal English》的清單：單字、句型、課文、題目都在這裡。
   要加或改內容，只改這個檔，網頁不用動。照上面一筆的格式複製一行來改。
   這個網頁有配好的錄音：新加的英文要另外配音。 */
var DEFAULT_MATERIAL = [
'# 五年級 單元課文（示範教材）',
'# 格式：說話者: 英文句子 | zh=中文意思 | pic=圖卡 | tip=情境(中文) | wrong=錯誤選項1 / 錯誤選項2',
'',
'## 第1關 星期天出門去',
'Teddy: It\'s Sunday. Let\'s go out! | zh=今天是星期天。我們出去玩吧！ | pic=sunday | tip=今天是星期天，你想約朋友一起出去玩，你會說…… | wrong=Sorry, I\'m late. / Can we try?',
'Teddy: Does she have science class on Monday? | zh=她星期一有自然課嗎？ | pic=mon-science | wrongpic=mon-art / sun-science',
'Edison: Yes, she does. | zh=是的，她有。 | wrong=Yes, I do. / It\'s an ice hockey stick.',
'Amber: It\'s time to go, Edison. | zh=該出發了，Edison。 | pic=time-to-go | reply',
'Edison: Sorry, I\'m late. | zh=對不起，我遲到了。 | pic=late | ask=Amber 說該出發了，Edison 回答了什麼？選出符合的圖卡。 | tip=你上課遲到了，走進教室時你會說…… | wrong=Look at me! / Yes, she does.',
'',
'## 第2關 美術與冰球',
'Girl: Cool drawing! Do you like art? | zh=好酷的畫！你喜歡美術嗎？ | pic=art | tip=你看到同學畫了一張很棒的畫，想稱讚他，並問他喜不喜歡美術，你會說…… | wrong=Oops, sorry! I\'m in a hurry. / They\'re my teammates.',
'Edison: Yes, I do. | zh=是的，我喜歡。 | wrong=Yes, she does. / Watch out!',
'Mia: Wow! Cool! | zh=哇！好酷！ | tip=朋友的作品好厲害，你很驚訝地稱讚，你會說…… | wrong=Yes, she does. / Sorry, I\'m late.',
'Girl: Oops, sorry! I\'m in a hurry. | zh=哎呀，對不起！我在趕時間。 | pic=hurry | tip=你在趕時間，不小心撞到了別人，你會說…… | wrong=Wow! Cool! / Can we go and watch?',
'Rocky: What\'s that? | zh=那是什麼？ | tip=你看到一個沒看過的東西，想問那是什麼，你會說…… | wrong=Look at me! / Can we try?',
'Girl: It\'s an ice hockey stick. | zh=那是冰上曲棍球的球桿。 | pic=hockey | ask=Rocky 問「那是什麼？」聽聽回答，那是什麼東西？ | wrong=They\'re my teammates. / Yes, I do.',
'',
'## 第3關 體育課一起練球',
'Mia: Do you have PE class today? | zh=你今天有體育課嗎？ | pic=pe',
'Girl: Yes, I do. | zh=是的，我有。 | wrong=Yes, she does. / It\'s an ice hockey stick.',
'Mia: Can we go and watch? | zh=我們可以去看嗎？ | pic=watch',
'Girl: Sure! Follow me. | zh=當然可以！跟我來。 | pic=follow | ask=Mia 問可不可以去看練球，女孩怎麼回答？選出符合的圖卡。 | wrong=Yes, I do. / Sorry, I\'m late.',
'Girl: They\'re my teammates. | zh=他們是我的隊友。 | pic=team | tip=你向朋友介紹一起練球的人，告訴他們這些人是你的隊友，你會說…… | wrong=It\'s an ice hockey stick. / Look at me!',
'Abu + Rocky: Can we try? | zh=我們可以試試看嗎？ | pic=try | noreply | tip=你們也想玩玩看冰上曲棍球，問對方可不可以讓你們試試，你會說…… | wrong=What\'s that? / Sorry, I\'m late.',
'Rocky: Look at me! | zh=看我！ | pic=look | tip=你要表演一個厲害的動作，想請大家看你，你會說…… | wrong=Watch out! / Yes, she does.',
'Abu: Watch out! | zh=小心！ | pic=watchout | tip=球快要打到朋友了，你要大聲提醒他，你會說…… | wrong=Look at me! / Wow! Cool!'
].join('\n');

var DEFAULT_NOTES = [
 '原文的撇號有直式（\') 與彎式（’）混用，遊戲已統一為直式「\'」，發音與意思不變。',
 '「Does she have science class on Monday?」在這段課文中沒有交代「she」是誰（可能是課本插圖中的人物）。遊戲用「星期一＋自然課」的圖卡讓題意清楚，題目不需要知道「she」是誰也能作答。',
 '課文一開始是「It\'s Sunday.」，後面卻問「Do you have PE class today?」並回答「Yes, I do.」，星期天有體育課在情境上前後不一致（可能是課本另一個場景）。遊戲沒有出任何需要用「今天星期幾」來判斷的題目，避免把有疑義的情境當作正解；建議上課時向學生說明場景已轉換。',
 '說話者「Abu + Rocky」是兩人一起說，遊戲當作同一位說話者處理。',
 '所有錯誤選項都取自本段課文，沒有加入課文以外的單字或句型；「Yes, she does.」與「Yes, I do.」互為干擾選項，用來練習 she / I、does / do 的對應。'
];
