#!/usr/bin/env python3
"""把南投縣公版教案的 Word 檔轉成 PDF（給「列印教案」用；字型嵌在 PDF 裡，哪一台電腦印都一樣）。

    python3 diwali-party/nantou/make_pdf.py 輸入.docx 輸出.pdf

用 LibreOffice 轉檔。Word 檔指定的字型是「標楷體」；這台機器若沒有標楷體，要先裝一套楷體並把
「標楷體」別名過去（例如 fonts-arphic-ukai：apt-get install -y fonts-arphic-ukai，再在
~/.config/fontconfig/fonts.conf 把「標楷體」別名到「AR PL UKai TW」）。找不到楷體就停下來，
不會用別的字型硬轉。分頁以這份 PDF 為準；用 Word 開 docx 時，分頁可能差一點。
"""
import glob, os, shutil, subprocess, sys, tempfile

def kai_font():
    try:
        out = subprocess.run(['fc-match', '標楷體'], capture_output=True, text=True, timeout=20).stdout
    except Exception:
        return ''
    return out.strip()

def soffice_cmd():
    wrap = sorted(glob.glob(os.path.expanduser('~/.claude/skills/synced/*/docx/scripts/office/soffice.py')))
    if wrap:
        return [sys.executable, wrap[0]]
    for name in ('soffice', 'libreoffice'):
        p = shutil.which(name)
        if p:
            return [p]
    return None

def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    src, dst = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
    font = kai_font()
    if not any(k in font for k in ('Kai', 'kai', '楷')):
        sys.exit('找不到楷體字型（fc-match 標楷體 → %s）。請先安裝楷體並設定別名，見本檔開頭。' % (font or '沒有結果'))
    cmd = soffice_cmd()
    if not cmd:
        sys.exit('找不到 LibreOffice（soffice）。')
    with tempfile.TemporaryDirectory() as tmp:
        work = os.path.join(tmp, 'plan.docx')
        shutil.copy(src, work)
        subprocess.run(cmd + ['--headless', '--convert-to', 'pdf', '--outdir', tmp, work], check=True,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=300)
        out = os.path.join(tmp, 'plan.pdf')
        if not os.path.exists(out):
            sys.exit('轉檔失敗：沒有產生 PDF。')
        shutil.move(out, dst)
    print('written', dst, '（字型：%s）' % font)

if __name__ == '__main__':
    main()
