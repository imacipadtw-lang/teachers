"""Two offline recognisers; a clip passes only when both hear exactly the expected words."""
import re, numpy as np, sherpa_onnx
ASR = __import__("os").environ.get("ASR_DIR", "asr"); pk = f"{ASR}/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8"; wh = f"{ASR}/sherpa-onnx-whisper-small.en"
parakeet = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=f"{pk}/encoder.int8.onnx", decoder=f"{pk}/decoder.int8.onnx", joiner=f"{pk}/joiner.int8.onnx", tokens=f"{pk}/tokens.txt", model_type="nemo_transducer", num_threads=2)
whisper = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=f"{wh}/small.en-encoder.int8.onnx", decoder=f"{wh}/small.en-decoder.int8.onnx", tokens=f"{wh}/small.en-tokens.txt", num_threads=2)
NUM = {"two": "2"}
def norm(s): return [NUM.get(w, w) for w in re.findall(r"[a-z0-9']+", s.lower().replace("’", "'"))]
def to16(seg, sr):
    y = np.interp(np.arange(0, len(seg), sr / 16000), np.arange(len(seg)), seg).astype(np.float32); pad = np.zeros(4800, dtype=np.float32)
    return np.concatenate([pad, y, pad])
def hear(rec, seg, sr):
    s = rec.create_stream(); s.accept_waveform(16000, to16(seg, sr)); rec.decode_stream(s); return norm(s.result.text)
def check(seg, sr, text):
    want = norm(text); p = hear(parakeet, seg, sr); w = hear(whisper, seg, sr)
    return (p == want and w == want), p, w
def hear_times(seg, sr):
    """parakeet words with their start times (seconds inside seg)"""
    s = parakeet.create_stream(); s.accept_waveform(16000, to16(seg, sr)); parakeet.decode_stream(s); out = []; cur, ct = "", None
    for tok, ts in zip(s.result.tokens, s.result.timestamps):
        if tok.startswith(" ") or ct is None:
            if norm(cur): out.append((norm(cur)[0], ct))
            cur, ct = tok, ts - 0.3
        else: cur += tok
    if norm(cur): out.append((norm(cur)[0], ct))
    return out
