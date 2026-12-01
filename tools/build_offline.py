"""Bygger offline-versjonen (installerbar nettapp) i docs/ fra index.html.

Bruk: python3 tools/build_offline.py   (kjøres fra roten av repoet, etter assemble.py)

docs/ publiseres med GitHub Pages eller en annen statisk vert. Appen lagres
på enheten av en service worker og virker uten nett etter første besøk.
"""
import hashlib, json, os, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(ROOT, "docs")
os.makedirs(DOCS, exist_ok=True)

page = open(os.path.join(ROOT, "index.html"), encoding="utf8").read()
for f in ("words.json", "lessons.json"):
    shutil.copy(os.path.join(ROOT, f), os.path.join(DOCS, f))

h = hashlib.sha256()
h.update(page.encode("utf8"))
h.update(open(os.path.abspath(__file__), "rb").read())  # ikonendringer gir ny versjon
for f in ("words.json", "lessons.json"):
    h.update(open(os.path.join(DOCS, f), "rb").read())
version = h.hexdigest()[:10]

# Claude-artifacts får et dokumentskjelett automatisk. Her lager vi det selv,
# med samme lille grunnstil, pluss manifest, ikoner og service worker.
head = """<!doctype html>
<html lang="nb">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#3A3A38">
<meta name="description" content="Lær bosnisk med ordkort, setninger og muntlig oversettelse.">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png" type="image/png">
<link rel="apple-touch-icon" href="icon-192.png">
<style>
:root { color-scheme: light; padding-top: env(safe-area-inset-top, 0px); padding-bottom: env(safe-area-inset-bottom, 0px); }
body { margin: 0; font: 14px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
img { max-width: 100%; }
[hidden] { display: none !important; }
</style>
</head>
<body>
"""
sw_reg = """<script>
(function () {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("sw.js").then(function (reg) {
      reg.addEventListener("updatefound", function () {
        var w = reg.installing; if (!w) return;
        w.addEventListener("statechange", function () {
          if (w.state === "installed" && navigator.serviceWorker.controller) {
            var b = document.createElement("div");
            b.setAttribute("style", "position:fixed;left:50%;transform:translateX(-50%);top:calc(12px + env(safe-area-inset-top,0px));z-index:40;background:var(--fg);color:var(--bg);padding:10px 14px;border-radius:10px;font:500 .9rem var(--font-ui);display:flex;gap:10px;align-items:center;max-width:calc(100% - 32px)");
            b.innerHTML = "<span>Ny versjon er klar.</span>";
            var btn = document.createElement("button"); btn.textContent = "Oppdater";
            btn.setAttribute("style", "border:0;border-radius:8px;padding:6px 10px;background:var(--accent);color:var(--accent-ink);font:600 .85rem var(--font-ui);cursor:pointer");
            btn.onclick = function () { location.reload(); };
            b.appendChild(btn); document.body.appendChild(b);
          }
        });
      });
    }).catch(function () {});
  });
})();
</script>
"""
open(os.path.join(DOCS, "index.html"), "w", encoding="utf8").write(head + page + sw_reg + "</body>\n</html>\n")

