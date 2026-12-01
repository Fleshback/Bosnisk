"""Gir hvert ord en frekvensrangering (fr=) i data-src/words.src.

Bruk: python3 tools/freqrank.py STI/TIL/bs_50k.txt

Frekvenslisten er FrequencyWords (OpenSubtitles 2018, bosnisk). Den inneholder
bøyde former, så vi ser etter grunnformen og noen vanlige bøyningsformer, og
bruker den beste (laveste) rangeringen. Ord som ikke finnes, får 60000.
"""
import sys, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rank = {}
for i, line in enumerate(open(sys.argv[1], encoding="utf8")):
    w = line.split(" ")[0].strip().lower()
    if w and w not in rank:
        rank[w] = i + 1

def forms(b, t, kv):
    b = b.lower()
    out = {b}
    if t == "n":
        st = kv.get("st", "").lower()
        base = st or (b[:-1] if b[-1:] in "aoe" else b)
        out |= {base + e for e in ("a", "e", "i", "u", "om", "em")}
    elif t == "a":
        f = b
        for e in ("an", "ar", "ak", "ao", "al"):
            if b.endswith(e) and len(b) > 4:
                f = b[:-2] + b[-1:]
        out |= {f + "a", f + "i", f + "e", b + "a", b + "i"}  # ikke -o: kolliderer med adverb (dobro, puno)
    elif t == "v":
        v = b.replace(" se", "")
        out.add(v)
        if v.endswith("ati"):
            s = v[:-3]; out |= {s + "am", s + "aš", s + "a", s + "ao", s + "ala", s + "aj"}
        elif v.endswith("jeti"):
            s = v[:-4]; out |= {s + "im", s + "i", s + "io", s + "jela"}
        elif v.endswith("iti"):
            s = v[:-3]; out |= {s + "im", s + "i", s + "io", s + "ila"}
        elif v.endswith("ći"):
            s = v[:-2]; out |= {s + "đem", s + "de", s + "šao", s + "šla"}
        elif v.endswith("ti"):
            s = v[:-2]; out |= {s + "m", s + "o", s + "la"}
    return out

# Ord som skrives likt som et mye vanligere ord, får en manuell rangering
OVERRIDE = {"so": 3000, "tim": 3000, "te": 2000, "radi": 2500, "par": 1500, "pod": 1200, "pravo": 900, "vrat": 2500, "radio": 1500, "buditi": 3000}

p = os.path.join(ROOT, "data-src", "words.src")
lines = open(p, encoding="utf8").read().split("\n")
for i, l in enumerate(lines):
    parts = [x.strip() for x in l.split(" ; ")]
    if len(parts) < 3:
        continue
    parts = [x for x in parts if not x.startswith("fr=")]
    b, t = parts[0], parts[2].split(":")[0]
    kv = dict(x.split("=", 1) for x in parts[3:] if "=" in x)
    if " " in b.replace(" se", ""):  # uttrykk: bruk det sjeldneste ordet
        r = 300 + 4 * max(rank.get(w.strip(",?!.").lower(), 60000) for w in b.split())
    else:
        r = min(rank.get(f, 60000) for f in forms(b, t, kv))
    r = OVERRIDE.get(b, r)
    lines[i] = " ; ".join(parts) + " ; fr=%d" % min(r, 60000)
open(p, "w", encoding="utf8").write("\n".join(lines))
print("rangert", sum(1 for l in lines if " ; fr=" in l), "ord")
