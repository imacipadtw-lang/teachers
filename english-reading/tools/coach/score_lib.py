"""Reading-score ("朗讀譜") markup parser shared by the analysis and build scripts."""
import re, json
def parse(m):
    """-> tokens [{t:'word'|'pause', text, w(normalised), stress 0/1/2, tone '', pause 1|2}]"""
    out = []
    for raw in m.split(" "):
        if raw in ("/", "//"):
            out.append({"t": "pause", "n": len(raw)}); continue
        tone = ""
        if raw and raw[-1] in "↗↘": tone, raw = raw[-1], raw[:-1]
        stress = 0
        mm = re.match(r"^(\*{1,2})(.+?)\1(.*)$", raw)
        if mm: stress, raw = len(mm.group(1)), mm.group(2) + mm.group(3)
        out.append({"t": "word", "text": raw, "w": re.sub(r"[^a-z']", "", raw.lower().replace("’", "'")), "stress": stress, "tone": tone})
    return out
def plain(m): return " ".join(t["text"] for t in parse(m) if t["t"] == "word")
def load(path, stories_path=__import__("os").path.join(__import__("os").path.dirname(__import__("os").path.abspath(__file__)), "stories.json")):
    sc = json.load(open(path, encoding="utf-8")); st = json.load(open(stories_path, encoding="utf-8"))[sc["story"] - 1]
    flat = [(pi, si, en, zh) for pi, p in enumerate(st["paragraphs"]) for si, (en, zh) in enumerate(p)]
    assert plain(sc["title"]["m"]) == st["title"], (plain(sc["title"]["m"]), st["title"])
    assert len(flat) == len(sc["sents"])
    for (pi, si, en, zh), s in zip(flat, sc["sents"]):
        assert plain(s["m"]) == en, (plain(s["m"]), en)
        s.update(p=pi, s=si, en=en, zh=zh, tok=parse(s["m"]))
    sc["title"].update(en=st["title"], zh=st["title_zh"], tok=parse(sc["title"]["m"]))
    return sc, st
if __name__ == "__main__":
    sc, st = load("score2.json")
    n = sum(1 for s in sc["sents"] for t in s["tok"] if t["t"] == "word")
    print("score matches the original text word for word:", len(sc["sents"]), "sentences,", n, "words,",
          sum(1 for s in sc["sents"] for t in s["tok"] if t["t"] == "word" and t["stress"]), "stressed,",
          sum(1 for s in sc["sents"] for t in s["tok"] if t["t"] == "pause"), "marked pauses")
