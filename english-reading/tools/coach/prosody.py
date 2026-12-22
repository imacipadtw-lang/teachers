"""Measure how far a narration follows the reading score (pauses, stress, intonation, pace, mood).
usage: python3 -I prosody.py <audio> <align.json> <score.json> [out.json]"""
import sys, re, json, subprocess, tempfile, os
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
import numpy as np, parselmouth, score_lib

def syl(w):
    w = re.sub(r"[^a-z]", "", w.lower()); n = len(re.findall(r"[aeiouy]+", w))
    if w.endswith("e") and not w.endswith("le") and n > 1: n -= 1
    if w.endswith("ed") and n > 1 and not re.search(r"[td]ed$", w): n -= 1
    return max(1, n)

def measure(audio, align, sc):
    wav = tempfile.mktemp(suffix=".wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", audio, "-ac", "1", "-ar", "22050", wav], check=True)
    snd = parselmouth.Sound(wav); os.remove(wav)
    pitch = snd.to_pitch_ac(time_step=0.01, pitch_floor=120, pitch_ceiling=560)
    f0 = pitch.selected_array["frequency"]; pt = pitch.xs()
    st = np.where(f0 > 0, 12 * np.log2(np.maximum(f0, 1)), np.nan)
    inten = snd.to_intensity(minimum_pitch=120, time_step=0.01); it = inten.xs(); iv = inten.values[0]
    def seg(a, b): return st[(pt >= a) & (pt < b)]
    def segi(a, b): return iv[(it >= a) & (it < b)]
    units = align["units"]; allsc = [sc["title"]] + sc["sents"]
    rows = []; checks = {"pause": [], "stress": [], "fall": [], "rise": []}
    for ui, (u, s) in enumerate(zip(units, allsc)):
        toks = s["tok"]; words = [t for t in toks if t["t"] == "word"]; ws = u["w"] + [u["sp1"]]
        v = seg(u["sp0"], u["sp1"]); v = v[~np.isnan(v)]
        if len(v) < 5: continue
        med = float(np.median(v)); lo, hi = np.percentile(v, [5, 95]); mi = float(np.mean(segi(u["sp0"], u["sp1"])))
        speech = u["sp1"] - u["sp0"]; nsyl = sum(syl(w["w"]) for w in words)
        # pauses inside the sentence (intensity 25 dB under the sentence peak)
        ii = segi(u["sp0"], u["sp1"]); tt = it[(it >= u["sp0"]) & (it < u["sp1"])]; thr = np.max(ii) - 25
        q = ii < thr; gaps = []; a0 = None
        for k, qq in enumerate(q):
            if qq and a0 is None: a0 = k
            if not qq and a0 is not None:
                if (k - a0) * 0.01 >= 0.05: gaps.append((tt[a0], tt[k]))
                a0 = None
        inner = sum(b - a for a, b in gaps)
        rate = nsyl / max(0.2, speech - inner)
        per = [(ws[k + 1] - ws[k]) / syl(w["w"]) for k, w in enumerate(words)]; mper = float(np.mean(per))
        wi = 0
        for ti, t in enumerate(toks):
            if t["t"] == "pause":
                nxt = ws[wi]                               # start of the word after the pause mark
                g = [b - a for a, b in gaps if a < nxt + 0.12 and b > nxt - 0.45]
                d = max(g) if g else 0.0
                checks["pause"].append(dict(u=ui, after=words[wi - 1]["text"], n=t["n"], dur=round(float(d), 2), ok=bool(d >= 0.10)))
                continue
            a, b = ws[wi], ws[wi + 1]; wv = seg(a, b); wv = wv[~np.isnan(wv)]
            peak = float(np.percentile(wv, 90)) - med if len(wv) >= 3 else None
            wint = float(np.mean(segi(a, b))) - mi if b > a else 0.0
            dr = per[wi] / mper
            if t["stress"] and wi < len(words) - 1:   # the last word of a sentence carries the falling tone; it is judged by the fall check
                ok = (peak is not None and peak >= 2.0) or dr >= 1.2 or wint >= 2.0
                checks["stress"].append(dict(u=ui, w=t["text"], k=wi, strong=t["stress"] == 2, peak=None if peak is None else round(peak, 1), dur=round(dr, 2), db=round(wint, 1), ok=bool(ok)))
            if t["tone"]:
                tail = seg(max(a, b - 0.30), b + (0.05 if wi == len(words) - 1 else 0)); tail = tail[~np.isnan(tail)]
                if len(tail) >= 3:
                    end = float(np.mean(tail[-max(3, len(tail) // 2):])) - med
                    if t["tone"] == "↘": checks["fall"].append(dict(u=ui, w=t["text"], end=round(end, 1), ok=bool(end <= -1.5)))
                    else: checks["rise"].append(dict(u=ui, w=t["text"], end=round(end, 1), ok=bool(end >= -1.0)))
            wi += 1
        rows.append(dict(u=ui, mood=s["mood"], pace=s["pace"], med=round(med, 1), range=round(float(hi - lo), 1), rate=round(rate, 2), db=round(mi, 1), dur=round(speech, 2)))
    body = [r for r in rows if r["u"] > 0]
    mrate = float(np.median([r["rate"] for r in body])); mmed = float(np.median([r["med"] for r in body]))
    def grp(moods, key): 
        x = [r[key] for r in body if r["mood"] in moods]; return float(np.mean(x)) if x else float("nan")
    hi_m, lo_m = ("happy", "excited", "surprised"), ("sad", "tired", "soft")
    pace = [dict(u=r["u"], pace=r["pace"], rate=r["rate"], ok=bool(r["rate"] <= mrate * 0.95)) for r in body if r["pace"] == "slow"]
    summary = dict(
        pause=f'{sum(c["ok"] for c in checks["pause"])}/{len(checks["pause"])}',
        stress=f'{sum(c["ok"] for c in checks["stress"])}/{len(checks["stress"])}',
        fall=f'{sum(c["ok"] for c in checks["fall"])}/{len(checks["fall"])}',
        rise=f'{sum(c["ok"] for c in checks["rise"])}/{len(checks["rise"])}',
        pace=f'{sum(c["ok"] for c in pace)}/{len(pace)}',
        mood_pitch_gap_st=round(grp(hi_m, "med") - grp(lo_m, "med"), 1), mood_rate_gap=round(grp(hi_m, "rate") - grp(lo_m, "rate"), 2),
        median_rate_syl_s=round(mrate, 2), median_pitch_hz=round(2 ** (mmed / 12), 0), mean_range_st=round(float(np.mean([r["range"] for r in body])), 1),
        moral_rate=body[-1]["rate"], title_rate=rows[0]["rate"])
    return dict(summary=summary, rows=rows, checks=checks, pace=pace)

if __name__ == "__main__":
    audio, al, scp = sys.argv[1:4]
    sc, _ = score_lib.load(scp); res = measure(audio, json.load(open(al)), sc)
    print(json.dumps(res["summary"], ensure_ascii=False))
    for k in ("pause", "stress", "fall", "rise"):
        bad = [c for c in res["checks"][k] if not c["ok"]]
        print(f"  not met [{k}] {len(bad)}:", "; ".join(f'{c["u"]}:{c.get("w", c.get("after"))}' + (f'({c["dur"]})' if k == "pause" else f'({c.get("peak", c.get("end"))}st,x{c.get("dur","")},{c.get("db","")}dB)' if k == "stress" else f'({c["end"]})') for c in bad)[:900])
    print("  pace not met:", [(c["u"], c["pace"], c["rate"]) for c in res["pace"] if not c["ok"]])
    if len(sys.argv) > 4: json.dump(res, open(sys.argv[4], "w"), ensure_ascii=False)
