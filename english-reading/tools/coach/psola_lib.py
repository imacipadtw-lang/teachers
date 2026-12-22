"""Rule-driven post-processing of a narration with Praat's pitch-synchronous overlap-add (no re-recording).
Duration, pitch and loudness are changed only where asked; pauses are lengthened with the recording's own room tone."""
import numpy as np, parselmouth, subprocess, json
from parselmouth.praat import call
SR = 44100
def load(audio):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", audio, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)
def save(x, path, title=""):
    x = np.clip(x, -0.999, 0.999).astype(np.float32)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-map_metadata", "-1", "-metadata", f"title={title}",
                    "-c:a", "libmp3lame", "-b:a", "128k", path], input=x.tobytes(), check=True)
def win(t, a, b, edge):
    edge = min(edge, (b - a) / 2); w = np.zeros_like(t)
    m = (t >= a) & (t <= b); w[m] = 1
    r = (t >= a) & (t < a + edge); w[r] = 0.5 - 0.5 * np.cos(np.pi * (t[r] - a) / edge)
    f = (t > b - edge) & (t <= b); w[f] = 0.5 - 0.5 * np.cos(np.pi * (b - t[f]) / edge)
    return w
def envelope_db(x, hop=0.005):
    h = int(hop * SR); n = len(x) // h
    db = 20 * np.log10(np.sqrt(np.mean(x[: n * h].reshape(n, h) ** 2, axis=1) + 1e-9))
    return np.convolve(db, np.ones(5) / 5, mode="same")
def dip(db, t, before=0.15, after=0.05, need=6.0, hop=0.005):
    """time of the quietest point around a word boundary, or None if there is no real dip there"""
    i0, i1 = max(0, int((t - before) / hop)), min(len(db), int((t + after) / hop))
    seg = db[i0:i1]
    if len(seg) < 5: return None
    j = int(np.argmin(seg)); depth = min(np.max(seg[: j + 1]), np.max(seg[j:])) - seg[j]
    return (i0 + j) * hop if depth >= need else None
def render(x, base=1.0, stretch=(), pitch=(), gain=()):
    """stretch: (a, b, factor)  pitch: (a, b, semitones, shape 'bump'|'up'|'down')  gain: (a, b, dB). Times in seconds of x.
    Returns the new samples and a function mapping old time -> new time."""
    dur = len(x) / SR; t = np.arange(len(x)) / SR
    g = np.zeros(len(x))
    for a, b, db in gain: g += db * win(t, a - 0.02, b + 0.02, 0.05)
    y = x * 10 ** (g / 20)
    grid = np.arange(0, dur + 0.005, 0.005)
    f = np.full(len(grid), float(base))
    for a, b, k in stretch: f *= 1 + (k - 1) * win(grid, a, b, 0.03)
    p = np.zeros(len(grid))
    for a, b, st, shape in pitch:
        if shape == "bump": p += st * win(grid, a - 0.03, b + 0.03, (b - a) / 2 + 0.03)
        else:
            m = (grid >= a) & (grid <= b); ramp = np.zeros(len(grid)); ramp[m] = (grid[m] - a) / max(1e-3, b - a)
            tail = (grid > b) & (grid <= b + 0.08); ramp[tail] = 1 - (grid[tail] - b) / 0.08
            p += (st if shape == "up" else -st) * ramp
    snd = parselmouth.Sound(y, sampling_frequency=SR)
    manip = call(snd, "To Manipulation", 0.01, 100, 600)
    if len(pitch):
        pt = call(manip, "Extract pitch tier"); n = int(call(pt, "Get number of points"))
        new = call("Create PitchTier", "p", 0.0, dur)
        for i in range(1, n + 1):
            ti = call(pt, "Get time from index", i); v = call(pt, "Get value at index", i)
            call(new, "Add point", ti, v * 2 ** (float(np.interp(ti, grid, p)) / 12))
        call([manip, new], "Replace pitch tier")
    dt = call("Create DurationTier", "d", 0.0, dur)
    for ti, fi in zip(grid[::2], f[::2]): call(dt, "Add point", float(ti), float(fi))
    call([manip, dt], "Replace duration tier")
    out = call(manip, "Get resynthesis (overlap-add)").values[0]
    g2 = grid[::2]; f2 = f[::2]; cum = np.concatenate([[0], np.cumsum((f2[1:] + f2[:-1]) / 2 * np.diff(g2))])
    scale = (len(out) / SR) / cum[-1] if cum[-1] > 0 else 1.0     # absorb rounding so the map ends exactly at the new length
    return out, (lambda tt: float(np.interp(tt, g2, cum) * scale))
def quietest(z, span=0.30):
    """(start, end) of the quietest stretch of the recording: clean room tone with no breath in it"""
    h = int(0.01 * SR); n = len(z) // h; e = np.mean(z[: n * h].reshape(n, h) ** 2, axis=1); k = int(span / 0.01)
    c = np.convolve(e, np.ones(k), mode="valid"); i = int(np.argmin(c[50:-50])) + 50
    return i * 0.01 - span / 2 * 0 , i * 0.01 + span
def room_tone(z, a, b, need):
    XF = int(0.008 * SR); lo, hi = int((a + (b - a) * 0.1) * SR), int((a + (b - a) * 0.9) * SR)
    q = z[lo:hi]; out = q.copy()
    while len(out) < need + XF:
        fade = np.linspace(0, 1, XF); out = np.concatenate([out[:-XF], out[-XF:] * (1 - fade) + q[:XF] * fade, q[XF:]])
    return out[:need]
def insert(z, items, tone_span):
    """items: (time in z, seconds to add). Spliced back to front with short crossfades. Returns new samples and a time-shift function."""
    XF = int(0.006 * SR); items = sorted(items)
    for at, d in reversed(items):
        n = int(d * SR) + 2 * XF; fill = room_tone(z, tone_span[0], tone_span[1], n); i = int(at * SR)
        head, tail = z[:i], z[i:]; fade = np.linspace(0, 1, XF)
        z = np.concatenate([head[:-XF], head[-XF:] * (1 - fade) + fill[:XF] * fade, fill[XF:-XF], fill[-XF:] * (1 - fade) + tail[:XF] * fade, tail[XF:]])
    def shift(tt): return tt + sum(d for at, d in items if at < tt - 1e-6)
    return z, shift
def remap(align, f):
    """apply a time map to an alignment; unit boundaries are put back in the middle of the pauses"""
    us = []
    for u in align["units"]:
        v = dict(u); v["sp0"] = round(f(u["sp0"]), 3); v["sp1"] = round(f(u["sp1"]), 3); v["w"] = [round(f(t), 3) for t in u["w"]]; us.append(v)
    for i, v in enumerate(us):
        v["t0"] = 0.0 if i == 0 else round((us[i - 1]["sp1"] + v["sp0"]) / 2, 3)
    for i, v in enumerate(us):
        v["t1"] = us[i + 1]["t0"] if i + 1 < len(us) else None
    return us
