"""Verify a narration mp3 against the source text with two offline recognisers.
usage: python3 -I verify_audio.py <audio> <source.txt> <story_no>"""
import sys, re, subprocess, difflib, json
import numpy as np, sherpa_onnx

audio, src_path, n = sys.argv[1], sys.argv[2], int(sys.argv[3])
ASR = "/home/claude/reading/work/asr"

raw = subprocess.run(["ffmpeg", "-v", "error", "-i", audio, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
                     capture_output=True, check=True).stdout
samples = np.frombuffer(raw, dtype=np.float32)
dur = len(samples) / 16000

t = open(src_path, encoding="utf-8").read()
parts = re.split(r"^# \d+\. (.+)$", t, flags=re.M)
title, body = parts[2 * n - 1].strip(), parts[2 * n].strip()
norm = lambda s: re.findall(r"[a-z']+", s.lower().replace("’", "'"))
ref = norm(title + " " + body)

def silences(x, sr=16000, thr_db=-38, min_len=0.25):
    win = int(0.02 * sr)
    rms = np.sqrt(np.mean(x[: len(x) // win * win].reshape(-1, win) ** 2, axis=1) + 1e-12)
    db = 20 * np.log10(rms + 1e-9)
    quiet = db < thr_db
    out, start = [], None
    for i, q in enumerate(quiet):
        if q and start is None: start = i
        if not q and start is not None:
            if (i - start) * 0.02 >= min_len: out.append((start * 0.02, i * 0.02))
            start = None
    if start is not None and (len(quiet) - start) * 0.02 >= min_len: out.append((start * 0.02, len(quiet) * 0.02))
    return out

sil = silences(samples)
# cut into chunks <= 25 s at silences so both recognisers get short segments
cuts, last = [0.0], 0.0
for a, b in sil:
    mid = (a + b) / 2
    if mid - last >= 14: cuts.append(mid); last = mid
cuts.append(dur)
chunks = [(cuts[i], cuts[i + 1]) for i in range(len(cuts) - 1)]

def run(rec):
    words = []
    for a, b in chunks:
        s = rec.create_stream()
        s.accept_waveform(16000, samples[int(a * 16000): int(b * 16000)])
        rec.decode_stream(s)
        words += norm(s.result.text)
    return words

whisper = sherpa_onnx.OfflineRecognizer.from_whisper(
    encoder=f"{ASR}/sherpa-onnx-whisper-small.en/small.en-encoder.int8.onnx",
    decoder=f"{ASR}/sherpa-onnx-whisper-small.en/small.en-decoder.int8.onnx",
    tokens=f"{ASR}/sherpa-onnx-whisper-small.en/small.en-tokens.txt", num_threads=4)
pk = f"{ASR}/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8"
parakeet = sherpa_onnx.OfflineRecognizer.from_transducer(
    encoder=f"{pk}/encoder.int8.onnx", decoder=f"{pk}/decoder.int8.onnx", joiner=f"{pk}/joiner.int8.onnx",
    tokens=f"{pk}/tokens.txt", model_type="nemo_transducer", num_threads=4)

print(f"duration {dur:.1f}s | reference words {len(ref)} | pace {len(ref) / dur * 60:.0f} wpm (pauses included)")
speech = dur - sum(b - a for a, b in sil)
print(f"pauses >=0.25s: {len(sil)}, total {dur - speech:.1f}s | longest {max((b - a) for a, b in sil):.2f}s | articulation rate {len(ref) / speech * 60:.0f} wpm")
print("pauses >=0.6s at:", ", ".join(f"{a:.1f}s({b - a:.2f})" for a, b in sil if b - a >= 0.6))
for name, rec in (("whisper-small.en", whisper), ("parakeet-tdt-0.6b-v2", parakeet)):
    hyp = run(rec)
    sm = difflib.SequenceMatcher(None, ref, hyp, autojunk=False)
    diffs = [(tag, " ".join(ref[i1:i2]), " ".join(hyp[j1:j2]), " ".join(ref[max(0, i1 - 3):i1]))
             for tag, i1, i2, j1, j2 in sm.get_opcodes() if tag != "equal"]
    print(f"[{name}] heard {len(hyp)} words | differences: {len(diffs)}")
    for tag, r, h, ctx in diffs:
        print(f"    {tag}: expected '{r}' -> heard '{h}'   (after: ...{ctx})")
