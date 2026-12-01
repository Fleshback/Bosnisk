# Bosnisk

En mobilapp for å lære bosnisk (ijekavisk standard), med forklaringer på norsk.

## Innhold

- **Ordkort** med FSRS-repetisjon (samme metode som Anki), kjønnstrening (M / Ž / S), vanskelige ord og kort med ord i sammenheng.
- **Setninger** med brikker: leksjon 0–7 (presens, biti og adjektiv, akkusativ, lokativ, perfektum, futurum, genitiv, instrumental), en setningsgenerator med tre nivåer og forklaringer på feil.
- **Muntlig oversettelse**, **dialoger**, **bøyningsdrill** og **egne setninger** (rettes av Claude).
- **Kasusoversikt** og **unntaksoversikt**.

## Filer

| Fil | Hva den er |
|---|---|
| `index.html` | Selve appen (HTML, CSS og JavaScript i én fil) |
| `words.json` | Ordlisten (1504 ord) |
| `lessons.json` | Leksjoner, navn, kasus, unntak, dialoger og bøyningstabeller |
| `data-src/words.src` | Kilden til ordlisten, ett ord per linje |
| `tools/script.js`, `tools/extra.css` | Kildekoden som settes inn i `index.html` |
| `tools/convert.py` | Lager `words.json` fra `data-src/words.src` |
| `tools/tag.py` | Merker småord og unntak i ordlisten |
| `tools/freqrank.py` | Gir hvert ord en frekvensrangering (fr=) fra en frekvensliste |
| `tools/assemble.py` | Setter sammen `index.html` fra kildekoden |
| `tools/build_offline.py` | Bygger offline-versjonen i `docs/` |
| `docs/` | Offline-versjonen (installerbar nettapp) |
| `assets/icon-source.png` | Kildebildet til app-ikonet |
| `tools/tests/smoke.js` | Røyktest med Playwright: kjør `node tools/tests/smoke.js` etter bygg |
| `CLAUDE.md` | Notater for Claude: beslutninger, arbeidsmåte og ting som ikke skal lages |
| `docs-dev/` | Planer for videre arbeid |

## To versjoner

**Claude-versjonen** (`index.html` i roten) kjører som en Claude-artifact. Den synkroniserer fremgangen til Claude-kontoen og har Claude-funksjonene (retting og forklaringer).

**Offline-versjonen** (`docs/`) er en installerbar nettapp. Den virker uten nett og uten innlogging, men fremgangen lagres bare på enheten, og Claude-funksjonene er skjult. Fremgang flyttes mellom versjonene med en sikkerhetskopi (Mer → Sikkerhetskopi).

### Bygge

Kjør fra roten av repoet etter endringer i `tools/script.js` eller `tools/extra.css`:

```
python3 tools/assemble.py        # lager index.html
python3 tools/build_offline.py   # lager docs/ med service worker, manifest og ikoner
```

### Publisere offline-versjonen

`docs/` kan publiseres med GitHub Pages (Settings → Pages → Deploy from a branch → `main` og `/docs`) eller en annen statisk vert som Netlify eller Cloudflare Pages. Åpne adressen i Chrome på telefonen og velg **Installer app**.

## Ingen hemmeligheter i repoet

Appen bruker ingen API-nøkler. `.gitignore` holder `.env`-filer, nøkler og sikkerhetskopier av fremgangen ute av repoet.
