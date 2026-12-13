"""Synthesize canonical + deliberately mispronounced sentences with Kokoro (phoneme input) for engine tests."""
import sys, os, json, numpy as np, soundfile as sf, time, re
from kokoro_onnx import Kokoro
M = {'AA':'ɑ','AE':'æ','AH':'ʌ','AH0':'ə','AO':'ɔ','AW':'W','AY':'I','B':'b','CH':'ʧ','D':'d','DH':'ð','EH':'ɛ','ER':'ɜɹ','ER0':'əɹ','EY':'A','F':'f','G':'ɡ','HH':'h','IH':'ɪ','IY':'i','JH':'ʤ','K':'k','L':'l','M':'m','N':'n','NG':'ŋ','OW':'O','OY':'Y','P':'p','R':'ɹ','S':'s','SH':'ʃ','T':'t','TH':'θ','UH':'ʊ','UW':'u','V':'v','W':'w','Y':'j','Z':'z','ZH':'ʒ'}
def ipa(word):
    out = ''
    for p in word.split():
        base = re.sub(r'\d', '', p); st = p[-1] if p[-1].isdigit() else ''
        if st == '1': out += 'ˈ'
        out += M.get(base + '0', M[base]) if st == '0' else M[base]
    return out
FOODS = {
 'rice': 'R AY1 S', 'cream': 'K R IY1 M', 'eggs': 'EH1 G Z', 'hamburgers': 'HH AE1 M B ER0 G ER0 Z', 'cake': 'K EY1 K', 'apples': 'AE1 P AH0 L Z',
 'noodles': 'N UW1 D AH0 L Z', 'fish': 'F IH1 SH', 'dumplings': 'D AH1 M P L IH0 NG Z', 'chicken': 'CH IH1 K AH0 N', 'naan': 'N AA1 N', 'curry': 'K ER1 IY0', 'samosas': 'S AH0 M OW1 S AH0 Z'}
CARR = ['AY1', 'W AA1 N T', 'S AH1 M']
# (food, variant name, replacement for [I, want, some, food]) ; None = canonical
VAR = [
 ('rice', 'r>l', {3: 'L AY1 S'}), ('rice', 'r>w', {3: 'W AY1 S'}), ('rice', 'del_s', {3: 'R AY1'}), ('rice', 'add_pl', {3: 'R AY1 S IH0 Z'}),
 ('cream', 'r>l', {3: 'K L IY1 M'}), ('cream', 'm>n', {3: 'K R IY1 N'}), ('cream', 'del_r', {3: 'K IY1 M'}), ('cream', 'iy>ih', {3: 'K R IH1 M'}), ('cream', 'epen', {3: 'K AH0 R IY1 M'}),
 ('eggs', 'no_pl', {3: 'EH1 G'}), ('eggs', 'del_g', {3: 'EH1 Z'}), ('eggs', 'eh>ae', {3: 'AE1 G Z'}),
 ('hamburgers', 'no_pl', {3: 'HH AE1 M B ER0 G ER0'}), ('hamburgers', 'ae>eh', {3: 'HH EH1 M B ER0 G ER0 Z'}), ('hamburgers', 'syl', {3: 'HH AE1 M B ER0 G Z'}),
 ('cake', 'del_k', {3: 'K EY1'}), ('cake', 'ey>eh', {3: 'K EH1 K'}), ('cake', 'epen', {3: 'K EY1 K AH0'}), ('cake', 'add_pl', {3: 'K EY1 K S'}),
 ('apples', 'no_pl', {3: 'AE1 P AH0 L'}), ('apples', 'ae>eh', {3: 'EH1 P AH0 L Z'}), ('apples', 'ae>aa', {3: 'AA1 P AH0 L Z'}),
 ('noodles', 'no_pl', {3: 'N UW1 D AH0 L'}), ('noodles', 'n>l', {3: 'L UW1 D AH0 L Z'}), ('noodles', 'l>n', {3: 'N UW1 D AH0 N Z'}),
 ('fish', 'sh>s', {3: 'F IH1 S'}), ('fish', 'ih>iy', {3: 'F IY1 SH'}), ('fish', 'del_sh', {3: 'F IH1'}), ('fish', 'add_pl', {3: 'F IH1 SH IH0 Z'}), ('fish', 'epen', {3: 'F IH1 SH IY0'}),
 ('dumplings', 'no_pl', {3: 'D AH1 M P L IH0 NG'}), ('dumplings', 'del_l', {3: 'D AH1 M P IH0 NG Z'}), ('dumplings', 'l>r', {3: 'D AH1 M P R IH0 NG Z'}),
 ('chicken', 'ih>iy', {3: 'CH IY1 K AH0 N'}), ('chicken', 'ch>sh', {3: 'SH IH1 K AH0 N'}), ('chicken', 'n>ng', {3: 'CH IH1 K AH0 NG'}), ('chicken', 'add_pl', {3: 'CH IH1 K AH0 N Z'}),
 ('naan', 'n>l', {3: 'L AA1 N'}), ('naan', 'n>ng', {3: 'N AA1 NG'}), ('naan', 'add_pl', {3: 'N AA1 N Z'}),
 ('curry', 'r>l', {3: 'K AH1 L IY0'}), ('curry', 'add_pl', {3: 'K ER1 IY0 Z'}),
 ('samosas', 'no_pl', {3: 'S AH0 M OW1 S AH0'}), ('samosas', 's>sh', {3: 'S AH0 M OW1 SH AH0 Z'}),
 ('rice', 'some_m>n', {2: 'S AH1 N'}), ('noodles', 'some_m>n', {2: 'S AH1 N'}), ('fish', 'some_del_m', {2: 'S AH1'}), ('cake', 'want_w>v', {1: 'V AA1 N T'}),
 ('apples', 'no_some', {2: ''}), ('rice', 'no_want', {1: ''}), ('eggs', 'other_food', {3: 'N UW1 D AH0 L Z'}),
]
if __name__ == '__main__':
    out = sys.argv[1]; voices = sys.argv[2].split(','); which = sys.argv[3]  # canon | var
    os.makedirs(out, exist_ok=True)
    k = Kokoro('kokoro/kokoro.onnx', 'kokoro/voices.bin'); meta = []
    jobs = [(f, 'canon', {}) for f in FOODS] if which == 'canon' else VAR
    t0 = time.time()
    for v in voices:
        for (f, name, rep) in jobs:
            parts = CARR + [FOODS[f]]
            for i, r in rep.items(): parts[i] = r
            said = [p for p in parts if p]
            ph = ' '.join(ipa(p) for p in said) + '.'
            fn = f'{out}/{f}__{name}__{v}.wav'
            if not os.path.exists(fn):
                s, sr = k.create(ph, voice=v, speed=0.85, is_phonemes=True)
                import scipy.signal as ss
                s16 = ss.resample_poly(s, 2, 3).astype(np.float32)
                sf.write(fn, s16, 16000)
            meta.append(dict(file=fn, food=f, variant=name, voice=v, said=said))
    json.dump(meta, open(f'{out}/meta_{which}.json', 'w'), ensure_ascii=False, indent=0)
    print('done', len(meta), round(time.time()-t0))
