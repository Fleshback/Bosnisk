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
<meta name="theme-color" content="#166960">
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
    "theme_color": "#166960",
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

# Ikoner: en burek (snurret paibakst) som ser ut som en bæsj
from PIL import Image, ImageDraw

TEAL = (22, 105, 96, 255)

def icon(size, maskable=False):
    S = 1024  # tegn stort og skaler ned for jevne kanter
    img = Image.new("RGBA", (S, S), TEAL if maskable else (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if not maskable:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=TEAL)
    k = 0.78 if maskable else 0.92          # maskerbare ikoner må holde seg innenfor midten
    o = S * (1 - k) / 2
    def X(v): return o + v * S * k
    def box(x0, y0, x1, y1): return [X(x0), X(y0), X(x1), X(y1)]
    # tallerken
    d.ellipse(box(0.10, 0.74, 0.90, 0.90), fill=(236, 233, 224, 255))
    d.ellipse(box(0.16, 0.76, 0.84, 0.87), fill=(214, 209, 196, 255))
    dark, mid, light, flake = (122, 74, 26, 255), (184, 120, 44, 255), (226, 170, 82, 255), (150, 92, 30, 255)
    tiers = [(0.18, 0.56, 0.82, 0.80), (0.26, 0.42, 0.74, 0.62), (0.34, 0.30, 0.66, 0.47)]
    for (x0, y0, x1, y1) in tiers:
        d.ellipse(box(x0, y0 + 0.025, x1, y1 + 0.025), fill=dark)   # skygge
        d.ellipse(box(x0, y0, x1, y1), fill=mid)
        d.ellipse(box(x0 + 0.05, y0 + 0.02, x1 - 0.12, y1 - 0.09), fill=light)  # glans
        w = (x1 - x0)
        for i in range(3):  # flak i deigen
            yy = y0 + (y1 - y0) * (0.45 + i * 0.15)
            d.arc(box(x0 + w * 0.08, yy - 0.05, x1 - w * 0.08, yy + 0.05), start=20, end=160, fill=flake, width=int(S * 0.008))
    # krøllete tupp på toppen
    d.ellipse(box(0.40, 0.215, 0.62, 0.355), fill=dark)
    d.ellipse(box(0.40, 0.19, 0.62, 0.33), fill=mid)
    d.ellipse(box(0.43, 0.20, 0.54, 0.27), fill=light)
    d.polygon([(X(0.43), X(0.25)), (X(0.60), X(0.25)), (X(0.55), X(0.13))], fill=mid)
    d.arc(box(0.47, 0.07, 0.61, 0.19), start=150, end=330, fill=mid, width=int(S * 0.045))
    d.ellipse(box(0.465, 0.115, 0.505, 0.155), fill=mid)
    return img.resize((size, size), Image.LANCZOS)

icon(192).save(os.path.join(DOCS, "icon-192.png"))
icon(512).save(os.path.join(DOCS, "icon-512.png"))
icon(512, maskable=True).save(os.path.join(DOCS, "icon-maskable-512.png"))
open(os.path.join(DOCS, ".nojekyll"), "w").close()
print("docs/ bygget, versjon", version)
