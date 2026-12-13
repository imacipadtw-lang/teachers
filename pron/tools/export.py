import sys, os, torch, numpy as np, onnx, onnxruntime as ort
sys.path.insert(0, os.path.dirname(__file__)); from ref import *
from onnxruntime.quantization import quantize_dynamic, QuantType
name = 'charsiu/en_w2v2_tiny_fc_10ms'
m = load(name)
class W(torch.nn.Module):
    def __init__(s, m): super().__init__(); s.m = m
    def forward(s, x): return torch.log_softmax(s.m(x).logits[:, :, :40], -1)
w = W(m).eval()
x = torch.randn(1, 48000)
torch.onnx.export(w, (x,), 'tiny_fp32.onnx', input_names=['audio'], output_names=['logp'], dynamic_axes={'audio': {1: 'n'}, 'logp': {1: 't'}}, opset_version=17, dynamo=False)
quantize_dynamic('tiny_fp32.onnx', 'tiny_q8.onnx', weight_type=QuantType.QUInt8, op_types_to_quantize=['MatMul'])
for f in ['tiny_fp32.onnx', 'tiny_q8.onnx']:
    s = ort.InferenceSession(f, providers=['CPUExecutionProvider'])
    for n in [16000, 52345]:
        a = torch.randn(1, n) * 0.5
        ref = w(a).detach().numpy(); out = s.run(None, {'audio': a.numpy()})[0]
        print(f, os.path.getsize(f) >> 10, 'KB', n, out.shape, 'maxdiff', float(np.abs(ref-out).max()), 'argmax agree', float((ref.argmax(-1) == out.argmax(-1)).mean()))
