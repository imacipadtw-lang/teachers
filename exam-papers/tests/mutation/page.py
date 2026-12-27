# 變異測試（網頁）：故意把 index.html 改壞，一次改一處，確認 tests/test.js 真的會發現。
# 每一種都應該「被發現」。出現「沒被發現」＝測試有漏洞，請補測試；「樣式不對」＝程式改過了，請把這裡的樣式一起更新。
# 執行（在 exam-papers 資料夾）：python3 tests/mutation/page.py              全部（同時跑 3 個，約 1 小時）
#                               python3 tests/mutation/page.py 登出 自動登出   只跑名稱含這些字的
# 需要 Playwright（和 tests/run.sh 一樣）。會用到連接埠 8811–8833。
# 不會改動倉庫裡的任何檔案：改壞的版本放在暫存資料夾，跑完就刪掉。
import os, shutil, subprocess, sys, tempfile, queue
from concurrent.futures import ThreadPoolExecutor
SRC = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
BASE = tempfile.mkdtemp(prefix='exam-uimut-')
page = open(SRC + '/index.html', encoding='utf-8').read()
NODE_PATH = subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True).stdout.strip()

M = []
def m(name, *pairs): M.append((name, pairs))

m('（對照組：沒有改）')
m('登出後不清畫面', ("  wipe();\n  $('app').hidden = true; $('login').hidden = false;", "  $('app').hidden = true; $('login').hidden = false;"))
m('登出後不清登入憑證', ("function forget(){ state.token = null; store('tk', null); store('seen', null);", "function forget(){ state.token = null; store('seen', null);"))
m('登出後分頁裡還留著「最近一次操作」的時間', ("function forget(){ state.token = null; store('tk', null); store('seen', null);", "function forget(){ state.token = null; store('tk', null);"))
m('登出後分頁裡還留著「網頁還開著」的時間', ("store('seen', null); store('alive', null); seenAt = 0; }", "store('seen', null); seenAt = 0; }"))
m('把個人密碼存進瀏覽器', ("state.token = res.token; store('tk', res.token); enter(res, true); return;", "state.token = res.token; store('tk', res.token); store('pw', pw1); enter(res, true); return;"))
m('把老師姓名存進瀏覽器', ("state.token = res.token; store('tk', res.token); enter(res, true); return;", "state.token = res.token; store('tk', res.token); store('me', res.me); enter(res, true); return;"))
m('登入憑證改存 localStorage', ("if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v);", "if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);"))
m('兩次輸入不一樣也送出', ("if (create && pw1 !== $('mine2').value){", "if (false){"))
m('共用密碼送出後不清空', ("state.lobby = res.lobby; state.names = res.names || []; $('pw').value = '';", "state.lobby = res.lobby; state.names = res.names || [];"))
m('後端是舊版也放行', ("if (res && res.ok && !res.lobby){", "if (false){"))
m('姓名已被設定時不改成輸入', ("if (res && res.taken) return showMine(name, false, msg);", ""))
m('被重設時不改成設定', ("if (res && res.unset) return showMine(name, true, msg);", ""))
m('通行證失效時不回第一步', ("if (res && res.expired) return logout(res.error);\n    if (res && res.names) state.names = res.names;", "if (res && res.names) state.names = res.names;"))
m('登入失效時不登出（教務組重設、名單移除）', ("if (res && res.expired) return logout(res.error || '登入已逾時，請重新登入。');", ""))
m('重新整理時不清掉失效的憑證', ("if (res && res.ok && res.me) enter(res); else { forget(); back(); }", "if (res && res.ok && res.me) enter(res); else { state.token = null; back(); }"))
m('不會自動登出', ("if (IDLE_MS) setInterval(idleCheck,", "if (false) setInterval(idleCheck,"))
m('停在選姓名不會回第一步', ("if (!IDLE_MS || !(state.token || state.lobby)) return false;", "if (!IDLE_MS || !state.token) return false;"))
m('上傳到一半也會被登出', ("if (state.noteBusy || state.mineBusy || Object.keys(state.busy).length){ lastAct = Date.now(); return false; }", ""))
m('操作時不重新計時', ("window.addEventListener(t, touch, { passive:true, capture:true });", ""))
m('分頁關掉過再開回來仍沿用登入', ("  if (tk && ((AWAY_MS > 0 && cameBack()) || stale())){ logout(AWAY_MSG); return; }", "  if (tk && ((AWAY_MS > 0 && cameBack()) || stale())){ }"))
m('離開過才回來（還原的分頁、上一頁、從別的網址開進來）不檢查載入方式', ("  if (tk && ((AWAY_MS > 0 && cameBack()) || stale())){", "  if (tk && (stale())){"))
m('重新整理時不看時間', ("  if (tk && ((AWAY_MS > 0 && cameBack()) || stale())){", "  if (tk && ((AWAY_MS > 0 && cameBack()))){"))
m('awayMinutes 設 0 仍然檢查載入方式', ("  if (tk && ((AWAY_MS > 0 && cameBack()) || stale())){", "  if (tk && ((cameBack()) || stale())){"))
m('載入方式一律當成沒有離開過', ("return !!n && n.type !== 'reload'; }catch(e){ return false; }", "return false; }catch(e){ return false; }"))
m('重新整理也當成離開過才回來', ("return !!n && n.type !== 'reload'; }catch(e){ return false; }", "return !!n; }catch(e){ return false; }"))
m('只擋還原的分頁與上一頁，從別的網址再開進來不擋', ("return !!n && n.type !== 'reload'; }catch(e){ return false; }", "return !!n && n.type === 'back_forward'; }catch(e){ return false; }"))
m('只擋從別的網址再開進來，還原的分頁與上一頁不擋', ("return !!n && n.type !== 'reload'; }catch(e){ return false; }", "return !!n && n.type === 'navigate'; }catch(e){ return false; }"))
m('瀏覽器沒有回報載入方式時一律當成離開過', ("return !!n && n.type !== 'reload'; }catch(e){ return false; }", "return !n || n.type !== 'reload'; }catch(e){ return false; }"))
m('讀載入方式出錯時一律當成離開過', ("return !!n && n.type !== 'reload'; }catch(e){ return false; }", "return !!n && n.type !== 'reload'; }catch(e){ return true; }"))
m('不記「網頁還開著」的時間', ("setInterval(beat, BEAT_MS);", ""))
m('「網頁還開著」改成很久才記一次', ("var BEAT_MS = 5000;", "var BEAT_MS = 500000;"))
m('離開網頁前不再記一次', ("window.addEventListener('pagehide', beat);", ""))
m('已經登出也記「網頁還開著」', ("function beat(){ if (state.token) store('alive',", "function beat(){ if (true) store('alive',"))
m('網頁關掉多久都不算', ("return (AWAY_MS > 0 && Math.abs(now - alive) > AWAY_MS) ||", "return (false) ||"))
m('上次操作多久以前都不算', ("|| (IDLE_MS > 0 && Math.abs(now - at) > IDLE_MS);", "|| (false);"))
m('awayMinutes 設 0 仍然看網頁關掉多久', ("return (AWAY_MS > 0 && Math.abs(now - alive)", "return (Math.abs(now - alive)"))
m('idleMinutes 設 0 仍然看上次操作', ("|| (IDLE_MS > 0 && Math.abs(now - at)", "|| (Math.abs(now - at)"))
m('沒記到「網頁還開著」也沿用登入', ("alive = Number(store('alive')) || 0,", "alive = Number(store('alive')) || now,"))
m('沒記到「最近一次操作」也沿用登入', ("at = Number(store('seen')) || 0;", "at = Number(store('seen')) || now;"))
m('「網頁還開著」的時間在未來也沿用登入', ("Math.abs(now - alive) > AWAY_MS", "(now - alive) > AWAY_MS"))
m('「最近一次操作」的時間在未來也沿用登入', ("Math.abs(now - at) > IDLE_MS", "(now - at) > IDLE_MS"))
m('關掉一分鐘改成一百分鐘', ("return (isFinite(m) && m >= 0 ? m : 1) * 60000; })();\nvar AWAY_MSG", "return (isFinite(m) && m >= 0 ? m : 100) * 60000; })();\nvar AWAY_MSG"))
m('操作時不更新分頁裡記的時間', ("if (state.token && lastAct - seenAt >= 1000){ seenAt = lastAct;", "if (state.token && !seenAt){ seenAt = lastAct;"))
m('登入時不記「最近一次操作」', ("state.pick = null; seenAt = 0; touch(); beat();", "state.pick = null; lastAct = Date.now(); beat();"))
m('登入時不記「網頁還開著」', ("state.pick = null; seenAt = 0; touch(); beat();", "state.pick = null; seenAt = 0; touch();"))
m('還沒登入也在分頁裡記「最近一次操作」', ("if (state.token && lastAct - seenAt >= 1000){", "if (lastAct - seenAt >= 1000){"))
m('回到瀏覽器留著的畫面不檢查', ("  if (AWAY_MS > 0 || stale()) logout(AWAY_MSG); else beat();", "  beat();"))
m('回到瀏覽器留著的畫面只看時間', ("  if (AWAY_MS > 0 || stale()) logout(AWAY_MSG); else beat();", "  if (stale()) logout(AWAY_MSG); else beat();"))
m('awayMinutes 設 0 時回到留著的畫面不看上次操作', ("  if (AWAY_MS > 0 || stale()) logout(AWAY_MSG); else beat();", "  if (AWAY_MS > 0) logout(AWAY_MSG); else beat();"))
m('回到留著的畫面、可以沿用時不接著記時間', ("  if (AWAY_MS > 0 || stale()) logout(AWAY_MSG); else beat();", "  if (AWAY_MS > 0 || stale()) logout(AWAY_MSG);"))
m('已經登出的畫面被留著再回來也跳出說明', ("  if (!ev.persisted || !state.token) return;", "  if (!ev.persisted) return;"))
m('一般的載入完成也當成回到這一頁', ("  if (!ev.persisted || !state.token) return;", "  if (!state.token) return;"))
m('登出時不結束「這個檔案是哪一項？」', ("  if (askDone) askDone(null);", "  "))
m('登出時只把「這個檔案是哪一項？」關掉，檔案還連著', ("  if (askDone) askDone(null);", "  if ($('pickDlg').open) $('pickDlg').close();"))
m('進入後姓名清單留在畫面裡', ("$('pw').value = ''; $('mine1').value = ''; $('mine2').value = ''; $('names').textContent = ''; mask();", "$('pw').value = ''; $('mine1').value = ''; $('mine2').value = ''; mask();"))
m('登出後個人密碼欄不清空', ("$('pw').value = ''; $('mine1').value = ''; $('mine2').value = ''; $('mineUser').value = '';\n  $('whoErr')", "$('pw').value = '';\n  $('whoErr')"))

