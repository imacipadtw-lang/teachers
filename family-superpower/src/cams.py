"""Camera (zoom) definitions for each clip, shared by the deck builder and preview."""
from PIL import Image

CLIPS = "/home/claude/clips/"

# name -> (file, blob id)
ASSETS = {
    "p52":   ("p52_full.png",        "315a3de0a8518ddca756d31ae1fe8d6e"),
    "c1":    ("c1_question.png",     "7b99ebe7dfcba6e27793a0492dbe5e2a"),
    "c2":    ("c2_grandma_wait.png", "3ead0ec9f9ab875bd0da5e8883dcba5d"),
    "c3":    ("c3_thought.png",      "b11d69c7e73ae9ef7ed2de6a7ce4f3a4"),
    "c4":    ("c4_grandma.png",      "aabd5ec2008d61e96bcf5425fcefe3c9"),
    "p1":    ("p1.png",              "14ebf3ecdd55372fa0a90084e49d9577"),
    "p2":    ("p2.png",              "af09f531b8c521df6f9d3fe8cf61a055"),
    "p3":    ("p3.png",              "e74f10282152463b757b1e2b4cf3db57"),
    "p4":    ("p4.png",              "5a3e47383c845f04dfbf39a727b8ec30"),
    "p54":   ("p54_full.png",        "29f4084bdaa912e63b51f0512614527f"),
    "q54t":  ("q54_text.png",        "da809d0d0e43f5b11aff5e100ca45b3e"),
    "q54_1": ("q54_1.png",           "c3d747fd1779ba173af39b224f34c5d6"),
    "q54_2": ("q54_2.png",           "77075bf9d256804f4113377d341545c5"),
    "q54_3": ("q54_3.png",           "e417a3f9bc6b6cea781829a52721aba3"),
    "q54_4": ("q54_4.png",           "db9c3f35d3636f5c1427d12563d56812"),
    "p55":   ("p55_full.png",        "fddbceeb35d36a79563b35249811f73e"),
    "r55t":  ("r55_text.png",        "3e7de3653e08ed048b30e9c9c613b5b6"),
    "r55_1": ("r55_1.png",           "ad1c6634031bb08044379cde6ce49881"),
    "r55_23":("r55_23.png",          "991d00bbec24af8ec0e432e6cecf57e1"),
    "r55c5": ("r55_cap5.png",        "604af04592e98377ab65ed89bdd41371"),
    "r55_6": ("r55_6.png",           "53bfa8fa6195c82dde80b145fe5d5745"),
}


def size(name):
    return Image.open(CLIPS + ASSETS[name][0]).size


def crop_attr(fx, fy, z):
    """Window of 1/z centred on (fx, fy), clamped; returns data-crop string and window box."""
    w = 1.0 / z
    left = min(max(fx - w / 2, 0), 1 - w)
    top = min(max(fy - w / 2, 0), 1 - w)
    px = 0 if w >= 1 else left / (1 - w) * 100
    py = 0 if w >= 1 else top / (1 - w) * 100
    return f"{z:g} {px:.1f}% {py:.1f}%", (left, top, left + w, top + w)


# image -> list of (fragment index, fx, fy, zoom, label)
CAMS = {
    "c2":    [(1, 0.42, 0.62, 2.0, "道服和腰帶"), (2, 0.32, 0.12, 1.6, "他在喊誰？"), (3, 0.48, 0.36, 2.0, "看他的表情")],
    "c3":    [(1, 0.72, 0.62, 1.9, "心裡的話"), (2, 0.22, 0.28, 2.2, "他的表情")],
    "p1":    [(1, 0.45, 0.45, 1.7, "認真工作的家人")],
    "p2":    [(1, 0.40, 0.30, 1.9, "額頭上的毛巾")],
    "p3":    [(1, 0.45, 0.42, 1.6, "一起看作業")],
    "p4":    [(1, 0.50, 0.40, 1.6, "笑開懷的一家人")],
    "q54_1": [(1, 0.60, 0.40, 1.9, "幫忙洗衣服")],
    "q54_2": [(1, 0.50, 0.38, 1.7, "紅包和祝福")],
    "q54_3": [(1, 0.42, 0.52, 1.9, "一起準備食物")],
    "q54_4": [(1, 0.50, 0.42, 1.7, "傳統服裝和舞蹈")],
    "r55_1": [(1, 0.50, 0.20, 1.12, "爸爸說的話"), (2, 0.45, 0.88, 2.0, "爸爸的表情")],
    "r55_23":[(1, 0.27, 0.14, 2.5, "媽媽的擔心"), (2, 0.75, 0.13, 2.5, "孩子的願望")],
    "r55_6": [(1, 0.25, 0.40, 1.8, "媽媽的提議"), (2, 0.70, 0.22, 2.2, "爸爸的提議"), (3, 0.82, 0.58, 2.2, "孩子的提議")],
}

if __name__ == "__main__":
    import os
    os.makedirs("/home/claude/build/preview", exist_ok=True)
    for name, cams in CAMS.items():
        im = Image.open(CLIPS + ASSETS[name][0])
        W, H = im.size
        for (i, fx, fy, z, lbl) in cams:
            a, (l, t, r, b) = crop_attr(fx, fy, z)
            c = im.crop((int(l * W), int(t * H), int(r * W), int(b * H)))
            c.thumbnail((400, 400))
            c.save(f"/home/claude/build/preview/{name}_{i}.png")
            print(name, i, a, lbl)
    # contact sheet
    files = sorted(os.listdir("/home/claude/build/preview"))
    files = [f for f in files if f != "sheet.png"]
    cols = 5
    sheet = Image.new("RGB", (cols * 410, ((len(files) + cols - 1) // cols) * 330), "gray")
    for k, f in enumerate(files):
        t = Image.open("/home/claude/build/preview/" + f)
        t.thumbnail((400, 300))
        sheet.paste(t, ((k % cols) * 410, (k // cols) * 330))
    sheet.save("/home/claude/build/preview/sheet.png")
    print(files)
