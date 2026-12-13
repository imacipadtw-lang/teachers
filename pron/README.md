# pron：發音回饋引擎

在瀏覽器裡（iPad 也可以）把學生的錄音和「應該說的句子」逐個音對齊，回報：

- 哪個字沒說、說成別的字
- 字尾的 s 有沒有說（少了 s、多了 s）
- 哪個音沒說出來、哪個音不清楚
- 少數幾組確定分得出來的混淆（r→w、w→v、s→sh、ch→sh），會說「聽起來像 ___」

錄音只在那台裝置上計算，不上傳。第一次開要下載約 50 MB（模型 39 MB＋執行檔 10 MB），之後存在裝置的快取裡，沒有網路也能用。

目前接上的頁面：`diwali-party/record.html`（12/28 觀課的錄音站）。

## 檔案

| 檔案 | 內容 |
|---|---|
| `pron.js` | 引擎：載入、聲音轉 16 kHz、算每 10 毫秒的音素機率、對齊、評分、判斷 |
| `lex-diwali.js` | 12/28 那一課的字：`I want some ___.`、13 個食物的音素、拼字對應、可接受的說法 |
| `phones-en.q8.onnx` | 聲學模型（見下方出處） |
| `scorer.json` | 評分器的權重與門檻 |
| `ort.wasm.min.js`、`ort-wasm-simd.wasm`、`ort-wasm.wasm` | onnxruntime-web 1.17.3（後者是不支援 SIMD 的舊裝置用的） |
| `tests/*.wav` | 測試用的合成語音（音素由我們指定，所以知道哪裡說錯） |
| `tools/` | 做出模型、評分器與校正門檻的程式 |

## 怎麼判斷

1. **音素機率**：模型每 10 毫秒輸出 39 個英語音素＋靜音的機率。
2. **對齊**：把「應該說的音」依序對到聲音上（Viterbi），字和字之間可以有停頓。
3. **字的層級**（比較不同說法的對齊分數）：
   - 整個字拿掉之後明顯比較好 → 這個字沒說。
   - 換成另一個食物明顯比較好，而且那個字和句子其他字一樣清楚 → 說成別的食物。
   - 少了 s：拿掉 s 比較好，而且照原本對齊時 s 只分到 1～2 格、那裡也不像 s。
   - 多了 s：加上 s 好很多，而且多出來的音夠長（30 毫秒以上）、夠清楚。
4. **音的層級**：每個音算一組特徵（對 40 類的平均機率、長度、和前後音的比較……），交給一個小型網路算出 0～1 的分數；分數很低才標紅色（要重說），偏低標橘色（再注意）。
5. **特定混淆**：把那個音換成另一個音重新對齊，好很多才說「聽起來像 ___」。

## 準確度（請先看這一段）

用兩種資料驗證：

**A. speechocean762**（華語母語者念英語、專家逐音評分；測試集 2,500 句，其中 12 歲以下 1,100 句）。評分器用它的訓練集訓練、測試集驗證。

| | 全部 | 12 歲以下 |
|---|---|---|
| 分辨「專家評為錯」和「專家評為對」的音（AUC） | 0.928 | 0.916 |
| 只用對齊機率、不用評分器（AUC） | 0.908 | 0.890 |

標準鬆緊度下，12 歲以下：

| | 把對的音誤標 | 抓到專家評為錯的音 |
|---|---|---|
| 紅色 | 約 0.5% | 約 15% |
| 紅色＋橘色 | 約 1% | 約 26% |

也就是說：**紅色很少冤枉人，但大部分的發音問題它抓不到**；被標紅的音裡，專家也認為有問題的大約一半多。一句大約 12 個音，全部說對時，出現紅字的機會約 6%，紅字或橘字合計約 11%。

字尾 s／z 漏掉（專家標記 87 個）：規則抓到 97%；但專家評為「有說、正確」的字尾 s 裡約 6% 也會被判成沒說（多半是說得很輕，或後面接著另一個 s 開頭的字）。

**B. 合成語音**（Kokoro，3 個聲音 × 51 種說錯的方式＋6 個聲音 × 13 句正確的，共 231 句；音素由我們指定）：

- 正確的 78 句：0 個誤標。
- 少了 s 18/18、多了 s 18/18、少一個字 6/6、說成別的食物 3/3。
- 字尾的音沒說：k 3/3、s 3/3、sh 3/3；cream 少了 r 3/3。
- 標成紅色的混淆：r→w 3/3、w→v 3/3、s→sh 3/3、ch→sh 3/3、l→r 3/3。只當提醒（橘色）的：l→n 3/3、n→ng 4/6、r→l 4/9、sh→s 1/3。
- **抓不到的**：m→n 0/9、n→l 0/6、母音說偏（a、e、i 的長短鬆緊）0/24、字尾多加母音 0/9、eggs 少了 g 0/3、dumplings 少了 l 0/3、some 少了 m 0/3、hamburgers 少一個音節 0/3。