m('還沒設定的姓名也只給「輸入」的畫面', ("b.addEventListener('click', function(){ showMine(n.name, !n.set, ''); });", "b.addEventListener('click', function(){ showMine(n.name, false, ''); });"))
m('已設定的姓名也給「設定」的畫面', ("b.addEventListener('click', function(){ showMine(n.name, !n.set, ''); });", "b.addEventListener('click', function(){ showMine(n.name, true, ''); });"))
m('送出時一律當成「設定」', ("call('enter', state.lobby, { name:name, password:pw1, create:create })", "call('enter', state.lobby, { name:name, password:pw1, create:true })"))
m('驗證中還可以再送一次', ("if (state.mineBusy || !state.lobby) return;", "if (!state.lobby) return;"))
m('後端給的新名單不採用', ("if (res && res.names) state.names = res.names;\n    var msg", "var msg"))
m('登入後不記登入憑證（重新整理要重新登入）', ("state.token = res.token; store('tk', res.token); enter(res, true); return;", "state.token = res.token; enter(res, true); return;"))
m('網頁多送一個 teacher 欄位', ("call('enter', state.lobby, { name:name, password:pw1, create:create })", "call('enter', state.lobby, { name:name, password:pw1, create:create, teacher:name })"))
m('上傳後檔案留在選檔欄位裡', ("pendingPick = null; this.value = '';", "pendingPick = null;"))
m('選檔視窗開著就登出，之後選的檔案照樣送出', ("  pendingPick = null;                      // 選檔視窗還開著就登出了", "  // 選檔視窗還開著就登出了"))
m('重新整理時，後端沒有說是哪位老師也進入', ("if (res && res.ok && res.me) enter(res); else { forget(); back(); }", "if (res && res.me) enter(res); else if (res && res.ok) enter(res); else { forget(); back(); }"))
m('回到選姓名時不清個人密碼欄', ("$('whoCancel').hidden = !!state.open;\n  $('mine1').value = ''; $('mine2').value = '';\n  step('who');", "$('whoCancel').hidden = !!state.open;\n  step('who');"))

