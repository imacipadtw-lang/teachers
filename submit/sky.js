/* 繳交主頁的天空：跟著現在的時間和草屯的天氣變（115.12.29 管理者：「下午的時候就會是夕陽的樣子，而且隨著每天的天氣也跟著窗外的天氣做變化」）

   時間：用日期和學校的經緯度算出當天的日出、日落，天空的顏色每分鐘慢慢換——天快亮 → 日出 → 白天 → 下午的金色 → 夕陽 → 天剛黑 → 晚上。
   天氣：Open-Meteo（免金鑰；非營利可以免費用，資料 CC BY 4.0，頁面上要留它的連結），15 分鐘問一次；問不到就只跟著時間變。
         它是氣象模型推算的草屯現在天氣，不是學校的氣象站，和窗外偶爾會有出入。
   文字一定看得清楚：每次換顏色都算對比，不夠就把天空調亮或調暗。

   預覽：?clock=17:05（時間）、?sky=clear｜cloudy｜overcast｜fog｜rain｜storm（天氣）、?time=day｜dusk｜night */
(function(){
'use strict';
var LAT = 23.98, LON = 120.73, TZ = 8, KEY = 'submitHome.sky', root = document.documentElement;
var QS = new URLSearchParams(location.search);

/* 每個時段的顏色：a 天空上、b 天空中、c 天空下、f 遠山、n 近山、m 草地、w 窗戶、k 雲（最後一個數字是透明度） */
var P = {
  night:   { a:'0e2942', b:'1c4564', c:'336684', f:'2a5b57', n:'1d4740', m:'1a3f39', w:'ffd964', k:[255,255,255,.13] },
  before:  { a:'22406b', b:'5b5c86', c:'c08d8c', f:'3f6a69', n:'2c5a52', m:'29534a', w:'ffd964', k:[255,225,225,.22] },
  dawn:    { a:'a9c6e8', b:'fbd3cb', c:'ffecd0', f:'cfe0d0', n:'a2cdb0', m:'8cc49c', w:'ffe39a', k:[255,243,240,.92] },
  day:     { a:'bfe2f8', b:'e4f3fc', c:'fbf8ec', f:'d3ecdc', n:'a8d8b3', m:'93cfa2', w:'bfe2f8', k:[255,255,255,.92] },
  gold:    { a:'b9d6ec', b:'fde6bd', c:'ffefcf', f:'dbe5be', n:'b0d09c', m:'9cc98e', w:'ffe6a0', k:[255,248,232,.92] },
  sunset:  { a:'9db4dc', b:'fbb088', c:'ffd58c', f:'cfb98c', n:'93b07f', m:'83a975', w:'ffdc7a', k:[255,226,204,.9] },
  after:   { a:'2f4478', b:'875a86', c:'ea9c78', f:'5b6470', n:'35594f', m:'2f5048', w:'ffd964', k:[255,205,200,.3] }
};
var WX = {
  clear:    { t:'晴' }, cloudy:{ t:'多雲' },
  overcast: { t:'陰天', d:.62, l:.98 }, fog:{ t:'有霧', d:.7, l:1.03 },
  rain:     { t:'下雨', d:.72, l:.88 }, storm:{ t:'雷雨', d:.76, l:.78 }
};

function hex(h){ return [0, 2, 4].map(function(i){ return parseInt(h.substr(i, 2), 16); }); }
function mix(x, y, t){ return x.map(function(v, i){ return v + (y[i] - v) * t; }); }
function css(c){ return c.length > 3 ? 'rgba(' + c.slice(0, 3).map(Math.round).join(',') + ',' + c[3].toFixed(2) + ')' : 'rgb(' + c.map(Math.round).join(',') + ')'; }
function lum(c){ var v = c.slice(0, 3).map(function(x){ x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }
function ratio(x, y){ var a = lum(x), b = lum(y); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); }
function pal(name){ var o = {}, p = P[name]; Object.keys(p).forEach(function(k){ o[k] = typeof p[k] === 'string' ? hex(p[k]) : p[k].slice(); }); return o; }
function blend(x, y, t){ var o = {}; Object.keys(x).forEach(function(k){ o[k] = mix(x[k], y[k], t); }); return o; }

/* 當天的日出、日落（一天裡的第幾分鐘，臺灣時間）；誤差約一兩分鐘 */
function sun(y, m, d){
  var rad = Math.PI / 180, n = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 864e5), g = 2 * Math.PI / 365 * (n - 1);
  var eq = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2*g) - .040849 * Math.sin(2*g));
  var de = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2*g) + .000907 * Math.sin(2*g) - .002697 * Math.cos(3*g) + .00148 * Math.sin(3*g);
  var ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(LAT * rad) * Math.cos(de)) - Math.tan(LAT * rad) * Math.tan(de)) / rad, noon = 720 - 4 * LON - eq + TZ * 60;
  return { rise: noon - 4 * ha, set: noon + 4 * ha };
}
function at(min, s){
  var r = s.rise, e = s.set;
  /* 天亮、天黑那一刻字要從白換成深色（或反過來），中間的顏色兩種字都看不清楚，所以那兩個地方直接換過去 */
  if(min < r - 12){ return min < r - 70 ? pal('night') : blend(pal('night'), pal('before'), Math.min(1, (min - r + 70) / 45)); }
  if(min > e + 6){ return min > e + 60 ? pal('night') : blend(pal('after'), pal('night'), Math.max(0, (min - e - 18) / 42)); }
  var K = [[r - 12, 'dawn'], [r + 12, 'dawn'], [r + 85, 'day'], [e - 175, 'day'], [e - 80, 'gold'], [e - 22, 'sunset'], [e + 6, 'sunset']];
  for(var i = 1; i < K.length; i++) if(min <= K[i][0]) return blend(pal(K[i-1][1]), pal(K[i][1]), Math.max(0, (min - K[i-1][0]) / (K[i][0] - K[i-1][0])));
  return pal('sunset');
}
/* 陰天、起霧、下雨：顏色變灰、變暗 */
function weather(p, w){
  if(!w || !w.d) return p; var o = {};
  Object.keys(p).forEach(function(k){
    if(k === 'w'){ o[k] = p[k]; return; }
    var c = p[k], y = .3 * c[0] + .59 * c[1] + .11 * c[2], land = k === 'f' || k === 'n' || k === 'm', d = land ? w.d * .45 : w.d, l = land ? (1 + w.l) / 2 : w.l;
    o[k] = mix(c.slice(0, 3), [y * .955, y * 1.005, y * 1.06], d).map(function(v){ return Math.min(255, v * l); }); if(c.length > 3) o[k].push(Math.min(.95, c[3] * 1.1));
  });
  return o;
}

