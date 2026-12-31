'use strict';
// 指令的規則：看懂一句話、找到項目、套用更改。網頁與 tools/ 共用，不碰畫面。
{
const T = new Map([...MPFOLD[0]].map((c, k) => [c, MPFOLD[1][k]]));
const one = c => { const l = c.toLowerCase(); return T.get(c) || (l.length === 1 ? l : c); };
const fold = s => Array.from({ length: s.length }, (_, k) => one(s[k])).join('');        // 長度不變，位置對得上
const nk = s => s.normalize('NFKC');
const key = s => fold(nk(s)).replace(/[\s·・,，.。:：;；!！?？()（）\[\]【】「」『』《》〈〉"'“”‘’\-－—–_/／、~～|&+與与和]/g, '');
const u64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const to64 = b => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };

/* ---------- 封起來、打開 ---------- */
const aes = k => crypto.subtle.importKey('raw', u64(k), 'AES-GCM', false, ['encrypt', 'decrypt']);
async function seal(k, o) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(k), new TextEncoder().encode(JSON.stringify(o))));
  const r = new Uint8Array(12 + c.length); r.set(iv); r.set(c, 12);
  return 'MP1.' + to64(r);
}
async function unseal(k, s) {
  const r = u64(s.replace(/\s/g, '').replace(/^MP1\./, ''));
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: r.slice(0, 12) }, await aes(k), r.slice(12))));
}
// 自動加入的新作品：每一筆用公開鑰匙封好，只有解開清單的人讀得到
async function addNew(d, file) {
  let n = 0;
  const pk = await crypto.subtle.importKey('jwk', d.priv, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']);
  const have = new Set(d.cats.flatMap(c => c.g.flatMap(g => g.i.map(i => i.id))));
  for (const e of file.items) try {
    const k = await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, pk, u64(e.k));
    const ak = await crypto.subtle.importKey('raw', k, 'AES-GCM', false, ['decrypt']);
    const x = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u64(e.iv) }, ak, u64(e.d))));
    if (have.has(x.id)) continue;
    const c = d.cats.find(c => c.n0 === x.cat || c.n === x.cat) || d.cats[0];
    let g = c.g.find(g => g.n0 === x.group || g.n === x.group);
    if (!g && c.board && /^G\dL\d\d?$/.test(x.group)) {        // 還沒有的課次：自動多一格，依年級、單元排好
      const k = c.g.findIndex(z => z.n.localeCompare(x.group, 'en', { numeric: true }) > 0);
      c.g.splice(k < 0 ? c.g.length : k, 0, g = { n: x.group, i: [] });
    }
    if (!g) { g = c.g.find(g => g.n === '新加入'); if (!g) c.g.push(g = { n: '新加入', i: [] }); }
    g.i.unshift({ id: x.id, t: x.t, k: x.k, d: x.d, l: x.l }); have.add(x.id); n++;
  } catch { /* 這一筆打不開就跳過，其他照常 */ }
  return n;
}

