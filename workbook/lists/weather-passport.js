/* 《英語天氣護照》的清單：單字、句型、課文、題目都在這裡。
   要加或改內容，只改這個檔，網頁不用動。照上面一筆的格式複製一行來改。
   這個網頁有配好的錄音：新加的英文要另外配音。 */
const WORDS = [
  {id:'airport', en:'airport', zh:'機場', s:'We go to the airport.', sz:'我們去機場。', fill:'We go to the ___.', stop:1, cat:'place', sky:'airport'},
  {id:'classroom', en:'classroom', zh:'教室', s:'The students are in the classroom.', sz:'學生們在教室裡。', fill:'The students are in the ___.', stop:1, cat:'place', sky:'clear', tip:'class（班級）＋ room（房間）＝ <b>classroom</b> 教室'},
  {id:'street', en:'street', zh:'街道', s:'We walk on the street.', sz:'我們走在街上。', fill:'We walk on the ___.', stop:1, cat:'place', sky:'clear'},

  {id:'weather', en:'weather', zh:'天氣', s:'The weather is nice.', sz:'天氣很好。', fill:'The ___ is nice.', stop:2, cat:'wnoun', sky:'weather', tip:'想問天氣怎麼樣，可以說：<b>How is the weather?</b>'},
  {id:'sunny', en:'sunny', zh:'晴朗', s:'It is sunny outside.', sz:'外面天氣晴朗。', fill:'It is ___ outside.', stop:2, cat:'wadj', sky:'sunny', tip:'sun（太陽）＋ ny → <b>sunny</b> 晴朗的'},
  {id:'hot', en:'hot', zh:'熱', s:'Today is very hot.', sz:'今天很熱。', fill:'Today is very ___.', stop:2, cat:'wadj', sky:'hot'},
  {id:'cloudy', en:'cloudy', zh:'多雲', s:'It is cloudy today.', sz:'今天多雲。', fill:'It is ___ today.', stop:2, cat:'wadj', sky:'cloudy', zhNote:'多雲的', tip:'cloud（雲）＋ y → <b>cloudy</b> 多雲的'},
  {id:'rainy', en:'rainy', zh:'下雨', s:'It is rainy today.', sz:'今天下雨。', fill:'It is ___ today.', stop:2, cat:'wadj', sky:'rainy', zhNote:'下雨的', tip:'<b>rainy</b> 用來形容「下雨的天氣」，例如 It is rainy today.'},
  {id:'cold', en:'cold', zh:'冷', s:'It is cold in winter.', sz:'冬天很冷。', fill:'It is ___ in winter.', stop:2, cat:'wadj', sky:'cold', tip:'<b>cold</b> 冷 ↔ <b>hot</b> 熱，是一對相反詞'},

  {id:'windy', en:'windy', zh:'風', s:'It is windy at the beach.', sz:'海邊風很大。', fill:'It is ___ at the beach.', stop:3, cat:'wadj', sky:'windy', zhNote:'風很大的', tip:'<b>windy</b> 是「風很大的」；wind 才是名詞「風」'},
  {id:'warm', en:'warm', zh:'溫暖', s:'Spring is warm.', sz:'春天很溫暖。', fill:'Spring is ___.', stop:3, cat:'wadj', sky:'warm', tip:'<b>warm</b> 溫暖，比 hot（熱）舒服一點'},
  {id:'cloud', en:'cloud', zh:'雲', s:'The sky has many clouds.', sz:'天空有很多雲。', fill:null, stop:3, cat:'wnoun', sky:'cloud', tip:'<b>cloud</b> 是名詞「雲」，很多朵雲要加 s：clouds'},
  {id:'raining', en:'raining', zh:'下雨', s:'It is raining now.', sz:'現在在下雨。', fill:'It is ___ now.', stop:3, cat:'wadj', sky:'raining', zhNote:'正在下雨', tip:'<b>raining</b> 表示「現在正在下雨」，常和 now 一起用；rainy 是「下雨的（天氣）」'},
  {id:'snow', en:'snow', zh:'雪', s:'Snow is white.', sz:'雪是白色的。', fill:'___ is white.', stop:3, cat:'wnoun', sky:'snow', tip:'<b>snow</b> 是名詞「雪」；snowy 是「下雪的」'},
  {id:'snowy', en:'snowy', zh:'下雪', s:'It is snowy in the mountains.', sz:'山上有雪。', fill:'It is ___ in the mountains.', stop:3, cat:'wadj', sky:'snowy', zhNote:'下雪的', tip:'snow（雪）＋ y → <b>snowy</b> 下雪的'},

  {id:'spring', en:'spring', zh:'春天', s:'Flowers bloom in spring.', sz:'春天花開了。', fill:'Flowers bloom in ___.', stop:4, cat:'season', sky:'spring'},
  {id:'summer', en:'summer', zh:'夏天', s:'We swim in summer.', sz:'我們夏天游泳。', fill:'We swim in ___.', stop:4, cat:'season', sky:'summer'},
  {id:'fall', en:'fall', zh:'秋天', s:'Leaves fall in fall.', sz:'秋天落葉。', fill:null, stop:4, cat:'season', sky:'fall', hl:'last', tip:'<b>fall</b> 是美式英文的「秋天」（英式常說 autumn）。fall 也有「落下」的意思，所以這句話有兩個 fall！'},
  {id:'winter', en:'winter', zh:'冬天', s:'It snows in winter.', sz:'冬天下雪。', fill:'It snows in ___.', stop:4, cat:'season', sky:'winter'},
  {id:'santa', en:'Santa Claus', zh:'聖誕老人', s:'Santa Claus brings gifts.', sz:'聖誕老人帶來禮物。', fill:'___ brings gifts.', stop:4, cat:'person', sky:'santa', tip:'<b>Santa</b> 和 <b>Claus</b> 兩個字的開頭都要大寫'},

  {id:'boy', en:'boy', zh:'男孩', s:'The boy is happy.', sz:'那個男孩很開心。', fill:'The ___ is happy.', stop:5, cat:'person', sky:'party'},
  {id:'girl', en:'girl', zh:'女孩', s:'The girl has a red dress.', sz:'那個女孩穿紅色洋裝。', fill:'The ___ has a red dress.', stop:5, cat:'person', sky:'party'},
  {id:'children', en:'children', zh:'孩子們', s:'The children are playing.', sz:'孩子們在玩。', fill:'The ___ are playing.', stop:5, cat:'person', sky:'party', tip:'<b>children</b> 是 child（小孩）的複數，不用再加 s'},
  {id:'friend', en:'friend', zh:'朋友', s:'She is my friend.', sz:'她是我的朋友。', fill:'She is my ___.', stop:5, cat:'person', sky:'party'},
  {id:'lady', en:'lady', zh:'女士', s:'The lady is kind.', sz:'那位女士很善良。', fill:'The ___ is kind.', stop:5, cat:'person', sky:'party'},
  {id:'mr', en:'Mr.', zh:'先生', noPic:true, s:'Mr. Chen is very tall.', sz:'陳先生很高。', fill:'___ Chen is very tall.', stop:5, cat:'title', sky:'party', say:'Mister', tip:'<b>Mr.</b> 放在男生的姓前面，例如 Mr. Chen 陳先生（美式寫法後面有一點）'},
  {id:'mrs', en:'Mrs.', zh:'太太', noPic:true, s:'Mrs. Lee is a doctor.', sz:'李太太是一位醫生。', fill:'___ Lee is a doctor.', stop:5, cat:'title', sky:'party', say:'Missus', tip:'<b>Mrs.</b> 放在已婚女士的姓前面，例如 Mrs. Lee 李太太'},
  {id:'miss', en:'Miss', zh:'小姐', noPic:true, s:'Miss Lin is our teacher.', sz:'林小姐是我們的老師。', fill:'___ Lin is our teacher.', stop:5, cat:'title', sky:'party', tip:'<b>Miss</b> 放在未婚女士的姓前面，沒有點。英文課也常用 Miss 稱呼女老師，例如 Miss Lin（林老師）'},
];

