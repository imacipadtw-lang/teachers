/* 《Unit 1 Video Call 3D》的清單：單字、句型、課文、題目都在這裡。
   要加或改內容，只改這個檔，網頁不用動。照上面一筆的格式複製一行來改。
   這個網頁有配好的錄音：新加的英文要另外配音。 */
const D = [
  ['g','Hello, Neal! Happy birthday!','birthday_cake'],
  ['n',"Thank you, but it's not my birthday yet.",'thinking_face'],
  ['g',"It's Thursday in Taipei. It's your birthday today!",'party_popper'],
  ['n',"But it's still Wednesday in New York.",'crescent_moon'],
  ['g','Am I the first one to say "Happy birthday"?','star'],
  ['n',"Yes, you are. How's the weather in Taipei?",'globe_showing_asia-australia'],
  ['g',"It's sunny and warm. How's the weather in New York?",'sun'],
  ['n',"It's rainy and cold.",'cloud_with_rain'],
  ['g','What are you doing?','grinning_face_with_big_eyes'],
  ['n',"I'm doing my homework. How about you?",'books'],
  ['g',"I'm going swimming with my sister. See you later!",'person_swimming'],
  ['n','OK. Have a good time!','waving_hand']
];

const Q = [
  ["Neal's birthday is on Wednesday.",'X','crescent_moon','Neal: "It\'s still <b>Wednesday</b> in New York." → His birthday is on <b>Thursday</b>.'],
  ["It's rainy and cold in New York.",'O','cloud_with_rain','Neal: "It\'s <b>rainy and cold</b>."'],
  ["Gina can't go swimming with her sister.",'X','person_swimming','Gina: "I\'m <b>going swimming</b> with my sister."'],
  ["It's eight o'clock in the morning in Taipei.",'O','sun','Taipei <b>08:00 a.m.</b> = eight o\'clock in the morning.']
];

const NOTES = [
 '<b>Call 聽與想（10 分）</b><br>素養：B1 溝通表達、A2 系統思考、C3 國際理解。<br>按 Next 一句句出現，真人感語音自動唸，講話的人和夥伴會跳起來；全班跟讀 + 做動作，左半班 Gina、右半班 Neal。<br>按 💡 Think：「為什麼紐約還是星期三？」先討論再按 Answer。<br><small>句型：It\'s still Wednesday. / How\'s the weather in…? / What are you doing?</small>',
 '<b>Check 找證據（5 分）</b><br>素養：閱讀理解、舉證說理。<br>按 🔊 Read it 聽題目，學生手比 O/X 並說出「證據在哪一句」，老師再點答案。答對夥伴歡呼、答錯夥伴搖頭，都會顯示證據句。',
 '<b>Real Call 真實任務（15 分）</b><br>素養：A2 系統思考、B1 溝通表達、C3 國際理解、自我評估。<br>1. 選城市，卡片顯示<b>現在真實時間和星期</b>。問：Is it day or night there?<br>2. 選對方天氣、自己正在做的事。<br>3. 兩人一組照 5 個任務打電話，每完成一項點一下，蛋會越搖越厲害；5 項完成蛋孵出新夥伴（20 種收集）。<br>4. 「I can…」自我檢核。<br><small>延伸：換城市再打一次，孵更多夥伴。</small>'
];

const CITY = [['New York','America/New_York','globe_showing_americas'],['Los Angeles','America/Los_Angeles','globe_showing_americas'],['London','Europe/London','globe_showing_asia-australia'],['Paris','Europe/Paris','globe_showing_asia-australia'],['Tokyo','Asia/Tokyo','globe_showing_asia-australia'],['Sydney','Australia/Sydney','globe_showing_asia-australia']];

const ACT = [['doing my homework','books'],['having dinner','spaghetti'],['watching TV','television'],['reading a book','open_book'],['playing basketball','basketball'],['going swimming','person_swimming'],['going shopping','shopping_bags'],['eating breakfast','pancakes']];

const WX = [['sunny and warm','sun'],['cloudy and cool','cloud'],['windy and cold','wind_face'],['rainy and cold','cloud_with_rain'],['snowy and cold','snowflake'],['sunny and hot','hot_face']];

const NAMES = ['Amy','Ken','Lily','Tom','Mia','Leo','Zoe','Max'];
