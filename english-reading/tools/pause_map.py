"""Map every pause in a narration to the word before it (sentence end / paragraph end / inside sentence).
usage: python3 -I pause_map.py <audio> <source.txt> <story_no> [out.json]"""
import sys, re, subprocess, difflib, json
import numpy as np, sherpa_onnx
audio, src_path, n = sys.argv[1], sys.argv[2], int(sys.argv[3])
ASR = "/home/claude/reading/work/asr"
SR = 16000
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", audio, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
x = np.frombuffer(raw, dtype=np.float32); dur = len(x) / SR

t = open(src_path, encoding="utf-8").read()
parts = re.split(r"^# \d+\. (.+)$", t, flags=re.M)
title, body = parts[2 * n - 1].strip(), parts[2 * n].strip()
# reference words with boundary type after each word: '' | 'S' sentence end | 'P' paragraph end | 'T' title end
ref, kind = [], []
def add(text, last_kind):
    sents = re.findall(r"[^.!?]+[.!?]+[”\"]?|[^.!?]+$", text)
    for si, s in enumerate(sents):
        ws = re.findall(r"[a-z']+", s.lower().replace("’", "'"))
        if not ws: continue
        for w in ws: ref.append(w); kind.append("")
        kind[-1] = last_kind if si == len(sents) - 1 else "S"
add(title, "T")
for p in [p.strip() for p in body.split("\n\n") if p.strip()]:
    add(p, "P")

win = int(0.01 * SR)
rms = np.sqrt(np.mean(x[: len(x) // win * win].reshape(-1, win) ** 2, axis=1) + 1e-12)
db = 20 * np.log10(rms + 1e-9)
quiet = db < -40
sil, st = [], None
for i, q in enumerate(quiet):
    if q and st is None: st = i
    if not q and st is not None:
        if (i - st) * 0.01 >= 0.15: sil.append((st * 0.01, i * 0.01))
        st = None
if st is not None: sil.append((st * 0.01, len(quiet) * 0.01))

cuts, last = [0.0], 0.0
for a, b in sil:
    mid = (a + b) / 2
    if mid - last >= 14 and b - a >= 0.3: cuts.append(mid); last = mid
cuts.append(dur)
pk = f"{ASR}/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8"
rec = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=f"{pk}/encoder.int8.onnx", decoder=f"{pk}/decoder.int8.onnx",
        joiner=f"{pk}/joiner.int8.onnx", tokens=f"{pk}/tokens.txt", model_type="nemo_transducer", num_threads=2)
words = []  # (word, start_time)
for a, b in zip(cuts[:-1], cuts[1:]):
    s = rec.create_stream(); s.accept_waveform(SR, x[int(a * SR): int(b * SR)]); rec.decode_stream(s)
    cur, cur_t = "", None
    for tok, ts in zip(s.result.tokens, s.result.timestamps):
        if tok.startswith(" ") or tok.startswith("▁") or cur_t is None:
            if cur.strip(): words.append((cur.strip(), cur_t))
            cur, cur_t = tok.replace("▁", " "), a + ts
        else: cur += tok
    if cur.strip(): words.append((cur.strip(), cur_t))
hyp = [re.sub(r"[^a-z']", "", w.lower().replace("’", "'")) for w, _ in words]
keep = [i for i, h in enumerate(hyp) if h]
hyp = [hyp[i] for i in keep]; starts = [words[i][1] for i in keep]
sm = difflib.SequenceMatcher(None, ref, hyp, autojunk=False)
start_of = {}
for tag, i1, i2, j1, j2 in sm.get_opcodes():
    if tag == "equal":
        for k in range(i2 - i1): start_of[i1 + k] = starts[j1 + k]
print(f"aligned {len(start_of)}/{len(ref)} words; duration {dur:.2f}s; noise floor in pauses: {np.median(db[quiet]):.1f} dBFS; speech level: {np.percentile(db, 90):.1f} dBFS")
out = []
for i, k in enumerate(kind):
    if not k: continue
    nxt = start_of.get(i + 1, dur)
    cur = start_of.get(i)
    cands = [(a, b) for a, b in sil if (cur is None or b > cur) and a < nxt + 0.3 and (cur is None or a >= cur)]
    cands = [(a, b) for a, b in cands if a <= nxt + 0.05]
    gap = max(cands, key=lambda ab: ab[1] - ab[0]) if cands else None
    out.append({"word_index": i, "word": ref[i], "kind": k, "pause": gap, "len": round(gap[1] - gap[0], 2) if gap else 0.0})
for k, label in (("T", "after title"), ("P", "paragraph ends"), ("S", "sentence ends inside a paragraph")):
    ls = [o["len"] for o in out if o["kind"] == k]
    print(f"{label}: n={len(ls)} | " + " ".join(f"{v:.2f}" for v in ls))
inner = [(a, b) for a, b in sil if not any(o["pause"] and abs(o["pause"][0] - a) < 1e-6 for o in out)]
print("other pauses (commas etc.): n=%d | " % len(inner) + " ".join(f"{b - a:.2f}" for a, b in inner))
if len(sys.argv) > 4:
    json.dump({"duration": dur, "boundaries": out}, open(sys.argv[4], "w"), indent=1)
