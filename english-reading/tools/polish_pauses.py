"""Lengthen sentence / paragraph pauses without touching the spoken audio.
The extra pause is filled with the pause's own room tone (no digital silence, no time-stretch).
usage: python3 -I polish_pauses.py <in.mp3> <pauses.json> <out.mp3> <title>"""
import sys, json, subprocess
import numpy as np
src, pj, dst, title = sys.argv[1:5]
SR = 44100
TARGET = {"T": 1.40, "P": 1.05, "S": 0.55}
LEAD, TAIL = 0.35, 0.90
x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                                 capture_output=True, check=True).stdout, dtype=np.float32).copy()
info = json.load(open(pj))
dur = len(x) / SR
XF = int(0.008 * SR)

def room_tone(a, b, need):
    """need samples of quiet audio taken from the middle of the pause [a, b] (seconds), tiled with crossfades."""
    lo, hi = int((a + (b - a) * 0.2) * SR), int((a + (b - a) * 0.8) * SR)
    q = x[lo:hi]
    if len(q) < 4 * XF: q = x[int(a * SR): int(b * SR)]
    out = q.copy()
    while len(out) < need + XF:
        fade = np.linspace(0, 1, XF, dtype=np.float32)
        out = np.concatenate([out[:-XF], out[-XF:] * (1 - fade) + q[:XF] * fade, q[XF:]])
    return out[:need]

def splice(sig, at, filler):
    """insert filler at sample `at` with short crossfades on both joints."""
    fade = np.linspace(0, 1, XF, dtype=np.float32)
    head, tail = sig[:at], sig[at:]
    f = filler.copy()
    f[:XF] = head[-XF:][::1] * 0 + f[:XF]  # joints are both room tone at about -65 dBFS; fades below keep them click-free
    j1 = head[-XF:] * (1 - fade) + f[:XF] * fade
    j2 = f[-XF:] * (1 - fade) + tail[:XF] * fade
    return np.concatenate([head[:-XF], j1, f[XF:-XF], j2, tail[XF:]])

edits = []
for bnd in info["boundaries"]:
    if not bnd["pause"]: continue
    a, b = bnd["pause"]
    if b >= dur - 0.02: continue          # trailing silence handled below
    need = TARGET[bnd["kind"]] - (b - a)
    if need > 0.03: edits.append((a, b, need, bnd["kind"], bnd["word"]))
added = 0.0
y = x
for a, b, need, k, w in sorted(edits, reverse=True):   # back to front so earlier positions stay valid
    n_need = int(need * SR) + 2 * XF
    y = splice(y, int((a + b) / 2 * SR), room_tone(a, b, n_need))
    added += need
# lead-in / tail from the first long pause's room tone
first = next(b for b in info["boundaries"] if b["pause"])
thr = 10 ** (-40 / 20)
nz = np.where(np.abs(y) > thr)[0]
lead_now, tail_now = nz[0] / SR, (len(y) - nz[-1]) / SR
a, b = first["pause"]
if lead_now < LEAD: y = np.concatenate([room_tone(a, b, int((LEAD - lead_now) * SR)), y])
if tail_now < TAIL: y = np.concatenate([y, room_tone(a, b, int((TAIL - tail_now) * SR))])
fo = int(0.05 * SR); y[-fo:] *= np.linspace(1, 0, fo, dtype=np.float32)
print(f"pauses lengthened: {len(edits)} (T/P/S = {sum(e[3]=='T' for e in edits)}/{sum(e[3]=='P' for e in edits)}/{sum(e[3]=='S' for e in edits)}), +{added:.2f}s | lead {lead_now:.2f}->{max(lead_now, LEAD):.2f}s tail {tail_now:.2f}->{max(tail_now, TAIL):.2f}s | {dur:.1f}s -> {len(y)/SR:.1f}s | peak {np.abs(y).max():.3f}")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                "-map_metadata", "-1", "-metadata", f"title={title}", "-c:a", "libmp3lame", "-b:a", "192k", "-id3v2_version", "3", dst],
               input=y.astype(np.float32).tobytes(), check=True)
