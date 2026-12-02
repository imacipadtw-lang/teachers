CSS = r"""
body { font-family: 'Fredoka', 'Noto Sans TC', Arial, sans-serif; color: #23264A; }
section { padding: 128px; background: #FFF8E7; color: #23264A; }
section.bg-sky { background: linear-gradient(160deg, #E8F5FF, #FFF3F8); }
section.bg-sun { background: linear-gradient(160deg, #FFFAE3, #FFEEDB); }
section.bg-mint { background: linear-gradient(160deg, #EAFBF3, #E6F3FF); }
section.bg-pink { background: linear-gradient(160deg, #FFF1F6, #FFF8E2); }
section.bg-paper { background: linear-gradient(180deg, #E2F2FF, #FFF7EA); }

h1 { font-size: 120px; font-weight: 900; line-height: 1.1; }
h2 { font-size: 72px; font-weight: 900; line-height: 1.15; }
h3 { font-size: 48px; font-weight: 900; line-height: 1.2; }
.eyebrow { font-size: 28px; font-weight: 700; letter-spacing: 4px; color: #C73E31; }
.body { font-size: 34px; line-height: 1.5; color: #3E4266; }
.small { font-size: 28px; line-height: 1.5; color: #3E4266; }

.row { display: flex; gap: 64px; align-items: center; }
.col { display: flex; flex-direction: column; gap: 24px; }
.head { display: flex; align-items: center; gap: 32px; margin-bottom: 44px; }
.tag { font-size: 28px; font-weight: 700; background: #23264A; color: #FFF8E7; padding: 10px 28px; border-radius: 999px; }

/* textbook clip = sticker */
.clip { box-sizing: border-box; border: 6px solid #23264A; border-radius: 28px; box-shadow: 12px 12px 0 #FF9EB5; object-fit: contain; background: #FFFDF9; }
/* camera zoom: a zoomed copy that pops over the clip on click */
.cam { box-sizing: border-box; border: 6px solid #23264A; border-radius: 28px; box-shadow: 0 0 0 10px #FFD447, 12px 12px 0 #FF9EB5; object-fit: cover; background: #FFFDF9; }
.camtag { box-sizing: border-box; font-size: 28px; font-weight: 900; color: #23264A; background: #FFD447; border: 4px solid #23264A; border-radius: 999px; padding: 6px 22px; white-space: nowrap; }

/* detective Q & A */
.q { font-size: 36px; font-weight: 900; line-height: 1.35; color: #23264A; }
.a { font-size: 32px; font-weight: 700; line-height: 1.45; color: #23264A; background: #FFFFFF; border: 4px solid #23264A; border-radius: 22px; padding: 14px 28px; }

/* arrival */
.in { animation: rise 600ms ease-out both; animation-delay: calc(var(--i, 0) * 140ms); }
@keyframes rise { from { opacity: 0; transform: translateY(40px); } to { opacity: 1; transform: translateY(0); } }

/* teacher-paced reveals */
.fragment { opacity: 0; transform: translateY(24px); transition: opacity 450ms ease-out, transform 450ms ease-out; }
.fragment.visible { opacity: 1; transform: translateY(0); }
.fragment.cam { opacity: 0; transform: scale(0.55); transition: opacity 450ms ease-out, transform 650ms ease-out; }
.fragment.cam.visible { opacity: 1; transform: scale(1); }
.fragment.camtag { opacity: 0; transform: translateY(-20px); }
.fragment.camtag.visible { opacity: 1; transform: translateY(0); }

/* cover */
.stk { position: absolute; box-sizing: border-box; border: 10px solid #FFFFFF; border-radius: 36px; object-fit: cover; background: #FFFDF9; }
.stk-a { left: 1220px; top: 96px; width: 420px; height: 440px; transform: rotate(5deg); box-shadow: 16px 16px 0 #FFD447; animation: dropA 800ms ease-out both; animation-delay: 300ms; }
.stk-b { left: 1010px; top: 470px; width: 520px; height: 454px; transform: rotate(-4deg); box-shadow: 16px 16px 0 #FF9EB5; animation: dropB 800ms ease-out both; animation-delay: 550ms; }
@keyframes dropA { from { opacity: 0; transform: translateY(-80px) rotate(-6deg); } to { opacity: 1; transform: translateY(0) rotate(5deg); } }
@keyframes dropB { from { opacity: 0; transform: translateY(80px) rotate(6deg); } to { opacity: 1; transform: translateY(0) rotate(-4deg); } }
.cover-title { font-size: 128px; font-weight: 900; line-height: 1.08; color: #23264A; }
.hl { color: #E2513E; }
.cover-lead { font-size: 40px; font-weight: 700; color: #23264A; background: #FFFFFF; border: 5px solid #23264A; border-radius: 24px; padding: 16px 32px; align-self: flex-start; box-shadow: 8px 8px 0 #FFD447; }

/* mission */
.steps { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 40px; }
.step { border: 6px solid #23264A; border-radius: 32px; padding: 36px 32px; box-shadow: 12px 12px 0 #23264A; display: flex; flex-direction: column; gap: 14px; }
.step-num { font-size: 88px; font-weight: 700; line-height: 1; color: #23264A; }
.step-t { font-size: 40px; font-weight: 900; line-height: 1.25; color: #23264A; }
.step-d { font-size: 28px; line-height: 1.5; color: #23264A; }
.f-amber { background: #FFB627; }
.f-pink { background: #FF9EB5; }
.f-blue { background: #7DBBF0; }
.f-green { background: #7FD08A; }
.f-sun { background: #FFD447; }
.f-lav { background: #C9B8FA; }

/* superpowers */
.badges { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 40px; }
.badge { border: 6px solid #23264A; border-radius: 40px; padding: 40px 24px; box-shadow: 12px 12px 0 #23264A; display: flex; flex-direction: column; align-items: center; gap: 12px; }
.badge-n { font-size: 80px; font-weight: 700; line-height: 1; color: #23264A; }
.badge-t { font-size: 52px; font-weight: 900; color: #23264A; }
.badge-d { font-size: 28px; color: #23264A; }
.big-statement { font-size: 96px; font-weight: 900; line-height: 1.15; color: #23264A; }
.ptag { font-size: 30px; font-weight: 900; color: #23264A; padding: 10px 28px; border-radius: 999px; border: 4px solid #23264A; align-self: flex-start; }
.book { font-size: 32px; line-height: 1.5; color: #23264A; background: #FFFFFF; border-left: 12px solid #23264A; border-radius: 12px; padding: 18px 28px; }

/* timer */
.timer { position: relative; width: 1664px; height: 56px; border: 6px solid #23264A; border-radius: 999px; overflow: hidden; box-sizing: border-box; background: #FFFFFF; }
.timer-fill { position: absolute; left: 0; top: 0; width: 1652px; height: 44px; background: #FFB627; animation: drain 30s linear both; animation-delay: 800ms; }
@keyframes drain { from { transform: translateX(0); } to { transform: translateX(-1652px); } }

/* P.53 overview */
.grid4 { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 36px; }
.mini { display: flex; flex-direction: column; gap: 18px; }
.mini-lbl { font-size: 30px; font-weight: 900; color: #23264A; padding: 8px 20px; border-radius: 999px; border: 4px solid #23264A; align-self: flex-start; }

/* quiz */
.qgrid { display: grid; grid-template-columns: 1fr 1fr; gap: 32px 40px; }
.scn { border: 6px solid #23264A; border-radius: 28px; padding: 28px 36px; background: #FFFFFF; box-shadow: 10px 10px 0 #7DBBF0; display: flex; flex-direction: column; gap: 16px; }
.scn-t { font-size: 36px; font-weight: 700; line-height: 1.4; color: #23264A; }
.ans { font-size: 32px; font-weight: 900; color: #23264A; padding: 8px 24px; border-radius: 999px; border: 4px solid #23264A; align-self: flex-start; }
.legend { display: flex; gap: 24px; margin-top: 36px; }
.leg { font-size: 28px; font-weight: 700; color: #23264A; padding: 8px 24px; border-radius: 999px; border: 4px solid #23264A; }

/* power card mock */
.pcard { border: 8px solid #23264A; border-radius: 40px; background: #FFFFFF; box-shadow: 18px 18px 0 #FF9EB5; padding: 48px 56px; display: flex; flex-direction: column; gap: 28px; width: 820px; box-sizing: border-box; }
.pcard-h { font-size: 48px; font-weight: 900; color: #C73E31; }
.line { font-size: 34px; font-weight: 700; color: #23264A; border-bottom: 4px dashed #9AA0C4; padding-bottom: 12px; }
.num-list { font-size: 34px; line-height: 1.6; color: #23264A; }

/* homework */
.date { font-size: 34px; font-weight: 700; color: #23264A; background: #FFD447; border: 4px solid #23264A; padding: 8px 28px; border-radius: 999px; align-self: flex-start; }
.task { border: 6px solid #23264A; border-radius: 28px; padding: 26px 40px; display: flex; gap: 32px; align-items: center; background: #FFFFFF; box-shadow: 10px 10px 0 #FF9EB5; }
.task-n { font-size: 72px; font-weight: 700; color: #C73E31; line-height: 1; }
.task-t { font-size: 36px; font-weight: 700; line-height: 1.4; color: #23264A; }

/* ===== paper-puppet craft (P.54-55) ===== */
.striprow { display: flex; margin-bottom: 32px; }
.strip { font-size: 52px; font-weight: 900; line-height: 1.2; color: #23264A; background: #FFFFFF; padding: 12px 36px; border-radius: 10px; box-shadow: 6px 6px 0 #FFD447, 12px 12px 0 #FF9EB5; transform: rotate(-1deg); animation: stripIn 800ms cubic-bezier(.34,1.56,.64,1) both; }
@keyframes stripIn { from { transform: translateX(-240px) rotate(-10deg); } to { transform: translateX(0) rotate(-1deg); } }
.paper { box-sizing: border-box; background: #FFFFFF; padding: 20px; border-radius: 12px; box-shadow: 0 0 0 2px #F1E6D2, 8px 8px 0 #FFD3E0, 16px 16px 0 #CFE6FF, 22px 28px 36px rgba(70,80,130,0.22); }
.pop-a { transform: rotate(-1.2deg); animation: popA 950ms cubic-bezier(.34,1.56,.64,1) both, fadeIn 350ms ease-out both; animation-delay: 150ms, 150ms; }
.pop-b { transform: rotate(1.2deg); animation: popB 950ms cubic-bezier(.34,1.56,.64,1) both, fadeIn 350ms ease-out both; animation-delay: 350ms, 350ms; }
@keyframes popA { from { transform: translateY(180px) rotate(-14deg); } to { transform: translateY(0) rotate(-1.2deg); } }
@keyframes popB { from { transform: translateY(180px) rotate(14deg); } to { transform: translateY(0) rotate(1.2deg); } }
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
.paper .clip { border: 0; border-radius: 6px; box-shadow: none; }
.paper .cam { border: 5px solid #FFFFFF; border-radius: 8px; box-shadow: 0 0 0 8px #FFD447, 0 14px 30px rgba(70,80,130,0.35); }
.tape { width: 150px; height: 42px; background: rgba(255,212,71,0.78); transform: rotate(-6deg); }
.tape-b { background: rgba(125,187,240,0.72); transform: rotate(5deg); }
.chip { font-size: 32px; font-weight: 900; color: #23264A; padding: 12px 28px; border-radius: 16px; border: 4px solid #23264A; box-shadow: 6px 6px 0 #23264A; }
"""
CSS += r"""
/* ===== learning goals & assessment ===== */
.goal { box-sizing: border-box; font-size: 26px; font-weight: 900; color: #23264A; border: 4px solid #23264A; border-radius: 999px; padding: 6px 24px; white-space: nowrap; box-shadow: 4px 4px 0 #23264A; }
.f-cream { background: #FFFFFF; }
.gcards { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 40px; }
.gcard { border: 6px solid #23264A; border-radius: 32px; padding: 32px 34px; box-shadow: 12px 12px 0 #23264A; display: flex; flex-direction: column; gap: 12px; }
.g-num { font-size: 52px; font-weight: 900; line-height: 1.1; color: #23264A; }
.g-page { font-size: 26px; font-weight: 700; color: #23264A; }
.g-t { font-size: 36px; font-weight: 900; line-height: 1.4; color: #23264A; }
.g-chk { font-size: 26px; font-weight: 700; color: #23264A; background: #FFFFFF; border-radius: 999px; padding: 6px 20px; align-self: flex-start; margin-top: 8px; }
.timer-fill.t180 { animation-duration: 180s; }
.sumgrid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 40px; }
.sumcard { border: 6px solid #23264A; border-radius: 32px; box-shadow: 12px 12px 0 #23264A; overflow: hidden; display: flex; flex-direction: column; }
.sum-h { font-size: 38px; font-weight: 900; color: #23264A; padding: 20px 28px; border-bottom: 6px solid #23264A; }
.sum-b { font-size: 34px; font-weight: 700; line-height: 1.6; color: #23264A; padding: 24px 28px; }
.rate { font-size: 32px; font-weight: 700; line-height: 1.5; color: #23264A; background: #FFFFFF; border: 4px solid #23264A; border-radius: 20px; padding: 14px 24px; }
"""
