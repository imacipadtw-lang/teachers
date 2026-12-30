// 清單的加密與解密。密碼只從環境變數 HUB_PASSWORD 讀，不寫進任何檔案。
//   HUB_PASSWORD=… node pack.mjs unpack ../data.enc.json /倉庫外/source.json
//   HUB_PASSWORD=… node pack.mjs pack   /倉庫外/source.json ../data.enc.json
//   HUB_PASSWORD=… node pack.mjs link   ../data.enc.json      印出免密碼的專用連結（只給本人，不要存進倉庫）
//   HUB_PASSWORD=… NEW_KEY=1 node pack.mjs pack …              換新鑰匙：舊的專用連結與記住的裝置全部失效
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const [, , mode, from, to] = process.argv;
const pw = (process.env.HUB_PASSWORD || '').normalize('NFKC').trim();
if (!pw || !['pack', 'unpack', 'link'].includes(mode) || !from || (mode !== 'link' && !to)) { console.error('用法見檔案開頭；要先設定 HUB_PASSWORD'); process.exit(1); }
const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
if (mode === 'unpack' && resolve(to).startsWith(repo)) { console.error('解開的清單不能放在倉庫裡'); process.exit(1); }
const ITER = 1_500_000, b64 = u => Buffer.from(u).toString('base64');
const key = async (salt, iter) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-512', salt, iterations: iter },
  await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']),
  { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
const u = s => Buffer.from(s, 'base64');
// 清單用一把隨機鑰匙加密，鑰匙本身再用密碼加密；換密碼或更新清單時鑰匙不變，記住的裝置就不用重來
const inner = async e => crypto.subtle.decrypt({ name: 'AES-GCM', iv: u(e.wiv) }, await key(u(e.salt), e.iter), u(e.wrap));
const usable = (k, m) => crypto.subtle.importKey('raw', k, 'AES-GCM', false, [m]);
if (mode === 'link') {
  console.log('https://imacipadtw-lang.github.io/teachers/my-pages/#k=' + Buffer.from(await inner(JSON.parse(readFileSync(from, 'utf8')))).toString('base64url'));
} else if (mode === 'pack') {
  let text = JSON.stringify(JSON.parse(readFileSync(from, 'utf8')));
  const pad = 16384 - Buffer.byteLength(text) % 16384;            // 補空白，檔案大小看不出件數
  text += ' '.repeat(pad);
  const old = existsSync(to) ? JSON.parse(readFileSync(to, 'utf8')) : {};
  const ck = old.wrap && !process.env.NEW_KEY ? await inner(old) : crypto.getRandomValues(new Uint8Array(32));
  const wiv = crypto.getRandomValues(new Uint8Array(12)), salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await usable(ck, 'encrypt'), new TextEncoder().encode(text));
  const wrap = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: wiv }, await key(salt, ITER), ck);
  writeFileSync(to, JSON.stringify({ iter: ITER, salt: b64(salt), wiv: b64(wiv), wrap: b64(new Uint8Array(wrap)), iv: b64(iv), data: b64(new Uint8Array(data)) }) + '\n');
} else {
  const e = JSON.parse(readFileSync(from, 'utf8'));
  const buf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u(e.iv) }, e.wrap ? await usable(await inner(e), 'decrypt') : await key(u(e.salt), e.iter), u(e.data));
  writeFileSync(to, JSON.stringify(JSON.parse(new TextDecoder().decode(buf)), null, 1), { mode: 0o600 });
}
