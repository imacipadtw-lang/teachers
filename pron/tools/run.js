// Node harness: node run.js <meta.json|wav...>  — runs the browser engine (same wasm) on wav files.
const fs = require('fs'), path = require('path');
const ort = require('onnxruntime-web'); ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = path.join(__dirname, '../node_modules/onnxruntime-web/dist/');
require('./pron.js'); require('./lex-diwali.js');
const { WaveFile } = require('wavefile');
function readWav(f) { const w = new WaveFile(fs.readFileSync(f)); w.toBitDepth('32f'); if (w.fmt.sampleRate !== 16000) w.toSampleRate(16000); let s = w.getSamples(false, Float32Array); if (Array.isArray(s)) s = s[0]; return Float32Array.from(s); }
async function init(model) {
  const scorer = JSON.parse(fs.readFileSync(path.join(__dirname, 'scorer.json')));
  await Pron.ready({ ort, model: new Uint8Array(fs.readFileSync(model || path.join(__dirname, '../tiny_q8.onnx'))), scorer });
}
const ID2FOOD = { rice: 'rice', cream: 'cream', eggs: 'egg', hamburgers: 'hamburger', cake: 'cake', apples: 'apple', noodles: 'noodle', fish: 'fish', dumplings: 'dumpling', chicken: 'chicken', naan: 'naan', curry: 'curry', samosas: 'samosa' };
function brief(r) {
  if (!r.ok) return 'NOT OK ' + r.why;
  return (r.mismatch ? '[MISMATCH] ' : '') + r.words.map(w => (w.said === 'canon' ? '' : '<' + w.said + (w.heard ? ':' + w.heard : '') + (w.form ? ':' + w.form : '') + '>') + w.phones.map(p => p.status === 'ok' ? p.p.toLowerCase() : p.status === 'soft' ? '(' + p.p.toLowerCase() + ')' : p.p + '!' + p.status[0] + (p.kind === 'sub' ? '>' + p.heard : p.kind === 'del' ? '>-' : '') + '[' + p.q.toFixed(2) + ']').join(' ')).join(' | ') + '  fit=' + r.fit.toFixed(2);
}
module.exports = { init, readWav, brief, ID2FOOD };
if (require.main === module) (async () => {
  await init();
  const meta = JSON.parse(fs.readFileSync(process.argv[2]));
  const filt = process.argv[3];
  for (const m of meta) {
    if (filt && !m.file.includes(filt)) continue;
    const r = await Pron.assess(readWav(path.join(__dirname, '..', m.file)), PronLex.spec(ID2FOOD[m.food]));
    console.log((m.food + '/' + m.variant + '/' + m.voice).padEnd(36), brief(r), Pron.state.ms + 'ms');
  }
})();