/* ---------- 套用更改 ---------- */
const COLORS = ['#7a3e8e', '#2f6f62', '#9a4a1f', '#3a5a9b', '#8a2f4f', '#4f6420'];
function prep(d) { d.cats.forEach((c, k) => { c.x ??= k; c.n0 ??= c.n; c.g.forEach(g => { g.n0 ??= g.n; }); }); d.gone ??= []; return d; }
const cat = (d, x) => d.cats.find(c => c.x === x);
const grp = (c, n) => c && c.g.find(g => g.n === n);
function take(d, id) {
  for (const c of d.cats) for (const g of c.g) { const k = g.i.findIndex(i => i.id === id); if (k >= 0) return { i: g.i.splice(k, 1)[0], c, g, k }; }
}
function put(list, x, p) { p === 'l' ? list.push(x) : list.unshift(x); }
function near(list, x, ref, after) { list.splice(list.indexOf(x), 1); let k = ref === 'f' ? 0 : ref === 'l' ? list.length : list.indexOf(ref); if (k < 0) k = list.length; list.splice(after ? k + 1 : k, 0, x); }
function apply(d, o) {
  const c = 'c' in o ? cat(d, o.c) : null; let f, g;
  switch (o.o) {
    case 'mv':
      if (!c || !(f = take(d, o.id))) return;
      g = grp(c, o.g); if (!g) c.g.push(g = { n: o.g, i: [] });
      return put(g.i, f.i, o.p);
    case 'pos': if ((f = take(d, o.id))) put(f.g.i, f.i, o.p); return;
    case 'rn': for (const c of d.cats) for (const g of c.g) for (const i of g.i) if (i.id === o.id) i.t = o.t; return;
    case 'hd': if ((f = take(d, o.id))) d.gone.push({ i: f.i, c: f.c.x, g: f.g.n }); return;
    case 'sh': {
      const k = d.gone.findIndex(z => z.i.id === o.id); if (k < 0) return;
      const z = d.gone.splice(k, 1)[0], h = cat(d, z.c) || d.cats[0];
      g = grp(h, z.g); if (!g) h.g.push(g = { n: z.g, i: [] });
      return g.i.unshift(z.i);
    }
    case 'cn': if (c) c.n = o.n; return;
    case 'gn': if ((g = grp(c, o.g)) && !grp(c, o.n)) g.n = o.n; return;
    case 'ca': if (!c) d.cats.push({ x: o.c, n: o.n, n0: o.n, s: '', c: COLORS[d.cats.length % COLORS.length], g: [] }); return;
    case 'ga': if (c && !grp(c, o.g)) c.g.push({ n: o.g, i: [] }); return;
    case 'cd': if (c && d.cats.length > 1 && !c.g.some(g => g.i.length)) d.cats.splice(d.cats.indexOf(c), 1); return;
    case 'gd': if ((g = grp(c, o.g)) && !g.i.length) c.g.splice(c.g.indexOf(g), 1); return;
    case 'cp': if (c) near(d.cats, c, typeof o.r === 'string' && 'fl'.includes(o.r) ? o.r : cat(d, o.r), o.a); return;
    case 'gp': if ((g = grp(c, o.g))) near(c.g, g, 'fl'.includes(o.r) ? o.r : grp(c, o.r), o.a); return;
    case 'gm': {
      const t = cat(d, o.t); g = grp(c, o.g); if (!g || !t || t === c) return;
      c.g.splice(c.g.indexOf(g), 1);
      const s = grp(t, g.n); s ? s.i.unshift(...g.i) : t.g.push(g); return;
    }
    case 'ad': if (c) { g = grp(c, o.g); if (!g) c.g.push(g = { n: o.g, i: [] }); g.i.unshift({ id: o.id, t: o.t, k: '網頁', d: o.d, l: [['連結', o.u, 1]] }); }
  }
}
// 一次更改叫一批：{b:編號, o:[…], s:說明}。已經寫進主頁的那幾批（d.done）不再重做
function build(base, batches) {
  const d = prep(structuredClone(base)), done = new Set(d.done || []);
  for (const b of batches) if (!done.has(b.b)) for (const o of b.o) apply(d, o);
  return d;
}

