// 找出各倉庫還沒收錄的網頁，不需要密碼，只讀不寫。
//   node scan.mjs                 看平常這些倉庫
//   node scan.mjs 倉庫名稱 …       另外多看這幾個
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const run = promisify(execFile), me = 'imacipadtw-lang', env = { ...process.env, GIT_TERMINAL_PROMPT: '0' };
const repos = [...new Set(['teachers', 'tucheng-schedule', '123456', 'english-passport-2026', 'teacherteacher', 'teacher1006', 'foop677', 'Stage3game', 'echo-arena',
  'testrecht', 'stage3chat', 'passportv1', 'daike3', '0830', 'daike2', '-daike-app', ...process.argv.slice(2)])];
const dir = mkdtempSync(join(tmpdir(), 'scan-')), refs = [], bad = [];
const git = (...a) => run('git', a, { env, timeout: 40000, maxBuffer: 1 << 26 });
async function one(r, k) {
  try {
    const d = join(dir, String(k));
    await git('clone', '-q', '--depth', '1', '--filter=blob:none', '--no-checkout', `https://github.com/${me}/${r}`, d);
    if (!(await git('-C', d, 'branch', '-r')).stdout.trim()) return;                  // 空的倉庫
    for (const f of (await git('-C', d, '-c', 'core.quotePath=false', 'ls-tree', '-r', '--name-only', 'HEAD')).stdout.split('\n'))
      if (/\.html$/.test(f) && !/(^|\/)(tests?|src|tools|node_modules)\/|\.src\.html$/.test(f) && !(r === 'teachers' && f.startsWith('my-pages/'))) refs.push(`https://${me}.github.io/${r}/${f}`);
  } catch { bad.push(r); }
}
try {
  const q = repos.map((r, k) => [r, k]);
  await Promise.all(Array.from({ length: 6 }, async () => { for (let x; (x = q.shift());) await one(...x); }));
  writeFileSync(join(dir, 'refs.json'), JSON.stringify(refs));
  const out = (await run(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), 'add.mjs'), 'check', join(dir, 'refs.json')])).stdout.trim();
  console.log(out || `沒有未收錄的網頁（看了 ${refs.length} 個）`);
  if (bad.length) { console.log('讀不到：' + bad.join('、')); process.exitCode = 1; }
} finally { rmSync(dir, { recursive: true, force: true }); }
