"""把 lines.py（心情、聲音、眼睛和表情的提示、哪些字要抬頭）和 raw.json（示範語音每個字量到的秒數、音量、音高）做成 ../../read-data.js。
用法：cd english-contest/tools/read && python3 build.py，再把 app.js 裡的 read-data.js?v= 加一。"""
import json,re,numpy as np,sys,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
from lines import S
R=json.load(open('raw.json'))
src=open('../../../english-reading/data.js').read(); D=json.loads(src[src.index('['):src.rindex(']')+1])
K={'平靜':'c','開心':'h','難過':'s','擔心':'w','驚喜':'y','溫柔':'t'}
def q(v,p): return int(np.searchsorted(p,v))
out=[]; rep=[]
for no in (1,2,3):
    idx=[i for i,r in enumerate(R) if r['b']==no]
    db=np.array([w[2] for i in idx for w in R[i]['raw']]); f0=np.array([w[3] for i in idx for w in R[i]['raw'] if w[3]]); gm=db.mean(); lf=np.log2(f0).mean()
    adj={}
    for i in idx:
        W=R[i]['raw']; a=np.mean([w[2] for w in W]); fs=[np.log2(w[3]) for w in W if w[3]]; b=np.mean(fs) if fs else lf
        adj[i]=[(w[2]-.5*(a-gm), np.log2(w[3])-.5*(b-lf) if w[3] else None) for w in W]
    pa=np.percentile([x[0] for i in idx for x in adj[i]],[8,30,65,88]); pb=np.percentile([x[1] for i in idx for x in adj[i] if x[1] is not None],[12,35,65,88])
    st=D[no-1]; NP=len(st['paragraphs']); lines=[]; n2=0
    for k,i in enumerate(idx):
        r=R[i]; mood,v,a,ups=S[i][:4]; ex=dict(S[i][4]) if len(S[i])>4 else {}; W=r['raw']; ws=r['en'].split(); n=len(ws); en=st['title'] if r['p']==0 else st['paragraphs'][r['p']-1]['sentences'][sum(1 for z in idx[:k] if R[z]['p']==r['p'])]['en']
        assert len(en.split())==n,(en,ws)
        w=[]; p=[]
        for j in range(n):
            gap=W[j+1][0]-W[j][1] if j+1<n else 0
            ps=1 if gap>=.14 and (re.search(r'[,:;.!?]["”]?$',ws[j]) or ws[j+1].lower() in ('and','because','but')) else 0
            w.append([W[j][0],W[j][1],q(adj[i][j][0],pa),q(adj[i][j][1],pb) if adj[i][j][1] is not None else 2,ps])
            if ps: p.append([round(W[j][1],2),round(max(W[j+1][0],W[j][1]+.55),2),'停'])
        # 動作時間表：抬頭（u）、看稿子（d）＋心情＋小動作
        m=K[mood]; seq=[]; cur=''; last=None
        end=W[-1][1]; dur=round(max(r['dur'],end+.9),2)
        up=[any(x[0]<=j<=x[1] for x in ups) for j in range(n)]
        t=[max(0,x[0]-.14) for x in W]+[end+.1]
        for j in range(n):                    # 低頭不到 0.55 秒就不低頭
            if not up[j]:
                e=j
                while e<n and not up[e]: e+=1
                if e<n and j>0 and up[j-1] and t[e]-t[j]<.55:
                    for z in range(j,e): up[z]=True
        hold=0
        for j in range(n):
            e=ex.get(j)
            if e in ('sad','calm','worry'): m={'sad':'s','calm':'c','worry':'w'}[e]; cur=''
            elif e: cur=e; hold=j
            elif cur in ('no','nod') and (j-hold>=(2 if cur=='no' else 1)): cur=''
            elif cur and not up[j]: cur=''
            nm=('u' if up[j] or cur in ('lookL','lookR') else 'd')+'.'+m+('.'+cur if cur else '')
            if nm!=last: seq.append([round(t[j],2) if seq else 0,nm]); last=nm
            if seq and len(seq)==1 and j==0 and W[0][0]>.35: pass
        fin='u.'+m+('.'+cur if cur and cur not in('no','nod','lookL','lookR') else '')
        if fin!=last: seq.append([round(t[n],2),fin])
        kk=[]                                 # 太快的動作拿掉
        for z in seq:
            if kk and z[0]-kk[-1][0]<.2 and len(kk)>1: kk[-1][1]=z[1]
            else: kk.append(z)
        nxt=R[idx[k+1]] if k+1<len(idx) else None
        if r['p']==0: sc=f'{no}-cover'
        else: n2+=1; sc=f'{no}s-{n2:02d}'
        l=dict(s='題目' if r['p']==0 else f"第 {r['p']} 段，共 {NP} 段",who=mood,en=en,zh=r['zh'],v=v,a=a,w=w,m=[[z[0],z[1],.3] for z in kk],d=dur,sc=sc,au=r['au'],q=900 if r['p']==0 or (nxt and nxt['p']!=r['p']) else 200)
        if p: l['p']=p
        lines.append(l); rep.append((i,' '.join(f"{x}:{y[2]}{y[3]}{'|停|' if y[4] else ''}" for x,y in zip(ws,w)),v,kk))
    out.append(dict(no=no,title=st['title'],zh=st['title_zh'],lines=lines))
js='/* 朗讀三篇：一句一筆。文章、中文、聲音檔都來自 ../english-reading/（指定文章，公開的內容，沒有學生資料）。\n   w＝示範語音每個字的 [開始, 結束, 大小聲 0-4, 高低音 0-4, 後面有沒有停]，量出來的；m＝朗讀的表情時間表（d 看稿子、u 抬頭看評審＋心情＋小動作）。由程式產生，見 README。 */\nwindow.READ='+json.dumps(out,ensure_ascii=False,separators=(',',':')).replace('},{"s"','},\n{"s"')+';\n'
open('../../read-data.js','w').write(js); print(len(js))
for x in rep: print(x[0],x[1]);print('     ',x[2])