# 登入頁的校徽與校徽旁邊的一句話（config.js 的 notice）
m('校徽旁的一句話：用 innerHTML 放進網頁', ("$('loginSay').textContent = SAY;", "$('loginSay').innerHTML = SAY;"))
m('校徽旁的一句話：不限長度', (".replace(/^ | $/g, '').slice(0, 80);", ".replace(/^ | $/g, '');"))
m('校徽旁的一句話：空的也顯示對話框', ("if (SAY){ $('loginSay').textContent = SAY; $('loginSay').hidden = false; }", "{ $('loginSay').textContent = SAY; $('loginSay').hidden = false; }"))
m('校徽旁的一句話：不整理空白', ("String(CFG.notice == null ? '' : CFG.notice).replace(/\\s+/g, ' ').replace(/^ | $/g, '')", "String(CFG.notice == null ? '' : CFG.notice)"))
m('校徽旁的一句話：不是文字時顯示成 null', ("String(CFG.notice == null ? '' : CFG.notice)", "String(CFG.notice)"))
m('校徽旁的一句話：有設定也不顯示', ("$('loginSay').hidden = false; }", "}"))
m('校徽旁的一句話：排到校徽下面', (".say{grid-column:2;grid-row:1;", ".say{grid-column:1/-1;grid-row:2;"))
m('校徽：圖章還留著', ('    <div class="mast">\n', '    <div class="seal" aria-hidden="true">試卷<br>密件</div>\n    <div class="mast">\n'))
m('校徽：報讀軟體會讀到（不是裝飾）', ('<div class="crest" id="crest" aria-hidden="true">', '<div class="crest" id="crest">'))
m('校徽：減少動態效果時仍然會動', ("  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;\n", ""))
m('校徽：登入以後還跟著游標動', ("if (e.pointerType === 'touch' || $('login').hidden) return;", "if (e.pointerType === 'touch') return;"))
m('校徽：手指滑動也會傾斜', ("if (e.pointerType === 'touch' || $('login').hidden) return;", "if ($('login').hidden) return;"))
m('校徽：傾斜沒有上限', ("nx = Math.max(-1, Math.min(1, x)); ny = Math.max(-1, Math.min(1, y));", "nx = x; ny = y;"))
m('校徽：傾斜方向相反', ("aim((e.clientX - r.left - r.width / 2) / 220,", "aim(-(e.clientX - r.left - r.width / 2) / 220,"))
m('校徽：滑鼠離開網頁不回正', ("  document.documentElement.addEventListener('pointerleave', function(){ aim(0, 0); });\n", ""))
m('校徽：點了不轉', ("  c.addEventListener('click', function(){ tilt.classList.add('spin'); });\n", ""))
m('校徽：轉完不恢復', ("if (e.target === tilt) tilt.classList.remove('spin');", ""))

