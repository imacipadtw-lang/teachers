import sys, re, json, subprocess, difflib
import numpy as np, sherpa_onnx
import sys
NO=int(sys.argv[1]); AUD=sys.argv[2]
OUT = "/home/claude/trainer/out/audio"
S = json.load(open("/home/claude/reading/src/stories.json", encoding="utf-8"))[NO-1]
SR = 16000
x = np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",AUD,"-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True,check=True).stdout,dtype=np.float32)
dur = len(x)/SR
norm = lambda s: re.findall(r"[a-z']+", s.lower().replace("’","'"))
# reference: title then sentences
units = [("title", S["title"])] + [((pi,si), en) for pi,p in enumerate(S["paragraphs"]) for si,(en,zh) in enumerate(p)]
ref, owner = [], []
for ui,(k,t) in enumerate(units):
    for w in norm(t): ref.append(w); owner.append(ui)
win=int(0.01*SR); rms=np.sqrt(np.mean(x[:len(x)//win*win].reshape(-1,win)**2,axis=1)+1e-12); db=20*np.log10(rms+1e-9)
quiet=db<-40; sil=[]; st=None
for i,q in enumerate(quiet):
    if q and st is None: st=i
    if not q and st is not None:
        if (i-st)*0.01>=0.12: sil.append((st*0.01,i*0.01))
        st=None
cuts=[0.0]; last=0
for a,b in sil:
    m=(a+b)/2
    if m-last>=14 and b-a>=0.3: cuts.append(m); last=m
cuts.append(dur)
pk="/home/claude/reading/work/asr/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8"
rec=sherpa_onnx.OfflineRecognizer.from_transducer(encoder=f"{pk}/encoder.int8.onnx",decoder=f"{pk}/decoder.int8.onnx",joiner=f"{pk}/joiner.int8.onnx",tokens=f"{pk}/tokens.txt",model_type="nemo_transducer",num_threads=2)
words=[]
for a,b in zip(cuts[:-1],cuts[1:]):
    s=rec.create_stream(); s.accept_waveform(SR,x[int(a*SR):int(b*SR)]); rec.decode_stream(s)
    cur,ct="",None
    for tok,ts in zip(s.result.tokens,s.result.timestamps):
        if tok.startswith(" ") or ct is None:
            if cur.strip(): words.append((cur.strip(),ct))
            cur,ct=tok,a+ts
        else: cur+=tok
    if cur.strip(): words.append((cur.strip(),ct))
hyp=[re.sub(r"[^a-z']","",w.lower()) for w,_ in words]; tim=[t for _,t in words]
sm=difflib.SequenceMatcher(None,ref,hyp,autojunk=False); start={}
for tag,i1,i2,j1,j2 in sm.get_opcodes():
    if tag=="equal":
        for k in range(i2-i1): start[i1+k]=tim[j1+k]
miss=[i for i in range(len(ref)) if i not in start]
print("unaligned:",[(i,ref[i]) for i in miss])
for i in reversed(miss): start[i]=start[i+1]-0.3
first=[min(i for i,o in enumerate(owner) if o==u) for u in range(len(units))]
ustart=[start[f] for f in first]
def boundary(u):  # cut point before unit u: middle of the longest silence before its first word
    t=ustart[u]; prev_last=start[first[u]-1]
    c=[(max(a,prev_last),min(b,t+0.05)) for a,b in sil if b>prev_last and a<t+0.05]
    if not c: print("no pause before unit",u,units[u][1][:30]); return t-0.05
    a,b=max(c,key=lambda ab:ab[1]-ab[0])
    if b-a<0.25: print("short pause",round(b-a,2),"before unit",u,units[u][1][:30])
    return (a+b)/2
B=[0.0]+[boundary(u) for u in range(1,len(units))]+[dur]
def cut(a,b,name):
    a=max(0,a-0.0); subprocess.run(["ffmpeg","-v","error","-y","-ss",f"{a:.3f}","-to",f"{b:.3f}","-i",AUD,"-af","afade=t=in:d=0.02,areverse,afade=t=in:d=0.04,areverse","-ac","1","-b:a","96k",f"{OUT}/{name}.mp3"],check=True)
data={"title":S["title"],"title_zh":S["title_zh"],"paragraphs":[]}
cut(B[0],B[1],f"s{NO}_title")
u=1
for pi,p in enumerate(S["paragraphs"]):
    pa=B[u]; sents=[]
    for si,(en,zh) in enumerate(p):
        name=f"s{NO}_p{pi+1}_{si+1}"; cut(B[u],B[u+1],name); sents.append({"en":en,"zh":zh,"audio":f"audio/{name}.mp3","dur":round(B[u+1]-B[u],2)}); u+=1
    cut(pa,B[u],f"s{NO}_p{pi+1}")
    data["paragraphs"].append({"audio":f"audio/s{NO}_p{pi+1}.mp3","dur":round(B[u]-pa,2),"sentences":sents})
subprocess.run(["ffmpeg","-v","error","-y","-i",AUD,"-ac","1","-b:a","96k",f"{OUT}/s{NO}_full.mp3"],check=True)
json.dump(data,open(f"/home/claude/trainer/src/story{NO}.json","w",encoding="utf-8"),ensure_ascii=False,indent=1)
print("units",len(units),"cuts ok; paragraph durs",[p["dur"] for p in data["paragraphs"]])