var last = null, wx = null;
var DEEP = hex('123a52'), DEEP2 = hex('2c5469'), PALE = hex('f3f9fd'), PALE2 = hex('d3e6f2');
function paint(n){
  last = n; var s = sun(n.y, n.m, n.d), min = n.h * 60 + (n.i || 0), q = QS.get('time'), c = /^(\d{1,2}):(\d\d)$/.exec(QS.get('clock') || '');
  if(c) min = +c[1] * 60 + +c[2]; else if(q === 'day') min = 720; else if(q === 'dusk') min = s.set - 14; else if(q === 'night') min = 1290;
  var dark = min < s.rise - 12 || min > s.set + 6, kind = dark ? 'night' : ((min < s.rise + 40 || min > s.set - 100) ? 'dusk' : 'day');
  var p = weather(at(min, s), wx && WX[wx.kind]), ink = dark ? PALE : DEEP, sub = dark ? PALE2 : DEEP2, to = dark ? [0, 12, 26] : [255, 255, 255];
  for(var i = 0; i < 30 && Math.min(ratio(ink, p.a), ratio(ink, p.b)) < 5.6; i++){ p.a = mix(p.a, to, .05); p.b = mix(p.b, to, .05); }
  if(Math.min(ratio(sub, p.a), ratio(sub, p.b)) < 4.7) sub = ink;
  var set = { '--sky-a':p.a, '--sky-b':p.b, '--sky-c':p.c, '--ridge-far':p.f, '--ridge-near':p.n, '--mound':p.m, '--win':p.w, '--cloud':p.k.slice(0, 3), '--hero-ink':ink, '--hero-sub':sub };
  Object.keys(set).forEach(function(k){ root.style.setProperty(k, css(set[k])); });
  root.style.setProperty('--cloud-o', p.k[3].toFixed(2));
  root.setAttribute('data-time', kind);
  /* 太陽：下午開始往山後面落下，清晨從山後面升起；0＝還在高處，1＝到山邊 */
  var low = Math.min(1.25, Math.max(0, (min - (s.set - 130)) / 130)), up = Math.min(1.1, Math.max(0, 1 - (min - s.rise) / 100)), morning = min < 720;
  root.style.setProperty('--sun', (morning ? up : low).toFixed(3));
  root.setAttribute('data-sun', dark || !(morning ? up > 0 && min > s.rise - 12 : low > 0) ? '' : (morning ? 'rise' : 'set'));
  root.setAttribute('data-wx', wx ? wx.kind : 'clear');
  var meta = document.querySelector('meta[name="theme-color"]'); if(meta) meta.setAttribute('content', css(p.a));
  return { min:min, rise:s.rise, set:s.set };
}

