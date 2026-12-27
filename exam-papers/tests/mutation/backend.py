# 變異測試（後端）：故意把 apps-script/Code.gs 改壞，一次改一處，確認 tests/backend.test.js 真的會發現。
# 每一種都應該「被發現」。出現「沒被發現」＝測試有漏洞，請補測試；「樣式不對」＝程式改過了，請把這裡的樣式一起更新。
# 執行（在 exam-papers 資料夾）：python3 tests/mutation/backend.py            全部（約 2 分鐘）
#                               python3 tests/mutation/backend.py 憑證 通行證   只跑名稱含這些字的
# 不會改動倉庫裡的任何檔案：改壞的版本放在暫存資料夾，跑完就刪掉。
import os, shutil, subprocess, sys, tempfile
SRC = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
TMP = tempfile.mkdtemp(prefix='exam-mut-')
W = os.path.join(TMP, 'work')
code = open(SRC + '/apps-script/Code.gs', encoding='utf-8').read()

M = []
def m(name, *pairs):
    M.append((name, pairs))

# ---- 登入第一步（共用密碼）、通行證 ----
m('共用密碼錯太多次不暫停', ("if (fails >= MAX_FAILS) {", "if (false) {"))
m('沒填共用密碼也往下走', ("if (!want) return NOT_READY;", ""))
m('共用密碼不比對', ("if (got !== want) {", "if (false) {"))
m('共用密碼錯了不累計', ("cache.put('fails', String(seen + 1), FAIL_SECONDS);", ""))
m('共用密碼：用排隊前讀到的舊次數來加', ("var seen = Number(cache.get('fails') || 0);", "var seen = fails;"))
m('共用密碼：排隊時次數已滿仍繼續累計', ("if (seen >= MAX_FAILS) { over = true; } else {", "if (false) { over = true; } else {"))
m('共用密碼：拿不到鎖定就不累計', ("var held = gate.tryLock(5000);", "var held = gate.tryLock(5000); if (!held) return { ok: false, error: '密碼不正確，請再試一次。' };"))
m('共用密碼：鎖定不還回去', ("      if (held) gate.releaseLock();\n", ""))
m('共用密碼：密碼正確也排隊', ("  if (got !== want) {\n    // 錯誤次數一筆一筆累計", "  LockService.getScriptLock().tryLock(1);\n  if (got !== want) {\n    // 錯誤次數一筆一筆累計"))
m('檢查設定不解除暫停', ("  clearPauses_(c.papers);\n", ""))
m('檢查設定只解除個人密碼的暫停', ("    cache.remove('fails');\n    teacherNames_(papers)", "    teacherNames_(papers)"))
m('檢查設定只解除共用密碼的暫停', ("    teacherNames_(papers).forEach(function (n) { cache.remove(nameKey_(n)); });\n", ""))
m('第一步就把命審題對照給出去', ("    backend: BACKEND_VER,\n    names:", "    backend: BACKEND_VER, config: publicConfig_(c),\n    names:"))
m('第一步就給老師的登入憑證', ("return lobby_(c, { lobby: makeLobby_(c.cfg) });", "return lobby_(c, { lobby: makeLobby_(c.cfg), token: makeToken_(c.cfg, teacherNames_(c.papers)[0], 'x') });"))
m('通行證不檢查到期', ("if (Number(p[1]) < Date.now()) return false;", ""))
m('通行證不檢查簽章', ("return sign_('L|' + p[1], cfg) === p[2];", "return true;"))
m('通行證有效時間變成 50 小時', ("var LOBBY_MINUTES = 30;", "var LOBBY_MINUTES = 3000;"))
m('第二步不檢查通行證', ("if (!c || !checkLobby_(lobby, c.cfg)) return EXPIRED;", "if (!c) return EXPIRED;"))
m('簽章不含共用密碼', ("var key = secret_() + '|' + normPw_(cfg.password);", "var key = secret_();"))
m('共用密碼不轉半形', ("return half_(v).replace(/[\\s\\-\\u2010-\\u2015\\u2212\\uFE58\\uFE63\\u30FC\\uFF70]/g, '').toLowerCase();", "return String(v).replace(/[\\s\\-]/g, '').toLowerCase();"))

