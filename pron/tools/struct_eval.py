"""Check the structural decisions (missing final s, extra s, missing word, wrong sentence) on real L1-Mandarin children's speech."""
import sys, json, glob, os, io, re, numpy as np, soundfile as sf, pyarrow.parquet as pq, time, random
sys.path.insert(0, os.path.dirname(__file__)); from ref import *
random.seed(1)
p = glob.glob(os.path.expanduser('~/.cache/huggingface/hub/datasets--mispeech--speechocean762/snapshots/*/data/test-*.parquet'))[0]
t = [r for r in pq.read_table(p).to_pylist() if r['age'] <= 12]
random.shuffle(t); t = t[:int(sys.argv[1]) if len(sys.argv) > 1 else 350]
m = load('charsiu/en_w2v2_tiny_fc_10ms')
Z, S_ = VOCAB['Z'], VOCAB['S']; SIB = {VOCAB[x] for x in ('S', 'Z', 'SH', 'CH', 'JH', 'ZH')}; IH = VOCAB['IH']
def sc(lp, words):
    r = align(lp, words); return r[1]
fits_true, fits_wrong = [], []; delS = dict(pres=[], dele=[]); plusS = dict(plain=[], sib=[]); wdel = []
allw = []
for r in t: allw.append([[VOCAB.get(re.sub(r'\d', '', x)) for x in w['phones']] for w in r['words']])
t0 = time.time()
for k, r in enumerate(t):
    wav, sr = sf.read(io.BytesIO(r['audio']['bytes']))
    if wav.ndim > 1: wav = wav.mean(1)
    words = allw[k]
    if any(None in w for w in words): continue
    lp = logpost(m, wav); T = lp.shape[0]
    base = sc(lp, words); fits_true.append(base / T)
    other = allw[(k + 7) % len(t)]
    if not any(None in w for w in other) and sum(map(len, other)) * 2 < T: fits_wrong.append(sc(lp, other) / T)
    for wi, w in enumerate(r['words']):
        ids = words[wi]; last = ids[-1]
        if len(ids) >= 2 and last in (Z, S_):
            d = sc(lp, words[:wi] + [ids[:-1]] + words[wi+1:]) - base
            mis = {mm['index']: mm['pronounced-phone'] for mm in w['mispronunciations']}
            if mis.get(len(ids)-1) == '<DEL>': delS['dele'].append(d)
            elif w['phones-accuracy'][-1] >= 1.8: delS['pres'].append(d)
        elif w['accuracy'] >= 8 and len(ids) >= 2:
            if last in SIB: plusS['sib'].append(sc(lp, words[:wi] + [ids + [IH, Z]] + words[wi+1:]) - base)
            else: plusS['plain'].append(sc(lp, words[:wi] + [ids + [Z]] + words[wi+1:]) - base)
        if w['accuracy'] >= 8 and len(words) >= 3:
            wdel.append((sc(lp, words[:wi] + words[wi+1:]) - base) / len(ids))
    if k % 100 == 0: print(k, round(time.time()-t0), flush=True)
q = lambda a, ps: [round(float(np.quantile(a, p)), 2) for p in ps]
print('fit true  (n=%d) quantiles 1/5/25/50%%:' % len(fits_true), q(fits_true, [.01, .05, .25, .5]))
print('fit wrong-text (n=%d) quantiles 50/75/95/99%%:' % len(fits_wrong), q(fits_wrong, [.5, .75, .95, .99]))
for th in (-2.5, -3, -3.5, -4): print('  fit<%.1f: true flagged %.3f, wrong-text flagged %.3f' % (th, np.mean(np.array(fits_true) < th), np.mean(np.array(fits_wrong) < th)))
print('final s/z present (n=%d): d quantiles 50/90/95/99%%' % len(delS['pres']), q(delS['pres'], [.5, .9, .95, .99]), ' deleted (n=%d):' % len(delS['dele']), sorted(round(x, 1) for x in delS['dele']))
for th in (0.5, 1.5, 2.5): print('  d>%.1f: false "missing s" %.3f ; caught %.2f' % (th, np.mean(np.array(delS['pres']) > th), np.mean(np.array(delS['dele']) > th) if delS['dele'] else -1))
print('extra s on plain-final words (n=%d): d quantiles 90/95/99/99.5%%' % len(plusS['plain']), q(plusS['plain'], [.9, .95, .99, .995]), ' FA at 13/18/23:', [round(float(np.mean(np.array(plusS['plain']) > x)), 4) for x in (13, 18, 23)])
print('extra -es on sibilant-final words (n=%d): quantiles 90/95/99%%' % len(plusS['sib']), q(plusS['sib'], [.9, .95, .99]) if plusS['sib'] else '', ' FA at 40/60:', [round(float(np.mean(np.array(plusS['sib']) > x)), 4) for x in (40, 60)] if plusS['sib'] else '')
print('word deletion gain on spoken words (n=%d): quantiles 95/99/99.5%%' % len(wdel), q(wdel, [.95, .99, .995]), ' FA at 1/2/3:', [round(float(np.mean(np.array(wdel) > x)), 4) for x in (1, 2, 3)])
