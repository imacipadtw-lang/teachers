"""Build lunch-box-lab.html: app.html + embedded voice clips (clips-*.js), characters, photos, the anime layer, the home stage and the stages of Pack the Box and Speed Round."""
import glob, os
here = os.path.dirname(os.path.abspath(__file__))
app = open(os.path.join(here, 'app.html'), encoding='utf-8').read()
parts = [open(p, encoding='utf-8').read() for p in sorted(glob.glob(os.path.join(here, 'clips-*.js')))]
# each clips file assigns into window.LBL_CLIPS (merge-safe)
chars = open(os.path.join(here, 'chars.js'), encoding='utf-8').read()
photos = open(os.path.join(here, 'photos.js'), encoding='utf-8').read() if os.path.exists(os.path.join(here, 'photos.js')) else 'window.LBL_PHOTOS={};'
block = '<script>/* original clay-style food characters (SVG) */\n' + chars + '\n</script>\n<script>/* food photos (AI-generated, transparent, WebP) */\n' + photos + '\n</script>\n<script>/* recorded voice clips */\nwindow.LBL_CLIPS=window.LBL_CLIPS||{};\n' + '\n'.join(parts) + '</script>'
assert app.count('<!--CLIPS-->') == 1
out = app.replace('<!--CLIPS-->', block)
# QR code for the app link (generated once with the python qrcode package into qr.svg)
qr = open(os.path.join(here, 'qr.svg'), encoding='utf-8').read()
qr = qr[qr.index('<svg'):]
if '<!--ANIME-->' in out:   # anime layer: mascot + manga-style effects (anime.css / anime.js)
    css = open(os.path.join(here, 'anime.css'), encoding='utf-8').read()
    js = open(os.path.join(here, 'anime.js'), encoding='utf-8').read()
    out = out.replace('<!--ANIME-->', '<style>/* anime layer */\n' + css + '</style>\n<script>' + js + '</script>')
if '<!--HANDIN-->' in out:  # 交給老師：this device's results packed into one file for the teacher (handin.js, shared with diwali-party pages)
    js = open(os.path.join(here, 'handin.js'), encoding='utf-8').read()
    assert '</script' not in js
    out = out.replace('<!--HANDIN-->', '<script>' + js + '</script>')
if '<!--HOME-->' in out:    # home page: the party-table stage, the 40-minute strip and the timetable (home.css / home.js)
    css = open(os.path.join(here, 'home.css'), encoding='utf-8').read()
    js = open(os.path.join(here, 'home.js'), encoding='utf-8').read()
    assert '</script' not in js and '</style' not in css
    out = out.replace('<!--HOME-->', '<style>/* home */\n' + css + '</style>\n<script>' + js + '</script>')
for mark, stem, what in (('<!--FIT-->', 'fit', 'one screen: fit every game inside the window'), ('<!--PACK3D-->', 'pack3d', 'Pack the Box: the turntable and the 3D lunch box'),
                         ('<!--SPEED3D-->', 'speed3d', 'Speed Round: the festival night stage'), ('<!--INTRO-->', 'intro', 'the opening film and the cut into the home page')):
    assert out.count(mark) == 1 and os.path.exists(os.path.join(here, stem + '.css')), mark
    if True:
        css = open(os.path.join(here, stem + '.css'), encoding='utf-8').read()
        js = open(os.path.join(here, stem + '.js'), encoding='utf-8').read()
        assert '</script' not in js and '</style' not in css
        out = out.replace(mark, '<style>/* ' + what + ' */\n' + css + '</style>\n<script>' + js + '</script>')
# QR codes drawn in the page (vendor/qrcode.min.js, MIT: davidshimjs/qrcodejs) for the iPad code on every page
qrlib = open(os.path.join(here, 'vendor', 'qrcode.min.js'), encoding='utf-8').read()
assert out.count('<!--QRLIB-->') == 1 and '</script' not in qrlib
out = out.replace('<!--QRLIB-->', '<script>/* qrcodejs (MIT) */\n' + qrlib + '\n</script>')
# the school crest on the top bar (crest.webp, from the school's own emblem file)
import base64
crest = 'data:image/webp;base64,' + base64.b64encode(open(os.path.join(here, 'crest.webp'), 'rb').read()).decode()
assert out.count('__CREST_URI__') == 1
out = out.replace('__CREST_URI__', crest)
assert out.count('<!--QR-->') == 1
out = out.replace('<!--QR-->', qr)
dest = os.environ.get('LBL_OUT') or os.path.join(os.path.dirname(here), 'lunch-box-lab.html')
open(dest, 'w', encoding='utf-8').write(out)
print('built', len(out), 'bytes ->', dest)
