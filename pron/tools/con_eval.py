import sys, json, glob, os, io, re, numpy as np, soundfile as sf, pyarrow.parquet as pq, time, random, collections
sys.path.insert(0, os.path.dirname(__file__)); from ref import *
random.seed(2)
p = glob.glob(os.path.expanduser('~/.cache/huggingface/hub/datasets--mispeech--speechocean762/snapshots/*/data/test-*.parquet'))[0]
t = [r for r in pq.read_table(p).to_pylist() if r['age'] <= 12]; random.shuffle(t); t = t[:450]
m = load('charsiu/en_w2v2_tiny_fc_10ms')
PAIRS = {'R': ['L', 'W'], 'L': ['N', 'R'], 'N': ['L', 'NG', 'M'], 'M': ['N'], 'S': ['SH'], 'SH': ['S'], 'CH': ['SH'], 'W': ['V'], 'IH': ['IY'], 'AE': ['EH']}
D = collections.defaultdict(list)
for k, r in enumerate(t):
    wav, sr = sf.read(io.BytesIO(r['audio']['bytes']))
    if wav.ndim > 1: wav = wav.mean(1)
    words = [[VOCAB.get(re.sub(r'\d', '', x)) for x in w['phones']] for w in r['words']]
    if any(None in w for w in words): continue
    lp = logpost(m, wav); base = align(lp, words)[1]
    for wi, w in enumerate(r['words']):
        for pi, ph in enumerate(w['phones']):
            ph = re.sub(r'\d', '', ph)
            if ph in PAIRS and w['phones-accuracy'][pi] >= 1.8:
                for alt in PAIRS[ph]:
                    w2 = list(words[wi]); w2[pi] = VOCAB[alt]
                    D[ph + '>' + alt].append(align(lp, words[:wi] + [w2] + words[wi+1:])[1] - base)
for k in sorted(D):
    a = np.array(D[k]); print(f'{k:6s} n={len(a):4d} q95={np.quantile(a,.95):6.1f} q99={np.quantile(a,.99):6.1f} q99.5={np.quantile(a,.995):6.1f} max={a.max():6.1f}  FA@10/20/30/45: ' + ' '.join(f'{np.mean(a>x):.4f}' for x in (10, 20, 30, 45)))