def run(args):
    i, name, pairs, slot = args
    s = page
    for old, new in pairs:
        if s.count(old) != 1: return name, 'PATTERN', '找到 %d 處：%s' % (s.count(old), old[:60].replace('\n', '⏎'))
        s = s.replace(old, new)
    W = '%s/w%d' % (BASE, i)
    shutil.rmtree(W, ignore_errors=True)
    os.makedirs(W + '/apps-script'); os.makedirs(W + '/tests')
    open(W + '/index.html', 'w', encoding='utf-8').write(s)
    shutil.copy(SRC + '/config.js', W + '/config.js')
    shutil.copy(SRC + '/apps-script/Code.gs', W + '/apps-script/Code.gs')
    p0 = 8810 + slot * 10
    for f in os.listdir(SRC + '/tests'):
        if not f.endswith('.js'): continue
        t = open(SRC + '/tests/' + f, encoding='utf-8').read()
        if f == 'test.js': t = t.replace('8801', str(p0 + 1)).replace('8802', str(p0 + 2)).replace('8803', str(p0 + 3))
        open(W + '/tests/' + f, 'w', encoding='utf-8').write(t)
    if os.path.isdir(SRC + '/tests/node_modules'): os.symlink(SRC + '/tests/node_modules', W + '/tests/node_modules')   # 有 axe-core 才會查無障礙
    env = dict(os.environ, NODE_PATH=NODE_PATH)
    try:
        r = subprocess.run(['node', 'tests/test.js'], cwd=W, capture_output=True, text=True, timeout=900, env=env)
    except subprocess.TimeoutExpired:
        return name, 'TIMEOUT', ''
    out = (r.stdout + r.stderr).strip().split('\n')
    last = [l for l in out if l.startswith('網頁測試')]
    fails = [l.strip()[2:] for l in out if l.strip().startswith('✗')]
    if r.returncode == 0 and last and '全部通過' in last[0]: return name, 'SURVIVED', last[0]
    return name, 'KILLED', '｜'.join(f[:46] for f in fails[:6]) + ('（共 %d 項沒過）' % len(fails)) if fails else (out[-1][:120] if out else '')

