"""Make the two processed versions of the approved narration, sentence by sentence, with no re-recording:
  slow  - same reading stretched (pitch unchanged) with clearer pauses, for beginners
  coach - the reading-score rules applied only where the measurement says the original does not follow them
Every processed sentence must still be heard word for word by two recognisers; otherwise edits are dropped for that sentence.
usage: python3 -I build.py <audio> <align.json> <score.json> <prosody.json> <outdir>"""
import sys, json, itertools
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
import numpy as np, psola_lib as P, score_lib, asr_lib
audio, alp, scp, prp, outdir = sys.argv[1:6]
al = json.load(open(alp)); sc, _ = score_lib.load(scp); S = [sc["title"]] + sc["sents"]; pr = json.load(open(prp))
x = P.load(audio); SR = P.SR; U = al["units"]; N = len(U); dur = len(x) / SR
db = P.envelope_db(x); hop = 0.005; floor = float(np.percentile(db, 8))
B = [0.0] + [(U[i - 1]["sp1"] + U[i]["sp0"]) / 2 for i in range(1, N)] + [dur]
tone = P.quietest(x)

def runs(u):
    """low-energy stretches (25 dB under the sentence peak, 40 ms or longer) inside a unit"""
    i0, i1 = int(u["sp0"] / hop), min(len(db), int(u["sp1"] / hop)); thr = float(np.max(db[i0:i1])) - 25; out = []; a = None
    for i in range(i0, i1 + 1):
        q = i < i1 and db[i] < thr
        if q and a is None: a = i
        if not q and a is not None:
            if (i - a) * hop >= 0.04: out.append((a * hop, i * hop))
            a = None
    return out
LOOSE = {"two": "2", "too": "2", "to": "2"}
def loose(words): return [LOOSE.get(w, w) for w in words]
def quiet_gap(ui, k):
    """the quiet stretch that really separates word k-1 from word k.
    Test 1: with 0.6 s of silence put there, the sentence is still heard word for word and exactly k words start before the silence.
    Test 2: neither half, heard alone, contains a word (or a piece of one) that belongs to the other half."""
    u = U[ui]; ws = loose(asr_lib.norm(S[ui]["en"])); wa, wb = ws[:k], ws[k:]; t = u["w"][k]; a0 = u["sp0"] - 0.12
    q = x[int(tone[0] * SR): int(tone[1] * SR)]; sil = np.tile(q, 3)[: int(0.6 * SR)]
    cands = sorted([g for g in runs(u) if abs((g[0] + g[1]) / 2 - t) <= 0.40], key=lambda g: abs((g[0] + g[1]) / 2 - t))
    for g0, g1 in cands[:5]:
        mid = (g0 + g1) / 2; A_ = x[int(a0 * SR): int(mid * SR)]; B_ = x[int(mid * SR): int((u["sp1"] + 0.15) * SR)]
        wt = asr_lib.hear_times(np.concatenate([A_, sil, B_]), SR)
        if loose([w for w, _ in wt]) != ws or sum(1 for _, tt in wt if tt < (mid - a0) + 0.3) != k: continue
        ha, hb = loose(asr_lib.hear(asr_lib.parakeet, A_, SR)), loose(asr_lib.hear(asr_lib.parakeet, B_, SR))
        if len(ha) > len(wa) or len(hb) > len(wb): continue
        if len(wa) >= 3 and ha != wa: continue
        if len(wb) >= 3 and hb[-(len(wb) - 1):] != wb[1:]: continue
        return (mid, g1 - g0, g1)
    return None
import parselmouth
_snd = parselmouth.Sound(x, sampling_frequency=SR); _pit = _snd.to_pitch_ac(time_step=0.01, pitch_floor=120, pitch_ceiling=560); _pt = _pit.xs(); _f0 = _pit.selected_array["frequency"]
def voiced_end(a, b):
    idx = np.where((_pt >= a) & (_pt <= b) & (_f0 > 0))[0]
    return float(_pt[idx[-1]]) + 0.01 if len(idx) else b
def word_end(a, b):
    i0, i1 = int(a / hop), min(len(db), int(b / hop)); idx = [i for i in range(i0, i1) if db[i] > floor + 15]
    return (idx[-1] + 1) * hop if idx else b

