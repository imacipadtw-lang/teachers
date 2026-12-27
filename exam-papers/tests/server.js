// 測試用伺服器：一個連接埠提供網站檔案，另外兩個模擬 Google Apps Script
//（/exec 收到 POST 後像 Google 一樣轉址到另一個網域，再回傳 JSON）。
// 後端是真的 apps-script/Code.gs，在 Node 裡用 gas-mock.js 模擬的 Google 服務執行；資料全部是假的。
//
// 直接執行可以在本機試用：node tests/server.js   → http://127.0.0.1:8801/
//（共用密碼 test-1234；個人密碼第一次登入時自己設定，重新啟動就全部清空）
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { makeBackend, CONFIG_OPEN } = require('./harness.js');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.gs': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.png': 'image/png' };

function start(ports) {
  ports = Object.assign({ site: 8801, api: 8802, echo: 8803 }, ports || {});
  const S = { shared: true, be: null, apiMode: 'ok', config: 'ok', idle: null, away: null, notice: '請於 1/5 繳交期末試卷', swap: null, cache: false, log: [], pending: {}, hung: [], held: [] };   // idle＝測試「一段時間沒有操作自動登出」時用的分鐘數；away＝「離開多久就不沿用登入」的分鐘數
  // notice＝登入頁校徽旁邊的那一句話（config.js 的 notice）：測試一律用這裡給的，不跟著正式設定變；null＝這一項不是文字
  // swap＝首頁改成回這一段網頁（真的瀏覽器測試用它看：分頁被還原以後，分頁的暫存裡有什麼）；cache＝不加 no-store（瀏覽器才會把畫面留著給「上一頁」用）
  S.reset = function (opt, seed) {
    S.be = makeBackend(opt || {});
    if (seed !== false) { S.be.seed(seed === 'open' ? CONFIG_OPEN : undefined); S.be.ctx.setup(); }      // seed === 'open'＝不用共用密碼的假設定
    S.apiMode = 'ok'; S.log.length = 0;
    return S.be;
  };
  S.reset();

  const site = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    let p = decodeURIComponent(u.pathname).replace(/^\/+/, '');
    if (!p || p.endsWith('/')) p += 'index.html';
    if (p === 'config.js') {
      const api = S.config === 'empty' ? '' : S.config === 'bad' ? 'https://example.com/exec' : 'http://127.0.0.1:' + ports.api + '/exec';
      res.setHeader('Content-Type', TYPES['.js']);
      if (S.config === 'missing') { res.statusCode = 404; return res.end('nf'); }
      const src = fs.readFileSync(path.join(ROOT, 'config.js'), 'utf8').replace(/apiUrl:\s*"[^"]*"/, 'apiUrl: ' + JSON.stringify(api)).replace(/schoolName:\s*"[^"]*"/, 'schoolName: "測試國民小學", timeoutMs: 2500' + (S.idle == null ? '' : ', idleMinutes: ' + Number(S.idle)) + (S.away == null ? '' : ', awayMinutes: ' + Number(S.away)) + (S.shared ? ', sharedPassword: true' : '')).replace(/notice:\s*"(?:[^"\\]|\\.)*"/, () => 'notice: ' + JSON.stringify(S.notice));
      return res.end(src);
    }
    if (p === 'index.html' && S.swap != null) { res.setHeader('Content-Type', TYPES['.html']); res.setHeader('Cache-Control', 'no-store'); return res.end(S.swap); }
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.statusCode = 404; return res.end('nf'); }
    res.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream');
    if (!S.cache) res.setHeader('Cache-Control', 'no-store');
    res.end(fs.readFileSync(f));
  });

  const api = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (u.pathname !== '/exec') { res.statusCode = 404; return res.end('nf'); }
    if (req.method === 'GET') { res.setHeader('Content-Type', 'text/plain; charset=utf-8'); return res.end(S.be.ctx.doGet().getContent()); }
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      const body = Buffer.concat(chunks).toString('utf8');
      let keys = '';                                         // 第二個參數帶了哪些欄位（測試用來確認網頁沒有多送東西）
      try { const a = JSON.parse(body).args[1]; if (a && typeof a === 'object') keys = Object.keys(a).sort().join(); } catch (e) { }
      S.log.push({ method: req.method, url: req.url, type: req.headers['content-type'], origin: req.headers.origin, bytes: body.length, fn: (body.match(/^\{"fn":"(\w+)"/) || [])[1], keys });
      if (S.apiMode === 'hang') { S.hung.push(res); return; }
      if (S.apiMode === 'down') { req.socket.destroy(); return; }
      if (S.apiMode === '500') { res.statusCode = 500; return res.end('error'); }
      if (S.apiMode === 'html') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); return res.end('<!DOCTYPE html><html><body>指令碼函式找不到：doPost</body></html>'); }
      const answer = () => {
        let out;
        try { out = S.be.ctx.doPost({ postData: { contents: body, type: req.headers['content-type'] } }).getContent(); }
        catch (e) { res.statusCode = 500; return res.end(String(e && e.stack || e)); }
        const id = crypto.randomBytes(12).toString('hex');
        S.pending[id] = out;
        res.statusCode = 302;                                 // 和 Google 一樣：轉到另一個網域去拿結果
        res.setHeader('Location', 'http://127.0.0.1:' + ports.echo + '/macros/echo?user_content_key=' + id);
        res.end();
      };
      if (S.apiMode === 'slow') { S.held.push(answer); return; }   // 先不回答，等 S.release()
      answer();
    });
  });

  const echo = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    const id = u.searchParams.get('user_content_key');
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.method !== 'GET' || !Object.prototype.hasOwnProperty.call(S.pending, id)) { res.statusCode = 404; return res.end('nf'); }
    S.log.push({ method: 'GET', url: '/macros/echo', origin: req.headers.origin });
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(S.pending[id]); delete S.pending[id];
  });

  S.release = () => { const h = S.held; S.held = []; S.apiMode = 'ok'; h.forEach(f => f()); };
  S.unhang = () => { S.hung.forEach(r => { try { r.socket.destroy(); } catch (e) { } }); S.hung = []; S.apiMode = 'ok'; };
  S.close = () => Promise.all([site, api, echo].map(s => new Promise(r => { s.closeAllConnections && s.closeAllConnections(); s.close(r); })));
  S.ready = Promise.all([[site, ports.site], [api, ports.api], [echo, ports.echo]].map(([s, p]) => new Promise((ok, no) => { s.once('error', no); s.listen(p, '127.0.0.1', ok); })));
  S.url = 'http://127.0.0.1:' + ports.site + '/';
  S.ports = ports;
  return S;
}

module.exports = { start };
if (require.main === module) {
  const S = start();
  S.ready.then(() => console.log('測試伺服器：' + S.url + '　（假資料，共用密碼 test-1234；個人密碼第一次登入時自己設定）'), e => { console.error('連接埠被占用：' + e.message); process.exit(1); });
}
