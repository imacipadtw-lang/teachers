#!/usr/bin/env python3
"""把 app.src.html、assets/audio/*.mp3、assets/img/*.svg、assets/qr.svg 合成單一檔 index.html。

用法：python3 build.py
index.html 是產生出來的檔案，要改請改 app.src.html 再執行這支程式。
"""
import base64
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent
WORDS = ['elephant', 'horse', 'lion', 'monkey', 'tiger', 'turtle', 'zebra', 'koala']


def mp3_uri(path):
    return 'data:audio/mpeg;base64,' + base64.b64encode(path.read_bytes()).decode('ascii')


def main():
    src = (ROOT / 'app.src.html').read_text(encoding='utf-8')
    audio = {w: mp3_uri(ROOT / 'assets' / 'audio' / f'{w}.mp3') for w in WORDS}
    img = {w: (ROOT / 'assets' / 'img' / f'{w}.svg').read_text(encoding='utf-8').strip() for w in WORDS}
    silence = mp3_uri(ROOT / 'assets' / 'audio' / 'silence.mp3')
    qr = (ROOT / 'assets' / 'qr.svg').read_text(encoding='utf-8').strip()
    # </script> 不可出現在內嵌的字串裡
    img_json = json.dumps(img, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    out = src
    for mark, val in (('/*__AUDIO__*/{}', json.dumps(audio, separators=(',', ':'))),
                      ('/*__IMG__*/{}', img_json),
                      ("/*__QR__*/''", json.dumps(qr).replace('</', '<\\/')),
                      ("'__SILENCE__'", json.dumps(silence))):
        assert out.count(mark) == 1, mark
        out = out.replace(mark, val)
    (ROOT / 'index.html').write_text(out, encoding='utf-8')
    print(f'index.html  {len(out.encode("utf-8")) / 1024:.0f} KB')


if __name__ == '__main__':
    main()