# ---- 第二步：姓名、個人密碼 ----
m('名單上沒有的姓名也能設定', ("if (!name || teacherNames_(c.papers).indexOf(name) < 0) return lobby_(c, {", "if (!name) return lobby_(c, {"))
m('已設定的姓名：設定前不先擋（只靠鎖定裡的再檢查）', ("if (acct && acct.hash) return lobby_(c, taken);", ""))
m('已設定的姓名：鎖定裡不再檢查', ("if (now && now.hash) return lobby_(c, taken);", ""))
m('已設定的姓名可以被重新設定（蓋掉）', ("if (acct && acct.hash) return lobby_(c, taken);", ""), ("if (now && now.hash) return lobby_(c, taken);", ""))
m('設定時拿不到鎖定也照做', ("    if (!lock.tryLock(25000)) return BUSY;\n    try {\n      var now = readAccounts_", "    lock.tryLock(1);\n    try {\n      var now = readAccounts_"))
m('個人密碼的規則不檢查', ("if (problem) return { ok: false, weak: true, error: problem };", ""))
m('個人密碼不限最短', ("if (pw.length < PW_MIN) return", "if (false) return"))
m('個人密碼最短改成 4', ("var PW_MIN = 6;", "var PW_MIN = 4;"))
m('個人密碼不限最長', ("if (pw.length > PW_MAX) return", "if (false) return"))
m('個人密碼可以和共用密碼一樣', ("if (mine && shared && (shared.indexOf(mine) >= 0 || mine.indexOf(shared) >= 0)) return", "if (false) return"))
m('個人密碼可以是共用密碼的一部分', ("(shared.indexOf(mine) >= 0 || mine.indexOf(shared) >= 0)", "(mine.indexOf(shared) >= 0)"))
m('個人密碼可以包含共用密碼', ("(shared.indexOf(mine) >= 0 || mine.indexOf(shared) >= 0)", "(shared.indexOf(mine) >= 0)"))
m('容易猜的密碼不擋', ("if (easyPw_(pw)) return", "if (false) return"))
m('常見密碼清單不查', ("if (EASY_PW.indexOf(low) >= 0) return true;", ""))
m('字的種類不查', ("return kinds < PW_KINDS || up || down;", "return up || down;"))
m('連號不查', ("return kinds < PW_KINDS || up || down;", "return kinds < PW_KINDS;"))
m('遞減的連號不查', ("return kinds < PW_KINDS || up || down;", "return kinds < PW_KINDS || up;"))
m('還沒設定的姓名：輸入密碼那條路不擋', ("  if (!acct || !acct.hash) {\n    return lobby_(c, { ok: false, unset: true,", "  if (false) {\n    return lobby_(c, { ok: false, unset: true,"))
m('個人密碼不核對', ("right = !!pw && checkPw_(name, pw, acct.hash);", "right = true;"))
m('個人密碼核對相反', ("right = !!pw && checkPw_(name, pw, acct.hash);", "right = !pw || !checkPw_(name, pw, acct.hash);"))
m('個人密碼錯太多次不暫停', ("if (Number(cache.get(key) || 0) >= MAX_NAME_FAILS) return paused;", ""), ("if (fails >= MAX_NAME_FAILS) return paused;", ""))
m('暫停只在排隊前看（輪到時不再看）', ("if (fails >= MAX_NAME_FAILS) return paused;", ""))
m('暫停只在鎖定裡看（已暫停也去排隊）', ("if (Number(cache.get(key) || 0) >= MAX_NAME_FAILS) return paused;", ""))
m('錯誤次數在排隊前就讀好（輪到時用舊的）', ("  if (!gate.tryLock(25000)) return BUSY;\n  try {\n    var fails = Number(cache.get(key) || 0);", "  var fails = Number(cache.get(key) || 0);\n  if (!gate.tryLock(25000)) return BUSY;\n  try {"))
m('核對個人密碼時拿不到鎖定也照做', ("  if (!gate.tryLock(25000)) return BUSY;\n  try {\n    var fails", "  gate.tryLock(1);\n  try {\n    var fails"))
m('核對完不還鎖定', ("  } finally {\n    gate.releaseLock();\n  }", "  } finally {\n  }"))
m('個人密碼錯了不累計', ("if (right) cache.remove(key); else cache.put(key, String(fails + 1), FAIL_SECONDS);", "if (right) cache.remove(key);"))
m('個人密碼對了不歸零', ("if (right) cache.remove(key); else cache.put(key, String(fails + 1), FAIL_SECONDS);", "if (!right) cache.put(key, String(fails + 1), FAIL_SECONDS);"))
m('同一個姓名可以錯 50 次', ("var MAX_NAME_FAILS = 5;", "var MAX_NAME_FAILS = 50;"))
m('同一個姓名錯 4 次就暫停', ("var MAX_NAME_FAILS = 5;", "var MAX_NAME_FAILS = 4;"))
m('暫停時間變成 100 分鐘', ("var FAIL_SECONDS = 600;", "var FAIL_SECONDS = 6000;"))
m('暫停時間變成 1 分鐘', ("var FAIL_SECONDS = 600;", "var FAIL_SECONDS = 60;"))
m('每個姓名共用同一個錯誤次數', ("function nameKey_(name) { return ('pf|' + name).slice(0, 200); }", "function nameKey_(name) { return 'pf'; }"))

