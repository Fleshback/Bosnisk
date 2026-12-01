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

# Ikoner
from PIL import Image, ImageDraw, ImageFont

def icon(size, maskable=False):
    img = Image.new("RGBA", (size, size), (22, 105, 96, 255))
    d = ImageDraw.Draw(img)
    if not maskable:
        img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 0.22), fill=(22, 105, 96, 255))
    font = None
    for cand in ("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", "/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf"):
        if os.path.exists(cand):
            font = ImageFont.truetype(cand, int(size * (0.40 if maskable else 0.48)))
            break
    if font is None:
        font = ImageFont.load_default()
    text = "Bs"
    box = d.textbbox((0, 0), text, font=font)
    w, h = box[2] - box[0], box[3] - box[1]
    d.text(((size - w) / 2 - box[0], (size - h) / 2 - box[1] - size * 0.02), text, font=font, fill=(252, 251, 248, 255))
    # liten strek under, som brua i Mostar
    y = size * 0.70 if not maskable else size * 0.66
    d.arc([size * 0.30, y - size * 0.06, size * 0.70, y + size * 0.10], start=200, end=340, fill=(205, 228, 221, 255), width=max(2, size // 40))
    return img

icon(192).save(os.path.join(DOCS, "icon-192.png"))
icon(512).save(os.path.join(DOCS, "icon-512.png"))
icon(512, maskable=True).save(os.path.join(DOCS, "icon-maskable-512.png"))
open(os.path.join(DOCS, ".nojekyll"), "w").close()
print("docs/ bygget, versjon", version)
