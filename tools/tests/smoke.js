// Røyktest for Bosnisk. Kjør fra roten av repoet etter bygg:
//   python3 tools/assemble.py && python3 tools/build_offline.py && node tools/tests/smoke.js
// Bruker Playwright/Chromium. Laster docs/index.html og sjekker de viktigste delene.
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const DOCS = path.join(__dirname, "..", "..", "docs");
let failed = 0;
function check(name, ok, info) { console.log((ok ? "OK   " : "FEIL ") + name + (info ? "  (" + info + ")" : "")); if (!ok) failed++; }

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 400, height: 860 } });
  const errs = []; p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error" && !/fonts\.g/.test(m.text())) errs.push(m.text()); });
  await p.route("http://app.test/**", r => {
    const f = new URL(r.request().url()).pathname.slice(1) || "index.html";
    let body = fs.readFileSync(path.join(DOCS, f));
    if (f === "index.html") body = body.toString().replace("/* ---------- Oppstart ---------- */",
      "window.__t={genItem:genItem,itemAccepts:itemAccepts,itemAnswer:itemAnswer,greeting:greeting,clozeFor:clozeFor,collect:collect,W:W,BYID:BYID,S:function(){return S},daily:daily};");
    r.fulfill({ body, contentType: f.endsWith("json") ? "application/json" : f.endsWith("js") ? "text/javascript" : "text/html" });
  });
  await p.goto("http://app.test/index.html"); await p.waitForTimeout(1200);

  check("Første gang: spør om kjønn", !!(await p.$('[data-me="m"]')));
  await p.click('[data-me="m"]'); await p.waitForTimeout(100);
  check("Forsiden vises med animasjon", !!(await p.$("#fight")) && !!(await p.$("#plan")));

  // Setningsgeneratoren: fasiten må alltid godtas, for begge kjønn
  for (const me of ["m", "z"]) {
    const bad = await p.evaluate(me => {
      const t = window.__t, S = t.S(); S.settings.me = me; for (let i = 0; i < 8; i++) S.done[i] = 1;
      let bad = 0; for (const L of [0, 1, 2, 3, 4, 5, 6, 7, "m"]) for (const lv of [1, 2, 3]) for (let k = 0; k < 20; k++) { const it = t.genItem(L, lv); if (!t.itemAccepts(it, t.itemAnswer(it))) bad++; }
      return bad;
    }, me);
    check("Generatoren godtar egen fasit (kjønn " + me + ")", bad === 0, bad + " feil av 540");
  }

  // Hilsener: fordeling omtrent 10 % høflig, 9 % fakta, 33 % hyggelig, resten fornærmelse
  const dist = await p.evaluate(() => { const c = { polite: 0, fact: 0, other: 0 }; for (let i = 0; i < 3000; i++) { const g = window.__t.greeting()[0]; if (/^Zanimljivost/.test(g)) c.fact++; else if (/\b(Vas|Vam|Vaša)\b|Poštovani|uvaženi|Izvolite, sjedite/.test(g)) c.polite++; else c.other++; } return c; });
  check("Hilsener: høflige rundt 10 %", dist.polite > 200 && dist.polite < 400, JSON.stringify(dist));
  check("Hilsener: fakta rundt 9 %", dist.fact > 170 && dist.fact < 380);

  // Luke-kort: riktig form er blant alternativene
  const cz = await p.evaluate(() => { const t = window.__t; let bad = 0; Object.values(t.BYID).filter(w => w.t === "n" && w.g && !w.pt).slice(0, 300).forEach(w => { const c = t.clozeFor(w); if (c.opts.indexOf(c.right) < 0 || !c.f.no) bad++; }); return bad; });
  check("Luke-kort har riktig svar og norsk tekst", cz === 0, cz + " feil");

  // Nye ord: tallene først, annenhver med substantiv
  const order = await p.evaluate(() => { const t = window.__t, S = t.S(); S.cards = {}; S.done = {}; t.daily().extra = 100; return t.collect().rNew.slice(0, 6).map(id => t.W(+id.slice(0, -2)).b); });
  check("Nye ord starter med tall og substantiv", order[0] === "jedan" && order[2] === "dva", order.join(", "));

  // Ordkort: samme kort aldri to ganger på rad ved «Igjen»
  await p.evaluate(() => { localStorage.setItem("bosnisk.v1", JSON.stringify({ settings: { me: "m", newPerDay: 3 } })); });
  await p.reload(); await p.waitForTimeout(1200); await p.click("#start-cards");
  const seq = [];
  for (let i = 0; i < 10; i++) {
    if (await p.$("#w-now")) break;
    seq.push((await p.textContent(".card .word, .card .ctx")).trim());
    if (await p.$(".g")) await p.click(".g-m"); else await p.click("#show");
    await p.click('.r[data-r="1"]'); await p.waitForTimeout(20);
  }
  let rep = 0; for (let i = 1; i < seq.length; i++) if (seq[i] === seq[i - 1]) rep++;
  check("Ordkort: ingen gjentakelse rett etter hverandre", rep === 0, seq.join(" → "));

  check("Ingen feil i konsollen", errs.length === 0, errs.slice(0, 3).join(" | "));
  await b.close();
  console.log(failed ? "\n" + failed + " sjekk(er) feilet" : "\nAlle sjekker OK");
  process.exit(failed ? 1 : 0);
})();