MARKS = []                                   # for each unit: marked phrase breaks {k, n, after, at (verified cut time or None), gap}
for ui, (u, s) in enumerate(zip(U, S)):
    wi = 0; m = []; words = [t for t in s["tok"] if t["t"] == "word"]
    for t in s["tok"]:
        if t["t"] == "pause":
            g = quiet_gap(ui, wi)
            m.append(dict(u=ui, k=wi, n=t["n"], after=words[wi - 1]["text"], at=None if g is None else round(g[0], 3), gap=0.0 if g is None else round(g[1], 3)))
            if g is not None: u["w"][wi] = round(g[2], 3)        # the word after a real pause starts where the pause ends
        else: wi += 1
    MARKS.append(m)
json.dump(dict(audio=audio, dur=round(dur, 3), units=[dict(v, cuts=[dict(k=m["k"], at=m["at"]) for m in MARKS[i] if m["at"] is not None]) for i, v in enumerate(U)]), open(f"{outdir}/normal.json", "w"), ensure_ascii=False)

def process(ui, base, stretch, pitch, gain, cuts):
    """returns samples of unit ui and a map from original time to time inside the unit"""
    a, b = B[ui], B[ui + 1]; seg = x[int(a * SR): int(b * SR)]
    loc = lambda L: [(max(0.0, p - a), min(b - a, q - a), *r) for p, q, *r in L]
    plain = base == 1.0 and not stretch and not pitch and not gain
    if plain: z, tm = seg.copy(), (lambda t: t)
    else: z, tm = P.render(seg, base=base, stretch=loc(stretch), pitch=loc(pitch), gain=loc(gain))
    z2, sh = P.insert(z, [(tm(c - a), d) for c, d in cuts], None) if cuts else (z, lambda t: t)
    return z2, (lambda t: sh(tm(t - a)))
_ins = P.insert
def insert_with_tone(z, items, _):
    XF = int(0.006 * SR); items = sorted(items); z = z.copy()
    for at, d in reversed(items):
        n = int(d * SR) + 2 * XF; q = x[int(tone[0] * SR): int(tone[1] * SR)]; fill = q.copy()
        while len(fill) < n + XF:
            fade = np.linspace(0, 1, XF); fill = np.concatenate([fill[:-XF], fill[-XF:] * (1 - fade) + q[:XF] * fade, q[XF:]])
        fill = fill[:n]; i = max(XF, min(len(z) - XF, int(at * SR))); head, tail = z[:i], z[i:]; fade = np.linspace(0, 1, XF)
        z = np.concatenate([head[:-XF], head[-XF:] * (1 - fade) + fill[:XF] * fade, fill[XF:-XF], fill[-XF:] * (1 - fade) + tail[:XF] * fade, tail[XF:]])
    return z, (lambda tt: tt + sum(d for at, d in items if at < tt - 1e-6))
P.insert = insert_with_tone

def plan_slow(ui):
    cuts = [(m["at"], {1: 0.30, 2: 0.55}[m["n"]]) for m in MARKS[ui] if m["at"] is not None]
    return dict(base=1.28, stretch=[], pitch=[], gain=[], cuts=cuts, notes=[])
