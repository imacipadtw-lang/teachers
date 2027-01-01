/* 《動物翻翻樂》的清單：單字、句型、課文、題目都在這裡。
   要加或改內容，只改這個檔，網頁不用動。照上面一筆的格式複製一行來改。 */
const EMO = {"rabbit": "🐰", "carrot": "🥕", "monkey": "🐵", "banana": "🍌", "panda": "🐼", "bamboo": "🎋", "cat": "🐱", "fish": "🐟", "dog": "🐶", "bone": "🦴", "bear": "🐻", "honey": "🍯", "mouse": "🐭", "cheese": "🧀", "koala": "🐨", "leaves": "🍃", "fish2": "🐟", "sea": "🌊", "camel": "🐫", "desert": "🏜️", "penguin": "🐧", "ice": "🧊", "monkey2": "🐒", "jungle": "🌴", "bird": "🐦", "tree": "🌳", "cow": "🐮", "farm": "🚜", "owl": "🦉", "forest": "🌲", "pig": "🐷", "tiger": "🐯", "lion": "🦁", "elephant": "🐘", "frog": "🐸", "chick": "🐥", "paw": "🐾", "trophy": "🏆"};

const MODES = [
 {id:'eat',zh:'動物吃什麼',en:'What do they eat?',c:'#ff5d8f',demo:['rabbit','carrot'],pairs:[
  ['rabbit','rabbit','carrot','carrot','Rabbits like carrots.'],
  ['monkey','monkey','banana','banana','Monkeys like bananas.'],
  ['panda','panda','bamboo','bamboo','Pandas like bamboo.'],
  ['cat','cat','fish','fish','Cats like fish.'],
  ['dog','dog','bone','bone','Dogs like bones.'],
  ['bear','bear','honey','honey','Bears like honey.'],
  ['mouse','mouse','cheese','cheese','Mice like cheese.'],
  ['koala','koala','leaves','leaves','Koalas like leaves.']]},
 {id:'home',zh:'動物住哪裡',en:'Where do they live?',c:'#18b56a',demo:['penguin','ice'],pairs:[
  ['fish2','fish','sea','sea','Fish live in the sea.'],
  ['camel','camel','desert','desert','Camels live in the desert.'],
  ['penguin','penguin','ice','ice','Penguins live on the ice.'],
  ['monkey2','monkey','jungle','jungle','Monkeys live in the jungle.'],
  ['bird','bird','tree','tree','Birds live in trees.'],
  ['cow','cow','farm','farm','Cows live on the farm.'],
  ['owl','owl','forest','forest','Owls live in the forest.']]},
 {id:'name',zh:'卡通動物',en:'Animal Names',c:'#7b5cff',demo:['panda',null],pairs:[
  ['cat',  'cat',null,'cat',"It's a cat."],['dog','dog',null,'dog',"It's a dog."],['pig','pig',null,'pig',"It's a pig."],
  ['rabbit','rabbit',null,'rabbit',"It's a rabbit."],['tiger','tiger',null,'tiger',"It's a tiger."],['lion','lion',null,'lion',"It's a lion."],
  ['elephant','elephant',null,'elephant',"It's an elephant."],['monkey','monkey',null,'monkey',"It's a monkey."],['panda','panda',null,'panda',"It's a panda."],
  ['frog','frog',null,'frog',"It's a frog."],['chick','chick',null,'chick',"It's a chick."],['koala','koala',null,'koala',"It's a koala."]]}
];