/* ---------- 天氣 ---------- */
function kindOf(c){ return c <= 1 ? 'clear' : c === 2 ? 'cloudy' : c === 3 ? 'overcast' : (c === 45 || c === 48) ? 'fog' : c >= 95 ? 'storm' : 'rain'; }
function word(c){ return c === 0 ? '晴' : c === 1 ? '晴時多雲' : c === 2 ? '多雲' : c === 3 ? '陰天' : (c === 45 || c === 48) ? '有霧' : c >= 95 ? '雷雨' : c <= 57 ? '毛毛雨' : c >= 80 ? '陣雨' : c === 65 ? '大雨' : '下雨'; }
function use(code, temp){ wx = { kind:kindOf(code), text:word(code), temp:Math.round(temp) }; if(last) paint(last); if(Sky.onchange) Sky.onchange(); }
function load(){
  var f = QS.get('sky'); if(WX[f]){ wx = { kind:f, text:WX[f].t, temp:null }; if(last) paint(last); if(Sky.onchange) Sky.onchange(); return; }
  if(document.hidden || !window.fetch) return;
  try{ var o = JSON.parse(localStorage.getItem(KEY)); if(o && Date.now() - o.at < 14 * 60000 && Date.now() >= o.at){ use(o.c, o.t); return; } }catch(e){}
  fetch('https://api.open-meteo.com/v1/forecast?latitude=' + LAT + '&longitude=' + LON + '&current=temperature_2m,weather_code&timezone=Asia%2FTaipei', { referrerPolicy:'no-referrer', credentials:'omit' })
    .then(function(r){ if(!r.ok) throw 0; return r.json(); })
    .then(function(j){ var c = j.current, k = Number(c.weather_code), t = Number(c.temperature_2m); if(!isFinite(k) || !isFinite(t) || c.weather_code === null) throw 0; try{ localStorage.setItem(KEY, JSON.stringify({ at:Date.now(), c:k, t:t })); }catch(e){} use(k, t); })
    .catch(function(){ /* 沒有天氣資料：天空只跟著時間變 */ });
}
var Sky = window.Sky = { paint:paint, load:load, now:function(){ return wx; }, onchange:null, _set:function(kind){ wx = { kind:kind, text:WX[kind].t, temp:null }; } };
setInterval(load, 15 * 60000);
document.addEventListener('visibilitychange', function(){ if(!document.hidden) load(); });
})();