# ---- 個人密碼怎麼存 ----
m('試算表裡存明碼', ("return ['v1', kid_(), salt, hashPw_(name, pw, salt)].join('$');", "return ['v1', kid_(), salt, pw].join('$');"), ("return p.length === 4 && hashPw_(name, pw, p[2]) === p[3];", "return p.length === 4 && pw === p[3];"))
m('驗證碼不用金鑰', ("  var key = secret_();\n  var h = salt", "  var key = 'x';\n  var h = salt"))
m('驗證碼只算 1 次', ("var PW_ROUNDS = 100;", "var PW_ROUNDS = 1;"))
m('驗證碼不含姓名（別人的驗證碼貼過來也能用）', ("var h = salt + '|' + name + '|' + pw;", "var h = salt + '|' + pw;"))
m('驗證碼不含隨機值', ("var h = salt + '|' + name + '|' + pw;", "var h = name + '|' + pw;"))
m('金鑰代號不核對', ("p[1] === kid && ", ""))
m('同一個姓名有兩列時認最後一列', ("if (!name || out['n:' + name]) return;", "if (!name) return;"))
m('存的時候不加文字記號', ("return v === '' ? '' : \"'\" + v;", "return v;"))

# ---- 老師的登入憑證 ----
m('憑證不檢查到期', ("if (Number(p[1]) < Date.now()) return '';", ""))
m('憑證不檢查簽章', ("return sign_('T|' + p[1] + '|' + name + '|' + acct.hash, c.cfg) === p[3] ? name : '';", "return name;"))
m('憑證不含個人密碼的驗證碼（重設後舊憑證還能用）', ("sign_('T|' + exp + '|' + name + '|' + hash, cfg)", "sign_('T|' + exp + '|' + name, cfg)"), ("sign_('T|' + p[1] + '|' + name + '|' + acct.hash, c.cfg)", "sign_('T|' + p[1] + '|' + name, c.cfg)"))
m('憑證不含姓名（可以改成別人的名字）', ("sign_('T|' + exp + '|' + name + '|' + hash, cfg)", "sign_('T|' + exp, cfg)"), ("sign_('T|' + p[1] + '|' + name + '|' + acct.hash, c.cfg)", "sign_('T|' + p[1], c.cfg)"))
m('憑證不看姓名還在不在名單上', ("if (!name || teacherNames_(c.papers).indexOf(name) < 0) return '';", "if (!name) return '';"))
m('憑證有效時間變成十倍', ("var exp = String(Date.now() + cfg.hours * 3600000);", "var exp = String(Date.now() + cfg.hours * 36000000);"))
m('通行證可以當成老師的憑證', ("  var me = tokenName_(token, c);", "  var me = tokenName_(token, c) || (checkLobby_(token, c.cfg) ? teacherNames_(c.papers)[0] : '');"))
m('老師的憑證可以當成通行證', ("  if (!c || !checkLobby_(lobby, c.cfg)) return EXPIRED;", "  if (!c || !(checkLobby_(lobby, c.cfg) || tokenName_(lobby, c))) return EXPIRED;"))