def plan_coach(ui):
    u, s = U[ui], S[ui]; words = [t for t in s["tok"] if t["t"] == "word"]; ws = u["w"] + [u["sp1"]]
    p = dict(base=1.0, stretch=[], pitch=[], gain=[], cuts=[], notes=[])
    if any(c["u"] == ui and not c["ok"] for c in pr["pace"]): p["base"] = 1.15; p["notes"].append("放慢 15%")
    for m in MARKS[ui]:
        after = words[m["k"] - 1]["text"]
        if m["at"] is not None:
            if m["gap"] < 0.16: p["cuts"].append((m["at"], round((0.5 if m["n"] == 2 else 0.24) - m["gap"], 3))); p["notes"].append(f"「{after}」後加停頓")
        elif any(c["u"] == ui and c["after"] == after and not c["ok"] for c in pr["checks"]["pause"]):
            k = m["k"] - 1; p["stretch"].append((ws[k], word_end(ws[k], ws[k + 1]), 1.25)); p["notes"].append(f"「{after}」拉長（句中沒有可停的空隙）")
    for c in pr["checks"]["stress"]:
        if c["u"] != ui or c["ok"]: continue
        k = c["k"]; a, b = ws[k], word_end(ws[k], ws[k + 1]); st = 4.2 if c["strong"] else 3.2
        p["pitch"].append((a, b, st, "bump")); p["gain"].append((a, b, 2.5)); p["stretch"].append((a, b, 1.15)); p["notes"].append(f"加強重音「{c['w']}」")
    for c in pr["checks"]["fall"]:
        if c["u"] != ui or c["ok"]: continue
        k = next(i for i, w in enumerate(words) if w["text"] == c["w"] and w["tone"] == "↘"); b = voiced_end(ws[k], ws[k + 1]); a = max(ws[k], b - 0.26)
        st = min(6.0, (c["end"] + 1.5 + 0.8) * 1.4); p["pitch"].append((a, b, st, "down")); p["notes"].append(f"句尾「{c['w']}」降調")
    for c in pr["checks"]["rise"]:
        if c["u"] != ui or c["ok"]: continue
        k = next(i for i, w in enumerate(words) if w["text"] == c["w"] and w["tone"] == "↗"); b = voiced_end(ws[k], ws[k + 1]); a = max(ws[k], b - 0.22)
        need = (-0.3 - c["end"]) * 1.4; st = min(6.0, need); p["pitch"].append((a, b, st, "up")); p["notes"].append(f"「{c['w']}」語調上揚" + ("" if need <= 6 else "（幅度有上限，只調一部分）"))
    return p

def variants(p):
    """the full plan first, then progressively safer ones"""
    yield p, "all"
    if p["pitch"]: yield dict(p, pitch=[]), "no pitch change"
    for r in range(len(p["cuts"]) - 1, -1, -1):
        for keep in itertools.combinations(p["cuts"], r): yield dict(p, pitch=[], cuts=list(keep)), f"{r} pauses kept"
    yield dict(base=p["base"], stretch=[], pitch=[], gain=[], cuts=[], notes=[]), "tempo only"
    yield dict(base=1.0, stretch=[], pitch=[], gain=[], cuts=[], notes=[]), "unchanged"

BASE = {}
def baseline(ui):
    if ui not in BASE:
        u = U[ui]; seg = x[int((u["sp0"] - 0.12) * SR): int((u["sp1"] + 0.15) * SR)]; want = asr_lib.norm(S[ui]["en"])
        BASE[ui] = (asr_lib.hear(asr_lib.parakeet, seg, SR) == want, asr_lib.hear(asr_lib.whisper, seg, SR) == want)
    return BASE[ui]