manifest = {
    "name": "Bosnisk",
    "short_name": "Bosnisk",
    "description": "Lær bosnisk med ordkort, setninger og muntlig oversettelse.",
    "lang": "nb",
    "start_url": "./",
    "scope": "./",
    "display": "standalone",
    "orientation": "portrait",
    "background_color": "#E4E1D8",
    "theme_color": "#3A3A38",
    "icons": [
        {"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
        {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"},
        {"src": "icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
    ],
}
open(os.path.join(DOCS, "manifest.webmanifest"), "w", encoding="utf8").write(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")

sw = """// Service worker for Bosnisk. Versjonen endres automatisk ved hvert bygg.
const VERSION = "%s";
const CACHE = "bosnisk-" + VERSION;
const FONTS = "bosnisk-fonts";
const FILES = ["./", "index.html", "words.json", "lessons.json", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== FONTS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  // Skrifttyper fra Google Fonts: bruk lagret kopi, hent i bakgrunnen.
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.open(FONTS).then(async (c) => {
      const hit = await c.match(e.request);
      const net = fetch(e.request).then((r) => { if (r.ok || r.type === "opaque") c.put(e.request, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (url.origin !== self.location.origin) return;
  // Appens egne filer: lagret kopi først, nettet som reserve.
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});
""" % version
open(os.path.join(DOCS, "sw.js"), "w", encoding="utf8").write(sw)

# Ikoner: en brutalistisk fremstilling av Tito i profil, som et betongmonument
from PIL import Image, ImageDraw

CONCRETE = (150, 148, 140, 255)

def icon(size, maskable=False):
    S = 1024  # tegn stort og skaler ned for jevne kanter
    img = Image.new("RGBA", (S, S), CONCRETE)
    d = ImageDraw.Draw(img)
    # forskalingsmerker i betongen
    for i in range(1, 12):
        y = int(S * i / 12)
        d.line([(0, y), (S, y)], fill=(136, 134, 126, 255), width=int(S * 0.006))
    k = 0.80 if maskable else 0.96
    o = S * (1 - k) / 2
    def P(pts): return [(o + x * S * k, o + y * S * k) for x, y in pts]
    dark, shade, face, light, red = (52, 52, 50, 255), (92, 91, 86, 255), (186, 184, 176, 255), (214, 212, 204, 255), (170, 34, 28, 255)
    # skuldre og uniform: en tung blokk
    d.polygon(P([(0.10, 1.02), (0.18, 0.80), (0.40, 0.72), (0.70, 0.72), (0.90, 0.82), (0.96, 1.02)]), fill=dark)
    d.polygon(P([(0.40, 0.72), (0.70, 0.72), (0.66, 0.82), (0.44, 0.84)]), fill=shade)  # krage
    # nakke
    d.polygon(P([(0.42, 0.60), (0.64, 0.56), (0.66, 0.74), (0.42, 0.76)]), fill=shade)
    # hode i profil mot venstre, i harde flater
    head = [(0.36, 0.24), (0.33, 0.35), (0.26, 0.45), (0.32, 0.48), (0.30, 0.53), (0.33, 0.61), (0.46, 0.66), (0.62, 0.60), (0.70, 0.44), (0.70, 0.30), (0.62, 0.19), (0.48, 0.16)]
    d.polygon(P(head), fill=face)
    d.polygon(P([(0.36, 0.24), (0.33, 0.35), (0.42, 0.34), (0.46, 0.22)]), fill=light)      # panne
    d.polygon(P([(0.33, 0.35), (0.26, 0.45), (0.32, 0.48), (0.38, 0.40)]), fill=light)      # nese
    d.polygon(P([(0.38, 0.40), (0.48, 0.44), (0.47, 0.62), (0.33, 0.61), (0.30, 0.53), (0.32, 0.48)]), fill=(166, 164, 156, 255))  # kinn
    d.polygon(P([(0.47, 0.63), (0.62, 0.60), (0.64, 0.54), (0.48, 0.56)]), fill=shade)      # kjeve i skygge
    d.polygon(P([(0.35, 0.33), (0.44, 0.33), (0.44, 0.36), (0.35, 0.36)]), fill=dark)       # tungt øyenbryn
    d.polygon(P([(0.58, 0.38), (0.64, 0.38), (0.65, 0.50), (0.59, 0.50)]), fill=shade)      # øre
    # bakoverstrøket hår som en betongplate
    d.polygon(P([(0.35, 0.25), (0.42, 0.14), (0.60, 0.12), (0.72, 0.21), (0.73, 0.38), (0.64, 0.30), (0.50, 0.24)]), fill=dark)
    for t in (0.16, 0.20, 0.24):
        d.line(P([(0.44, t + 0.01), (0.70, t + 0.06)]), fill=shade, width=int(S * 0.008))
    # rød stjerne på kragen
    import math
    cx, cy, R, r = 0.55, 0.78, 0.045, 0.019
    star = []
    for j in range(10):
        a = -math.pi / 2 + j * math.pi / 5
        rad = R if j % 2 == 0 else r
        star.append((cx + rad * math.cos(a), cy + rad * math.sin(a)))
    d.polygon(P(star), fill=red)
    if not maskable:  # avrundede hjørner
        mask = Image.new("L", (S, S), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=255)
        img.putalpha(mask)
    return img.resize((size, size), Image.LANCZOS)

icon(192).save(os.path.join(DOCS, "icon-192.png"))
icon(512).save(os.path.join(DOCS, "icon-512.png"))
icon(512, maskable=True).save(os.path.join(DOCS, "icon-maskable-512.png"))
open(os.path.join(DOCS, ".nojekyll"), "w").close()
print("docs/ bygget, versjon", version)