# ---- 只認憑證上的姓名、最小權限 ----
m('上傳採用網頁送來的姓名', ("var teacher = c.me;                                        // 憑證上的姓名；網頁送來的姓名一律不採用", "var teacher = req.teacher || c.me;"))
m('打勾採用網頁送來的姓名', ("  var teacher = c.me;\n  if (!canMark_", "  var teacher = req.teacher || c.me;\n  if (!canMark_"))
m('備註採用網頁送來的姓名', ("  var teacher = c.me;\n  if (!canUpload_(paper, teacher)) return { ok: false, error: '印製備註", "  var teacher = req.teacher || c.me;\n  if (!canUpload_(paper, teacher)) return { ok: false, error: '印製備註"))
m('狀態依網頁送來的姓名決定給多少', ("var mine = p.author === c.me, rev = p.reviewer === c.me;", "var who = c.as || c.me; var mine = p.author === who, rev = p.reviewer === who;"), ("  var c = auth_(token);\n  if (!c) return EXPIRED;\n  return bundle_(c, latest_(c.ss, false));", "  var c = auth_(token);\n  if (!c) return EXPIRED;\n  if (arguments[1] && arguments[1].teacher) c.as = arguments[1].teacher;\n  return bundle_(c, latest_(c.ss, false));"), ("status: function (a) { return apiStatus_(a[0]); },", "status: function (a) { return apiStatus_(a[0], a[1]); },"))
m('審題老師也能上傳電子檔、寫備註', ("function canUpload_(paper, me) { return !!me && me === paper.author; }", "function canUpload_(paper, me) { return !!me && (me === paper.author || me === paper.reviewer); }"))
m('任何老師都能上傳電子檔、寫備註', ("function canUpload_(paper, me) { return !!me && me === paper.author; }", "function canUpload_(paper, me) { return !!me; }"))
m('上傳不檢查是不是命題老師', ("if (!canUpload_(paper, teacher)) return { ok: false, error: '這份試卷的電子檔由命題老師上傳。' };", ""))
m('備註不檢查是不是命題老師', ("if (!canUpload_(paper, teacher)) return { ok: false, error: '印製備註由這份試卷的命題老師填寫。' };", ""))
m('審題老師也能勾命題自我檢核表', ("(slot.id === 'review' && me === paper.reviewer)", "(me === paper.reviewer)"))
m('審題老師不能勾審題表', ("return !!me && (me === paper.author || (slot.id === 'review' && me === paper.reviewer));", "return !!me && me === paper.author;"))
m('任何老師都能打勾', ("function canMark_(paper, slot, me) { return !!me && (me === paper.author || (slot.id === 'review' && me === paper.reviewer)); }", "function canMark_(paper, slot, me) { return !!me; }"))
m('打勾不檢查是不是這份試卷的老師', ("if (!canMark_(paper, slot, teacher)) {", "if (false) {"))

