"""Word-level timing of a narration against the story text.
usage: python3 -I align.py <audio> <score.json> <out.json>"""
import sys, re, json, subprocess, difflib
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
import numpy as np, sherpa_onnx, score_lib
audio, score_path, out = sys.argv[1:4]
sc, st = score_lib.load(score_path)
SR = 16000
x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", audio, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, dtype=np.float32)
dur = len(x) / SR
units = [dict(kind="title", en=sc["title"]["en"], tok=sc["title"]["tok"])] + [dict(kind="sent", p=s["p"], s=s["s"], en=s["en"], tok=s["tok"]) for s in sc["sents"]]
ref, owner = [], []
for ui, u in enumerate(units):
    for t in u["tok"]:
        if t["t"] == "word": ref.append(t["w"]); owner.append(ui)
win = int(0.01 * SR); rms = np.sqrt(np.mean(x[: len(x) // win * win].reshape(-1, win) ** 2, axis=1) + 1e-12); db = 20 * np.log10(rms + 1e-9)
quiet = db < -40; sil = []; s0 = None
for i, q in enumerate(quiet):
    if q and s0 is None: s0 = i
    if not q and s0 is not None:
        if (i - s0) * 0.01 >= 0.10: sil.append((s0 * 0.01, i * 0.01))
        s0 = None
if s0 is not None: sil.append((s0 * 0.01, len(quiet) * 0.01))
cuts = [0.0]; last = 0
for a, b in sil:
    m = (a + b) / 2
    if m - last >= 14 and b - a >= 0.3: cuts.append(m); last = m
cuts.append(dur)
pk = __import__("os").environ.get("ASR_DIR", "asr") + "/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8"
rec = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=f"{pk}/encoder.int8.onnx", decoder=f"{pk}/decoder.int8.onnx", joiner=f"{pk}/joiner.int8.onnx", tokens=f"{pk}/tokens.txt", model_type="nemo_transducer", num_threads=2)
words = []
for a, b in zip(cuts[:-1], cuts[1:]):
    s = rec.create_stream(); s.accept_waveform(SR, x[int(a * SR): int(b * SR)]); rec.decode_stream(s)
    cur, ct = "", None
    for tok, ts in zip(s.result.tokens, s.result.timestamps):
        if tok.startswith(" ") or ct is None:
            if cur.strip(): words.append((cur.strip(), ct))
            cur, ct = tok, a + ts
        else: cur += tok
    if cur.strip(): words.append((cur.strip(), ct))
hyp = [re.sub(r"[^a-z']", "", w.lower()) for w, _ in words]; tim = [t for _, t in words]
sm = difflib.SequenceMatcher(None, ref, hyp, autojunk=False); start = {}
for tag, i1, i2, j1, j2 in sm.get_opcodes():
    if tag == "equal":
        for k in range(i2 - i1): start[i1 + k] = tim[j1 + k]
miss = [i for i in range(len(ref)) if i not in start]
for i in reversed(miss): start[i] = start.get(i + 1, dur) - 0.3
first = [min(i for i, o in enumerate(owner) if o == u) for u in range(len(units))]
lastw = [max(i for i, o in enumerate(owner) if o == u) for u in range(len(units))]
def boundary(u):
    t = start[first[u]]; pl = start[first[u] - 1]
    c = [(max(a, pl), min(b, t + 0.05)) for a, b in sil if b > pl and a < t + 0.05]
    if not c: return t - 0.05
    a, b = max(c, key=lambda ab: ab[1] - ab[0]); return (a + b) / 2
B = [0.0] + [boundary(u) for u in range(1, len(units))] + [dur]
loud = np.where(~quiet)[0] * 0.01
hop = 80; nh = len(x) // hop; dbs = np.convolve(20 * np.log10(np.sqrt(np.mean(x[: nh * hop].reshape(nh, hop) ** 2, axis=1) + 1e-9)), np.ones(5) / 5, mode='same')
res = []
for ui, u in enumerate(units):
    t0, t1 = B[ui], B[ui + 1]
    inside = loud[(loud >= t0) & (loud < t1)]
    sp0, sp1 = (float(inside[0]), float(inside[-1]) + 0.01) if len(inside) else (t0, t1)
    ws = [round(start[i], 3) for i in range(first[ui], lastw[ui] + 1)]
    ws[0] = round(sp0, 3)                       # speech onset from the waveform is sharper than the recogniser's frame
    for k in range(1, len(ws)):                 # snap inner word starts to the nearest dip in loudness (recogniser frames are 80 ms wide)
        i0, i1 = int((ws[k] - 0.03) / 0.005), int((ws[k] + 0.10) / 0.005)
        segd = dbs[i0:i1]
        if len(segd) > 4:
            j = int(np.argmin(segd)); depth = min(np.max(segd[: j + 1]), np.max(segd[j:])) - segd[j]
            ws[k] = round((i0 + j) * 0.005, 3) if depth >= 3 else round(ws[k] + 0.03, 3)
    for k in range(1, len(ws)): ws[k] = max(ws[k], ws[k - 1] + 0.04)
    res.append(dict(kind=u["kind"], p=u.get("p"), s=u.get("s"), en=u["en"], t0=round(t0, 3), t1=round(t1, 3), sp0=round(sp0, 3), sp1=round(sp1, 3), w=ws))
json.dump(dict(audio=audio, dur=round(dur, 3), units=res), open(out, "w"), ensure_ascii=False)
print(f"aligned {len(start) - len(miss)}/{len(ref)} words | unaligned {[(ref[i]) for i in miss]} | dur {dur:.1f}s | units {len(res)}")
