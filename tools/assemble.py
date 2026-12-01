"""Setter sammen index.html (Claude-versjonen) fra tools/extra.css og tools/script.js.

Bruk: python3 tools/assemble.py   (kjøres fra roten av repoet)
"""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOOLS = os.path.join(ROOT, "tools")

src = open(os.path.join(ROOT, "index.html"), encoding="utf8").read()
head, after = src.split("<style>", 1)
css = after.split("</style>", 1)[0]
extra = open(os.path.join(TOOLS, "extra.css"), encoding="utf8").read()
first = extra.splitlines()[0]
if first in css:  # fjern forrige utgave av extra.css
    css = css.split(first, 1)[0]
markup = src.split("</style>", 1)[1].split("<script>", 1)[0]
import datetime
script = open(os.path.join(TOOLS, "script.js"), encoding="utf8").read().replace("__APPVER__", datetime.datetime.now().strftime("%Y-%m-%d %H:%M"))
fight = open(os.path.join(TOOLS, "splash-images.js"), encoding="utf8").read() + open(os.path.join(TOOLS, "fight-heads.js"), encoding="utf8").read() + open(os.path.join(TOOLS, "fight.js"), encoding="utf8").read()
out = head + "<style>" + css + extra + "</style>" + markup + "<script>\n" + fight + script + "</script>\n"
open(os.path.join(ROOT, "index.html"), "w", encoding="utf8").write(out)
print("index.html:", len(out), "tegn")
