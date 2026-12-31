"""量示範語音：每個字從第幾秒到第幾秒、多大聲、多高（做出 raw.json）。只有換了 english-reading/audio 的句子才要重跑。
要 numpy、praat-parselmouth、ffmpeg，和離線語音辨識 sherpa-onnx 的 Parakeet 模型（asr.py 的 load()、rec()，做法同 english-reading/tools）。"""
import sys,json,re,difflib,numpy as np,parselmouth
from asr import load,rec
def words(r):
    o=[]
    for t,ts in zip(r.tokens,r.timestamps):
        if t[:1] in ' ▁' or not o: o.append([t.strip(' ▁'),ts])
        else: o[-1][0]+=t
    return [[re.sub(r"[^a-z']","",w.lower()),t] for w,t in o if re.sub(r"[^a-z']","",w.lower())]
s=open('../../../english-reading/data.js').read(); S=json.loads(s[s.index('['):s.rindex(']')+1]); R0='../../../english-reading/'
L=[]
for st in S:
    L.append(dict(b=st['no'],p=0,en=st['title'],zh=st['title_zh'],au=st['titleAudio']))
    for i,p in enumerate(st['paragraphs']):
        for x in p['sentences']: L.append(dict(b=st['no'],p=i+1,en=x['en'].replace('“','"').replace('”','"').replace('’',"'"),zh=x['zh'],au=x['audio']))
N=lambda s:re.sub(r"[^a-z']","",s.lower())
out=[];hit=tot=0
for i,l in enumerate(L):
    x=load(R0+l['au']);D=len(x)/16000;l['dur']=round(D,2);ws=l['en'].split();n=len(ws);pad=np.zeros(4800,np.float32);toks=[(a,max(0,b-.3)) for a,b in [(t[0],t[1]) for t in words(rec(np.concatenate([pad,x,pad])))]]
    sm=difflib.SequenceMatcher(None,[N(w) for w in ws],[t[0] for t in toks],autojunk=False);st=[None]*n
    for a,b,c in sm.get_matching_blocks():
        for q in range(c):st[a+q]=toks[b+q][1]
    hit+=sum(v is not None for v in st);tot+=n
    for j in range(n):
        if st[j] is None:
            lo=next((st[k] for k in range(j-1,-1,-1) if st[k] is not None),0);hi=next((st[k] for k in range(j+1,n) if st[k] is not None),D-.3);print('fill',i,ws[j],lo,hi,[t[0] for t in toks]);st[j]=(lo+hi)/2
    for j in range(1,n):st[j]=max(st[j],st[j-1]+.06)
    p=parselmouth.Sound(x.astype(float),16000).to_pitch_ac(time_step=.01,pitch_floor=75,pitch_ceiling=500);pt=p.xs();pv=p.selected_array['frequency']
    db=20*np.log10(np.array([np.sqrt((x[a:a+320]**2).mean()+1e-10) for a in range(0,max(1,len(x)-320),160)]));w=[]
    on0=int(np.argmax(db>db.max()-26))/100
    st[0]=min(max(st[0],on0),st[1]-.05) if n>1 else on0
    if st[0]>on0+.12: st[0]=on0
    for j in range(n):
        a=st[j];nx=st[j+1] if j+1<n else D;seg=db[int(a*100):max(int(a*100)+5,int(min(nx,a+1.2)*100))];k=float(np.percentile(seg,90)) if len(seg) else -60
        on=np.where(seg>k-22)[0];e=a+(on[-1]+1)/100 if len(on) else a+.2;f=pv[(pt>=a)&(pt<=e)];f=f[f>0];w.append([round(a,2),round(min(e,nx),2),k,float(np.median(f)) if len(f)>3 else None])
    out.append(w)
json.dump([dict(l,raw=o) for l,o in zip(L,[[list(w) for w in q] for q in out])],open('raw.json','w'),ensure_ascii=False)
A=np.array([w[2] for l in out for w in l]);B=np.array([w[3] for l in out for w in l if w[3]]);qa=np.percentile(A,[8,30,65,88]);qb=np.percentile(B,[12,35,65,88]);print('align',hit,tot,qa.round(),qb.round())
for i,l in enumerate(out):
    for j,w in enumerate(l):
        gap=(l[j+1][0]-w[1]) if j+1<len(l) else 0;l[j]=[w[0],w[1],int(np.searchsorted(qa,w[2])),int(np.searchsorted(qb,w[3])) if w[3] else 2,round(gap,2)]
    L[i]['w']=l
for i,l in enumerate(L):print(i,f"{l['b']}.{l['p']}",' '.join(f"{t}:{w[2]}{w[3]}{'('+str(w[4])+')' if w[4]>=.12 else ''}" for t,w in zip(l['en'].split(),l['w'])))
