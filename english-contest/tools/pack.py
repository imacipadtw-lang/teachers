"""把講稿和示範語音加密成 pack.bin，或解開來改。密碼用環境變數 PW 給，不寫進倉庫。
  PW=密碼 python3 pack.py unpack <資料夾>   → lines.json、00.mp3、01.mp3 …
  PW=密碼 python3 pack.py pack   <資料夾>   → 重新產生 ../pack.bin（改完把 app.js 的 pack.bin?v= 與 index.html 的 app.js?v= 加一）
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
    (d / 'lines.json').write_text(json.dumps(j['lines'], ensure_ascii=False, indent=1))
else:
    L = json.loads((d / 'lines.json').read_text()); A = [(d / f'{i:02d}.mp3').read_bytes() for i in range(len(L))]
    j = json.dumps({'lines': L, 'sizes': [len(a) for a in A]}, ensure_ascii=False).encode()
    salt, iv = os.urandom(16), os.urandom(12)
    OUT.write_bytes(salt + iv + key(salt).encrypt(iv, struct.pack('>I', len(j)) + j + b''.join(A), None)); print(len(L), 'lines', OUT.stat().st_size, 'bytes')