const STOPS = [
  {id:1, icon:'airport', code:'SP101', en:'AIRPORT', zh:'起飛機場', theme:'地點', color:'#EF4F3B', sky:'airport', words:['airport','classroom','street'],
   story:['歡迎登機！我是小雲朵 <b>Puffy</b>，今天當你的導遊。','我們的旅行從機場出發。先學會三個「地方」的英文。','學會了，就能拿到護照上的第一個印章！']},
  {id:2, icon:'sunny', code:'SP202', en:'SUNNY ISLE', zh:'晴雨小島', theme:'天氣（一）', color:'#C97A00', sky:'sunny', words:['weather','sunny','hot','cloudy','rainy','cold'],
   story:['叮咚！我們降落在<b>晴雨小島</b>。','這裡的天氣一下出太陽、一下下大雨。','點一下單字卡，背景的天空就會跟著變喔！']},
  {id:3, icon:'snowy', code:'SP303', en:'SNOW PEAK', zh:'風雪山頂', theme:'天氣（二）', color:'#2F7FC1', sky:'snowy', words:['windy','warm','cloud','raining','snow','snowy'],
   story:['好冷！我們來到<b>風雪山頂</b>。','注意：snow 和 snowy、rainy 和 raining 長得很像。','找出它們哪裡不一樣，你就是天氣小專家！']},
  {id:4, icon:'spring', code:'SP404', en:'SEASON PARK', zh:'四季花園', theme:'四季', color:'#2A9D63', sky:'spring', words:['spring','summer','fall','winter','santa'],
   story:['<b>四季花園</b>一年四季都開放。','春、夏、秋、冬都在這裡，還有一位冬天的神秘嘉賓……','猜猜他是誰？Ho ho ho!']},
  {id:5, icon:'friend', code:'SP505', en:'FRIEND TOWN', zh:'朋友小鎮', theme:'人物', color:'#6E55E8', sky:'party', words:['boy','girl','children','friend','lady','mr','mrs','miss'],
   story:['最後一站：<b>朋友小鎮</b>！','這裡住著男孩、女孩，還有陳先生、李太太和林老師。','學會怎麼稱呼大家，就能交到新朋友！']},
];
