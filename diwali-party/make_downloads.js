/* 產生教案的下載檔（放在 diwali-party/download/，網頁上的「下載 PDF」「下載 Word」按鈕連到這裡）
 *   在倉庫根目錄：python3 -m http.server 8791 &
 *   NODE_PATH=$(npm root -g) node diwali-party/make_downloads.js
 * - diwali-plan.pdf：plan.html 的列印版（A4，和按「列印教案」印出來的一樣）
 * - diwali-plan.docx：同一份正式教案的 Word 版（make_plan_docx.py，標楷體，可在 Word 裡改）
 * - diwali-plan-nantou.docx：南投縣主題式教學設計教案公版（115 學年度附件 3 原檔直接填寫，fill_form.py）——115.12.13 起這一份是主要的教案
 * - diwali-plan-nantou.pdf：上面那一份轉成 PDF（nantou/make_pdf.py，要有 LibreOffice 和楷體字型）
 * 公開倉庫不放老師姓名：PDF 的授課教師寫「本校英語教師」，Word 的設計者欄留白讓老師自己填。
 * 改了 plan.html 或 nantou/nantou_content.json 之後要重跑。
 */
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path'), fs = require('fs');
const BASE = process.env.BASE || 'http://127.0.0.1:8791/diwali-party';
const OUT = path.join(__dirname, 'download');
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto(BASE + '/plan.html', { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: path.join(OUT, 'diwali-plan.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
  await b.close();
  // 設計者欄留白（全形空白），老師在 Word 裡自己填
  // 南投縣公版：直接填進縣府原檔（nantou/form_115_appendix3.docx），設計者欄留白
  execFileSync('python3', [path.join(__dirname, 'nantou', 'fill_form.py'), path.join(OUT, 'diwali-plan-nantou.docx')],
    { env: { ...process.env, DP_DESIGNER: '' }, stdio: 'inherit' });
  // 南投縣公版的 PDF（列印用；LibreOffice 轉檔，字型嵌在 PDF 裡）
  execFileSync('python3', [path.join(__dirname, 'nantou', 'make_pdf.py'), path.join(OUT, 'diwali-plan-nantou.docx'), path.join(OUT, 'diwali-plan-nantou.pdf')], { stdio: 'inherit' });
  // 網頁版教案的 Word 版（內容讀 plan.html，和網頁版 PDF 一樣）
  execFileSync('python3', [path.join(__dirname, 'make_plan_docx.py'), path.join(OUT, 'diwali-plan.docx')], { stdio: 'inherit' });
  console.log('OK', fs.readdirSync(OUT).map(f => f + ' ' + fs.statSync(path.join(OUT, f)).size).join(', '));
})();
