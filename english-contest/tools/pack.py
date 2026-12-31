"""把講稿和示範語音加密成 pack.bin，或解開來改。密碼用環境變數 PW 給，不寫進倉庫。
  PW=密碼 python3 pack.py unpack <資料夾>   → lines.json、meta.json、00.mp3、01.mp3 …
  PW=密碼 python3 pack.py pack   <資料夾>   → 重新產生 ../pack.bin（改完把 app.js 的 pack.bin?v= 與 index.html 的 app.js?v= 加一）
meta.json＝學生的名字（names.s 說故事、names.r 朗讀）和交錄音用的鑰匙（key），只放在加密檔裡，不寫進程式、測試、commit。
lines.json 每一句：s 段落、who 角色、en、zh、v 聲音、a 動作、w 每個字［開始秒、結束秒、大小聲 0-4、高低音 0-4、後面要停］、m 小演員的動作時間表、g 場景、bg 背景、p 要停的地方、d 整段動畫幾秒。
格式：鹽 16 位元組＋iv 12 位元組＋AES-256-GCM（4 位元組 JSON 長度＋JSON＋各句 mp3 接在一起）；金鑰＝PBKDF2-SHA256 60 萬次。"""
import sys, os, json, struct, pathlib, hashlib
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
OUT = pathlib.Path(__file__).resolve().parent.parent / 'pack.bin'
mode, d, pw = sys.argv[1], pathlib.Path(sys.argv[2]), os.environ['PW'].encode()
key = lambda salt: AESGCM(hashlib.pbkdf2_hmac('sha256', pw, salt, 600000))
if mode == 'unpack':
    b = OUT.read_bytes(); p = key(b[:16]).decrypt(b[16:28], b[28:], None)
    n = struct.unpack('>I', p[:4])[0]; j = json.loads(p[4:4 + n]); at = 4 + n; d.mkdir(parents=True, exist_ok=True)
    for i, z in enumerate(j['sizes']): (d / f'{i:02d}.mp3').write_bytes(p[at:at + z]); at += z
    (d / 'lines.json').write_text(json.dumps(j['lines'], ensure_ascii=False, indent=1)); (d / 'meta.json').write_text(json.dumps(j.get('meta', {}), ensure_ascii=False, indent=1))
else:
    L = json.loads((d / 'lines.json').read_text()); A = [(d / f'{i:02d}.mp3').read_bytes() for i in range(len(L))]
    M = json.loads((d / 'meta.json').read_text()) if (d / 'meta.json').exists() else {}
    j = json.dumps({'meta': M, 'lines': L, 'sizes': [len(a) for a in A]}, ensure_ascii=False).encode()
    salt, iv = os.urandom(16), os.urandom(12)
    OUT.write_bytes(salt + iv + key(salt).encrypt(iv, struct.pack('>I', len(j)) + j + b''.join(A), None)); print(len(L), 'lines', OUT.stat().st_size, 'bytes')
