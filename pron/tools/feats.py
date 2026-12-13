"""Per-phone features for the learned scorer. Usage: feats.py <split> [speed]"""
import sys, json, glob, os, io, re, numpy as np, soundfile as sf, pyarrow.parquet as pq, time, pickle
import scipy.signal as ss
sys.path.insert(0, os.path.dirname(__file__)); from ref import *
split = sys.argv[1]; speed = float(sys.argv[2]) if len(sys.argv) > 2 else 1.0; lim = int(sys.argv[3]) if len(sys.argv) > 3 else 10**9
p = glob.glob(os.path.expanduser(f'~/.cache/huggingface/hub/datasets--mispeech--speechocean762/snapshots/*/data/{split}-*.parquet'))[0]
t = pq.read_table(p).to_pylist()
m = load('charsiu/en_w2v2_tiny_fc_10ms'); rows = []; t0 = time.time()
def feats(lp, segs, words):
    out = []
    for k, (wi, pi, p, a, b) in enumerate(segs):
        fr = lp[a:b]; avg = fr.mean(0)
        prev = segs[k-1][2] if k > 0 else SIL; nxt = segs[k+1][2] if k+1 < len(segs) else SIL
        alt = np.maximum(np.maximum(fr[:, prev], fr[:, nxt]), fr[:, SIL])
        out.append(dict(w=wi, i=pi, p=p, dur=b-a, lpp=float(avg[p]), gop=float(avg[p]-fr.max(1).mean()), vec=avg.astype(np.float32),
                        delg=float((alt-fr[:, p]).mean()), mn=float(fr[:, p].min()), mxp=float(fr[:, p].max()),
                        first=pi == 0, last=pi == len(words[wi])-1, wlen=len(words[wi])))
    return out
for k, r in enumerate(t[:lim]):
    wav, sr = sf.read(io.BytesIO(r['audio']['bytes']))
    if wav.ndim > 1: wav = wav.mean(1)
    if speed != 1.0:
        from fractions import Fraction
        fr_ = Fraction(speed).limit_denominator(40); wav = ss.resample_poly(wav, fr_.denominator, fr_.numerator)  # speed<1 => longer, lower formants
    words = [[VOCAB.get(re.sub(r'\d', '', x)) for x in w['phones']] for w in r['words']]
    if any(None in w for w in words): continue
    lp = logpost(m, wav); segs, sc = align(lp, words)
    fi = {(x['w'], x['i']): x for x in feats(lp, segs, words)}
    for wi, w in enumerate(r['words']):
        mis = {mm['index']: mm['pronounced-phone'] for mm in w['mispronunciations']}
        for pi, ph in enumerate(w['phones']):
            x = fi.get((wi, pi))
            if x: x.update(u=k, age=r['age'], word=w['text'], acc=w['phones-accuracy'][pi], mis=mis.get(pi), wacc=w['accuracy']); rows.append(x)
    if k % 500 == 0: print(k, round(time.time()-t0), flush=True)
pickle.dump(rows, open(f'/home/claude/pron-work/feats_{split}_{speed}.pkl', 'wb')); print('done', len(rows), round(time.time()-t0))
