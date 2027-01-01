/* 《動物大冒險》的清單：單字、句型、課文、題目都在這裡。
   要加或改內容，只改這個檔，網頁不用動。照上面一筆的格式複製一行來改。
   這個網頁有配好的錄音：新加的英文要另外配音。 */
const ZH = {rabbit:"兔子",carrot:"紅蘿蔔",monkey:"猴子",banana:"香蕉",panda:"熊貓",bamboo:"竹子",cat:"貓",fish:"魚",dog:"狗",bone:"骨頭",bear:"熊",honey:"蜂蜜",mouse:"老鼠",cheese:"起司",koala:"無尾熊",leaves:"葉子",sea:"海",camel:"駱駝",desert:"沙漠",penguin:"企鵝",ice:"冰",jungle:"叢林",bird:"鳥",tree:"樹",cow:"牛",farm:"農場",owl:"貓頭鷹",forest:"森林",pig:"豬",tiger:"老虎",lion:"獅子",elephant:"大象",frog:"青蛙",chick:"小雞"};

const EMO = {rabbit:"🐰",carrot:"🥕",monkey:"🐵",banana:"🍌",panda:"🐼",bamboo:"🎋",cat:"🐱",fish:"🐟",dog:"🐶",bone:"🦴",bear:"🐻",honey:"🍯",mouse:"🐭",cheese:"🧀",koala:"🐨",leaves:"🍃",fish2:"🐟",sea:"🌊",camel:"🐫",desert:"🏜️",penguin:"🐧",ice:"🧊",monkey2:"🐒",jungle:"🌴",bird:"🐦",tree:"🌳",cow:"🐮",farm:"🚜",owl:"🦉",forest:"🌲",pig:"🐷",tiger:"🐯",lion:"🦁",elephant:"🐘",frog:"🐸",chick:"🐥",paw:"🐾",trophy:"🏆"};

const MODES = [
 {id:'eat',zh:'動物吃什麼',en:'What do they eat?',c:'var(--coral)',cd:'var(--coral-deep)',demo:['rabbit','carrot'],pairs:[
  ['rabbit','rabbit','carrot','carrot','Rabbits like carrots.'],
  ['monkey','monkey','banana','banana','Monkeys like bananas.'],
  ['panda','panda','bamboo','bamboo','Pandas like bamboo.'],
  ['cat','cat','fish','fish','Cats like fish.'],
  ['dog','dog','bone','bone','Dogs like bones.'],
  ['bear','bear','honey','honey','Bears like honey.'],
  ['mouse','mouse','cheese','cheese','Mice like cheese.'],
  ['koala','koala','leaves','leaves','Koalas like leaves.']]},
 {id:'home',zh:'動物住哪裡',en:'Where do they live?',c:'var(--leaf)',cd:'var(--leaf-deep)',demo:['penguin','ice'],pairs:[
  ['fish2','fish','sea','sea','Fish live in the sea.'],
  ['camel','camel','desert','desert','Camels live in the desert.'],
  ['penguin','penguin','ice','ice','Penguins live on the ice.'],
  ['monkey2','monkey','jungle','jungle','Monkeys live in the jungle.'],
  ['bird','bird','tree','tree','Birds live in trees.'],
  ['cow','cow','farm','farm','Cows live on the farm.'],
  ['owl','owl','forest','forest','Owls live in the forest.']]},
 {id:'name',zh:'圖字配對',en:'Animal Names',c:'var(--teal)',cd:'var(--teal-deep)',demo:['lion','tiger'],pairs:[
  ['cat','cat',null,'cat',"It's a cat."],['dog','dog',null,'dog',"It's a dog."],['pig','pig',null,'pig',"It's a pig."],
  ['rabbit','rabbit',null,'rabbit',"It's a rabbit."],['tiger','tiger',null,'tiger',"It's a tiger."],['lion','lion',null,'lion',"It's a lion."],
  ['elephant','elephant',null,'elephant',"It's an elephant."],['monkey','monkey',null,'monkey',"It's a monkey."],['panda','panda',null,'panda',"It's a panda."],
  ['frog','frog',null,'frog',"It's a frog."],['chick','chick',null,'chick',"It's a chick."],['koala','koala',null,'koala',"It's a koala."]]}
];
