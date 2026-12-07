import json,re,subprocess,difflib,numpy as np,sherpa_onnx
import sys
d=json.load(open(f'story{sys.argv[1]}.json',encoding='utf-8'))
pk="/home/claude/reading/work/asr/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8"
rec=sherpa_onnx.OfflineRecognizer.from_transducer(encoder=f"{pk}/encoder.int8.onnx",decoder=f"{pk}/decoder.int8.onnx",joiner=f"{pk}/joiner.int8.onnx",tokens=f"{pk}/tokens.txt",model_type="nemo_transducer",num_threads=2)
norm=lambda s: re.findall(r"[a-z']+", s.lower())
bad=0;n=0
items=[(d["title"],f"audio/s{sys.argv[1]}_title.mp3")]+[(s["en"],s["audio"]) for p in d["paragraphs"] for s in p["sentences"]]+[(" ".join(s["en"] for s in p["sentences"]),p["audio"]) for p in d["paragraphs"]]
for t,a in items:
    x=np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i","../out/"+a,"-ac","1","-ar","16000","-f","f32le","-"],capture_output=True).stdout,dtype=np.float32)
    s=rec.create_stream(); s.accept_waveform(16000,x); rec.decode_stream(s)
    h=norm(s.result.text); r=norm(t); n+=1
    if h!=r: bad+=1; print("DIFF",a,"| want:",t,"| heard:",s.result.text)
print(f"{n} clips checked, {bad} differ")