合成語音是清楚的成人聲音，真實教室裡的孩子會比這個難。

### 所以它能說什麼、不能說什麼

| 可以相信 | 當成提醒就好 | 做不到 |
|---|---|---|
| 沒聲音、少一個字、說成別的食物 | 橘色的音 | r 和 l 分不清楚 |
| 少了 s、多了 s | 「有一點像 l／n／ng」 | m 和 n 分不清楚 |
| 紅色：字尾的 k／s／sh 沒說出來、r→w、s→sh、ch→sh | | 母音不準（apple 的 a、fish 的 i） |

這不是這個引擎特有的限制：自動逐音挑錯在研究上本來就是難題，用同一份語料的公開系統，逐音分數和專家的相關係數大約 0.45～0.6（這個引擎是 0.52）。要更準就要用更大的模型，iPad 跑不動，或者把錄音送到雲端服務（那就不是「不上傳」了）。

**沒有在真的 iPad、真的學生身上測過。** 上課前一定要每台試錄，並用老師頁的「鬆緊」調整。

## 出處與授權

| 東西 | 出處 | 授權 |
|---|---|---|
| 聲學模型 | [charsiu/en_w2v2_tiny_fc_10ms](https://huggingface.co/charsiu/en_w2v2_tiny_fc_10ms)（Zhu, Zhang & Jurgens 2022, *Phone-to-audio alignment without text*），轉成 ONNX、線性層 8 位元量化 | charsiu 的 GitHub 專案是 MIT；HuggingFace 的模型頁沒有另外標示 |
| 評分器的訓練資料 | [speechocean762](https://huggingface.co/datasets/mispeech/speechocean762)（Zhang et al. 2021） | HuggingFace 版本標示 Apache-2.0；原始發布（OpenSLR 101）標示 CC BY 4.0。倉庫裡只放訓練出來的權重，沒有放語料 |
| 執行環境 | onnxruntime-web 1.17.3 | MIT |
| 測試語音 | Kokoro-82M 合成 | Apache-2.0 |

取用日期：2026-12-13。使用上的要求只有註明出處，沒有用量限制，也沒有非商業限制。

## 接到別的頁面

```html
<script src="../pron/pron.js"></script>
<script>
Pron.onChange(s => console.log(s.status, s.progress));   // idle → loading → ready／failed
Pron.ready().then(() => Pron.assess(blob /* MediaRecorder 的 Blob，或 16 kHz Float32Array */, {
  words: [
    { text: 'I', ph: 'AY', g: ['I'], optional: true },
    { text: 'like', ph: 'L AY K', g: ['l', 'i', 'ke'], optional: true },
    { text: 'cats', ph: 'K AE T S', g: ['c', 'a', 't', 's'],
      forms: [{ tag: 'plural-', text: 'cat', ph: 'K AE T', g: ['c', 'a', 't'], margin: 1.5, confirm: 'lastMissing' }] }
  ],
  sens: 0   // -1 寬鬆、0 標準、1 嚴格
})).then(r => console.log(r));
</script>
```

- `ph` 用 ARPAbet（CMU 字典的寫法，不加重音數字）；`g` 是每個音對應的字母，畫面上色用。
- `accept: {位置: ['可接受的另一個音']}`、`soft: {位置: true}`（這個音不挑，例如 want 後面接 some 時的 t）。
- 回傳每個字 `said`（canon／missing／rival／form）與每個音 `status`（ok／warn／bad／soft／none）、`kind`（del／sub／unclear）、`heard`。
- 別的句型要先有每個字的音素與拼字對應；門檻（特別是少了 s、多了 s）是照「句子最後一個字」校正的，換句型要重新檢查。

## 重新產生

```bash
pip install torch transformers onnx onnxruntime soundfile pyarrow huggingface_hub kokoro-onnx
python3 tools/export.py                    # 模型 → tiny_q8.onnx
python3 tools/feats.py train && python3 tools/feats.py test
python3 tools/train.py                     # 評分器 → scorer.core.json（門檻要再併進 scorer.json 的 th）
python3 tools/struct_eval.py               # 少了 s／多了 s／少一個字，在真實兒童語料上的誤判率
python3 tools/con_eval.py                  # 各組混淆的誤判率
python3 tools/gen_tts.py tts af_heart,am_michael,af_bella var   # 合成說錯的句子
node tools/cal2.js -v                      # 用引擎跑全部合成句子
```

瀏覽器裡的整條路（麥克風 → 錄音 → 解碼 → 引擎 → 畫面）：`node diwali-party/tests/record-pa.js`。
引擎（JS、量化模型）和 Python 參考實作的分數已比對過：563 個音，相關係數 0.9988，紅色判定 0 個不同。
