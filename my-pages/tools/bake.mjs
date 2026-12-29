// 把「更改碼」（主頁按「同步」複製的 MP1.…）與自動加入的新作品永久寫進清單。
//   1. HUB_PASSWORD=… node pack.mjs unpack ../data.enc.json /倉庫外/source.json
//   2. node bake.mjs /倉庫外/source.json [/倉庫外/code.txt]
//   3. HUB_PASSWORD=… node pack.mjs pack /倉庫外/source.json ../data.enc.json   （三個檔案一起 commit）
import { readFileSync, writeFileSync } from 'node:fs';
import '../fold.js'; import '../ops.js';
const [, , src, code] = process.argv, box = new URL('../new.enc.json', import.meta.url);
const rd = f => JSON.parse(readFileSync(f, 'utf8'));
let d = MP.prep(rd(src)); const file = rd(box), added = await MP.addNew(d, file);
const b = code ? await MP.unseal(d.k, readFileSync(code, 'utf8').trim()) : [];
const has = new Set(d.done || []), n = b.filter(x => !has.has(x.b));
d = MP.build(d, b); d.done = [...has, ...n.map(x => x.b)];
writeFileSync(src, JSON.stringify(d, null, 1), { mode: 0o600 });
file.items = []; writeFileSync(box, JSON.stringify(file) + '\n');
console.log(`寫入 ${n.length} 次更改、${added} 件新作品`); n.forEach(x => console.log('・' + x.s));
