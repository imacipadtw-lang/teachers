#!/usr/bin/env python3
"""把原始檔和素材合成兩個單一檔網頁。

  index.html   ← app.src.html ＋ assets/audio/*.mp3、assets/img/*.svg、assets/qr.svg、vendor/qrcode.min.js、shared.js
  teacher.html ← teacher.src.html ＋ vendor/jsQR.js、shared.js

用法：python3 build.py
index.html、teacher.html 是產生出來的檔案，要改請改 *.src.html（或 shared.js）再執行這支程式。
"""
import base64
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent
WORDS = ['elephant', 'horse', 'lion', 'monkey', 'tiger', 'turtle', 'zebra', 'koala']


def mp3_uri(path):
    return 'data:audio/mpeg;base64,' + base64.b64encode(path.read_bytes()).decode('ascii')


def js(path):
    """要放進 <script> 裡的程式：不可以含 </script"""
    text = (ROOT / path).read_text(encoding='utf-8')
    assert '</script' not in text.lower(), path
    return text


def fill(src, pairs):
    out = src
    for mark, val in pairs:
        assert out.count(mark) == 1, mark
        out = out.replace(mark, val)
    return out


def write(name, out):
    assert '__' + 'SHARED' not in out and '/*__' not in out, name
    (ROOT / name).write_text(out, encoding='utf-8')
    print(f'{name:13s}{len(out.encode("utf-8")) / 1024:.0f} KB')


def main():
    src = (ROOT / 'app.src.html').read_text(encoding='utf-8')
    audio = {w: mp3_uri(ROOT / 'assets' / 'audio' / f'{w}.mp3') for w in WORDS}
    img = {w: (ROOT / 'assets' / 'img' / f'{w}.svg').read_text(encoding='utf-8').strip() for w in WORDS}
    silence = mp3_uri(ROOT / 'assets' / 'audio' / 'silence.mp3')
    qr = (ROOT / 'assets' / 'qr.svg').read_text(encoding='utf-8').strip()
    # </script> 不可出現在內嵌的字串裡
    img_json = json.dumps(img, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    shared = js('shared.js')
    write('index.html', fill(src, (
        ('/*__AUDIO__*/{}', json.dumps(audio, separators=(',', ':'))),
        ('/*__IMG__*/{}', img_json),
        ("/*__QR__*/''", json.dumps(qr).replace('</', '<\\/')),
        ("'__SILENCE__'", json.dumps(silence)),
        ('/*__QRLIB__*/', js('vendor/qrcode.min.js')),
        ('/*__SHARED__*/', shared))))
    teacher = (ROOT / 'teacher.src.html').read_text(encoding='utf-8')
    write('teacher.html', fill(teacher, (
        ('/*__JSQR__*/', js('vendor/jsQR.js')),
        ('/*__SHARED__*/', shared))))


if __name__ == '__main__':
    main()
