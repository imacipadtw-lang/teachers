"""Reference implementation (Python) of the pronunciation engine: posteriors -> forced alignment -> GOP."""
import json, os, glob, io, numpy as np, torch
from huggingface_hub import hf_hub_download
from transformers import Wav2Vec2Config, Wav2Vec2ForCTC

VOCAB = json.load(open(hf_hub_download('charsiu/tokenizer_en_cmu', 'vocab.json')))
ID2PH = {v: k for k, v in VOCAB.items()}
SIL = VOCAB['[SIL]']
NPH = 40  # ids 0..39 are SIL + 39 phones; 40 UNK, 41 PAD

def load(name):
    cfg = Wav2Vec2Config.from_pretrained(name)
    m = Wav2Vec2ForCTC(cfg)
    sd = torch.load(hf_hub_download(name, 'pytorch_model.bin'), map_location='cpu')
    missing, unexpected = m.load_state_dict(sd, strict=False)
    assert not [k for k in missing if 'masked_spec_embed' not in k], missing
    m.eval()
    return m

def norm(x):
    x = np.asarray(x, dtype=np.float32)
    return (x - x.mean()) / (x.std() + 1e-7)

@torch.no_grad()
def logpost(model, wav):
    x = torch.from_numpy(norm(wav))[None]
    lg = model(x).logits[0, :, :NPH]
    return torch.log_softmax(lg, -1).numpy()

def align(lp, words, min_fr=2):
    """words: list of lists of phone ids. Optional SIL before/after/between words.
    Returns list of (word_idx, phone_idx, phone_id, start, end) and total score."""
    T = lp.shape[0]
    st = []  # (phone_id, optional, word_idx, phone_idx)
    st.append((SIL, True, -1, -1))
    for wi, w in enumerate(words):
        for pi, p in enumerate(w):
            st.append((p, False, wi, pi))
        st.append((SIL, True, -1, -1))
    S = len(st)
    NEG = -1e30
    D = np.full((T, S), NEG, dtype=np.float64)
    B = np.zeros((T, S), dtype=np.int32)
    em = lp[:, [s[0] for s in st]].astype(np.float64)
    D[0, 0] = em[0, 0]
    if S > 1: D[0, 1] = em[0, 1]
    opt = np.array([False, False] + [st[i-1][1] for i in range(2, S)])
    idx = np.arange(S)
    for t in range(1, T):
        p0 = D[t-1]
        p1 = np.concatenate(([NEG], p0[:-1]))
        p2 = np.concatenate(([NEG, NEG], p0[:-2])); p2 = np.where(opt, p2, NEG)
        c = np.stack([p0, p1, p2]); k = c.argmax(0)
        D[t] = c[k, idx] + em[t]; B[t] = idx - k
    s = S-1 if D[T-1, S-1] >= D[T-1, S-2] else S-2
    score = D[T-1, s]
    path = np.zeros(T, dtype=np.int32)
    for t in range(T-1, -1, -1):
        path[t] = s; s = B[t, s]
    segs = []
    t = 0
    while t < T:
        s = path[t]; e = t
        while e+1 < T and path[e+1] == s: e += 1
        if st[s][2] >= 0: segs.append((st[s][2], st[s][3], st[s][0], t, e+1))
        t = e+1
    return segs, score

def gop(lp, segs):
    out = []
    for (wi, pi, p, a, b) in segs:
        fr = lp[a:b]
        tgt = fr[:, p].mean()
        mx = fr.max(1).mean()
        avg = fr[:, 1:].mean(0)            # mean log post per phone over the segment (no SIL)
        avg_all = fr.mean(0)
        comp = int(np.argmax(avg_all))
        out.append(dict(w=wi, i=pi, p=p, a=a, b=b, lpp=float(tgt), gop=float(tgt-mx), comp=comp, comp_lp=float(avg_all[comp]), dur=b-a))
    return out
