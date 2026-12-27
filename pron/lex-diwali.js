/* 12/28 排燈節派對：I want some ___. 的字、音素、拼字對應，以及每個字可以接受的說法。 */
(function (root) {
  'use strict';
  var CARRIER = [
    { text: 'I', ph: 'AY', g: ['I'], optional: true },
    /* want 的 t 後面接 some，母語者也常不發出來，所以不挑；a 可以是 ɑ／ɔ／ʌ */
    { text: 'want', ph: 'W AA N T', g: ['w', 'a', 'n', 't'], accept: { 1: ['AO', 'AH'] }, soft: { 3: true }, optional: true },
    { text: 'some', ph: 'S AH M', g: ['s', 'o', 'me'], optional: true }
  ];
  /* count＝數得出來（句子裡要加 s）。base＝不加 s 的說法，pl＝加 s 的說法。 */
  var FOODS = {
    rice:      { count: false, base: { text: 'rice', ph: 'R AY S', g: ['r', 'i', 'ce'] }, pl: { text: 'rices', ph: 'R AY S IH Z', g: ['r', 'i', 'ce', '', 's'] } },
    /* 115.12.27：cream 改成 ice cream（冰淇淋）。兩個字當成一個食物名稱來聽；'ce' 後面那一格是不會被吃掉的空白 */
    cream:     { count: false, base: { text: 'ice cream', ph: 'AY S K R IY M', g: ['i', 'ce\u00a0', 'c', 'r', 'ea', 'm'] }, pl: { text: 'ice creams', ph: 'AY S K R IY M Z', g: ['i', 'ce\u00a0', 'c', 'r', 'ea', 'm', 's'], accept: { 6: ['S'] } } },
    egg:       { count: true, base: { text: 'egg', ph: 'EH G', g: ['e', 'gg'], accept: { 0: ['EY'] } }, pl: { text: 'eggs', ph: 'EH G Z', g: ['e', 'gg', 's'], accept: { 0: ['EY'], 2: ['S'] } } },
    hamburger: { count: true, base: { text: 'hamburger', ph: 'HH AE M B ER G ER', g: ['h', 'a', 'm', 'b', 'ur', 'g', 'er'], accept: { 4: ['AH'], 6: ['AH'] } }, pl: { text: 'hamburgers', ph: 'HH AE M B ER G ER Z', g: ['h', 'a', 'm', 'b', 'ur', 'g', 'er', 's'], accept: { 4: ['AH'], 6: ['AH'], 7: ['S'] } } },
    cake:      { count: false, base: { text: 'cake', ph: 'K EY K', g: ['c', 'a', 'ke'] }, pl: { text: 'cakes', ph: 'K EY K S', g: ['c', 'a', 'ke', 's'], accept: { 3: ['Z'] } } },
    apple:     { count: true, base: { text: 'apple', ph: 'AE P AH L', g: ['a', 'pp', '', 'le'], soft: { 2: true } }, pl: { text: 'apples', ph: 'AE P AH L Z', g: ['a', 'pp', '', 'le', 's'], soft: { 2: true }, accept: { 4: ['S'] } } },
    noodle:    { count: true, base: { text: 'noodle', ph: 'N UW D AH L', g: ['n', 'oo', 'd', '', 'le'], soft: { 3: true } }, pl: { text: 'noodles', ph: 'N UW D AH L Z', g: ['n', 'oo', 'd', '', 'le', 's'], soft: { 3: true }, accept: { 5: ['S'] } } },
    fish:      { count: false, base: { text: 'fish', ph: 'F IH SH', g: ['f', 'i', 'sh'] }, pl: { text: 'fishes', ph: 'F IH SH IH Z', g: ['f', 'i', 'sh', 'e', 's'], accept: { 4: ['S'] } } },
    dumpling:  { count: true, base: { text: 'dumpling', ph: 'D AH M P L IH NG', g: ['d', 'u', 'm', 'p', 'l', 'i', 'ng'], soft: { 3: true }, accept: { 6: ['N'] } }, pl: { text: 'dumplings', ph: 'D AH M P L IH NG Z', g: ['d', 'u', 'm', 'p', 'l', 'i', 'ng', 's'], soft: { 3: true }, accept: { 6: ['N'], 7: ['S'] } } },
    chicken:   { count: false, base: { text: 'chicken', ph: 'CH IH K AH N', g: ['ch', 'i', 'ck', 'e', 'n'], accept: { 3: ['IH'] } }, pl: { text: 'chickens', ph: 'CH IH K AH N Z', g: ['ch', 'i', 'ck', 'e', 'n', 's'], accept: { 3: ['IH'], 5: ['S'] } } },
    naan:      { count: false, base: { text: 'naan', ph: 'N AA N', g: ['n', 'aa', 'n'], accept: { 1: ['AE'] } }, pl: { text: 'naans', ph: 'N AA N Z', g: ['n', 'aa', 'n', 's'], accept: { 1: ['AE'], 3: ['S'] } } },
    curry:     { count: false, base: { text: 'curry', ph: 'K ER IY', g: ['c', 'urr', 'y'], accept: { 1: ['AH'] } }, pl: { text: 'curries', ph: 'K ER IY Z', g: ['c', 'urr', 'ie', 's'], accept: { 1: ['AH'], 3: ['S'] } } },
    samosa:    { count: true, base: { text: 'samosa', ph: 'S AH M OW S AH', g: ['s', 'a', 'm', 'o', 's', 'a'], accept: { 1: ['AA', 'AE'], 5: ['AA'] } }, pl: { text: 'samosas', ph: 'S AH M OW S AH Z', g: ['s', 'a', 'm', 'o', 's', 'a', 's'], accept: { 1: ['AA', 'AE'], 5: ['AA'], 6: ['S'] } } }
  };
  function spec(id, opts) {
    var f = FOODS[id]; if (!f) return null; opts = opts || {};
    var right = f.count ? f.pl : f.base, wrong = f.count ? f.base : f.pl;
    /* 門檻用合成語音和 speechocean762 的兒童語料校正過（見 README）：
       少了 s＝拿掉 s 之後對齊比較好，而且評分器也認為原本的 s 沒說出來；
       多了 s＝加上 s 之後對齊好很多，而且評分器認為多出來的 s 真的清楚。rice、fish 本來就以 s／sh 結尾，門檻更高。 */
    var margin = f.count ? 1.5 : (/(S|SH)$/.test(f.base.ph) ? 60 : 25), step = f.count ? 0.5 : 5;
    var food = Object.assign({}, right, { food: id, forms: [Object.assign({ tag: f.count ? 'plural-' : 'plural+', margin: margin, step: step, confirm: f.count ? 'lastMissing' : 'lastAdded' }, wrong)], rivals: [] });
    Object.keys(FOODS).forEach(function (k) { if (k !== id) { var g = FOODS[k], r = g.count ? g.pl : g.base; food.rivals.push({ text: r.text, ph: r.ph, food: k }); } });
    return { words: CARRIER.concat([food]), sens: opts.sens || 0 };
  }
  root.PronLex = { FOODS: FOODS, CARRIER: CARRIER, spec: spec };
})(typeof window !== 'undefined' ? window : globalThis);