def build(name, planner, gaps):
    parts = []; maps = []; report = []
    for ui in range(N):
        p = planner(ui); text = S[ui]["en"]; want = asr_lib.norm(text); bp, bw = baseline(ui); used = None
        for v, label in variants(p):
            z, f = process(ui, v["base"], v["stretch"], v["pitch"], v["gain"], v["cuts"])
            a, b = f(U[ui]["sp0"]) - 0.12, f(U[ui]["sp1"]) + 0.15; seg = z[max(0, int(a * SR)): int(b * SR)]
            hp = asr_lib.hear(asr_lib.parakeet, seg, SR); hw = asr_lib.hear(asr_lib.whisper, seg, SR)
            ok = (hp == want or not bp) and (hw == want or not bw) and (bp or bw or len(hp) == len(want))
            if ok: used = (v, label); break
            report.append(dict(u=ui, tried=label, parakeet=" ".join(hp), whisper=" ".join(hw)))
        v, label = used; parts.append(z); maps.append(f)
        flag = "" if (bp and bw) else "  (one recogniser mishears this sentence even in the original: " + ("parakeet" if not bp else "whisper") + ")"
        print(f"  [{name}] {ui:2d} {label:16s} {'; '.join(v['notes']) if label == 'all' else ''}{flag}", flush=True)
        MARK_USED[name].append({c[0]: c[1] for c in v["cuts"]}); NOTES[name].append(dict(u=ui, plan=p["notes"], kept=label, base=v["base"]))
    for ui in range(N):
        for m in MARKS[ui]: m[name] = 0.0 if m["at"] is None else round(m["gap"] * NOTES[name][ui]["base"] + MARK_USED[name][ui].get(m["at"], 0.0), 3)
    # join the units; make the pauses between them at least as long as the targets
    out = np.zeros(0); units = []; XF = int(0.01 * SR); off = 0.0
    for ui in range(N):
        z = parts[ui]; f = maps[ui]
        if ui > 0:
            prev_end = units[-1]["sp1"]; lead = f(U[ui]["sp0"]); gap = (len(out) / SR - prev_end) + lead
            kind = "T" if ui == 1 else ("P" if U[ui]["p"] != U[ui - 1]["p"] else "S"); need = gaps[kind] - gap
            if need > 0.03:
                n = int(need * SR); q = x[int(tone[0] * SR): int(tone[1] * SR)]; fill = np.tile(q, n // len(q) + 2)[: n + 2 * XF]
                fade = np.linspace(0, 1, XF); out = np.concatenate([out[:-XF], out[-XF:] * (1 - fade) + fill[:XF] * fade, fill[XF:]]); off = len(out) / SR
            fade = np.linspace(0, 1, XF); out = np.concatenate([out[:-XF], out[-XF:] * (1 - fade) + z[:XF] * fade, z[XF:]]); off = len(out) / SR - len(z) / SR
        else: out = z.copy(); off = 0.0
        g = lambda t, f=f, off=off: round(off + f(t), 3)
        u = U[ui]; units.append(dict(kind=u["kind"], p=u["p"], s=u["s"], en=u["en"], sp0=g(u["sp0"]), sp1=g(u["sp1"]), w=[g(t) for t in u["w"]],
                                     cuts=[dict(k=m["k"], at=round(g(m["at"]) + MARK_USED[name][ui][m["at"]] / 2, 3)) for m in MARKS[ui] if m["at"] in MARK_USED[name][ui]]))
    for i, v in enumerate(units): v["t0"] = 0.0 if i == 0 else round((units[i - 1]["sp1"] + v["sp0"]) / 2, 3)
    for i, v in enumerate(units): v["t1"] = units[i + 1]["t0"] if i + 1 < N else round(len(out) / SR, 3)
    fo = int(0.05 * SR); out[-fo:] *= np.linspace(1, 0, fo)
    pk = np.abs(out).max(); out = out * min(1.0, 0.95 / pk)
    P.save(out, f"{outdir}/{name}.mp3", f"A Friend in Need ({name})")
    json.dump(dict(audio=f"{outdir}/{name}.mp3", dur=round(len(out) / SR, 3), units=units), open(f"{outdir}/{name}.json", "w"), ensure_ascii=False)
    json.dump(dict(notes=NOTES[name], rejected=report), open(f"{outdir}/{name}_report.json", "w"), ensure_ascii=False, indent=1)
    words = sum(len(u["w"]) for u in units)
    print(f"{name}: {len(out)/SR:.1f}s | {words/(len(out)/SR)*60:.0f} words/min incl. pauses | sentences with edits dropped: {sum(1 for n in NOTES[name] if n['kept'] != 'all')} | rejected attempts {len(report)}", flush=True)

MARK_USED = {"slow": [], "coach": []}; NOTES = {"slow": [], "coach": []}
print("phrase breaks with a verified cut point:", sum(1 for m in sum(MARKS, []) if m["at"] is not None), "/", len(sum(MARKS, [])), flush=True)
ONLY = sys.argv[6] if len(sys.argv) > 6 else ""
if ONLY != "coach": build("slow", plan_slow, dict(T=1.9, P=1.5, S=1.0))
if ONLY != "slow": build("coach", plan_coach, dict(T=1.5, P=1.2, S=0.6))
flat = sum(MARKS, []); ok = lambda key: sum(1 for m in flat if m.get(key, 0) >= 0.10)
json.dump(flat, open(f"{outdir}/marks.json", "w"), ensure_ascii=False, indent=1)
print(f"marked pauses that are real pauses (>= 0.10 s at a verified word boundary): original {ok('gap')}/{len(flat)}" + "".join(f" | {n} {ok(n)}/{len(flat)}" for n in ("slow", "coach") if any(n in m for m in flat)))
