"""Bright, cute SVG backdrops (one per slide, unique ids)."""
import random

CONF = ["#FFD447", "#FF9EB5", "#7DBBF0", "#7FD08A", "#FFB627", "#B9A6F5"]
THEMES = {
    "sky":  ("#BFE2FF", "#FFD3E3"),
    "sun":  ("#FFE48A", "#FFCFB0"),
    "mint": ("#BFF0D8", "#CCE6FF"),
    "pink": ("#FFCFE0", "#FFE9A0"),
}


def _sparkle(x, y, r, c):
    return (f'<path d="M{x} {y-r} Q{x} {y} {x+r} {y} Q{x} {y} {x} {y+r} Q{x} {y} {x-r} {y} Q{x} {y} {x} {y-r} Z" fill="{c}"/>')


def _heart(x, y, s, c):
    return (f'<path d="M{x} {y+0.9*s:.0f} C{x-1.2*s:.0f} {y+0.1*s:.0f} {x-0.6*s:.0f} {y-0.9*s:.0f} {x} {y-0.25*s:.0f} '
            f'C{x+0.6*s:.0f} {y-0.9*s:.0f} {x+1.2*s:.0f} {y+0.1*s:.0f} {x} {y+0.9*s:.0f} Z" fill="{c}"/>')


def _cloud(x, y, s, fid, drift=16, dur=8):
    face = ('<circle cx="-14" cy="22" r="5" fill="#23264A"/><circle cx="22" cy="22" r="5" fill="#23264A"/>'
            '<ellipse cx="-30" cy="34" rx="9" ry="5" fill="#FFB3C7"/><ellipse cx="38" cy="34" rx="9" ry="5" fill="#FFB3C7"/>'
            '<path d="M-2 32 Q4 40 10 32" stroke="#23264A" stroke-width="4" fill="none" stroke-linecap="round"/>')
    body = ('<ellipse cx="0" cy="34" rx="104" ry="34" fill="#FFFFFF"/><circle cx="-44" cy="14" r="38" fill="#FFFFFF"/>'
            '<circle cx="8" cy="-2" r="50" fill="#FFFFFF"/><circle cx="58" cy="16" r="34" fill="#FFFFFF"/>')
    return (f'<g filter="url(#{fid})"><animateTransform attributeName="transform" type="translate" '
            f'values="0 0;{drift} 0;0 0" dur="{dur}s" repeatCount="indefinite"/>'
            f'<g transform="translate({x} {y}) scale({s})">{body}{face}</g></g>')


def _confetti(rng, n=16):
    out = []
    bands = [
        lambda: (rng.randint(380, 1540), rng.randint(28, 96)),     # top
        lambda: (rng.randint(200, 1720), rng.randint(988, 1056)),  # bottom
        lambda: (rng.randint(24, 100), rng.randint(220, 900)),     # left
        lambda: (rng.randint(1822, 1896), rng.randint(220, 900)),  # right
    ]
    for k in range(n):
        x, y = bands[k % 4]()
        c = rng.choice(CONF)
        kind = rng.random()
        if kind < 0.45:
            out.append(f'<circle cx="{x}" cy="{y}" r="{rng.randint(7, 13)}" fill="{c}"/>')
        elif kind < 0.75:
            out.append(_sparkle(x, y, rng.randint(14, 22), c))
        else:
            out.append(_heart(x, y, rng.randint(12, 18), c))
    return "".join(out)


def _svg(sid, inner, fid):
    return (f'<svg aria-label="可愛的背景裝飾" width="1920" height="1080" viewBox="0 0 1920 1080" '
            f'style="position:absolute; left:0; top:0;">'
            f'<defs><filter id="{fid}" x="-30%" y="-30%" width="160%" height="180%">'
            f'<feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#7F97C2" flood-opacity="0.35"/></filter></defs>'
            f'{inner}</svg>')


def deco(sid, theme):
    rng = random.Random(sid)
    fid = f"sh-{sid}"
    if theme == "paper":
        return paper_deco(sid, rng)
    a, b = THEMES[theme]
    inner = (f'<circle cx="-40" cy="-60" r="300" fill="{a}" opacity="0.6"/>'
             f'<circle cx="1990" cy="1150" r="340" fill="{b}" opacity="0.6"/>'
             f'<circle cx="1960" cy="60" r="150" fill="{b}" opacity="0.45"/>'
             f'<circle cx="-30" cy="1060" r="170" fill="{a}" opacity="0.45"/>')
    inner += _cloud(250, 58, 0.62, fid, 14, 9) + _cloud(1660, 52, 0.55, fid, -14, 10)
    inner += _confetti(rng)
    return _svg(sid, inner, fid)


