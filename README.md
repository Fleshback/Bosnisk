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
| `words.json` | Ordlisten (514 ord) |
| `lessons.json` | Leksjoner, navn, kasus, unntak, dialoger og bøyningstabeller |
| `data-src/words.src` | Kilden til ordlisten, ett ord per linje |
| `tools/script.js`, `tools/extra.css` | Kildekoden som settes inn i `index.html` |
| `tools/convert.py` | Lager `words.json` fra `data-src/words.src` |
| `tools/tag.py` | Merker småord og unntak i ordlisten |
| `tools/assemble.py` | Setter sammen `index.html` fra kildekoden |

## Kjøre appen

Appen er i dag laget for å kjøre som en Claude-artifact. Der får den synkronisering til Claude-kontoen og Claude-funksjonene (retting og forklaringer).

Den kan også åpnes fra en vanlig webserver, for eksempel GitHub Pages. Da lagres fremgangen bare i nettleseren, og Claude-funksjonene er skjult. En egen offline-versjon (installerbar app) kommer senere.

## Ingen hemmeligheter i repoet

Appen bruker ingen API-nøkler. `.gitignore` holder `.env`-filer, nøkler og sikkerhetskopier av fremgangen ute av repoet.
