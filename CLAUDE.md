# Bosnisk – notater for Claude

Les denne før du gjør endringer. Svar brukeren på **norsk**.

## Hva appen er

En mobilapp for å lære bosnisk (ijekavisk standard), med forklaringer på norsk.
Brukeren (Alexander) lærer bosnisk, bruker Android/Chrome og vil dele appen med
venner. Han liker å diskutere funksjoner før de bygges, og gir ofte mange små
endringsønsker etter hverandre.

To versjoner bygges fra samme kode:

- **Offline-versjonen** (PWA): `docs/` → https://fleshback.github.io/Bosnisk/
  (GitHub Pages fra `main` / `docs`). Lagrer bare lokalt.
- **Claude-versjonen** (artifact): `index.html` i roten, publisert som en privat
  artifact på https://claude.ai/artifact/GMtouvCAAgrGQc3Eos81hY med
  kapabilitetene `db`, `user`, `sample` og `downloads` (synk til Claude-kontoen,
  Claude-knapper, nedlasting av sikkerhetskopi). Oppdater den ved å publisere
  `index.html` med `url` satt til lenken over, og `files` for `words.json` og
  `lessons.json` når de er endret.

## Bygg og test (alltid før push)

```
python3 tools/convert.py data-src/words.src words.json   # når ordlisten er endret
python3 tools/assemble.py                                # lager index.html
python3 tools/build_offline.py                           # lager docs/
node tools/tests/smoke.js                                # røyktest (Playwright/Chromium)
```

Se `README.md` for filoversikt og `docs-dev/engelsk-versjon.md` for planen for
en engelsk versjon og for portrettet av Slobodan i animasjonen.

**Ordlisten:** ID-en til et ord er linjenummeret i `data-src/words.src`. Flytt eller
slett aldri linjer, da mister brukerne fremgang. Nye ord legges til på slutten;
et ord som må fjernes, byttes ut på samme linje.

## Beslutninger som er tatt (ikke endre uten å spørre)

**Ordkort**
- FSRS-4.5 med standardvekter, fire knapper (Igjen/Vanskelig/Bra/Lett), læringssteg 1 og 10 min.
- To kort per ord (bosnisk→norsk først, norsk→bosnisk dagen etter), pluss luke-kort
  («ord i sammenheng») når et substantiv har intervall ≥ 7 dager, høyst 5 nye per dag.
- Substantiv: trykk M / Ž / S for å snu kortet. Feil kjønn sperrer Bra og Lett.
- 15 nye ord per dag, knappen «Lær 10 nye ord til». Dagen bytter klokka 04.
- Nye ord: egne ord først, så tallene under 1000 og ordenstallene 1.–5. i naturlig
  rekkefølge, så etter frekvens (`fr=`). Annenhver nye ord er et substantiv.
- Tallene jedan–deset (og dvije) settes på pause når intervallet er ≥ 21 dager.
- Småord (`lk=`) er låst til leksjonen deres er gjort (minst 5 setninger).
- Vanskelige ord: 8 glipp eller 4 kjønnsfeil.
- Etter Igjen/Vanskelig vises alltid et annet kort hvis det finnes; pause bare når
  ett eneste kort er igjen.
- Eksempeloversettelsen er skjult bak «Vis oversettelse». Uthevede ord i setninger
  vises i **fet skrift uten bakgrunnsfarge**.

**Setninger og grammatikk**
- Leksjon 0–7 (presens, biti/adjektiv, akkusativ, lokativ, perfektum, futurum,
  genitiv, instrumental). 8–13 er planlagt (dativ, aspekt, imperativ/vokativ,
  kondisjonal, klitikker, flertall).
- Brikker med feilsvar i andre kasus; «Skriv selv» og «Jeg kan den» som valg.
- Tre nivåer som justeres automatisk; blandede kasus fra leksjon 3; «Blandet repetisjon».
- Tidsmåling per setning; feilforklaringer som sier hva brukerens svar betyr.
- Knappen «Rar setning? Ikke lag denne igjen» blokkerer kombinasjoner.
- Brukerens kjønn spørres om ved første oppstart og styrer «jeg»-formene.

**Annet**
- Paletter: Neretva (standard), Baščaršija, Crvena. Kjønnsfarger: dempet brun (M),
  dempet grålilla (Ž), grå (S). Grønn/rød for riktig/feil.
- Forsiden: hilsen på bosnisk med skjult oversettelse. Fordeling: 1/10 svært høflig,
  1/11 faktum om Balkan/språket, 1/3 nøktern hyggelig, resten komisk fornærmelse
  (gjerne basert på fremgangen). **Ingen svært grove hilsener** (brukeren ba om å fjerne dem).
- Forsiden: tegnefilm på 40 s der Tito og Vučić enten slåss (koreografi i `BEATS`) eller har
  en dansebattle med boombox (`dance()`: Tito breakdancer, Vučić gjør electric boogie), valgt tilfeldig hver runde (50/50). Midtpunktet
  mellom dem er på 42 % av bredden. Figurer med ledd, figurer med ledd, ansikter fra
  `assets/`). Hvert 30. sekund går en gjest (Slobodan) inn fra høyre, drikker av en liten kopp (i dansescenen danser han
  charleston i stedet) og blir så «huket ut» til høyre med vaudeville-kroken (ferdig; bare portrettet mangler). **Lag aldri en scene der gjesten dør, faller om eller drikker gift.**
  Det er avtalt med brukeren.
- Ved oppstart: portrett av Tito eller Vučić (speilvendt) i 1,1 s, ett enkelt blink (ikke flere blink
  på rad, av hensyn til epilepsi).
- «Rapporter feil til Alexander» i redigeringsvisningen sender en SMS uten mottaker
  (brukeren velger selv). **Legg aldri inn telefonnummer eller e-post: repoet er offentlig.**
- App-ikonet lages fra `assets/icon-source.png`.

## Arbeidsmåte

- Bygg og kjør røyktesten før hver push. Si ærlig fra om noe ikke er testet.
- Push til `main` når brukeren har bedt om endringen (GitHub Pages bygger derfra),
  og publiser Claude-versjonen på nytt etterpå.
- Hold svarene korte og konkrete; brukeren leser på mobil.
- Brukeren har Pro-abonnement og er opptatt av å ikke bruke opp kvoten unødig.
  Foreslå en ny økt når samtalen blir veldig lang.

## Kjente svakheter

- Generatoren kan av og til lage litt stive setninger («Jeg jobber på jobb»-typen er fjernet,
  men andre kan dukke opp). Brukeren kan blokkere dem med «Rar setning».
- Noen få norske oversettelser i luke-kortene er stive («Det er ingen tid»).
- 43 ord finnes ikke i frekvenslisten og kommer sist.
- Dialogene og leksjon 7 bruker noen ord som ikke er i ordlisten (prodavnica, novčanik,
  olovka, šećer, putovati).