/* ---------- 看懂一句話 ---------- */
const Q = /^[\s「『"'“‘《]+|[\s」』"'”’》。!！?？,，]+$/g;
const tidy = s => s.replace(Q, '').replace(/^(?:那個|那个|這個|这个)/, '').trim();
const HIDE = '隐藏起来|隐藏|藏起来|删除|删掉|移除|拿掉|去掉|不要显示|不要了|收起来';
function parse(raw) {
  const s0 = nk(raw).trim().replace(/[。!?\s]+$/, ''), cut = (fold(s0).match(/^(?:请|帮我|麻烦你|麻烦|我要|我想要|我想|想要|可以|能不能|你|,|\s)+/) || [''])[0].length;
  const s = s0.slice(cut), f = fold(s);
  const at = (m, k) => { const [a, b] = m.indices[k]; return tidy(s.slice(a, b)); };
  let m;
  if (!s) return { a: 'none' };
  if ((m = s.match(/https?:\/\/\S+/i))) {
    const rest = s.replace(m[0], '\u0001'), r = fold(rest);
    const t = r.match(/(?:放|加|移)?(?:到|进|在)\s*([^\u0001]+)$/d);
    const place = t ? tidy(rest.slice(...t.indices[1])) : '';
    let name = t ? rest.slice(0, t.index) : rest;
    name = name.replace(/\u0001/g, ' '); const c = fold(name).match(/^\s*(?:把|将)?\s*(?:新增|加入|增加|加)?\s*(?:网址|网页|连结|链接)?\s*[:：]?/)[0].length;
    return { a: 'add', u: m[0], t: tidy(name.slice(c)), y: place };
  }
  const P = '(?:真实的?|真的|好看的?|漂亮的?|背景的?|主页的?|首页的?|格子的?|所有的?|全部的?|这些|别的|其他的?|新的?|一些|几张|一组|一批|一下)*(?:图片|照片|相片|图)', T = '(?:吧|了|一下|一组|一批|回来)?(?:[\\s,，]*比较不(?:会)?腻)?$';
  if (new RegExp('^' + P + '(?:的)?(?:来源|出处|授权|作者)$').test(f)) return { a: 'pic', x: 'src' };
  if (new RegExp('^(?:(?:不要显示|不显示|不要放|不要|不放|关掉|关闭|拿掉|移除|取消|隐藏|去掉|删掉|删除)' + P + '|' + P + '(?:不要|关掉|关闭|拿掉|隐藏|去掉))' + T).test(f)) return { a: 'pic', x: 'off' };
  if (new RegExp('^(?:再?换掉?|更换|更新)(?:一下|一组|一批)?' + P + T + '|^' + P + '(?:再?换掉?|更换)' + T).test(f)) return { a: 'pic', x: 'next' };
  if (new RegExp('^(?:要|打开|开启|显示|恢复|放回?|加上?|抓)' + P + T).test(f)) return { a: 'pic', x: 'on' };
  if (/^(?:全部|所有)(?:更改|改动)?(?:都)?(?:复原|还原|取消|重来)$|^恢复原状$|^全部重来$/.test(f)) return { a: 'reset' };
  if (/^(?:复原|还原|撤销|撤回|上一步|undo|取消(?:上一步|上一个|刚才的|刚刚的)?|回复)(?:上一步|上一个|刚才的?|刚刚的?)?(?:更改|动作|改动)?$/.test(f)) return { a: 'undo' };
  if (/^(?:看|显示|列出|找)?(?:一下)?(?:已经|被|我)?隐藏(?:起来)?(?:的)?(?:项目|东西|作品|清单|了什么)?$/.test(f) && f !== '隐藏') return { a: 'gone' };
  if (/^(?:同步|同步码|更改码|复制更改|汇出|导出)$/.test(f)) return { a: 'sync' };
  if (/^(?:说明|怎么用|帮助|help|例子|\?)$/.test(f)) return { a: 'help' };
  if ((m = f.match(/^(?:在\s*(.+?)\s*(?:里面|里|中|下面|底下|下)?\s*)?(?:新增|增加|建立|新建|加|开)\s*(?:一个|1个)?\s*(?:新的|新)?\s*(大分类|小分类|子分类|分类|类别)\s*(?:叫做|叫|名为|名叫|:|：)?\s*(.+)$/d))) {
    const small = m[2] === '小分类' || m[2] === '子分类' || !!m[1]; let n = at(m, 3), y = m[1] ? at(m, 1) : '';
    const k = small && !y && fold(n).match(/^(.+?)\s*(?:到|在)\s*(.+)$/d);
    if (k) { y = tidy(n.slice(...k.indices[2])); n = tidy(n.slice(...k.indices[1])); }
    return { a: small ? 'newg' : 'newc', n, y };
  }
  if ((m = f.match(/^(?:取消隐藏|不要隐藏|恢复|还原|重新显示|显示|找回)\s*(.+)$/d))) return { a: 'show', x: at(m, 1) };
  if ((m = f.match(/^(?:取消常用|取消加星|取消星号|不要常用)\s*(.+)$/d)) || (m = f.match(/^(?:把|将)?\s*(.+?)\s*(?:从常用(?:里|中)?(?:拿掉|移除|去掉|删除)|取消常用|取消加星|取消星号)$/d))) return { a: 'unfav', x: at(m, 1) };
  if ((m = f.match(/^(?:把|将)?\s*(.+?)\s*(?:加星号|加星|设为常用|设成常用|标成常用)$/d))) return { a: 'fav', x: at(m, 1) };
  if ((m = f.match(/^(?:找|搜寻|搜索|寻找|打开|开启|查)\s*(?:一下)?\s*(.+)$/d))) return { a: 'find', x: at(m, 1) };
  if ((m = f.match(/^(?:把|将)?\s*(.+?)\s*的\s*(?:大分类|小分类|分类|类别|位置)\s*(?:改|换|移)(?:成|到|为|去|至)?\s*(.+)$/d))) return { a: 'move', t: [[at(m, 1), at(m, 2)]] };
  // 名稱裡可能剛好有「改」「放」等字：每一個可能的斷點都留著，交給 plan 挑對得上的
  const cutAll = re => [...f.matchAll(re)].map(m => [tidy(s.slice(0, m.index).replace(/^\s*(?:把|將|将)/, '')).replace(/的(?:名字|名稱|名称|標題|标题)$/, ''), tidy(s.slice(m.index + m[0].length))]).filter(p => p[0] && p[1]);
  const quoted = i => (s.slice(0, i).match(/[「『“]/g) || []).length > (s.slice(0, i).match(/[」』”]/g) || []).length;
  let mv = cutAll(/(?:移动|移|搬|改放|放|挪|归类|归|换|改|拉|排|加|调|分)(?:到|去|至|进|入|在|回)+/g);
  if ((m = f.match(/^(?:移动|移|搬|调)\s*(.+?)\s*(?:到|去|至)\s*(.+)$/d))) mv.unshift([at(m, 1), at(m, 2)]);
  const rn = [...f.matchAll(/(?:重新命名|改名字|改名|更名|命名|改成|改为|改叫|换成)(?:为|成|叫做|叫|到|:)?/g)].filter(m => m.index && !quoted(m.index))
    .map(m => [tidy(s.slice(0, m.index).replace(/^\s*(?:把|將|将)/, '')).replace(/的(?:名字|名稱|名称|標題|标题)?$/, ''), tidy(s.slice(m.index + m[0].length))]).filter(p => p[0] && p[1]);
  if ((m = f.match(new RegExp('^(?:' + HIDE + ')\\s*(.+)$', 'd')))) return { a: 'hide', x: at(m, 1) };
  if ((m = f.match(new RegExp('^(?:把|将)?\\s*(.+?)\\s*(?:' + HIDE + ')$', 'd')))) return { a: 'hide', x: at(m, 1) };
  if (rn.length && !(mv.length && f.indexOf('到') < f.search(/改|更名|命名|换成/) && f.includes('到'))) return { a: 'rename', t: rn };
  if (mv.length) return { a: 'move', t: mv };
  return { a: 'none' };
}

/* ---------- 找項目、找分類 ---------- */
const KIND = /^(大分類|大分类|小分類|小分类|子分類|分類|分类|類別|类别)\s*|\s*(?:這個|这个)?(?:大分類|大分类|小分類|小分类|子分類|分類|分类|類別|类别)$/g;
function what(d, x) {                     // → {items:[], cats:[], groups:[], all, sure}
  const items = d.cats.flatMap(c => c.g.flatMap(g => g.i)), groups = d.cats.flatMap(c => c.g.map(g => ({ c, g })));
  let fx = fold(nk(x)), all = false, m;
  if ((m = fx.match(/^(?:所有|全部|每个|每一个)(?:的)?\s*(?:有|含有|含|叫)?\s*(.+)$/d))) { all = true; x = nk(x).slice(m.indices[1][0]); }
  else if ((m = fx.match(/^(.+?)\s*(?:的)?(?:全部|所有|通通|都)$/d))) { all = true; x = nk(x).slice(...m.indices[1]); }
  if (all) x = x.replace(/(?:的)?(?:作品|項目|项目|網頁|网页|東西|东西)?$/, '');
  const want = KIND.test(nk(x)); KIND.lastIndex = 0;
  const bare = tidy(nk(x).replace(KIND, '')); KIND.lastIndex = 0;
  const kb = key(bare), kx = key(x), none = { items: [], cats: [], groups: [], all };
  if (!kx) return none;
  const cs = d.cats.filter(c => key(c.n) === kb), gs = groups.filter(z => key(z.g.n) === kb);
  if (want && (cs.length || gs.length)) return /小|子/.test(x) && gs.length ? { ...none, groups: gs, sure: gs.length === 1 } : cs.length ? { ...none, cats: cs, sure: true } : { ...none, groups: gs, sure: gs.length === 1 };
  let h = items.filter(i => key(i.t) === kx);
  if (h.length) return { ...none, items: h, sure: h.length === 1 };
  if (!all && cs.length) return { ...none, cats: cs, sure: true };
  if (!all && gs.length) return { ...none, groups: gs, sure: gs.length === 1 };
  const parts = nk(x).split(/[、,，;；]|\s+(?:和|跟|與|与)\s+/).map(tidy).filter(Boolean);
  if (parts.length > 1) {
    const rs = parts.map(p => what(d, p));
    if (rs.every(r => r.items.length)) { const u = [...new Set(rs.flatMap(r => r.items))]; return { ...none, items: u, sure: rs.every(r => r.sure), many: true }; }
  }
  h = items.filter(i => key(i.t).includes(kx));
  if (!h.length) { const ws = nk(x).split(/\s+/).map(key).filter(Boolean); if (ws.length > 1) h = items.filter(i => ws.every(w => key(i.t).includes(w))); }
  if (h.length) return { ...none, items: h, sure: h.length === 1 };
  if (want || kb.length > 1) {
    const c2 = d.cats.filter(c => key(c.n).includes(kb)), g2 = groups.filter(z => key(z.g.n).includes(kb));
    if (want && (c2.length || g2.length)) return { ...none, cats: c2, groups: g2, sure: c2.length + g2.length === 1 };
  }
  // 打錯一兩個字：用相鄰兩字的重疊程度找最像的，一定要本人點選，不自動套用
  const bi = s => new Set(Array.from({ length: Math.max(1, s.length - 1) }, (_, k) => s.slice(k, k + 2)));
  const a = bi(kx), sc = items.map(i => { const b = bi(key(i.t)); let n = 0; for (const z of a) if (b.has(z)) n++; return [n / a.size, i]; }).filter(z => z[0] >= .4).sort((p, q) => q[0] - p[0]);
  return { ...none, items: sc.slice(0, 8).map(z => z[1]), sure: false, guess: true };
}
function where(d, y) {                    // → [{c, g|null}]，由最像到不像
  y = nk(y).replace(/\s*(?:裡面|里面|裡|里|下面|底下|那邊|那边|中|去)$/, '');
  const bare = tidy(y.replace(KIND, '')); KIND.lastIndex = 0;
  const all = d.cats.flatMap(c => [{ c, g: null }, ...c.g.map(g => ({ c, g }))]);
  for (const k of [key(y), key(bare)]) {
    if (!k) continue;
    let r = all.filter(z => key(z.g ? z.g.n : z.c.n) === k); if (r.length) return r.some(z => !z.g) ? r.filter(z => !z.g) : r;
    const k2 = k.replace(/的/g, '');
    r = all.filter(z => z.g && [key(z.c.n) + key(z.g.n), key(z.c.n0) + key(z.g.n)].some(v => v.replace(/的/g, '') === k2)); if (r.length) return r;
  }
  const k = key(bare); if (!k) return [];
  // 「英語遊戲的 春節」這種寫法：前半對到大分類、後半對到小分類
  const seg = bare.split(/的|\/|>|\s+/).map(key).filter(Boolean);
  if (seg.length > 1) { const r = all.filter(z => z.g && key(z.c.n).includes(seg[0]) && key(z.g.n).includes(seg.slice(1).join(''))); if (r.length) return r; }
  const c = all.filter(z => !z.g && key(z.c.n).includes(k)); if (c.length) return c;
  return all.filter(z => z.g && key(z.g.n).includes(k));
}
globalThis.MP = { fold, key, nk, seal, unseal, addNew, prep, build, apply, parse, what, where, u64, to64 };
}
