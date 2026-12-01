# Plan: engelsk versjon av Bosnisk

Denne planen er skrevet for en ny Claude-økt med repoet `Fleshback/Bosnisk`.
Les hele før du begynner. Svar brukeren på norsk.

## Mål

En engelsk versjon av appen, der alt som i dag står på norsk, står på engelsk.
Begge versjonene skal bygges fra **samme kode og samme data**, slik at alle
fremtidige endringer automatisk havner i begge.

- Norsk offline-versjon: `docs/` → https://fleshback.github.io/Bosnisk/ (som i dag)
- Engelsk offline-versjon: `docs/en/` → https://fleshback.github.io/Bosnisk/en/
- Claude-versjonen (artifact) finnes i dag på norsk. Spør brukeren om den
  engelske også skal publiseres som en egen artifact.

## Slik er prosjektet bygget i dag

| Fil | Innhold |
|---|---|
| `data-src/words.src` | Ordlisten, ett ord per linje: `bosnisk ; norsk ; type[:kjønn] ; nøkkel=verdi …` |
| `tools/convert.py` | `words.src` → `words.json` (ID = linjenummer, ikke flytt linjer!) |
| `tools/tag.py` | Merker småord (`lk=`) og unntak (`ux=`) |
| `tools/freqrank.py` | Frekvensrangering (`fr=`) fra FrequencyWords `bs_50k.txt` (OpenSubtitles 2018). Filen ligger ikke i repoet: last ned fra `https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/bs/bs_50k.txt` |
| `lessons.json` | Leksjoner, kasus, unntak, navn, dialoger, bøyningstabeller m.m. |
| `tools/script.js` | All appkode (én IIFE) |
| `tools/extra.css` | Tilleggsstiler |
| `tools/fight.js`, `tools/fight-heads.js`, `tools/splash-images.js` | Animasjonen på forsiden og blinket ved oppstart (bilder som data-URI) |
| `tools/assemble.py` | Setter sammen `index.html` (Claude-versjonen) fra kildene over |
| `tools/build_offline.py` | Lager `docs/` med service worker, manifest og ikoner |

Bygg alltid slik etter endringer:

```
python3 tools/convert.py data-src/words.src words.json   # bare hvis ordlisten er endret
python3 tools/assemble.py
python3 tools/build_offline.py
```

Viktige felt i `words.src`: `n` (norsk betydning), `ex` (eksempel `bosnisk|norsk`),
`cx` (kontekstsetning for småord), `nt` (merknad), `nd`/`ndir` (norsk form brukt
i setningsgeneratoren, f.eks. «i huset» / «til huset»), `nb` (norsk bestemt form),
`asp`, `k`, `pl`, `ek`, `cat`, `prep`, `an`, `ns`, `st`, `pt`, `lk`, `ux`, `fr`, `hk`.

## Fremgangsmåte

### 1. Engelske data ved siden av de norske

Legg engelske felt til i stedet for å lage egne filer, så alt holdes samlet:

- `words.src`: nye nøkler `en=` (betydning), `exen=` (engelsk oversettelse av
  eksempelet, bare den engelske halvdelen), `cxen=`, `nten=`, `nden=`,
  `ndiren=`, `nben=`. Legg dem til på slutten av hver linje, aldri flytt linjer.
- `lessons.json`: legg til engelske felt ved siden av de norske, f.eks.
  `title_en`, `sub_en`, `intro_en`, og for hver setning `no_en` og `x_en`.
  Det samme for `cases`, `exceptions`, `dialogs` (tredje element per linje,
  og spørsmål/svar), `names[].o`, `ownPrompts`, `counts`, `nums`,
  `transport`, `under`, `adjs` (`n`), `verbs` (`ni`, `np`, `npa`, `npp`, `op`).
- I appkoden: en liten hjelper `L(obj, "felt")` som returnerer `obj.felt_en`
  eller `obj.felten` når `LANG === "en"`, ellers den norske verdien.

Det er rundt 1500 ord og 1500 eksempler å oversette. Gjør det i omganger på
200–300 ord, skriv dem til midlertidige filer og flett dem inn med et lite
Python-skript (slik eksempelsetningene ble laget).

### 2. Grensesnittekst

Samle all synlig tekst i `tools/script.js` i en tabell:

```js
var LANG = "__LANG__"; // settes av byggeskriptet: "nb" eller "en"
var STR = { nb: { start_cards: "Start ordkort", … }, en: { start_cards: "Start flashcards", … } };
function T(k) { return (STR[LANG] && STR[LANG][k]) || STR.nb[k] || k; }
```

Gå gjennom alle `view.innerHTML`-strenger, `toast(...)`, rapporter, statistikk,
innstillinger, feilmeldinger, Claude-promptene (be Claude svare på engelsk og
forklare for en engelskspråklig elev) og `TAGN`, `TYPE`, `GN`, `CASEN`.
Dato: bruk `"en-GB"` i stedet for `"nb-NO"`.

### 3. Setningsgeneratoren på engelsk

Generatoren (`compose`, `GENOLD`, `FOCUS`, `genNum`, `genNema`, `clozeFor`)
bygger den norske setningen med norsk ordstilling og norske verbformer. Lag en
egen engelsk variant av den delen som lager `no`-teksten:

- Presens: «I work», «she works» (3. person -s), nekting «I don't work»,
  spørsmål «Do you work?».
- Perfektum: preteritum «I worked», nekting «I didn't work».
  Bosnisk perfektum oversettes til engelsk preteritum.
- Futurum: «I will work», «I won't work».
- «Det er ingen …» blir «There is no …», «Vi snakker om …» blir «We are
  talking about …», «Jeg går med …» blir «I'm going with …».
- Adjektiv i flertall endres ikke på engelsk (`ADJPL` trengs ikke).

Det bosniske svaret og sjekken av rekkefølge (`parts`, `accepts`) er de samme
for begge språk. Bare oversettelsen endres.

### 4. Hilsener, fakta og feilforklaringer

- `greeting()`: alle hilsenene har en norsk oversettelse. Lag engelske i stedet
  for norske når `LANG === "en"`, med samme tone (komisk fornærmende, nøktern
  positiv, svært høflig, fakta). Ingen svært grove hilsener (brukeren har
  bedt om å fjerne dem).
- `FACTS`: oversett den norske halvdelen.
- `diagnose()` og `effect()`: oversett forklaringene.

### 5. Bygg

- `tools/assemble.py`: ta et argument for språk og erstatt `__LANG__`.
  Lag `index.html` (norsk) og `index-en.html` (engelsk).
- `tools/build_offline.py`: bygg både `docs/` og `docs/en/`. Gi den engelske
  egen `manifest.webmanifest` (`name`: «Bosnian», `lang`: «en»), egen
  service worker med eget cache-navn (f.eks. `bosnisk-en-…`) og `scope: "./"`,
  slik at de to versjonene ikke deler cache.
- Lagring: bruk egen `localStorage`-nøkkel for den engelske versjonen
  (f.eks. `bosnisk.en.v1`) hvis begge kan ligge på samme domene, så
  fremgangen ikke blandes. Synkronisering i Claude-versjonen bruker allerede
  egne dokumenter per artifact.

### 6. Test

Test med Playwright (Chromium er forhåndsinstallert) før du publiserer:

- Begge språk laster uten feil i konsollen.
- Generatoren: lag 400+ setninger per språk og sjekk at `itemAccepts(it, itemAnswer(it))`
  er sann for alle, og at den engelske teksten ser naturlig ut.
- Ordkort, setningsøkt, muntlig, drill, dialoger og rapporter virker på engelsk.
- Offline: last siden, sett nettleseren offline, last på nytt.

### 7. Publiser

Commit og push til `main` (GitHub Pages bygger fra `main` / `docs`).
Publiser Claude-versjonen på nytt hvis brukeren vil.

## Portrettet av Slobodan

Brukeren sender et portrett. Lag ansiktet slik de andre ble laget:

1. Lagre bildet som `assets/fight-praljak-source.png`.
2. Klipp et kvadrat rundt ansiktet, skaler til 180×180 og lagre som JPEG.
   Se kodeblokken i git-historikken for `tools/fight-heads.js` (commit
   «Tegnefilm på forsiden»). Ansiktet skal være midt i kvadratet, med litt
   hår over.
3. Legg det til i `tools/fight-heads.js` som `FIGHT_HEADS.praljak`.
   `tools/fight.js` bruker det automatisk (`featherFace(FIGHT_HEADS.praljak, "c")`),
   og det tegnede plassholderhodet forsvinner.
4. Sjekk med et skjermbilde rundt 14–20 sekunder etter at forsiden er åpnet,
   da gjesten er i bildet.

**Avslutning med kroken (ferdig laget, `guest()` og `drawHook()` i `tools/fight.js`):** I stedet for at gjesten går ut selv,
blir han «huket ut» med vaudeville-kroken fra 30- og 40-tallets tegnefilmer:

1. Gjesten går inn og drikker av koppen som i dag (`guest()` i `tools/fight.js`).
2. Han senker koppen. Etter ca. 0,4 s kommer en lang, buet stokk (krok i enden,
   brun/gull) inn fra **høyre** kant i høyde med halsen. Gjesten kommer inn fra høyre
   (står ved ca. 84 % av bredden) og ser mot venstre.
3. Kroken hekter seg rundt halsen. Et lite «?» vises over hodet.
4. Han rykkes bakover og ut til **høyre** på ca. 0,5 s, med føttene i lufta
   (lårene vinklet framover) og en liten støvsky der han stod.
5. Kampen i forgrunnen fortsetter uforstyrret.

Han skal ikke dø, falle om eller skades: dette er en «gå av scenen»-gag. Ikke lag
noen scene der han dør eller faller om, eller noe som viser gift: det er en
gjenskaping av et virkelig selvmord, og det er avtalt med brukeren at det ikke skal lages.

## Ting å vite om brukeren og appen

- Brukeren skriver norsk og vil ha svar på norsk.
- Brukeren lærer bosnisk, er mann, og appen bruker ijekavisk standard.
- Endringer pushes til `main` etter at brukeren har bedt om dem.
- Tester og bygg kjøres før hver push. Si ærlig fra om noe ikke er testet.
- Repoet er offentlig. Ikke legg inn telefonnumre, e-post eller andre
  personopplysninger.
