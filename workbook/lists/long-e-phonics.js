/* 《Long E 魔法發音課》的清單：單字、句型、課文、題目都在這裡。
   要加或改內容，只改這個檔，網頁不用動。照上面一筆的格式複製一行來改。
   這個網頁有配好的錄音：新加的英文要另外配音。 */
var WORDS = {
  Pete:{p:'e_e',pic:'🧒',seg:[['P','c'],['e','v'],['t','c'],['e','q']]},
  these:{p:'e_e',pic:'👉🍎',seg:[['th','c'],['e','v'],['s','c'],['e','q']]},
  Eve:{p:'e_e',pic:'👧',seg:[['E','v'],['v','c'],['e','q']]},
  Steve:{p:'e_e',pic:'👦',seg:[['St','c'],['e','v'],['v','c'],['e','q']]},
  bee:{p:'ee',pic:'🐝',seg:[['b','c'],['e','v'],['e','v']]},
  tree:{p:'ee',pic:'🌳',seg:[['tr','c'],['e','v'],['e','v']]},
  see:{p:'ee',pic:'👀',seg:[['s','c'],['e','v'],['e','v']]},
  feet:{p:'ee',pic:'🦶',seg:[['f','c'],['e','v'],['e','v'],['t','c']]},
  green:{p:'ee',pic:'🟢',seg:[['gr','c'],['e','v'],['e','v'],['n','c']]},
  three:{p:'ee',pic:'3️⃣',seg:[['thr','c'],['e','v'],['e','v']]},
  tea:{p:'ea',pic:'🍵',seg:[['t','c'],['e','v'],['a','v']]},
  sea:{p:'ea',pic:'🌊',seg:[['s','c'],['e','v'],['a','v']]},
  eat:{p:'ea',pic:'🍽️',seg:[['e','v'],['a','v'],['t','c']]},
  read:{p:'ea',pic:'📖',seg:[['r','c'],['e','v'],['a','v'],['d','c']]},
  meat:{p:'ea',pic:'🍖',seg:[['m','c'],['e','v'],['a','v'],['t','c']]},
  beach:{p:'ea',pic:'🏖️',seg:[['b','c'],['e','v'],['a','v'],['ch','c']]}
};

var MAGIC = [
  {base:'pet',basePic:'🐶',baseTxt:'pet 是「寵物」。現在，字尾來了一個會魔法的 e⋯⋯',word:'Pete',pic:'🧒',doneTxt:'變成 Pete！字尾的 e 噓～不說話，但前面的 e 大聲念自己的名字「E！」'},
  {base:'thes',basePic:'❓',baseTxt:'th-e-s 還不是一個字。加上魔法 e 會變成什麼？',word:'these',pic:'👉🍎',doneTxt:'變成 these「這些」！一樣：字尾 e 安靜，前面的 e 念「E！」'}
];

var STORY = [
  {k:'s1',pic:'🌊',html:'P<b>e</b>t<u>e</u> is at the s<b>e</b><u>a</u>.'},
  {k:'s2',pic:'🐝🌳',html:'H<b>e</b> s<b>e</b><u>e</u>s a b<b>e</b><u>e</u> in a tr<b>e</b><u>e</u>.'},
  {k:'s3',pic:'🍵🍑',html:'<b>E</b>v<u>e</u> has t<b>e</b><u>a</u> and a p<b>e</b><u>a</u>ch.'},
  {k:'s4',pic:'👉🍎',html:'Th<b>e</b>s<u>e</u> are for m<b>e</b>!'},
  {k:'s5',pic:'🍽️📖🌊',html:'W<b>e</b> <b>e</b><u>a</u>t, w<b>e</b> r<b>e</b><u>a</u>d, w<b>e</b> s<b>e</b><u>e</u> the s<b>e</b><u>a</u>.'}
];

var DEXW = ['Pete','these','Eve','Steve','bee','tree','see','feet','tea','sea','eat','read'];

var BLEND = ['bee','tree','tea','sea','Pete','these','feet','read'];

var SORT = ['Pete','bee','tea','these','tree','sea','feet','eat','Eve','green','read','see'];

var LS = ['Pete','these','bee','tree','tea','sea','feet','read'];

var PK = [['tea','🍵',1],['meat','🍖',1],['peach','🍑',1],['cheese','🧀',1],['beans','🫘',1],['sweets','🍬',1],['eggs','🥚',0],['pen','🖊️',0],['bed','🛏️',0],['hen','🐔',0]];

var DET = [['seed','🌱'],['leaf','🍃'],['feed','🍼'],['team','⚽'],['deep','🕳️'],['seal','🦭'],['jeep','🚙'],['bean','🫘']];

var QA = [['bee','🐝'],['tree','🌳'],['sea','🌊'],['seal','🦭'],['leaf','🍃'],['jeep','🚙'],['peach','🍑'],['seed','🌱']];

var CHECK = ['我能分辨短音 e（ㄝ）和長音 E（ㄧ～）','我知道魔法 e：字尾 e 不出聲，前面的 e 念名字','我知道 ee、ea 都念「E～」，第一個母音說話','我能自己讀出沒學過的 ee / ea 新字','我能用 I can see a ___. 回答問題'];
