// 把檔案加密成這個資料夾的 data.json 與 f/*.bin。密碼只從環境變數 PW 讀，不可以寫進倉庫。
// 用法：PW=密碼 node tools/pack.mjs 倉庫外的資料夾/list.json
// list.json：[{t:科目, rows:[{t:名稱, dl:[[按鈕字, 相對路徑, 下載檔名]]}]}]；沒有 dl＝還沒放上來
// 已經加密過、內容沒變的檔案會沿用（鑰匙不換）。NEW_KEY=1＝換鑰匙全部重做（改密碼時用）。
import { webcrypto as C, createHash } from 'node:crypto';
import { readFileSync as rd, writeFileSync as wr, existsSync, readdirSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), src = process.argv[2], PW = process.env.PW;
if (!PW || !src) { console.error('需要 PW 與 list.json 的路徑'); process.exit(1); }
const S = C.subtle, b64 = u => Buffer.from(u).toString('base64'), un = s => new Uint8Array(Buffer.from(s, 'base64')), rnd = n => C.getRandomValues(new Uint8Array(n));
const ITER = 1500000;
const kek = async (salt, iter) => S.deriveKey({ name: 'PBKDF2', hash: 'SHA-512', salt, iterations: iter }, await S.importKey('raw', new TextEncoder().encode(PW), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
const enc = async (k, d) => { const iv = rnd(12), c = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, k, d)); return Buffer.concat([iv, c]); };
const dec = async (k, u) => new Uint8Array(await S.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, k, u.subarray(12)));
const imp = r => S.importKey('raw', r, 'AES-GCM', false, ['encrypt', 'decrypt']);
const out = join(root, 'data.json'); let raw, head, old = {};
if (existsSync(out) && !process.env.NEW_KEY) {
  head = JSON.parse(rd(out)); raw = await dec(await kek(un(head.salt), head.iter), un(head.key));
  old = JSON.parse(new TextDecoder().decode(await dec(await imp(raw), un(head.list)))).have;
} else { raw = rnd(32); const salt = rnd(16); head = { v: 1, iter: ITER, salt: b64(salt), key: b64(await enc(await kek(salt, ITER), raw)) }; }
const key = await imp(raw), list = JSON.parse(rd(src)), have = {};
for (const s of list) for (const r of s.rows) for (const x of r.dl || []) {
  const d = rd(join(dirname(src), x[1])), h = createHash('sha256').update(d).digest('hex');
  let id = old[h] || have[h];
  if (!id) { id = b64(rnd(9)).replace(/[+/]/g, '0'); wr(join(root, 'f', id + '.bin'), await enc(key, d)); }
  have[h] = id; x[1] = id;
}
head.list = b64(await enc(key, new TextEncoder().encode(JSON.stringify({ list, have }))));
wr(out, JSON.stringify(head));
const keep = new Set(Object.values(have).map(i => i + '.bin'));
for (const f of readdirSync(join(root, 'f'))) if (!keep.has(f)) unlinkSync(join(root, 'f', f));
console.log('完成', keep.size, '個檔案');
