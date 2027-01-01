/* 《Unit 2 Way to School》的清單：單字、句型、課文、題目都在這裡。
   要加或改內容，只改這個檔，網頁不用動。照上面一筆的格式複製一行來改。 */
const MODES = [
  {k:'bus',label:'by bus',ic:'🚌',c:'var(--bus)',tpr:'拉吊環'},
  {k:'mrt',label:'by MRT (by metro)',short:'by metro',ic:'🚇',c:'var(--mrt)',tpr:'抓扶桿'},
  {k:'car',label:'by car',ic:'🚗',c:'var(--car)',tpr:'轉方向盤'},
  {k:'foot',label:'on foot',ic:'🚶',c:'var(--foot)',tpr:'原地走路'},
  {k:'bike',label:'by bike',ic:'🚲',c:'var(--bike)',tpr:'踩踏板'}
];

const DAYS = [
  {d:'Mon.',full:'Monday',w:'sunny ☀️',c:[2,3,4,7,9]},
  {d:'Tue.',full:'Tuesday',w:'windy and cloudy 🌬️',c:[8,5,9,2,1]},
  {d:'Wed.',full:'Wednesday',w:'rainy 🌧️',c:[9,7,8,1,0]},
  {d:'Thur.',full:'Thursday',w:'? Guess!',c:[8,5,7,3,2]},
  {d:'Fri.',full:'Friday',w:'sunny ☀️',c:[0,4,3,10,8]}
];

const WORDS = ['on foot','by bus','by car','by bike','by metro','five','six','eight','one','two','nine'];
