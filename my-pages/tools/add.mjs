// 加入新作品，不需要密碼：用公開鑰匙封好，只有打開主頁的人讀得到。
//   node add.mjs check /倉庫外/refs.json     refs.json＝["網址或 artifact slug",…]，印出還沒收錄的
//   node add.mjs add   /倉庫外/items.json    items.json＝[{ref,title,url,cat,group,kind,date,public,covers?:[其他 ref]} 或 {ref,skip:true}]
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), hub = resolve(here, '..'), repo = resolve(hub, '..');
const [, , mode, file] = process.argv;
if (!['check', 'add'].includes(mode) || !file) { console.error('用法見檔案開頭'); process.exit(1); }
if (resolve(file).startsWith(repo + '/')) { console.error('輸入檔要放在倉庫外（裡面有名稱）'); process.exit(1); }
const rd = f => JSON.parse(readFileSync(f, 'utf8')), b64 = u => Buffer.from(u).toString('base64');
const norm = r => r.trim().replace(/[?#].*$/, '').replace(/index\.html$/, '').replace(/\/+$/, '').toLowerCase().replace(/^https:\/\/claude\.ai\/(?:public\/)?artifacts?\//, '');
const hash = async r => Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('my-pages:' + norm(r)))).toString('hex').slice(0, 24);
const known = new Set(rd(hub + '/known.json')), input = rd(file);
if (mode === 'check') { for (const r of input) if (!known.has(await hash(r))) console.log(r); process.exit(0); }
const box = rd(hub + '/new.enc.json'); let n = 0, s = 0;
const pub = await crypto.subtle.importKey('jwk', box.pub, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
for (const x of input) {
  if (!x.ref) throw new Error('每一筆都要有 ref');
  const h = await hash(x.ref);
  if (known.has(h)) { s++; continue; }
  if (!x.skip) {
    if (!x.title || !x.cat || !x.group || !/^\d{4}-\d\d-\d\d$/.test(x.date || '') || !/^https:\/\//.test(x.url || '')) throw new Error('缺少 title／url（https）／cat／group／date（YYYY-MM-DD）：第 ' + (input.indexOf(x) + 1) + ' 筆');
    const gh = /github\.io\//.test(x.url), text = JSON.stringify({ id: 'a' + h.slice(0, 10), t: x.title, k: x.kind || '網頁', d: x.date, cat: x.cat, group: x.group, l: [[gh ? 'GitHub' : /claude\.ai\//.test(x.url) ? 'Claude' : '連結', x.url, gh || x.public ? 1 : 0]] });
    const raw = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12));
    const k = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt']);
    const pad = text + ' '.repeat(1024 - Buffer.byteLength(text) % 1024);
    box.items.push({ k: b64(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, raw)), iv: b64(iv), d: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(pad)))) }); n++;
  }
  for (const r of [x.ref, ...(x.covers || [])]) known.add(await hash(r));
}
writeFileSync(hub + '/new.enc.json', JSON.stringify(box) + '\n');
writeFileSync(hub + '/known.json', JSON.stringify([...known].sort(), null, 0).replace(/,/g, ',\n') + '\n');
console.log(`加入 ${n} 件，原本就有 ${s} 件`);