# ---- 115.12.27：不用共用密碼（預設）、一個畫面看完 ----
m('新登入：不用共用密碼時仍顯示「取消，回到第一步」', ("$('whoRetry').hidden = true; $('whoCancel').hidden = !!state.open;", "$('whoRetry').hidden = true; $('whoCancel').hidden = false;"))
m('新登入：不用共用密碼時步驟仍顯示三步', ("var skip = state.open ? 1 : 0;", "var skip = 0;"))
m('新登入：登出後不重新向後端要姓名', ("if (API && OPEN_HINT && !state.needPw) openStart(msg || '', false); else $('pw').focus();", "$('pw').focus();"))
m('新登入：後端要共用密碼時不改回輸入共用密碼', ("if (res && res.needPw){ state.open = false; state.needPw = true; step('pw');", "if (false){ state.open = false; state.needPw = true; step('pw');"))
m('新登入：向後端要姓名時多送了東西', ("call('login', '').then(function(res){", "call('login', 'x').then(function(res){"))
m('新登入：連不上後端時沒有「再試一次」', ("$('whoErr').textContent = text; $('whoRetry').hidden = false; }", "$('whoErr').textContent = text; }"))
m('一個畫面：內容比視窗高也不縮小', ("    box.style.zoom = String(z); box.style.setProperty('--z', String(z));", ""))
m('一個畫面：字縮得比 0.85 還小', ("var FIT_MIN = 0.85;", "var FIT_MIN = 0.5;"))
m('一個畫面：手機不收起其他試卷', ("ag.appendChild(card(p, 'author', p.id !== openId));", "ag.appendChild(card(p, 'author', false));"))
m('一個畫面：繳交進度每位老師的項目預設全部展開', ("more.open = !!state.peek[key];", "more.open = true;"))

only = sys.argv[1:]
jobs = [(i, n, p) for i, (n, p) in enumerate(M) if not only or any(o in n for o in only)]
WORKERS = 3
# 同一時間最多 3 個，各用不同的連接埠
slots = queue.Queue()
for k in range(WORKERS): slots.put(k)
def task(j):
    slot = slots.get()
    try: return run((j[0], j[1], j[2], slot))
    finally: slots.put(slot)
count = {'KILLED': 0, 'SURVIVED': 0, 'PATTERN': 0, 'TIMEOUT': 0}
control_ok = True
with ThreadPoolExecutor(WORKERS) as ex:
    for name, st, info in ex.map(task, jobs):
        if name.startswith('（對照組'):
            control_ok = st == 'SURVIVED'
            print(('ok   對照組全部通過：' if control_ok else '??  對照組沒有通過（先讓 tests/run.sh 全部通過再跑）：') + info, flush=True)
            continue
        count[st] += 1
        tag = {'KILLED': 'ok  ', 'SURVIVED': '!!  沒被發現：', 'PATTERN': '??  樣式不對：', 'TIMEOUT': '??  逾時：'}[st]
        print(tag + name + ' → ' + info, flush=True)
shutil.rmtree(BASE, ignore_errors=True)
print('\n共 %d 種：被發現 %d，沒被發現 %d，樣式不對 %d，逾時 %d' % (sum(count.values()), count['KILLED'], count['SURVIVED'], count['PATTERN'], count['TIMEOUT']))
sys.exit(0 if control_ok and not (count['SURVIVED'] or count['PATTERN'] or count['TIMEOUT']) else 1)