# ---- 回給網頁的資料 ----
m('每位老師都拿到所有檔名', ("if (mine || (rev && s.id === 'review')) o[s.id] =", "if (true) o[s.id] ="))
m('審題老師拿到命題老師的所有檔名', ("if (mine || (rev && s.id === 'review')) o[s.id] =", "if (mine || rev) o[s.id] ="))
m('審題老師拿不到審題表是誰勾的', ("if (mine || (rev && s.id === 'review')) o[s.id] =", "if (mine) o[s.id] ="))
m('別人看得到選交項目有沒有交', ("else if (s.required) o[s.id] = { on: true };", "else o[s.id] = { on: true };"))
m('別人看不到必交項目交了沒有', ("else if (s.required) o[s.id] = { on: true };", ""))
m('每位老師都拿到所有印製備註', ("if (mine && Object.prototype.hasOwnProperty.call(st.notes, p.id))", "if (Object.prototype.hasOwnProperty.call(st.notes, p.id))"))
m('狀態把檔案連結也回傳', (": { at: e.at, by: e.by, name: e.name, size: e.size, v: e.v };", ": e;"))
m('名單把迴避情形也回給網頁', ("papers: c.papers.map(function (p) { return { id: p.id, grade: p.grade, subject: p.subject, author: p.author, reviewer: p.reviewer }; })", "papers: c.papers"))
m('錯誤細節回給網頁', ("return json_({ ok: false, error: '系統暫時無法處理，請稍後再試；若持續發生請通知教務組。' });", "return json_({ ok: false, error: String(err) });"))
m('動作白名單改用 in', ("!Object.prototype.hasOwnProperty.call(API, body.fn)", "!(body.fn in API)"))
m('多開放一個動作', ("  note:   function (a) { return apiNote_(a[0], a[1]); }\n};", "  note:   function (a) { return apiNote_(a[0], a[1]); },\n  names:  function (a) { var c = ctx_(); return lobby_(c); }\n};"))

# ---- 教務組的功能 ----
m('重設沒有清掉驗證碼', ("if (hit && hit.hash) saveAccount_(ss, name, hit.row, '');", ""))
m('重設沒有解除暫停', ("try { CacheService.getScriptCache().remove(nameKey_(name)); } catch (err) { }", ""))
m('重設時多打「老師」兩個字就找不到', ("if (!has(name) && /老師$/.test(name)) name = name.replace(/\\s*老師$/, '');", ""))
m('開始新的一次評量把個人密碼也封存', ("[TAB.LOG, TAB.NOTE].forEach(function (name) {", "[TAB.LOG, TAB.NOTE, TAB.ACCT].forEach(function (name) {"))
m('檢查設定時把已設定的密碼清掉', ("if (on) { if (cell_(r[1]) !== ACCT_ON) sh.getRange(i + 2, 2).setValue(text_(ACCT_ON)); return; }", ""))
m('檢查設定時拿不到鎖定也整理', ("if (!locked) return { total: names.length, set: count(readAccounts_(ss)) };", ""))
m('檢查設定時不補上名單上的老師', ("names.forEach(function (name) { if (!acct['n:' + name]) sh.appendRow([name, ACCT_OFF, '', ''].map(text_)); });", ""))
m('封存時不清資料夾', ("PropertiesService.getScriptProperties().deleteProperty('FOLDER_ID');", ""))

# ---- 上傳、打勾（原本就有的檢查） ----
m('紙本項目可以上傳', ("if (slot.hard) return { ok: false, error: slot.label + '是紙本", "if (false) return { ok: false, error: slot.label + '是紙本"))
m('電子檔項目可以用打勾的', ("if (!slot || !slot.hard || !slotApplies_(slot, paper)) return", "if (!slot || !slotApplies_(slot, paper)) return"))
m('打勾不看是否變更', ("if (isOn === req.done) return bundle_(c, before);", ""))
m('紙本也認上傳紀錄', ("if (!!slot.hard !== isMark) return;", ""))
m('副檔名不檢查', ("if (ALLOWED_EXT.indexOf(ext) < 0) return", "if (false) return"))
m('大小不檢查', ("if (bytes.length > limit) return", "if (false) return"))
m('版次固定 1', ("var version = (before.maxV[paper.id + '|' + slot.id] || 0) + 1;", "var version = 1;"))
m('雲端硬碟失敗當成一般錯誤', ("      return { ok: false, error: '檔案沒有存進教務組的雲端硬碟（可能是空間不足），這次沒有收到，請通知教務組。' };", "      throw err;"))
m('民國年不轉換', ("if (y < 1911) y += 1911;", ""))
m('上傳時拿不到鎖定也照做', ("if (!lock.tryLock(60000)) return BUSY;", "lock.tryLock(1);"))

