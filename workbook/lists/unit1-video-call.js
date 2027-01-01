/* 《Unit 1 Video Call》的清單：單字、句型、課文、題目都在這裡。
   要加或改內容，只改這個檔，網頁不用動。照上面一筆的格式複製一行來改。 */
const D = [
  ['g','Hello, Neal! Happy birthday!'],
  ['n',"Hi, Gina! Thank you, but it's not my birthday yet."],
  ['g',"It's Thursday in Taipei. It's your birthday today!"],
  ['n',"But, it's still Wednesday in New York."],
  ['g','I see. Am I the first one to say "Happy birthday" to you?'],
  ['n',"Yes, you are. How's the weather in Taipei?"],
  ['g',"It's sunny and warm. How's the weather in New York?"],
  ['n',"It's rainy and cold."],
  ['g','What are you doing?'],
  ['n',"I'm doing my homework. How about you?"],
  ['g',"I'm going swimming with my sister. See you later!"],
  ['n','OK. Have a good time!']
];

const Q = [
  ["Neal's birthday is on Wednesday.",'X','Neal: "But, it\'s still Wednesday in New York." → His birthday is on <b>Thursday</b>.'],
  ["It's rainy and cold in New York.",'O','Neal: "It\'s rainy and cold."'],
  ["Gina can't go swimming with her sister.",'X','Gina: "I\'m going swimming with my sister."'],
  ["It's eight o'clock in the morning in Taipei.",'O','Taipei <b>08:00 a.m.</b> = eight o\'clock in the morning.']
];

const CITIES = [
  ['Taipei','Thursday','New York','Wednesday'],
  ['Taipei','Saturday','Los Angeles','Friday'],
  ['Taipei','Monday','Vancouver','Sunday'],
  ['Taipei','Tuesday','Toronto','Monday'],
  ['Taipei','Sunday','Honolulu','Saturday'],
  ['Taipei','Wednesday','São Paulo','Tuesday']
];

const WX = ['sunny and warm','cloudy and cool','windy and cold','rainy and cold','snowy and cold','sunny and hot'];

const ACT = ['doing my homework','having dinner','watching TV','reading a book','playing basketball','going swimming with my sister','going shopping with my mom','eating breakfast'];

const NAMES = ['Amy','Ken','Lily','Tom','Mia','Leo','Zoe','Max'];