def cover_deco(sid):
    rng = random.Random(sid)
    fid = f"sh-{sid}"
    cx, cy = 300, 1150
    arcs = ""
    for r, c in [(330, "#FF8A7A"), (292, "#FFD447"), (254, "#7FD08A"), (216, "#7DBBF0"), (178, "#B9A6F5")]:
        arcs += (f'<path d="M{cx-r} {cy} A{r} {r} 0 0 1 {cx+r} {cy}" stroke="{c}" stroke-width="38" '
                 f'fill="none" stroke-linecap="round"/>')
    inner = ('<circle cx="1990" cy="-40" r="320" fill="#FFD3E3" opacity="0.6"/>'
             '<circle cx="-40" cy="-40" r="220" fill="#BFE2FF" opacity="0.6"/>')
    inner += f'<g opacity="0.9">{arcs}</g>'
    inner += _cloud(640, 1040, 0.8, fid, 12, 9) + _cloud(1700, 990, 0.7, fid, -14, 10) + _cloud(980, 70, 0.6, fid, 16, 11)
    inner += _confetti(rng, 14)
    return _svg(sid, inner, fid)


def paper_deco(sid, rng):
    """Paper-craft diorama: layered paper hills, hanging paper puppets that sway."""
    fid = f"pp-{sid}"
    hills = [
        ("#CDEFD9", "M0 1080 L0 985 Q240 930 480 980 T960 975 T1440 968 T1920 950 L1920 1080 Z"),
        ("#A9E2C2", "M0 1080 L0 1015 Q320 965 640 1012 T1280 1006 T1920 990 L1920 1080 Z"),
        ("#86D3A8", "M0 1080 L0 1045 Q300 1010 700 1046 T1400 1040 T1920 1030 L1920 1080 Z"),
    ]
    inner = "".join(f'<path d="{d}" fill="{c}" filter="url(#{fid})"/>' for c, d in hills)
    # little paper flowers on the hills
    for x in (260, 760, 1180, 1620):
        c = rng.choice(["#FF9EB5", "#FFD447", "#B9A6F5"])
        y = 1050
        inner += (f'<line x1="{x}" y1="{y}" x2="{x}" y2="{y-34}" stroke="#4FA77A" stroke-width="5"/>'
                  f'<g filter="url(#{fid})">' +
                  "".join(f'<circle cx="{x+dx}" cy="{y-40+dy}" r="11" fill="{c}"/>'
                          for dx, dy in [(-11, 0), (11, 0), (0, -11), (0, 11)]) +
                  f'<circle cx="{x}" cy="{y-40}" r="8" fill="#FFF7EA"/></g>')
    # hanging paper sun (left margin)
    sx, sy = 64, 210
    rays = "".join(f'<circle cx="{sx + 44*__import__("math").cos(k*0.785):.0f}" cy="{sy + 44*__import__("math").sin(k*0.785):.0f}" r="12" fill="#FFB627"/>' for k in range(8))
    inner += (f'<g><animateTransform attributeName="transform" type="rotate" values="-6 {sx} 0;6 {sx} 0;-6 {sx} 0" dur="5s" repeatCount="indefinite"/>'
              f'<line x1="{sx}" y1="0" x2="{sx}" y2="{sy-40}" stroke="#B08968" stroke-width="3"/>'
              f'<g filter="url(#{fid})">{rays}<circle cx="{sx}" cy="{sy}" r="34" fill="#FFD447"/>'
              f'<circle cx="{sx-11}" cy="{sy-4}" r="4" fill="#23264A"/><circle cx="{sx+11}" cy="{sy-4}" r="4" fill="#23264A"/>'
              f'<path d="M{sx-9} {sy+8} Q{sx} {sy+17} {sx+9} {sy+8}" stroke="#23264A" stroke-width="3.5" fill="none" stroke-linecap="round"/></g></g>')
    # hanging paper heart (right margin)
    hx, hy = 1856, 240
    inner += (f'<g><animateTransform attributeName="transform" type="rotate" values="5 {hx} 0;-5 {hx} 0;5 {hx} 0" dur="4.6s" repeatCount="indefinite"/>'
              f'<line x1="{hx}" y1="0" x2="{hx}" y2="{hy-30}" stroke="#B08968" stroke-width="3"/>'
              f'<g filter="url(#{fid})">{_heart(hx, hy, 38, "#FF8FAB")}'
              f'<circle cx="{hx-12}" cy="{hy-2}" r="4" fill="#23264A"/><circle cx="{hx+12}" cy="{hy-2}" r="4" fill="#23264A"/>'
              f'<ellipse cx="{hx-22}" cy="{hy+10}" rx="6" ry="4" fill="#FFD3E0"/><ellipse cx="{hx+22}" cy="{hy+10}" rx="6" ry="4" fill="#FFD3E0"/></g></g>')
    # paper clouds (cute faces) in top band
    inner += _cloud(520, 56, 0.5, fid, 12, 9) + _cloud(1420, 62, 0.46, fid, -12, 10)
    # a few sparkles in the top band
    for _ in range(5):
        inner += _sparkle(rng.randint(700, 1300), rng.randint(30, 96), rng.randint(12, 18), rng.choice(["#FFD447", "#FF9EB5", "#7DBBF0"]))
    svg = (f'<svg aria-label="紙藝立體背景" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute; left:0; top:0;">'
           f'<defs><filter id="{fid}" x="-20%" y="-30%" width="140%" height="180%">'
           f'<feDropShadow dx="3" dy="-5" stdDeviation="4" flood-color="#5E7C93" flood-opacity="0.35"/></filter></defs>'
           f'{inner}</svg>')
    return svg