def run(name, pairs):
    s = code
    for old, new in pairs:
        if s.count(old) != 1:
            return 'PATTERN', '找到 %d 處：%s' % (s.count(old), old[:70].replace('\n', '⏎'))
        s = s.replace(old, new)
    shutil.rmtree(W, ignore_errors=True)
    os.makedirs(W + '/apps-script'); os.makedirs(W + '/tests')
    for f in os.listdir(SRC + '/tests'):
        if f.endswith('.js'): shutil.copy(SRC + '/tests/' + f, W + '/tests/' + f)
    open(W + '/apps-script/Code.gs', 'w', encoding='utf-8').write(s)
    r = subprocess.run(['node', 'tests/backend.test.js'], cwd=W, capture_output=True, text=True, timeout=120)
    out = (r.stdout + r.stderr).strip().split('\n')
    last = [l for l in out if l.startswith('後端測試')]
    if r.returncode == 0 and last and '全部通過' in last[0]:
        return 'SURVIVED', ''
    fails = [l.strip() for l in out if l.strip().startswith('✗')]
    return 'KILLED', (fails[0][:90] if fails else (out[-1][:90] if out else '')) + ('（共 %d 項沒過）' % len(fails) if fails else '')

# ---- 115.12.27：不用共用密碼（預設） ----
m('新登入：公開的姓名清單附上命題、審題各幾份', ("      if (!c.cfg.shared) return one;", ""))
m('新登入：要共用密碼時，沒輸入也給姓名', ("if (!got) return { ok: false, needPw: true, error: '請輸入全校共用的密碼。' };", "if (!got) return lobby_(c, { lobby: makeLobby_(c.cfg) });"))
m('新登入：要共用密碼時，沒輸入也算一次錯誤', ("  if (!got) return { ok: false, needPw: true, error: '請輸入全校共用的密碼。' };\n", ""))
m('新登入：設定寫「要」卻當成不用', ("cfg.shared = YES_RE.test(", "cfg.shared = false && YES_RE.test("))
m('新登入：沒有那一列時當成要共用密碼', ("var cfg = { shared: false,", "var cfg = { shared: true,"))
m('新登入：不用共用密碼時，個人密碼仍拿去和共用密碼比', ("shared = cfg.shared ? normPw_(cfg.password) : '';", "shared = normPw_(cfg.password);"))
m('新登入：setup 不補「登入要共用密碼」那一列', ("  addLoginRow_(ss);\n", ""))
m('新登入：setup 每次都再補一列', ("  if (has) return;\n  sh.appendRow(['登入要共用密碼'", "  sh.appendRow(['登入要共用密碼'"))
m('新登入：不用共用密碼時第一步的憑證無效', ("function ready_(cfg) {\n  return !cfg.shared || !!normPw_(cfg.password);", "function ready_(cfg) {\n  return !!normPw_(cfg.password);"))
m('新登入：登入後的設定沒有告訴網頁要不要共用密碼', ("    shared: !!f.shared, maxMb: f.maxMb,", "    maxMb: f.maxMb,"))

only = sys.argv[1:]
killed = survived = bad = 0
for name, pairs in M:
    if only and not any(o in name for o in only): continue
    st, info = run(name, pairs)
    if st == 'KILLED': killed += 1; print('ok   ' + name + ' → ' + info)
    elif st == 'SURVIVED': survived += 1; print('!!   沒被發現：' + name)
    else: bad += 1; print('??   樣式不對：' + name + '（' + info + '）')
shutil.rmtree(TMP, ignore_errors=True)
print('\n共 %d 種：被發現 %d，沒被發現 %d，樣式不對 %d' % (killed + survived + bad, killed, survived, bad))
sys.exit(1 if survived or bad else 0)
