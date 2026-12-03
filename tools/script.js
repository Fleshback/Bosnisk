(function () {
"use strict";
/* ---------- Verktøy ---------- */
var $ = function (id) { return document.getElementById(id); };
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
var MIN = 6e4, HOUR = 36e5, DAY = 864e5;
function now() { return Date.now(); }
function dayStart(t) { var d = new Date(t - 4 * HOUR); d.setHours(4, 0, 0, 0); return d.getTime(); }
function dayKey(t) { var d = new Date(dayStart(t)); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function fmtIvl(ms) { if (ms < HOUR) return Math.max(1, Math.round(ms / MIN)) + " min"; if (ms < DAY) return Math.round(ms / HOUR) + " t"; var d = ms / DAY; if (d < 30) return Math.round(d) + " d"; if (d < 365) return String(Math.round(d / 3) / 10).replace(".", ",") + " mnd"; return (d / 365).toFixed(1).replace(".", ",") + " år"; }
function median(a) { if (!a.length) return 0; var b = a.slice().sort(function (x, y) { return x - y; }); var m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; }
function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function chance(p) { return Math.random() < p; }
function secs(ms) { return (ms / 1000).toFixed(1).replace(".", ",") + " s"; }
function pct(a, b) { return b ? Math.round(100 * a / b) + " %" : "–"; }
function toast(t) { var el = document.createElement("div"); el.className = "toast"; el.textContent = t; document.body.appendChild(el); setTimeout(function () { el.remove(); }, 2600); }
function toks(s) { return String(s).toLowerCase().replace(/[.,!?;:«»"“”()]/g, " ").split(/\s+/).filter(Boolean).map(function (t) { return t === "sa" ? "s" : t; }); }
function norm(s) { return toks(s).join(" "); }
function noDia(s) { return s.replace(/dž/g, "dz").replace(/đ/g, "dj").replace(/[čć]/g, "c").replace(/š/g, "s").replace(/ž/g, "z"); }
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function uniq(a) { return a.filter(function (v, i) { return v != null && a.indexOf(v) === i; }); }

/* ---------- Tilstand ---------- */
var KEY = "bosnisk.v1";
function blank() { return { v: 2, cards: {}, sent: {}, oral: {}, done: {}, lvl: {}, edits: {}, nameEdits: {}, custom: [], settings: { palette: "neretva", theme: "system", newPerDay: 15, leech: 8, tipBase: 800, tipChar: 40, ts: 0 }, daily: {}, block: {}, own: [], dlg: {}, logs: { r: [], s: [], o: [], d: [] } }; }
var S = blank();
try { var raw = localStorage.getItem(KEY); if (raw) { var p0 = JSON.parse(raw); S = Object.assign(blank(), p0); S.settings = Object.assign(blank().settings, p0.settings || {}); S.logs = Object.assign({ r: [], s: [], o: [], d: [] }, p0.logs || {}); } } catch (e) {}
function saveLocal() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
function changed() { saveLocal(); schedulePush(); }
function today() { return dayKey(now()); }
function daily() { var k = today(); if (!S.daily[k]) S.daily[k] = { extra: 0 }; return S.daily[k]; }

/* ---------- Data ---------- */
var BASE = [], LES = null, BYID = {}, NAMES = {}, NAMEFORM = {}, FORMS = {}, UXBY = {}, PROPER = {};
function W(id) { var b = BYID[id]; if (!b) return null; var e = S.edits[id]; return e ? Object.assign({}, b, e) : b; }
function allWords() { var out = []; S.custom.forEach(function (c) { if (!c.del) out.push(c.i); }); BASE.forEach(function (w) { out.push(w.i); }); return out; }
function indexCustom() { S.custom.forEach(function (c) { BYID[c.i] = c; }); }
function locked(w) { return w && w.lk != null && !S.done[w.lk]; }
function nameOrigin(b) { var e = S.nameEdits[b]; return e && e.o ? e.o : (NAMES[b] || {}).o || ""; }

/* ---------- FSRS ---------- */
var FW = [0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474, 0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755];
var DEC = -0.5, FAC = 19 / 81;
function clampD(d) { return Math.min(10, Math.max(1, d)); }
function D0(g) { return clampD(FW[4] - (g - 3) * FW[5]); }
function nextD(d, g) { return clampD(FW[7] * D0(3) + (1 - FW[7]) * (d - FW[6] * (g - 3))); }
function retr(t, s) { return Math.pow(1 + FAC * t / s, DEC); }
function sSucc(d, s, r, g) { return s * (1 + Math.exp(FW[8]) * (11 - d) * Math.pow(s, -FW[9]) * (Math.exp(FW[10] * (1 - r)) - 1) * (g === 2 ? FW[15] : 1) * (g === 4 ? FW[16] : 1)); }
function sFail(d, s, r) { return Math.min(s, FW[11] * Math.pow(d, -FW[12]) * (Math.pow(s + 1, FW[13]) - 1) * Math.exp(FW[14] * (1 - r))); }
function ivlDays(s) { return Math.min(36500, Math.max(1, Math.round(s))); }
var STEPS = [1 * MIN, 10 * MIN], RESTEP = 10 * MIN;
function schedule(c0, g, t) {
  var c = Object.assign({ st: 0, reps: 0, lapses: 0 }, c0 || {});
  c.reps++; c.last = t; if (!c.first) c.first = t;
  function grad(days) { c.st = 2; c.iv = days; c.due = t + days * DAY; delete c.step; }
  if (c.st === 0) {
    c.s = FW[g - 1]; c.d = D0(g);
    if (g === 1) { c.st = 1; c.step = 0; c.due = t + STEPS[0]; }
    else if (g === 2) { c.st = 1; c.step = 0; c.due = t + 6 * MIN; }
    else if (g === 3) { c.st = 1; c.step = 1; c.due = t + STEPS[1]; }
    else grad(Math.max(2, ivlDays(c.s)));
  } else if (c.st === 1 || c.st === 3) {
    var steps = c.st === 3 ? [RESTEP] : STEPS;
    if (g === 1) { c.step = 0; c.due = t + steps[0]; }
    else if (g === 2) { c.due = t + (c.st === 3 ? RESTEP : (c.step ? STEPS[1] : 6 * MIN)); }
    else if (g === 3) { if (c.st === 1 && (c.step || 0) + 1 < steps.length) { c.step = (c.step || 0) + 1; c.due = t + steps[c.step]; } else grad(ivlDays(c.s)); }
    else grad(Math.max(ivlDays(c.s) + 1, ivlDays(c.s * 1.3)));
  } else {
    var el = Math.max(0, (t - (c0.last || t)) / DAY), r = retr(el, c.s), d = c.d;
    if (g === 1) { c.lapses++; c.s = sFail(d, c.s, r); c.d = nextD(d, 1); c.st = 3; c.step = 0; c.due = t + RESTEP; }
    else {
      var sh = sSucc(d, c.s, r, 2), sg = sSucc(d, c.s, r, 3), se = sSucc(d, c.s, r, 4);
      var ih = ivlDays(sh), ig = Math.max(ivlDays(sg), ih + 1), ie = Math.max(ivlDays(se), ig + 1);
      c.s = g === 2 ? sh : g === 3 ? sg : se; c.d = nextD(d, g);
      var days = g === 2 ? ih : g === 3 ? ig : ie;
      if (days > 3) days = Math.round(days * (0.96 + Math.random() * 0.08));
      grad(days);
    }
  }
  return c;
}
function isDue(c, t) { if (!c) return false; var de = dayStart(t) + DAY; return c.st === 2 ? c.due < de : c.due <= t; }

/* ---------- Kortkø ---------- */
function collect() {
  var t = now(), ds = dayStart(t), de = ds + DAY;
  var res = { learnNow: [], learnAhead: [], learnLater: [], reviews: [], pNew: [], rNew: [], fNew: [], cNew: [], cIntro: 0, nextDue: null, overdue: 0, introduced: 0, waiting: 0 };
  allWords().forEach(function (wid) {
    var w = W(wid), rid = wid + ":r", pid = wid + ":p", rc = S.cards[rid], pc = S.cards[pid];
    if (locked(w)) { res.waiting++; return; }
    if (rc && rc.first && rc.first >= ds) res.introduced++;
    var cid = wid + ":c", cc = S.cards[cid], trip = [[rid, rc, pc], [pid, pc, rc]];
    if (cc && cc.first && cc.first >= ds) res.cIntro = (res.cIntro || 0) + 1;
    if (clozeOK(w) && rc && rc.st === 2 && rc.iv >= 7) trip.push([cid, cc, null]);
    trip.forEach(function (x) {
      var id = x[0], c = x[1], sib = x[2];
      if (c && c.su) return;
      if (!c || c.st === 0) {
        if (id === rid) (w.lk != null ? res.fNew : res.rNew).push(id);
        else if (id === cid) res.cNew.push(id);
        else if (rc && rc.first && rc.first < ds && !rc.su && !(rc.last >= ds)) res.pNew.push(id);
        return;
      }
      if (c.st === 1 || c.st === 3) {
        if (c.due <= t) res.learnNow.push(id);
        else if (c.due <= t + 20 * MIN) res.learnAhead.push(id);
        else if (c.due < de) { res.learnLater.push(id); if (res.nextDue == null || c.due < res.nextDue) res.nextDue = c.due; }
        return;
      }
      if (c.due < de) {
        if (sib && sib.last >= ds && !(c.last >= ds)) return;
        if (c.due < ds) res.overdue++;
        res.reviews.push(id);
      }
    });
  });
  var d = daily(), allowed = S.settings.newPerDay + d.extra * 10 - res.introduced;
  res.backlog = res.overdue > 50 && d.extra === 0;
  if (res.backlog) allowed = 0;
  // Rekkefølge for nye ord: egne ord, så tallene under 1000 og de første ordenstallene, så etter frekvens
  var key = function (id) { var w = W(id.slice(0, -2)) || W(+id.slice(0, -2)); if (!w || typeof w.i === "string") return -1; return isSmallNumber(w) ? (NUMORDER.indexOf(w.b) + 1) / 100 : +(w.fr || 60000); };
  res.rNew.sort(function (a, b) { return key(a) - key(b); });
  res.fNew.sort(function (a, b) { return key(a) - key(b); });
  // Bland substantiv og andre ord annenhver gang, så substantiv kommer tidlig
  var nn = res.rNew.filter(function (id) { var w = W(id.slice(0, -2)) || W(+id.slice(0, -2)); return w && w.t === "n"; }), oo = res.rNew.filter(function (id) { return nn.indexOf(id) < 0; }), mix = [];
  var nounFirst = res.introduced % 2 === 1;
  while (nn.length || oo.length) { var A1 = nounFirst ? nn : oo, B1 = nounFirst ? oo : nn; if (A1.length) mix.push(A1.shift()); if (B1.length) mix.push(B1.shift()); }
  res.rNew = res.fNew.concat(mix).slice(0, Math.max(0, allowed));
  var byDue = function (a, b) { return S.cards[a].due - S.cards[b].due; };
  res.learnNow.sort(byDue); res.learnAhead.sort(byDue); res.learnLater.sort(byDue); res.reviews.sort(byDue);
  res.news = res.pNew.concat(res.rNew, res.cNew.slice(0, Math.max(0, 5 - res.cIntro)));
  res.remainingNew = allWords().filter(function (w) { var c = S.cards[w + ":r"]; return !locked(W(w)) && (!c || c.st === 0); }).length;
  return res;
}
function pickNext(n, recent) {
  var q = collect(); recent = recent || [];
  var fresh = function (l) { return l.filter(function (id) { return recent.indexOf(id) < 0; }); };
  var ln = fresh(q.learnNow); if (ln.length) return ln[0];
  if (q.reviews.length && q.news.length) return n % 3 === 2 ? q.news[0] : q.reviews[0];
  if (q.reviews.length || q.news.length) return q.reviews[0] || q.news[0];
  // Gå heller videre til et annet læringskort, selv om det ikke er helt klart ennå
  var la = fresh(q.learnAhead.concat(q.learnLater)); if (la.length) return la[0];
  var all = q.learnNow.concat(q.learnAhead, q.learnLater);
  if (!all.length) return null;
  var last = recent[recent.length - 1], others = all.filter(function (id) { return id !== last; });
  if (others.length) { others.sort(function (a, b) { return recent.indexOf(a) - recent.indexOf(b); }); return others[0]; }
  // Bare ett kort igjen: vis det hvis det er klart, ellers en kort pause
  if (q.learnNow.length) return q.learnNow[0];
  return { wait: all[0], due: S.cards[all[0]].due };
}

/* ---------- Ord-hjelpere ---------- */
var ORDINALS = ["prvi", "drugi", "treći", "četvrti", "peti"];
var FIRST10 = "jedan dva dvije tri četiri pet šest sedam osam devet deset".split(" ");
var NUMORDER = "jedan dva dvije tri četiri pet šest sedam osam devet deset jedanaest dvanaest trinaest četrnaest petnaest šesnaest sedamnaest osamnaest devetnaest dvadeset trideset četrdeset pedeset šezdeset sedamdeset osamdeset devedeset sto dvjesto prvi drugi treći četvrti peti".split(" ");
function isSmallNumber(w) { return (w.t === "t" && w.b !== "hiljada" && w.b !== "milion") || ORDINALS.indexOf(w.b) >= 0; }
var TYPE = { n: "substantiv", v: "verb", a: "adjektiv", d: "adverb", p: "pronomen", r: "preposisjon", c: "konjunksjon", x: "uttrykk", q: "småord", t: "tall" };
var GN = { m: ["M", "muški", "hankjønn"], z: ["Ž", "ženski", "hunkjønn"], s: ["S", "srednji", "intetkjønn"] };
function gChip(w) { if (w.t !== "n" || !w.g) return '<span class="chip chip-n">' + esc(TYPE[w.t] || "") + "</span>"; return '<span class="chip chip-' + w.g + '">' + GN[w.g][0] + " · " + GN[w.g][1] + (w.pt ? " · flertall" : "") + "</span>"; }
function isLeech(wid) { var r = S.cards[wid + ":r"] || {}, p = S.cards[wid + ":p"] || {}; return !!(r.le || p.le); }
function genderMiss(wid) { return ((S.cards[wid + ":r"] || {}).gm || 0) + ((S.cards[wid + ":p"] || {}).gm || 0); }
function wordStatus(wid) {
  var r = S.cards[wid + ":r"], p = S.cards[wid + ":p"];
  if (locked(W(wid))) return "venter";
  if (!r || r.st === 0) return "ny";
  if (r.st === 2 && p && p.st === 2 && r.iv >= 21 && p.iv >= 21) return "utenat";
  if (r.st === 2 || (p && p.st === 2)) return "lært";
  return "lærer";
}
function totals() { var o = { ny: 0, venter: 0, "lærer": 0, "lært": 0, utenat: 0 }; allWords().forEach(function (w) { o[wordStatus(w)]++; }); o.learned = o["lært"] + o.utenat; return o; }
function streak() {
  var days = {}; ["r", "s", "o", "d"].forEach(function (k) { S.logs[k].forEach(function (l) { days[dayKey(l[0])] = 1; }); });
  var n = 0, t = now(); if (!days[dayKey(t)]) t -= DAY;
  while (days[dayKey(t)]) { n++; t -= DAY; }
  return n;
}
function wordRe(b) { return new RegExp("(^|[^\\p{L}])(" + b.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")(?=$|[^\\p{L}])", "iu"); }
function ctxSentence(w) { var s = (w.cx || w.ex || "").split("|"); return { bs: s[0] || "", no: s[1] || "" }; }

/* ---------- Bøyning ---------- */
function sib(stem) { var l = stem.slice(-1); return l === "k" ? stem.slice(0, -1) + "c" : l === "g" ? stem.slice(0, -1) + "z" : l === "h" ? stem.slice(0, -1) + "s" : stem; }
function pal(stem) { return /(j|č|ć|š|ž|đ|c)$/.test(stem); }
function decl(w, cs) {
  var b = w.b, g = w.g, last = b.slice(-1), st;
  if (cs === "nom" || w.ind) return b;
  if (g === "z" || (g === "m" && last === "a")) {
    if (last === "a") { st = b.slice(0, -1); return { gen: st + "e", dat: (w.ns ? st : sib(st)) + "i", lok: (w.ns ? st : sib(st)) + "i", akk: st + "u", ins: st + "om" }[cs]; }
    return { gen: b + "i", dat: b + "i", lok: b + "i", akk: b, ins: b + "i" }[cs];
  }
  if (g === "m") {
    st = last === "o" && !w.st ? b.slice(0, -1) : (w.st || b);
    var gen = st + "a";
    return { gen: gen, dat: st + "u", lok: st + "u", akk: w.an ? gen : b, ins: st + (pal(st) ? "em" : "om") }[cs];
  }
  st = w.st || b.slice(0, -1);
  return { gen: st + "a", dat: st + "u", lok: st + "u", akk: b, ins: st + (!w.st && last === "e" ? "em" : "om") }[cs];
}
var CASES = ["nom", "gen", "akk", "lok", "ins"];
var CASEN = { nom: "nominativ", gen: "genitiv", dat: "dativ", akk: "akkusativ", lok: "lokativ", ins: "instrumental" };
function otherForms(w, cs, n) { var right = decl(w, cs), o = []; CASES.forEach(function (c) { var x = decl(w, c); if (x !== right && o.indexOf(x) < 0) o.push(x); }); return shuffle(o).slice(0, n); }

/* ---------- Indeks over former (for feilforklaring og navnebobler) ---------- */
var PERS = ["jeg", "du", "han/hun", "vi", "dere", "de"];
var BITI = ["sam", "si", "je", "smo", "ste", "su"], NBITI = ["nisam", "nisi", "nije", "nismo", "niste", "nisu"], HT = ["ću", "ćeš", "će", "ćemo", "ćete", "će"], NHT = ["neću", "nećeš", "neće", "nećemo", "nećete", "neće"];
function addForm(f, info) { f = f.toLowerCase(); (FORMS[f] = FORMS[f] || []).push(info); }
function buildIndex() {
  FORMS = {}; NAMEFORM = {}; PROPER = {};
  function nounForms(w, isName, proper) {
    var seen = {};
    ["nom", "gen", "akk", "lok", "ins"].forEach(function (c) {
      var f = decl(w, c); if (!f) return;
      if (isName) NAMEFORM[f] = w.b;
      if (isName || proper) PROPER[f.toLowerCase()] = f;
      if (seen[f]) { seen[f].cs.push(c); return; }
      seen[f] = { k: "n", lem: w.b, cs: [c], an: w.an, g: w.g }; addForm(f, seen[f]);
    });
  }
  BASE.forEach(function (w) { if (w.t === "n" && w.g && !w.pt) nounForms(w); });
  LES.names.forEach(function (n) { nounForms(nameObj(n), true); });
  LES.cities.forEach(function (c) { nounForms(c, false, true); });
  LES.verbs.concat([BITIV]).forEach(function (v) {
    v.pr.forEach(function (f, i) { addForm(f, { k: "v", lem: v.inf, p: i, no: v.ni }); });
    addForm(v.pm, { k: "part", lem: v.inf, g: "m" }); addForm(v.pf, { k: "part", lem: v.inf, g: "z" }); addForm(v.pl, { k: "part", lem: v.inf, g: "pl" });
    addForm(v.inf, { k: "inf", lem: v.inf }); if (v.fs !== v.inf) addForm(v.fs, { k: "fs", lem: v.inf });
  });
  BITI.forEach(function (f, i) { addForm(f, { k: "aux", lem: "biti", p: i }); });
  NBITI.forEach(function (f, i) { addForm(f, { k: "aux", lem: "nbiti", p: i }); });
  HT.forEach(function (f, i) { addForm(f, { k: "fut", lem: "ću", p: i }); });
  NHT.forEach(function (f, i) { addForm(f, { k: "fut", lem: "neću", p: i }); });
  LES.adjs.forEach(function (a) { addForm(a.m, { k: "adj", lem: a.m, g: "m" }); addForm(a.f, { k: "adj", lem: a.m, g: "z" }); });
}

/* ---------- Navnebobler ---------- */
function markNames(html) {
  return html.replace(/[\p{L}]+/gu, function (m) { var b = NAMEFORM[m]; return b ? '<button type="button" class="nm" data-name="' + esc(b) + '">' + m + "</button>" : m; });
}
var TIP = { el: null, timer: null, pinned: false };
function showTip(anchor, text) {
  hideTip();
  var el = document.createElement("div"); el.id = "tip"; el.textContent = text; document.body.appendChild(el);
  var r = anchor.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
  var left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2));
  el.style.left = (left + window.scrollX) + "px"; el.style.top = (r.top + window.scrollY - h - 9) + "px";
  el.style.setProperty("--ax", Math.max(10, Math.min(w - 20, r.left + r.width / 2 - left - 5)) + "px");
  TIP.el = el; TIP.pinned = false;
  el.addEventListener("click", function (e) { e.stopPropagation(); TIP.pinned = true; clearTimeout(TIP.timer); });
  var dur = S.settings.tipBase + Math.max(0, text.length - 14) * S.settings.tipChar;
  TIP.timer = setTimeout(function () { if (!TIP.pinned) hideTip(); }, dur);
}
function hideTip() { clearTimeout(TIP.timer); if (TIP.el) TIP.el.remove(); TIP.el = null; }
document.addEventListener("click", function (e) {
  var b = e.target.closest && e.target.closest(".nm");
  if (b) { e.preventDefault(); showTip(b, b.dataset.name + " · " + nameOrigin(b.dataset.name)); return; }
  if (TIP.el && !e.target.closest("#tip")) hideTip();
}, true);

/* ---------- Brukerens eget kjønn ---------- */
function meG() { return S.settings.me === "z" ? "z" : "m"; }
var M2F = null;
function m2f() {
  if (M2F) return M2F; M2F = {};
  LES.adjs.forEach(function (a) { M2F[a.m] = a.f; });
  LES.verbs.concat(LES.irr).forEach(function (v) { if (v.pm && v.pf) M2F[v.pm] = v.pf; });
  [["bio", "bila"], ["živ", "živa"], ["mrtav", "mrtva"], ["otišao", "otišla"], ["došao", "došla"], ["izašao", "izašla"], ["zaboravio", "zaboravila"], ["srećan", "srećna"], ["glup", "glupa"]].forEach(function (x) { M2F[x[0]] = x[1]; });
  return M2F;
}
// Gjør faste setninger om «jeg» (sam/nisam) om til hunkjønn når brukeren er kvinne
function genderize(it) {
  if (meG() !== "z" || !it || it.parts || it.gz) return it;
  var map = m2f(), isMe = it.a.some(function (v) { var t = toks(v); return t.indexOf("sam") >= 0 || t.indexOf("nisam") >= 0; });
  if (!isMe) return it;
  var rev = {}; Object.keys(map).forEach(function (k) { rev[map[k]] = k; });
  var conv = function (v) { var t = toks(v); if (t.indexOf("sam") < 0 && t.indexOf("nisam") < 0) return v; return v.split(" ").map(function (w) { return map[w.toLowerCase()] || w; }).join(" "); };
  var a = it.a.map(conv), used = {}; a.forEach(function (v) { toks(v).forEach(function (w) { used[w] = 1; }); });
  var d = (it.d || []).map(function (w) { return used[w.toLowerCase()] && rev[w.toLowerCase()] ? rev[w.toLowerCase()] : w; });
  return Object.assign({}, it, { a: a, d: uniq(d), gz: 1 });
}

/* ---------- Setningsgenerator ---------- */
var BITIV = { inf: "biti", ni: "være", np: "er", npa: "var", npp: "vært", pr: ["jesam", "jesi", "jest", "jesmo", "jeste", "jesu"], pm: "bio", pf: "bila", pl: "bili", fs: "bit" };
var PRON = [["ja", "Jeg", 0, "m"], ["ti", "Du", 1, "m"], ["on", "Han", 2, "m"], ["ona", "Hun", 2, "z"], ["mi", "Vi", 3, "m"], ["vi", "Dere", 4, "m"], ["oni", "De", 5, "m"]];
var PLACEOK = "raditi spavati učiti čekati govoriti jesti piti čitati vidjeti kupiti tražiti gledati".split(" ");
var COMPOK = "raditi učiti govoriti jesti piti ići gledati čekati".split(" ");
var NOCOMP = ["gledati", "tražiti", "voljeti", "imati", "kupiti", "čekati", "vidjeti"];
var NEEDOBJ = ["vidjeti", "kupiti", "tražiti", "gledati", "imati", "voljeti"];
function needsObj(v) { return NEEDOBJ.indexOf(v.inf) >= 0; }
function pickV(A, pred) { var l = verbs(function (x) { return pred(x) && (A[2] || !needsObj(x)); }); return pick(l.length ? l : verbs(function (x) { return !needsObj(x); })); }
var ADJPL = { "trøtt": "trøtte", sulten: "sultne", glad: "glade", klar: "klare", sint: "sinte", smart: "smarte", sikker: "sikre", gal: "gale", gammel: "gamle", "død": "døde", dum: "dumme", levende: "levende" };
var TIMES = { pres: [["danas", "i dag"], ["sada", "nå"]], perf: [["juče", "i går"], ["jutros", "i morges"], ["sinoć", "i går kveld"]], fut: [["sutra", "i morgen"], ["večeras", "i kveld"]] };
function catWords(cat) { return BASE.filter(function (w) { return w.cat && w.cat.indexOf(cat) >= 0; }); }
function pickNoun(cat) { var l = catWords(cat), u = l.filter(function (w) { return w.ux; }); return u.length && chance(0.35) ? pick(u) : pick(l); }
function nameObj(n) { return { b: n.b, g: n.g, an: 1, ns: 1, ind: n.ind, st: n.st, nd: n.b, nm: 1, ux: n.ind || n.g === "m" && /[ao]$/.test(n.b) }; }
function pickName() { return nameObj(pick(LES.names)); }
function pickPerson() { return chance(0.55) ? pickName() : pickNoun("pe"); }
function subject(noPl) {
  if (chance(0.45)) { var n = pickName(); return { bs: n.b, no: n.b, p: 2, g: n.g, name: 1, w: n }; }
  var p = pick(noPl ? PRON.slice(0, 4) : PRON); return { bs: p[0], no: p[1], p: p[2], g: p[3] };
}
function verbs(pred) { return LES.verbs.filter(pred); }
function V(inf) { return inf === "biti" ? BITIV : LES.verbs.filter(function (v) { return v.inf === inf; })[0]; }
function P(t, o) { var x = { t: toks(Array.isArray(t) ? t.join(" ") : t) }; if (o) Object.keys(o).forEach(function (k) { x[k] = k === "first" ? toks(o[k]) : o[k]; }); return x; }
function allowedLessons(L) { var a = {}; if (L === "m") { Object.keys(S.done).forEach(function (k) { a[k] = 1; }); } else { a[L] = 1; Object.keys(S.done).forEach(function (k) { if (+k < L) a[k] = 1; }); } return a; }

// Adverbialer (ledd)
function advTime(tense) { var x = pick(TIMES[tense]); return { p: P(x[0]), no: x[1], ord: 9, tag: "time" }; }
var PLACEV = { raditi: "grad bolnica hotel restoran kafana škola kuća stan selo", spavati: "kuća soba hotel stan auto selo more", učiti: "škola kuća soba stan kafana", čekati: "ulica kafana restoran hotel bolnica škola auto grad", jesti: "restoran kafana kuća hotel stan more selo grad", piti: "restoran kafana kuća hotel stan more selo grad", čitati: "kuća soba kafana auto stan škola more", vidjeti: "grad ulica kafana restoran škola hotel posao more", kupiti: "grad ulica selo", gledati: "kuća soba stan hotel kafana" };
function placesFor(vinf) { var l = catWords("pl"), ok = PLACEV[vinf]; return ok ? l.filter(function (w) { return ok.split(" ").indexOf(w.b) >= 0; }) : l.filter(function (w) { return w.b !== "zatvor" || vinf === "biti"; }); }
function advPlace(vinf) {
  if (chance(0.4)) { var c = pick(LES.cities); return { p: P(["u", decl(c, "lok")]), no: "i " + c.no, ord: 4, tag: "lok", w: c, cs: "lok", d: otherForms(c, "lok", 2) }; }
  var l = placesFor(vinf), u = l.filter(function (x) { return x.ux; }), w = u.length && chance(0.3) ? pick(u) : pick(l); return { p: P([w.prep || "u", decl(w, "lok")]), no: w.nd, ord: 4, tag: "lok", w: w, cs: "lok", d: otherForms(w, "lok", 2), ux: w.ux };
}
function advDir() {
  if (chance(0.4)) { var c = pick(LES.cities); return { p: P(["u", decl(c, "akk")]), no: "til " + c.no, ord: 3, tag: "dir", w: c, cs: "akk", d: uniq([decl(c, "lok"), decl(c, "gen")]) }; }
  var w = pick(catWords("pl").filter(function (x) { return x.ndir && x.b !== "auto"; }));
  return { p: P([w.prep || "u", decl(w, "akk")]), no: w.ndir, ord: 3, tag: "dir", w: w, cs: "akk", d: uniq([decl(w, "lok"), decl(w, "gen")]) };
}
function advComp() { var w = pickPerson(); return { p: P(["s", decl(w, "ins")]), no: "med " + (w.nd || w.b), ord: 6, tag: "ins", w: w, cs: "ins", d: otherForms(w, "ins", 2), ux: w.ux }; }
function advKod() { var w = pickPerson(); return { p: P(["kod", decl(w, "gen")]), no: "hos " + (w.nd || w.b), ord: 5, tag: "gen", w: w, cs: "gen", d: otherForms(w, "gen", 2), ux: w.ux }; }
function advO() { var w = pickPerson(); return { p: P(["o", decl(w, "lok")]), no: "om " + (w.nd || w.b), ord: 3, tag: "lok", w: w, cs: "lok", d: otherForms(w, "lok", 2), ux: w.ux }; }
function advTransport() { var t = pick(LES.transport), w = BASE.filter(function (x) { return x.b === t.b; })[0]; return { p: P(decl(w, "ins")), no: t.no, ord: 7, tag: "ins", w: w, cs: "ins", d: ["s", decl(w, "akk"), decl(w, "lok")], ux: true }; }
function objFor(v) {
  var src = pick(v.obj), o;
  if (src === "@pe") o = pickPerson(); else if (src === "@th") o = pickNoun("th"); else if (src === "@fd") o = pickNoun("fd");
  else o = BASE.filter(function (x) { return x.b === src; })[0];
  return { p: P(decl(o, "akk")), no: (v.op ? v.op + " " : "") + (o.nd || o.b), ord: 2, tag: o.an && o.g === "m" ? "akk-an" : "akk", w: o, cs: "akk", d: otherForms(o, "akk", 2), ux: o.ux || (o.an && o.g === "m") };
}

// Bygger en setning av ledd. o: {su, tense, v, neg, adj, advs[], f, x}
function compose(o) {
  var su = o.su, v = o.v, parts = [], dis = [], noV, tense = o.tense, neg = o.neg, ux = false;
  if (su.name) parts.push(P(su.bs, { role: "s" })); else parts.push(P(su.bs, { opt: 1, role: "s" }));
  var plural = su.p >= 3 || su.pl;
  if (o.adj) {
    var a = o.adj, af = su.pl ? (su.g === "z" ? a.f.slice(0, -1) + "e" : a.f.slice(0, -1) + "i") : su.g === "z" ? a.f : a.m;
    if (neg) parts.push(P([NBITI[su.p], af], { role: "v" })); else { parts.push(P(BITI[su.p], { cl: 1 })); parts.push(P(af, { role: "v" })); }
    dis.push(su.g === "z" || su.pl ? a.m : a.f); dis.push(pick((neg ? NBITI : BITI).filter(function (x) { return x !== (neg ? NBITI : BITI)[su.p]; })));
    noV = (su.pl ? " er " : " er ") + (neg ? "ikke " : "") + (su.pl ? ADJPL[a.n] || a.n : a.n);
  } else if (tense === "pres" && v === BITIV) {
    if (neg) parts.push(P(NBITI[su.p], { role: "v" })); else parts.push(P(BITI[su.p], { cl: 1, role: "v" }));
    dis.push(pick((neg ? NBITI : BITI).filter(function (x) { return x !== (neg ? NBITI : BITI)[su.p]; })));
    noV = " er" + (neg ? " ikke" : "");
  } else if (tense === "pres") {
    var f = v.pr[su.p];
    parts.push(P(neg ? ["ne", f] : f, { role: "v" }));
    dis = dis.concat(shuffle(v.pr.filter(function (x) { return x !== f; })).slice(0, 2));
    noV = " " + (neg ? v.np.replace(/^(\S+)/, "$1 ikke") : v.np);
  } else if (tense === "perf") {
    var part = plural ? v.pl : su.g === "z" ? v.pf : v.pm, ax = (neg ? NBITI : BITI)[su.p];
    if (neg) parts.push(P([ax, part], { role: "v" })); else { parts.push(P(ax, { cl: 1 })); parts.push(P(part, { role: "v" })); }
    dis.push(plural ? v.pm : su.g === "z" ? v.pm : v.pf); dis.push(pick((neg ? NBITI : BITI).filter(function (x) { return x !== ax; })));
    noV = neg ? " har ikke " + v.npp : " " + v.npa;
  } else {
    var hx = (neg ? NHT : HT)[su.p];
    if (neg) parts.push(P([hx, v.inf], { role: "v" })); else { parts.push(P(hx, { cl: 1 })); parts.push(P(v.inf, { role: "v", first: v.fs })); }
    dis = dis.concat(shuffle((neg ? NHT : HT).filter(function (x) { return x !== hx; })).slice(0, 2)); dis.push(v.pr[su.p]);
    noV = " skal " + (neg ? "ikke " : "") + v.ni;
  }
  var advs = (o.advs || []).slice().sort(function (a, b) { return a.ord - b.ord; });
  var no = su.no + noV;
  advs.forEach(function (a) { parts.push(a.p); no += " " + a.no; if (a.d) dis = dis.concat(a.d.slice(0, 2)); if (a.ux) ux = true; });
  if (su.w && su.w.ux) ux = true;
  var vk = o.adj ? "adj:" + o.adj.m : v.inf, sig = advs.filter(function (a) { return a.w; }).map(function (a) { return vk + "+" + a.tag + ":" + a.w.b; });
  advs.forEach(function (a, i) { advs.slice(i + 1).forEach(function (b) { if (a.w && b.w) sig.push(a.tag + ":" + a.w.b + "+" + b.tag + ":" + b.w.b); }); });
  var item = { no: cap(no.trim()) + ".", parts: parts, d: uniq(dis), f: o.f, x: o.x, gen: 1, ux: ux, advs: advs, su: su, sig: sig };
  item.canon = canonical(item);
  return item;
}
function canonical(item) {
  var ps = item.parts, s = ps.filter(function (p) { return p.role === "s"; })[0], cl = ps.filter(function (p) { return p.cl; })[0], v = ps.filter(function (p) { return p.role === "v"; })[0];
  if (v === cl) v = null;
  var rest = ps.filter(function (p) { return p !== s && p !== cl && p !== v; }), time = rest.filter(function (p) { return /^(danas|sada|juče|jutros|sinoć|sutra|večeras)$/.test(p.t[0]); })[0];
  var order = [];
  if (s && !s.opt) order = [s].concat(cl ? [cl] : [], v ? [v] : [], rest);
  else if (time && chance(0.5)) order = [time].concat(cl ? [cl] : [], v ? [v] : [], rest.filter(function (p) { return p !== time; }));
  else if (v) order = [v].concat(cl ? [cl] : [], rest);
  else order = [rest[0]].concat(cl ? [cl] : [], rest.slice(1));
  var out = []; order.forEach(function (p, i) { out = out.concat(i === 0 && p.first ? p.first : p.t); });
  return out;
}
function accepts(parts, tk) {
  var n = tk.length, used = parts.map(function () { return false; });
  function eq(a, pos) { if (pos + a.length > n) return false; for (var i = 0; i < a.length; i++) if (tk[pos + i] !== a[i]) return false; return true; }
  function dfs(pos, k) {
    if (pos === n) return parts.every(function (p, i) { return used[i] || p.opt; });
    for (var i = 0; i < parts.length; i++) {
      if (used[i]) continue; var p = parts[i];
      if (p.cl && k !== 1) continue;
      var forms = k === 0 && p.first ? [p.first] : [p.t];
      for (var j = 0; j < forms.length; j++) if (eq(forms[j], pos)) { used[i] = true; if (dfs(pos + forms[j].length, k + 1)) return true; used[i] = false; }
    }
    return false;
  }
  return dfs(0, 0);
}
function itemAccepts(it, s) { var tk = toks(s); if (it.parts) return accepts(it.parts, tk); var j = tk.join(" "); return it.a.some(function (v) { return norm(v) === j; }); }
function properTok(x) { return PROPER[x.toLowerCase()] || x; }
function itemAnswer(it) { var a = (it.parts ? it.canon.join(" ") : it.a[0]).split(" ").map(properTok).join(" "); a = a.replace(/(^|\s)s\s(?=[sšzžSŠZŽ]|mnom)/g, "$1sa "); return cap(a) + (/\?$/.test(it.no) ? "?" : "."); }

function lvlOf(L) { return (S.lvl[L] && S.lvl[L].v) || 1; }
function tensesAllowed(A) { var t = ["pres"]; if (A[4]) t.push("perf"); if (A[5]) t.push("fut"); return t; }
function extras(n, A, v, tense, have) {
  var c = [], out = [];
  c.push(function () { return advTime(tense); });
  if (A[3] && PLACEOK.indexOf(v.inf) >= 0 && !have.place) c.push(function () { return advPlace(v.inf); });
  if (A[7] && COMPOK.indexOf(v.inf) >= 0 && !have.comp) c.push(advComp);
  if (A[6] && PLACEOK.indexOf(v.inf) >= 0 && !have.place && !have.kod) c.push(advKod);
  shuffle(c).slice(0, n).forEach(function (f) { out.push(f()); });
  return out;
}
var FOCUS = {
  0: function (lv, A) {
    if (lv === 1) return GENOLD.pres();
    var v = pickV(A, function (x) { return x.inf !== "voljeti" && x.inf !== "ići"; }), tense = "pres", ad = needsObj(v) ? [objFor(v)] : [];
    return compose({ su: subject(), v: v, tense: tense, neg: chance(0.25), advs: ad.concat(extras(lv - 1, A, v, tense, {})), f: "pres" });
  },
  1: function (lv, A) {
    if (chance(0.15)) return GENOLD.zm();
    if (lv === 1) return GENOLD.adj();
    var a = pick(LES.adjs), su;
    if (lv === 3 && chance(0.5)) { var n1 = pickName(), n2 = pickName(); if (n1.b === n2.b) n2 = pickName(); su = { bs: n1.b + " i " + n2.b, no: n1.b + " og " + n2.b, p: 5, g: n1.g === "z" && n2.g === "z" ? "z" : "m", name: 1, pl: 1 }; }
    else su = subject(true);
    var it = compose({ su: su, adj: a, tense: "pres", neg: chance(0.3), advs: [advTime("pres")], f: "adj" });
    if (su.pl) it.x = "To " + (su.g === "z" ? "kvinner: hunkjønn flertall -e." : "personer der minst én er mann: hankjønn flertall -i.");
    return it;
  },
  2: function (lv, A) {
    var tense = pick(tensesAllowed(A)), have = {};
    if (chance(0.25)) { var d = advDir(); return compose({ su: subject(), v: V("ići"), tense: tense, neg: false, advs: [d].concat(extras(lv - 1, A, { inf: "ići" }, tense, { place: 1 })), f: "dir", x: "Hvorhen? u/na + akkusativ." }); }
    var v = pick(verbs(function (x) { return x.obj; })), ob = objFor(v);
    return compose({ su: subject(), v: v, tense: tense, neg: lv > 1 && chance(0.2), advs: [ob].concat(extras(lv - 1, A, v, tense, have)), f: ob.tag, x: ob.tag === "akk-an" ? "Levende hankjønn får -a i akkusativ." : null });
  },
  3: function (lv, A) {
    var tense = pick(tensesAllowed(A)), r = Math.random();
    if (r < 0.2) { var d = advDir(); return compose({ su: subject(), v: V("ići"), tense: tense, advs: [d].concat(lv > 1 ? [advTime(tense)] : []), f: "dir", x: "Hvorhen: akkusativ. Hvor: lokativ." }); }
    if (r < 0.4) return compose({ su: subject(), v: V("govoriti"), tense: tense, advs: [advO()].concat(extras(lv - 1, A, { inf: "x" }, tense, {})), f: "lok" });
    var v = pickV(A, function (x) { return PLACEOK.indexOf(x.inf) >= 0 && x.inf !== "voljeti" && x.inf !== "ići"; }), advs = [advPlace(v.inf)];
    if (needsObj(v) || (v.obj && A[2] && lv > 1)) advs.push(objFor(v));
    return compose({ su: subject(), v: v, tense: tense, neg: chance(0.15), advs: advs.concat(extras(lv - 1 - (advs.length - 1), A, v, tense, { place: 1 })), f: "lok" });
  },
  4: function (lv, A) {
    if (chance(0.3)) { var c = advPlace("biti"); return compose({ su: subject(), v: BITIV, tense: "perf", neg: chance(0.2), advs: [c].concat(lv > 1 ? [advTime("perf")] : []), f: "perf" }); }
    var v = pickV(A, function (x) { return x.inf !== "voljeti" && x.inf !== "ići"; }), advs = [];
    if (needsObj(v) || (v.obj && A[2] && chance(0.5))) advs.push(objFor(v));
    return compose({ su: subject(), v: v, tense: "perf", neg: chance(0.25), advs: advs.concat(extras(lv - 1, A, v, "perf", {})), f: "perf" });
  },
  5: function (lv, A) {
    var v = pickV(A, function (x) { return x.inf !== "voljeti" && x.inf !== "ići"; });
    var advs = []; if (needsObj(v) || (v.obj && A[2] && chance(0.5))) advs.push(objFor(v));
    if (lv === 1) advs.push(advTime("fut"));
    return compose({ su: subject(), v: v, tense: "fut", neg: chance(0.25), advs: advs.concat(extras(lv - 1, A, v, "fut", {})), f: "fut" });
  },
  6: function (lv, A) {
    var r = Math.random(), tense = pick(tensesAllowed(A));
    if (lv === 1 && r < 0.25) return genNum();
    if (lv === 1 && r < 0.5) return genNema();
    if (r < 0.4) { var c = pick(LES.cities), su = subject(), adv = { p: P(["iz", decl(c, "gen")]), no: "fra " + c.no, ord: 3, tag: "gen", w: c, cs: "gen", d: otherForms(c, "gen", 2) }; return compose({ su: su, v: BITIV, tense: "pres", advs: [adv], f: "gen", biti: 1 }); }
    var v = pick(verbs(function (x) { return PLACEOK.indexOf(x.inf) >= 0 && !needsObj(x); }));
    return compose({ su: subject(), v: v, tense: tense, advs: [advKod()].concat(extras(lv - 1, A, v, tense, { kod: 1, place: 1 })), f: "gen" });
  },
  7: function (lv, A) {
    var r = Math.random(), tense = pick(tensesAllowed(A));
    if (lv === 1 && r < 0.25) { var u = pick(LES.under), w = BASE.filter(function (x) { return x.b === u.b; })[0], t = BASE.filter(function (x) { return x.b === u.t; })[0];
      return { no: ({ "ključ": "Nøkkelen", torba: "Veska", auto: "Bilen" }[t.b] || cap(t.nd)) + " er " + u.no + ".", parts: [P(t.b), P("je", { cl: 1 }), P([u.p, decl(w, "ins")])], d: uniq(otherForms(w, "ins", 3).concat(["su"])), f: "ins", gen: 1, canon: toks([t.b, "je", u.p, decl(w, "ins")].join(" ")), x: u.p + " betyr her hvor, og styrer instrumental." }; }
    if (r < 0.45) { var d = advDir(); return compose({ su: subject(), v: V("ići"), tense: tense, advs: [d, advTransport()].concat(lv > 2 ? [advTime(tense)] : []), f: "ins-uten-s", x: "Transportmiddel: instrumental uten s." }); }
    var v = pick(verbs(function (x) { return COMPOK.indexOf(x.inf) >= 0 && NOCOMP.indexOf(x.inf) < 0; }));
    return compose({ su: subject(), v: v, tense: tense, advs: [advComp()].concat(extras(lv - 1, A, v, tense, { comp: 1 })), f: "ins" });
  }
};
function genNum() {
  var c = pick(LES.counts), n = pick(LES.nums), big = n[3] >= 5, numBs = c.g === "z" ? n[1] : n[0], form = big ? c.g5 : c.g4;
  var dis = uniq([c.b, big ? c.g4 : c.g5, c.g === "z" ? n[0] : n[1]].filter(function (x) { return x !== form && x !== numBs; }));
  return { no: cap(n[2]) + " " + (c.p) + ".", parts: [P([numBs, form])], d: dis, f: "num", gen: 1, canon: toks(numBs + " " + form), ux: true, x: big ? "Etter 5 og mer: genitiv flertall." : "Etter 2–4: genitiv entall" + (c.g === "z" ? ", og hunkjønn sier dvije." : ".") };
}
function genNema() {
  var w = chance(0.4) ? pickName() : pickNoun("fd"), f = decl(w, "gen");
  var no = w.nm ? w.b + " er ikke her." : "Det er ikke noe " + w.nd.replace(/^(en|et) /, "") + ".";
  return { no: no, parts: [P(["nema", f])], d: otherForms(w, "gen", 3), f: "gen", gen: 1, canon: toks("nema " + f), ux: w.ux, x: "Nema + genitiv: noe eller noen finnes ikke." + (w.ind ? " Kvinnenavn som ikke ender på -a, bøyes ikke." : "") };
}
// Enkle generatorer fra første versjon (nivå 1)
var GENOLD = {
  zm: function () { // živ og mrtav bare i naturlige uttrykk
    var n = pickName(), z = n.g === "z", r = Math.floor(Math.random() * 7);
    var L = [
      { no: "Jeg lever fortsatt.", a: ["još sam živ", "ja sam još živ"], d: ["živa", "je", "mrtav"], x: "Još sam živ: jeg er fortsatt i live. Om deg selv følger adjektivet ditt kjønn." },
      { no: n.b + " lever fortsatt.", a: [n.b + " je još " + (z ? "živa" : "živ")], d: [z ? "živ" : "živa", "živo", "sam"], x: n.b + " er " + GN[n.g][2] + ": " + (z ? "živa" : "živ") + "." },
      { no: "Jeg er dødstrøtt.", a: ["mrtav sam umoran", "ja sam mrtav umoran"], d: ["mrtva", "umorna", "je"], x: "Mrtav umoran: dødstrøtt. Begge adjektivene bøyes: mrtva umorna om en kvinne." },
      { no: n.b + " er dødstrøtt.", a: [n.b + " je " + (z ? "mrtva umorna" : "mrtav umoran")], d: [z ? "mrtav" : "mrtva", z ? "umoran" : "umorna", "sam"], x: "Begge adjektivene følger kjønnet: " + (z ? "mrtva umorna." : "mrtav umoran.") },
      { no: "Hunden lever.", a: ["pas je živ"], d: ["živa", "psa", "živo"] },
      { no: "Fisken er død.", a: ["riba je mrtva"], d: ["mrtav", "mrtvo", "ribu"], x: "Riba er hunkjønn: mrtva. Flyktig a: mrtav → mrtva." },
      { no: "Er han i live?", a: ["je li živ", "da li je živ", "je li on živ", "da li je on živ"], d: ["živa", "si", "mrtav"] }
    ][r];
    return { no: L.no, a: L.a, d: L.d, x: L.x, f: "adj", gen: 1, ux: r === 2 || r === 3 || r === 5 };
  },
  pres: function () {
    var v = pick(LES.verbs.filter(function (x) { return !needsObj(x); })), su = subject(), form = v.pr[su.p];
    var kind = pick(["a", "a", "neg", "q"]), d = shuffle(v.pr.filter(function (f) { return f !== form; })).slice(0, 2);
    if (!su.name) d.push(pick(PRON.filter(function (p) { return p[0] !== su.bs; }))[0]);
    if (kind === "neg") return { no: su.no + " " + v.np + " ikke.", a: su.name ? [su.bs + " ne " + form] : ["ne " + form, su.bs + " ne " + form], d: d.concat(["nije"]), f: "neg", gen: 1 };
    if (kind === "q") return { no: cap(v.np) + " " + (su.name ? su.no : su.no.toLowerCase()) + "?", a: su.name ? [form + " li " + su.bs, "da li " + su.bs + " " + form] : [form + " li", "da li " + form, form + " li " + su.bs, "da li " + su.bs + " " + form], d: d, f: "q", gen: 1 };
    return { no: su.no + " " + v.np + ".", a: su.name ? [su.bs + " " + form] : [form, su.bs + " " + form], d: d, f: "pres", gen: 1 };
  },
  adj: function () {
    var a = pick(LES.adjs), su = subject(true), form = su.g === "z" ? a.f : a.m, other = su.g === "z" ? a.m : a.f, neg = chance(0.3);
    var aux = (neg ? NBITI : BITI)[su.p], vars = [];
    [form].concat(a.alt ? [a.alt.split("|")[su.g === "z" ? 1 : 0]] : []).forEach(function (fm) {
      if (su.name) vars.push(su.bs + " " + aux + " " + fm);
      else if (neg) { vars.push(aux + " " + fm); vars.push(su.bs + " " + aux + " " + fm); }
      else { vars.push(fm + " " + aux); vars.push(su.bs + " " + aux + " " + fm); }
    });
    return { no: su.no + " er " + (neg ? "ikke " : "") + a.n + ".", a: vars, d: [other, pick((neg ? NBITI : BITI).filter(function (x) { return x !== aux; }))], f: "adj", gen: 1, ux: su.w && su.w.ux, x: su.name ? su.bs + " er " + GN[su.g][2] + ": " + form + "." : null };
  }
};
// Feilrate per kategori, brukt til å vekte generatoren
function errRate(tag) { var l = S.logs.s.filter(function (x) { return x[7] === tag; }).slice(-40); if (l.length < 3) return 0.3; return l.filter(function (x) { return !x[3]; }).length / l.length; }
function uxErr() { var l = S.logs.s.filter(function (x) { return x[9]; }).slice(-40); if (l.length < 3) return 0.3; return l.filter(function (x) { return !x[3]; }).length / l.length; }
function genItem(L, lv) {
  PRON[0][3] = meG();
  var focusL = L === "m" ? +pick(Object.keys(S.done)) : L, A = allowedLessons(L), cands = [];
  for (var k = 0; k < 10 && cands.length < 4; k++) { try { var it = FOCUS[focusL](lv, A); if (it && (it.parts ? it.canon.length : it.a.length) && !(it.sig || []).some(function (g) { return S.block[g]; })) cands.push(it); } catch (e) { if (window.console) console.warn(e); } }
  if (!cands.length) cands.push(GENOLD.pres());
  var ws = cands.map(function (c) { return 1 + 3 * errRate(c.f) + (c.ux ? 1 + 3 * uxErr() : 0); }), tot = ws.reduce(function (a, b) { return a + b; }, 0), r = Math.random() * tot, i = 0;
  while (r > ws[i] && i < ws.length - 1) { r -= ws[i]; i++; }
  var out = genderize(cands[i]); out.L = L; out.lvl = lv; out.focusL = focusL; return out;
}

/* ---------- Feilforklaring ---------- */
function infos(t) { return FORMS[t] || []; }
function describe(t, inf) {
  if (inf.k === "n") return "«" + t + "» er " + inf.cs.map(function (c) { return CASEN[c]; }).join("/") + " av " + inf.lem;
  if (inf.k === "v") return "«" + t + "» er presens for «" + PERS[inf.p] + "»";
  if (inf.k === "part") return "«" + t + "» er fortid i " + (inf.g === "m" ? "hankjønn" : inf.g === "z" ? "hunkjønn" : "flertall");
  if (inf.k === "aux") return "«" + t + "» hører til «" + PERS[inf.p] + "»";
  if (inf.k === "fut") return "«" + t + "» er futurum for «" + PERS[inf.p] + "»";
  if (inf.k === "adj") return "«" + t + "» er " + (inf.g === "m" ? "hankjønn" : "hunkjønn");
  if (inf.k === "inf" || inf.k === "fs") return "«" + t + "» er infinitiv";
  return "«" + t + "»";
}
var PREPCASE = { u: "u", na: "na", iz: "gen", od: "gen", do: "gen", bez: "gen", kod: "gen", zbog: "gen", iza: "gen", ispred: "gen", pored: "gen", nema: "gen", s: "ins", pod: "ins", pred: "ins", o: "lok", po: "lok" };
function effect(ui, ti, prep, t, u) {
  if (ui.k === "n" && ti.k === "n") {
    var uc = ui.cs, tc = ti.cs;
    if ((prep === "u" || prep === "na") && uc.indexOf("akk") >= 0 && tc.indexOf("lok") >= 0) return "Med akkusativ betyr «" + prep + "» hvorhen, så setningen din betyr omtrent «inn i / til», ikke «i / på». Her trengs lokativ (hvor).";
    if ((prep === "u" || prep === "na") && uc.indexOf("lok") >= 0 && tc.indexOf("akk") >= 0) return "Med lokativ betyr «" + prep + "» hvor, så setningen din sier at noen allerede er der, ikke at de drar dit. Her trengs akkusativ (hvorhen).";
    if (uc.indexOf("nom") >= 0 && tc.indexOf("akk") >= 0 && ti.an) return "Levende hankjønn får -a i akkusativ: «" + t + "».";
    if (uc.indexOf("nom") >= 0 && prep) return "Grunnformen brukes for subjektet. Etter «" + prep + "» må ordet bøyes.";
    if (prep && PREPCASE[prep] && PREPCASE[prep] !== "u" && PREPCASE[prep] !== "na") return "«" + prep + "» styrer " + CASEN[PREPCASE[prep]] + ".";
    if (tc.indexOf("akk") >= 0) return "Objektet står i akkusativ.";
    return "Her trengs " + CASEN[tc[0]] + ".";
  }
  if (ui.k === "part" && ti.k === "part") return ui.g !== ti.g ? "Setningen din sier at " + (ui.g === "z" ? "en kvinne" : ui.g === "m" ? "en mann" : "flere") + " gjorde det, men subjektet er " + (ti.g === "z" ? "hunkjønn" : ti.g === "m" ? "hankjønn" : "flertall") + "." : "";
  if ((ui.k === "v" || ui.k === "aux" || ui.k === "fut") && ui.p !== ti.p) return "Formen din betyr «" + PERS[ui.p] + "», men subjektet er «" + PERS[ti.p] + "».";
  if (ui.k === "adj" && ti.k === "adj") return "Adjektivet må ha samme kjønn som det det handler om.";
  if (ui.k === "inf" && ti.k === "fs") return "Når verbet står først i futurum, faller -i bort: «" + t + "».";
  if (ui.k === "fs" && ti.k === "inf") return "Den korte formen brukes bare når verbet står først i setningen.";
  return "";
}
function diagnose(it, userStr) {
  var u = toks(userStr), target = it.parts ? it.canon.slice() : null, msgs = [];
  if (!target) { var best = null, bs = -1; it.a.forEach(function (v) { var vt = toks(v), sc = vt.filter(function (x) { return u.indexOf(x) >= 0; }).length - Math.abs(vt.length - u.length) * 0.1; if (sc > bs) { bs = sc; best = vt; } }); target = best; }
  var tMiss = target.slice(), uExtra = [];
  u.forEach(function (x) { var i = tMiss.indexOf(x); if (i >= 0) tMiss.splice(i, 1); else uExtra.push(x); });
  if (it.parts) { var optTok = []; it.parts.forEach(function (p) { if (p.opt) optTok = optTok.concat(p.t); }); uExtra = uExtra.filter(function (x) { return optTok.indexOf(x) < 0; }); }
  uExtra.forEach(function (x) {
    var ui = infos(x), match = null;
    for (var i = 0; i < tMiss.length && !match; i++) { var ti = infos(tMiss[i]); for (var a = 0; a < ui.length && !match; a++) for (var b = 0; b < ti.length && !match; b++) if (ui[a].lem === ti[b].lem || (ui[a].k === ti[b].k && (ui[a].k === "aux" || ui[a].k === "fut"))) match = [i, ui[a], ti[b]]; }
    if (match) {
      var t = tMiss[match[0]], pos = target.indexOf(t), prep = pos > 0 ? target[pos - 1] : null; if (prep && !PREPCASE[prep]) prep = null;
      var e = effect(match[1], match[2], prep, t, x);
      msgs.push(describe(x, match[1]) + ". Her trengs «" + t + "»" + (match[2].k === "n" ? " (" + match[2].cs.map(function (c) { return CASEN[c]; }).join("/") + ")" : "") + ". " + e);
      tMiss.splice(match[0], 1);
    } else msgs.push("«" + x + "» hører ikke med i denne setningen.");
  });
  var miss = tMiss.filter(function (x) { return !(it.parts && it.parts.some(function (p) { return p.opt && p.t.indexOf(x) >= 0; })); }).map(properTok);
  if (miss.length) msgs.push("Du mangler " + miss.map(function (x) { return "«" + x + "»"; }).join(", ").replace(/, ([^,]*)$/, " og $1") + ".");
  if (!msgs.length) {
    var cl = it.parts && it.parts.filter(function (p) { return p.cl; })[0];
    if (cl && u.indexOf(cl.t[0]) >= 0)
      msgs.push("Ordene er riktige, men «" + cl.t[0] + "» er et trykklett småord og må stå på plass nummer to i setningen.");
    else if (it.parts && it.parts.some(function (p) { return p.t.length === 2 && PREPCASE[p.t[0]]; })) msgs.push("Ordene er riktige, men rekkefølgen er ikke det. En preposisjon må stå rett foran ordet sitt, og småord som sam, je og ću står på plass nummer to.");
    else msgs.push("Ordene er riktige, men rekkefølgen er ikke det.");
  }
  if (it.parts && it.parts.some(function (p) { return p.first; }) && u.length && infos(u[0]).some(function (i) { return i.k === "inf"; }) && msgs.length === 1 && /rekkefølgen|plass/.test(msgs[0])) msgs = ["Når verbet står først i futurum, faller -i bort: «" + it.parts.filter(function (p) { return p.first; })[0].first.join(" ") + "»."];
  return msgs;
}

/* ---------- Hilsen på forsiden ---------- */
// 1 av 10: svært høflig. 1 av 11: et faktum om Balkan eller språket. 1 av 3: hyggelig (nøktern). Resten: en (kjærlig) fornærmelse,
// gjerne basert på brukerens egen fremgang.
function greetStats() {
  var t = now(), tt = totals(), all = S.logs.r.concat(S.logs.s, S.logs.o), last = all.reduce(function (m, l) { return Math.max(m, l[0]); }, 0);
  var g30 = S.logs.r.filter(function (l) { return l[0] > t - 30 * DAY && l[4] >= 0; });
  var tags = {}; S.logs.s.slice(-80).forEach(function (l) { if (!l[7]) return; tags[l[7]] = tags[l[7]] || [0, 0]; tags[l[7]][0]++; if (!l[3]) tags[l[7]][1]++; });
  var worst = Object.keys(tags).filter(function (k) { return tags[k][0] >= 4; }).sort(function (a, b) { return tags[b][1] / tags[b][0] - tags[a][1] / tags[a][0]; })[0];
  var leech = leechList().map(function (id) { return W(id).b; });
  return {
    learned: tt.learned, utenat: tt.utenat, streak: streak(), away: last ? Math.floor((dayStart(t) - dayStart(last)) / DAY) : -1,
    genderPct: g30.length >= 10 ? g30.filter(function (l) { return l[4] === 1; }).length / g30.length : null,
    worst: worst && tags[worst][1] / tags[worst][0] >= 0.3 ? worst : null, leech: leech, overdue: collect().overdue, today: S.logs.r.filter(function (l) { return l[0] >= dayStart(t); }).length
  };
}
var CASEBS = { akk: "akuzativ", "akk-an": "akuzativ", dir: "akuzativ", lok: "lokativ", gen: "genitiv", ins: "instrumental", num: "brojevi", perf: "perfekat", fut: "futur", adj: "pridjevi", pres: "prezent", neg: "negacija", q: "pitanja" };
var FACTS = [
  ["Bosanski se piše i latinicom i ćirilicom.", "Bosnisk skrives både med latinske og kyrilliske bokstaver."],
  ["Stari most u Mostaru izgrađen je 1566. godine, srušen 1993., a obnovljen 2004.", "Den gamle brua i Mostar ble bygget i 1566, ødelagt i 1993 og gjenoppbygget i 2004."],
  ["Skakači sa Starog mosta skaču u Neretvu s visine od oko 20 metara.", "Stuperne på Den gamle brua hopper i Neretva fra rundt 20 meters høyde."],
  ["Sarajevo je 1984. godine bilo domaćin Zimskih olimpijskih igara.", "Sarajevo arrangerte vinter-OL i 1984."],
  ["Atentat na Franju Ferdinanda dogodio se u Sarajevu 1914. godine, kod Latinske ćuprije.", "Attentatet på Franz Ferdinand skjedde i Sarajevo i 1914, ved Latinerbrua."],
  ["Opsada Sarajeva trajala je od 1992. do 1996. godine, gotovo četiri godine.", "Beleiringen av Sarajevo varte fra 1992 til 1996, nesten fire år."],
  ["Sarajevo je imalo jedan od prvih električnih tramvaja u Evropi, još 1895. godine.", "Sarajevo hadde en av de første elektriske trikkene i Europa, allerede i 1895."],
  ["Bosna i Hercegovina ima samo oko 20 kilometara morske obale, kod Neuma.", "Bosnia-Hercegovina har bare rundt 20 kilometer kystlinje, ved Neum."],
  ["Najviši vrh Bosne i Hercegovine je Maglić, visok 2386 metara.", "Det høyeste fjellet i Bosnia-Hercegovina er Maglić, 2386 meter høyt."],
  ["Perućica je jedna od posljednjih prašuma u Evropi.", "Perućica er en av de siste urskogene i Europa."],
  ["Stećci su srednjovjekovni nadgrobni spomenici pod zaštitom UNESCO-a.", "Stećci er middelalderske gravsteiner som står på UNESCOs verdensarvliste."],
  ["Ivo Andrić dobio je Nobelovu nagradu za književnost 1961. godine.", "Ivo Andrić fikk Nobelprisen i litteratur i 1961."],
  ["Josip Broz Tito vodio je Jugoslaviju od 1945. do svoje smrti 1980. godine.", "Josip Broz Tito ledet Jugoslavia fra 1945 til han døde i 1980."],
  ["Jugoslavija je imala šest republika i dvije autonomne pokrajine.", "Jugoslavia hadde seks republikker og to autonome provinser."],
  ["U Bosni i Hercegovini su tri službena jezika: bosanski, hrvatski i srpski.", "Bosnia-Hercegovina har tre offisielle språk: bosnisk, kroatisk og serbisk."],
  ["Bosanski i hrvatski su ijekavski, a srpski u Srbiji uglavnom ekavski: mlijeko i mleko.", "Bosnisk og kroatisk er ijekavisk, mens serbisk i Serbia stort sett er ekavisk: mlijeko og mleko."],
  ["U bosanskom se čuva glas h: kahva, lahko, mehko.", "Bosnisk beholder lyden h i ord som kahva, lahko og mehko."],
  ["Riječi jastuk, kašika, kapija i šećer došle su iz turskog jezika.", "Ordene jastuk, kašika, kapija og šećer kommer fra tyrkisk."],
  ["Pravopis prati pravilo: piši kao što govoriš.", "Rettskrivningen følger regelen: skriv som du snakker."],
  ["Bosanski ima sedam padeža, a norveški nijedan.", "Bosnisk har sju kasus, norsk ingen."],
  ["Sevdalinka je tradicionalna bosanska pjesma o ljubavi i čežnji.", "Sevdalinka er en tradisjonell bosnisk sang om kjærlighet og lengsel."],
  ["Bosanska kahva se kuha u džezvi i pije iz fildžana, uz rahat-lokum.", "Bosnisk kaffe kokes i en džezva og drikkes fra en fildžan, med rahat-lokum til."],
  ["Riječ merak nema pravi prijevod: to je uživanje u malim stvarima, polako.", "Ordet merak har ingen god oversettelse: det er å nyte de små tingene, i ro og mak."],
  ["Vokativ je i dalje živ: Zorane! Mama! Dušo!", "Vokativ er fortsatt i bruk: Zorane! Mama! Dušo!"]
];
function greeting() {
  var st = greetStats(), z = meG() === "z", g = function (m, f) { return z ? f : m; }, r = Math.random(), pool;
  if (r < 0.1) pool = [
    ["Poštovani " + g("gospodine", "gospođo") + ", izvolite, sve je spremno za Vas.", "Ærede " + g("herr", "frue") + ", vær så god, alt er klart for Dem."],
    ["Dobro došli, uvaženi " + g("gospodine", "gospođo") + ". Čast nam je što ste ovdje.", "Velkommen, aktede " + g("herr", "frue") + ". Det er oss en ære at De er her."],
    ["Najljepše Vas pozdravljamo i želimo Vam ugodno učenje.", "Vi hilser Dem på det aller vakreste og ønsker Dem en behagelig læringsstund."],
    ["Smijem li Vam ponuditi kahvu prije nego što počnemo?", "Kan jeg få lov til å tilby Dem en kaffe før vi begynner?"],
    ["Klanjam Vam se. Vaša posvećenost bosanskom jeziku nas duboko dira.", "Jeg bøyer meg for Dem. Deres hengivenhet til det bosniske språket rører oss dypt."],
    ["Izvolite, sjedite. Kako je zdravlje, kako porodica?", "Vær så god, sett Dem. Hvordan er helsa, hvordan har familien det?"]
  ];
  else if (r < 0.1 + 1 / 11) pool = FACTS.map(function (f) { return ["Zanimljivost: " + f[0], "Visste du? " + f[1]]; });
  else if (r < 0.1 + 1 / 11 + 1 / 3) {
    // 1 av 3: hyggelig, men nøktern
    pool = [
      ["Nije loše.", "Ikke verst."],
      ["Dobro je. Moglo je i gore.", "Det går greit. Det kunne vært verre."],
      ["Hajde, učimo malo.", "Kom igjen, la oss lære litt."],
      ["Vidim da si tu. Dobro.", "Jeg ser at du er her. Bra."],
      ["Ide polako.", "Det går sakte, men det går."],
      ["Kahva je spremna. Možemo početi.", "Kaffen er klar. Vi kan begynne."],
      ["Dobar dan. Bit će to sasvim pristojan dan za učenje.", "God dag. Det blir en helt grei dag for læring."]
    ];
    if (st.streak >= 3) pool.push([st.streak + " dana zaredom. Nije loše.", st.streak + " dager på rad. Ikke verst."]);
    if (st.learned >= 20) pool.push(["Znaš " + st.learned + " riječi. Može to i bolje, ali dobro.", "Du kan " + st.learned + " ord. Det kan bli bedre, men greit nok."]);
    if (st.utenat >= 5) pool.push([st.utenat + " riječi napamet. Polako ide.", st.utenat + " ord utenat. Det går sakte fremover."]);
  } else {
    pool = [
      ["Opet ti? Mislio sam da si " + g("odustao", "odustala") + ".", "Du igjen? Jeg trodde du hadde gitt opp."],
      ["Hajde, " + g("magarče", "magarice") + ", bosanski se neće sam naučiti.", "Kom igjen, ditt esel, bosnisk lærer seg ikke av seg selv."],
      ["Gle ko je došao. " + g("Tikvan", "Tikva") + " s planom.", "Se hvem som kom. Et gresskarhode med en plan."],
      ["Tvoj bosanski je kao burek bez mesa: tužan.", "Bosnisken din er som burek uten kjøtt: trist."],
      ["Moja baka uči brže od tebe, a ima devedeset godina.", "Bestemoren min lærer raskere enn deg, og hun er nitti år."],
      ["Ti i gramatika? Kao pas i mačka.", "Du og grammatikken? Som hund og katt."],
      ["Ajde, " + g("budalo", "budalo") + ", kartice te čekaju.", "Kom igjen, din tosk, kortene venter på deg."],
      ["Jesi li " + g("došao", "došla") + " da učiš ili samo da gledaš ikonu?", "Kom du for å lære, eller bare for å se på ikonet?"],
      ["Neretva teče brže nego što ti učiš.", "Neretva renner fortere enn du lærer."],
      ["Ni Tito nije mogao spasiti tvoj akcenat.", "Ikke engang Tito kunne ha reddet aksenten din."]
    ];
    if (st.away >= 2) pool.push(["Gdje si " + g("bio", "bila") + " " + st.away + " dana? Mislio sam da si " + g("umro", "umrla") + ".", "Hvor har du vært i " + st.away + " dager? Jeg trodde du var død."], ["" + st.away + " dana bez bosanskog. Sramota, " + g("magarče", "magarice") + "!", st.away + " dager uten bosnisk. Skam deg, ditt esel!"]);
    if (st.learned < 30) pool.push(["Znaš " + st.learned + " riječi. Moj pas zna više, a on ne zna ni čitati.", "Du kan " + st.learned + " ord. Hunden min kan flere, og han kan ikke engang lese."]);
    else pool.push(["Znaš " + st.learned + " riječi. Za psa bi to bilo odlično.", "Du kan " + st.learned + " ord. For en hund hadde det vært utmerket."]);
    if (st.genderPct != null && st.genderPct < 0.8) pool.push(["Pogađaš rod u " + Math.round(st.genderPct * 100) + " % slučajeva. Kuća je ženskog roda, " + g("genije", "genijalko") + ".", "Du treffer kjønnet i " + Math.round(st.genderPct * 100) + " % av tilfellene. Kuća er hunkjønn, ditt geni."]);
    if (st.worst) pool.push(["Opet " + (CASEBS[st.worst] || st.worst) + "? Ni komšijin pas ne griješi toliko.", "Igjen " + (TAGN[st.worst] || st.worst) + "? Ikke engang naboens hund bommer så mye."]);
    if (st.leech.length) { var lw = pick(st.leech); pool.push(["«" + lw + "» te opet pobjeđuje. Sramota.", "«" + lw + "» slår deg igjen. Skammelig."]); }
    if (st.overdue > 10) pool.push([st.overdue + " kartica te čeka. Šta čekaš ti, Bajram?", st.overdue + " kort venter på deg. Hva venter du på, bajram?"]);
    if (st.today === 0 && new Date().getHours() >= 18) pool.push(["Danas nisi " + g("naučio", "naučila") + " ništa. Jebote, bravo.", "I dag har du ikke lært noe som helst. Faen, bra jobba."]);
  }
  return pick(pool);
}

/* ---------- Visninger ---------- */
var UI = { view: "home" };
var view = $("view");
function setNav(n) { document.querySelectorAll("nav.bottom button").forEach(function (b) { b.setAttribute("aria-current", b.dataset.nav === n ? "page" : "false"); }); }
function go(v, arg) { hideTip(); if (v === "home") { UI.greet = null; UI.greetTr = false; } UI.view = v; UI.arg = arg; render(); window.scrollTo(0, 0); }
function render() {
  if (!S.settings.me && LES) return vWelcome();
  var v = UI.view, a = UI.arg || {};
  var navMap = { home: "home", cards: "home", cardwait: "home", lessons: "lessons", lesson: "lessons", sent: "lessons", cases: "lessons", exceptions: "lessons", dialogs: "lessons", dialog: "lessons", drill: "lessons", own: "lessons", oral: "oral", stats: "stats", report: a.kind === "s" ? "lessons" : a.kind === "o" ? "oral" : "home" };
  setNav(navMap[v] || "more");
  ({ home: vHome, cards: vCards, report: vReport, lessons: vLessons, lesson: vLesson, sent: vSent, cases: vCases, exceptions: vExceptions, oral: vOral, stats: vStats, more: vMore, words: vWords, edit: vEdit, leeches: vLeeches, settings: vSettings, backup: vBackup, homescreen: vHomescreen, names: vNames, cardwait: vCardWait, dialogs: vDialogs, dialog: vDialog, drill: vDrill, own: vOwn })[v]();
}
function vWelcome() {
  setNav("home");
  view.innerHTML = '<h1>Dobrodošli!</h1><div class="panel"><p>Velkommen til Bosnisk. Ett spørsmål før du begynner:</p><p><b>Hvordan skal appen snakke om deg?</b></p><p class="small muted">På bosnisk følger adjektiv og fortid kjønnet til den som snakker. En mann sier <i>Umoran sam</i> og <i>Bio sam</i>, en kvinne sier <i>Umorna sam</i> og <i>Bila sam</i>. Du kan endre dette senere under Mer → Innstillinger.</p><button class="btn primary big" data-me="m">Som mann · Umoran sam</button><button class="btn primary big" data-me="z">Som kvinne · Umorna sam</button></div>';
  view.querySelectorAll("[data-me]").forEach(function (b) { b.onclick = function () { S.settings.me = b.dataset.me; S.settings.ts = now(); changed(); go("home"); }; });
}
function planBar() { if (!UI.plan) return ""; var st = [["c", "Ordkort"], ["s", "Setninger"], ["o", "Muntlig"]]; return '<div class="plan">Dagens økt: ' + st.map(function (x) { return '<span class="' + (UI.plan.cur === x[0] ? "on" : "") + '">' + x[1] + '</span>'; }).join(" · ") + '</div>'; }

function vHome() {
  var q = collect(), tt = totals(), st = streak(), d = daily();
  var due = q.learnNow.length + q.reviews.length + q.news.length;
  if (!UI.greet) UI.greet = greeting();
  var gr = UI.greet, h = '<div class="greet"><h1>' + esc(gr[0]) + '</h1>' + (UI.greetTr ? '<p class="small muted">' + esc(gr[1]) + '</p>' : '<button class="reveal" id="gr-tr">Vis oversettelse</button>') + '</div>';
  h += '<button class="btn primary big" id="plan">Dagens økt · ca. 15 min</button><p class="small muted" style="margin-top:-8px">Ordkortene som forfaller, noen setninger og litt muntlig oversettelse.</p>';
  if (q.backlog) h += '<div class="banner">Du har ' + q.overdue + ' forsinkede repetisjoner. Nye ord står på pause til du har tatt dem igjen. Du kan likevel trykke «Lær 10 nye ord til».</div>';
  h += '<div class="panel"><h2>Ordkort</h2><div class="counts"><span><b>' + q.news.length + '</b> nye</span><span><b>' + (q.learnNow.length + q.learnAhead.length) + '</b> læring</span><span><b>' + q.reviews.length + '</b> repetisjon</span></div>';
  if (due || q.learnAhead.length) h += '<button class="btn primary" id="start-cards">Start ordkort</button>';
  else h += '<p>Du er ferdig med ordkortene for nå.' + (q.nextDue ? " Neste kort kommer om " + fmtIvl(q.nextDue - now()) + "." : "") + '</p>';
  if (q.remainingNew) h += '<button class="btn" id="more-new">Lær 10 nye ord til</button>';
  h += '<p class="small muted">Nye ord i dag: ' + q.introduced + ' av ' + (S.settings.newPerDay + d.extra * 10) + '. ' + (q.waiting ? q.waiting + ' småord venter på leksjonen sin.' : '') + '</p></div>';
  h += '<div class="tiles3"><div class="stat"><b>' + tt.learned + '</b><span>ord lært</span></div><div class="stat"><b>' + tt.utenat + '</b><span>ord utenat</span></div><div class="stat"><b>' + st + '</b><span>' + (st === 1 ? "dag" : "dager") + ' på rad</span></div></div>';
  h += '<canvas id="fight" class="fight" role="img" aria-label="Tegnefilm: Tito og Vučić slåss"></canvas>';
  view.innerHTML = h;
  if ($("start-cards")) $("start-cards").onclick = function () { UI.plan = null; startCards(); };
  if ($("more-new")) $("more-new").onclick = function () { UI.plan = null; daily().extra++; changed(); startCards(); };
  $("plan").onclick = startPlan;
  if ($("gr-tr")) $("gr-tr").onclick = function () { UI.greetTr = true; render(); };
  if ($("fight")) startFight($("fight"));
}
function startPlan() { UI.plan = { cur: "c", res: {} }; var q = collect(); if (q.learnNow.length + q.reviews.length + q.news.length + q.learnAhead.length) startCards(); else nextPlan(); }
function currentLesson() { for (var i = 0; i < LES.lessons.length; i++) if (!S.done[i]) return i; return "m"; }
function nextPlan() {
  var p = UI.plan; if (!p) return go("home");
  if (p.cur === "c") { p.cur = "s"; return startSent(currentLesson(), 8); }
  if (p.cur === "s") { p.cur = "o"; if (oralPoolSize()) return startOral(6); }
  var r = p.res; UI.plan = null; go("report", { kind: "plan", res: r });
}

/* Ordkort-økt */
function startCards() { UI.fc = { n: 0, log: [], start: now(), recent: [] }; nextCard(); }
function nextCard() {
  clearTimeout(UI.waitT);
  var id = pickNext(UI.fc.n, UI.fc.recent);
  if (id && id.wait) { UI.fc.wait = id; go("cardwait"); return; }
  if (!id) { if (UI.fc.log.length) go("report", { kind: "c", log: UI.fc.log }); else if (UI.plan) nextPlan(); else go("home"); return; }
  UI.fc.id = id; UI.fc.side = "front"; UI.fc.shown = now(); UI.fc.gpick = null; UI.fc.gok = null; UI.fc.showTr = false; UI.fc.showUx = false; UI.fc.cz = null; UI.fc.czPick = null;
  go("cards");
}
function vCards() {
  var fc = UI.fc, id = fc.id, wid = id.slice(0, id.lastIndexOf(":")), dir = id.slice(-1), w = W(isNaN(+wid) ? wid : +wid);
  if (!w) { nextCard(); return; }
  var c = S.cards[id] || { st: 0 }, q = collect(), noun = w.t === "n" && w.g, fn = w.lk != null, cx = ctxSentence(w);
  if (dir === "c") return vCloze(w, c, q);
  var h = planBar() + '<div class="row" style="justify-content:space-between"><div class="counts"><span><b>' + q.news.length + '</b> nye</span><span><b>' + (q.learnNow.length + q.learnAhead.length) + '</b> læring</span><span><b>' + q.reviews.length + '</b> rep.</span></div><button class="btn sm ghost" id="quit">Avslutt</button></div>';
  h += '<div class="card"><div class="dir"><span>' + (dir === "r" ? "Bosnisk → norsk" : "Norsk → bosnisk") + (c.st === 0 ? " · nytt kort" : "") + '</span>' + (isLeech(wid) ? '<span class="chip chip-leech">Vanskelig ord</span>' : "") + '</div>';
  if (fc.side === "front") {
    if (fn && cx.bs) {
      var re = wordRe(w.b), hl = esc(cx.bs).replace(re, dir === "r" ? '$1<mark class="hl">$2</mark>' : '$1<span class="gap">&nbsp;</span>');
      h += '<div class="ctx">' + markNames(hl) + '</div>';
      h += dir === "r" ? '<p class="hint">Hva betyr det uthevede ordet her?</p>' : '<p class="hint">Hvilket ord mangler? Det betyr «' + esc(w.n) + '».</p>';
    } else {
      h += dir === "r" ? '<div class="word">' + esc(w.b) + '</div>' : '<div class="word no">' + esc(w.n) + '</div>';
      h += '<p class="hint">' + (noun ? (dir === "r" ? "Hvilket kjønn? Trykk for å snu kortet." : "Tenk på ordet. Velg kjønnet for å snu kortet.") : (dir === "r" ? "Hva betyr det?" : "Hva heter det på bosnisk?")) + '</p>';
    }
    if (noun) h += '<div class="genders"><button class="g g-m" data-g="m">M<small>muški</small></button><button class="g g-z" data-g="z">Ž<small>ženski</small></button><button class="g g-s" data-g="s">S<small>srednji</small></button></div>';
    else h += '<button class="btn primary big" id="show" style="margin-top:auto">Vis svar</button>';
  } else {
    h += '<div class="answer-row"><span class="bs">' + esc(w.b) + '</span><span class="row">' + gChip(w) + (w.ux ? '<button class="chip chip-ux" id="uxb">Unntak</button>' : "") + '</span></div><div class="trans">' + esc(w.n) + '</div>';
    if (fc.showUx && w.ux) h += '<div class="uxbox">' + String(w.ux).split(",").map(function (k) { var e = UXBY[k]; return e ? "<b>" + esc(e.t) + "</b><span>" + esc(e.d) + "</span>" : ""; }).join("") + '<button class="linkbtn" id="ux-all" style="align-self:flex-start">Se alle unntak</button></div>';
    if (noun) h += fc.gok ? '<div class="verdict ok">✓ Riktig kjønn</div>' : '<div class="verdict bad">✗ Du valgte ' + GN[fc.gpick][0] + '. Riktig er ' + GN[w.g][0] + ' (' + GN[w.g][2] + ').</div>';
    h += '<dl class="meta">' + metaRows(w, fn) + '</dl>';
    var prev = [1, 2, 3, 4].map(function (g) { var t = now(); return fmtIvl(schedule(c, g, t).due - t); });
    h += '<div class="ratings">' + ["Igjen", "Vanskelig", "Bra", "Lett"].map(function (l, i) { return '<button class="r" data-r="' + (i + 1) + '"' + (fc.gok === false && i >= 2 ? " disabled" : "") + '>' + l + '<small>' + prev[i] + '</small></button>'; }).join("") + '</div>';
    h += '<button class="linkbtn" id="edit-w">Rediger ordet</button>';
  }
  h += '</div>';
  view.innerHTML = h;
  $("quit").onclick = function () { UI.plan = null; if (fc.log.length) go("report", { kind: "c", log: fc.log }); else go("home"); };
  view.querySelectorAll(".g").forEach(function (b) { b.onclick = function () { fc.gpick = b.dataset.g; fc.gok = b.dataset.g === w.g; flip(); }; });
  if ($("show")) $("show").onclick = flip;
  view.querySelectorAll(".r").forEach(function (b) { b.onclick = function () { rate(+b.dataset.r); }; });
  if ($("edit-w")) $("edit-w").onclick = function () { go("edit", { id: w.i, back: "cards" }); };
  if ($("tr")) $("tr").onclick = function () { fc.showTr = true; render(); };
  if ($("uxb")) $("uxb").onclick = function () { fc.showUx = !fc.showUx; render(); };
  if ($("ux-all")) $("ux-all").onclick = function () { UI.plan = null; go("exceptions", { id: String(w.ux).split(",")[0] }); };
}
function metaRows(w, fn) {
  var r = [], fc = UI.fc || {};
  if (w.pl) r.push(["Flertall", esc(w.pl)]);
  if (w.k) r.push(["Kasus", esc(w.k)]);
  if (w.asp) r.push(["Aspekt", esc(w.asp)]);
  if (w.ek) r.push(["Ekavisk", "<i>" + esc(w.ek) + "</i>"]);
  if (w.nt) r.push(["Merk", esc(w.nt)]);
  var e = fn && w.cx ? w.cx.split("|") : (w.ex || "").split("|");
  if (e[0]) { var bs = esc(e[0]); if (fn) bs = bs.replace(wordRe(w.b), '$1<mark class="hl">$2</mark>'); r.push(["Eksempel", "<i>" + markNames(bs) + "</i>" + (e[1] ? "<br>" + (fc.showTr ? markNames(esc(e[1])) : '<button class="reveal" id="tr">Vis oversettelse</button>') : "")]); }
  if (w.hk) r.push(["Huskeregel", esc(w.hk)]);
  return r.map(function (x) { return "<dt>" + x[0] + "</dt><dd>" + x[1] + "</dd>"; }).join("");
}
function vCardWait() {
  var fc = UI.fc, left = Math.max(0, fc.wait.due - now());
  view.innerHTML = planBar() + '<div class="card" style="min-height:0;align-items:center;text-align:center"><p class="prompt">Bare kortene du nettopp øvde på, er igjen.</p><p class="muted">De kommer tilbake om litt, så hjernen får en kort pause først. Neste kort om <b id="wait-s">' + Math.ceil(left / 1000) + '</b> sekunder.</p><div class="row" style="justify-content:center"><button class="btn primary" id="w-now">Vis nå</button><button class="btn" id="w-quit">Avslutt</button></div></div>';
  $("w-now").onclick = function () { fc.recent = []; var id = fc.wait.wait; fc.wait = null; showCard(id); };
  $("w-quit").onclick = function () { clearTimeout(UI.waitT); if (fc.log.length) go("report", { kind: "c", log: fc.log }); else go("home"); };
  clearTimeout(UI.waitT);
  UI.waitT = setTimeout(function tick() { if (UI.view !== "cardwait") return; var l = fc.wait.due - now(); if (l <= 0) { fc.recent = []; nextCard(); return; } var el = $("wait-s"); if (el) el.textContent = Math.ceil(l / 1000); UI.waitT = setTimeout(tick, 1000); }, 1000);
}
function showCard(id) { var fc = UI.fc; fc.id = id; fc.side = "front"; fc.shown = now(); fc.gpick = null; fc.gok = null; fc.showTr = false; fc.showUx = false; fc.cz = null; fc.czPick = null; go("cards"); }
function flip() { UI.fc.ms = now() - UI.fc.shown; UI.fc.side = "back"; render(); }
function rate(g) {
  var fc = UI.fc, id = fc.id, t = now(), c0 = S.cards[id];
  var c = schedule(c0, g, t);
  if (fc.gok === false) c.gm = (c.gm || 0) + 1;
  if (c.lapses >= S.settings.leech && !(c0 && c0.lapses >= S.settings.leech)) { c.le = 1; toast("Merket som vanskelig ord. Se «Vanskelige ord» under Mer."); }
  if (c.gm === 4 && fc.gok === false) toast("Du har bommet på kjønnet fire ganger. Ordet er lagt i «Vanskelige ord».");
  // De første ti tallene settes på pause når kortet har sittet i 21 dager
  var wNum = W(isNaN(+id.slice(0, -2)) ? id.slice(0, -2) : +id.slice(0, -2));
  if (wNum && FIRST10.indexOf(wNum.b) >= 0 && c.st === 2 && c.iv >= 21) { c.su = 1; c.np = 1; toast("«" + wNum.b + "» sitter nå og er satt på pause."); }
  S.cards[id] = c;
  fc.recent = (fc.recent || []).concat([id]).slice(-3);
  var entry = [t, id, g, Math.round(fc.ms || 0), fc.gok == null ? -1 : fc.gok ? 1 : 0];
  S.logs.r.push(entry); fc.log.push(entry); fc.n++;
  changed(); nextCard();
}

function vCloze(w, c, q) {
  var fc = UI.fc; if (!fc.cz) fc.cz = clozeFor(w); var z = fc.cz;
  var h = planBar() + '<div class="row" style="justify-content:space-between"><div class="counts"><span><b>' + q.news.length + '</b> nye</span><span><b>' + (q.learnNow.length + q.learnAhead.length) + '</b> læring</span><span><b>' + q.reviews.length + '</b> rep.</span></div><button class="btn sm ghost" id="quit">Avslutt</button></div>';
  var filled = fc.czPick == null ? '<span class="gap">&nbsp;</span>' : '<mark class="hl">' + esc(z.right) + '</mark>';
  h += '<div class="card"><div class="dir"><span>Ord i sammenheng' + (c.st === 0 ? " · nytt kort" : "") + '</span>' + gChip(w) + '</div><div class="ctx">' + esc(z.f.bs).replace("___", filled) + '</div><p class="hint">' + esc(z.f.no) + '<br><span class="small">Velg riktig form av <b>' + esc(w.b) + '</b>.</span></p>';
  h += '<div class="tiles3" style="grid-template-columns:1fr 1fr;margin-top:auto">' + z.opts.map(function (o) { var cls = fc.czPick == null ? "" : o === z.right ? " ok" : o === fc.czPick ? " bad" : ""; return '<button class="tile' + cls + '" data-z="' + esc(o) + '" style="padding:14px 8px"' + (fc.czPick != null ? " disabled" : "") + '>' + esc(o) + '</button>'; }).join("") + '</div>';
  if (fc.czPick != null) { var ok = fc.czPick === z.right; h += '<div class="verdict ' + (ok ? "ok" : "bad") + '">' + (ok ? "✓ Riktig. " : "✗ Riktig er «" + esc(z.right) + "». ") + esc(z.f.why) + '</div><button class="btn primary" id="cz-next">Neste</button>'; }
  view.innerHTML = h + '</div>';
  $("quit").onclick = function () { UI.plan = null; if (fc.log.length) go("report", { kind: "c", log: fc.log }); else go("home"); };
  view.querySelectorAll("[data-z]").forEach(function (b) { b.onclick = function () { fc.ms = now() - fc.shown; fc.czPick = b.dataset.z; render(); }; });
  if ($("cz-next")) $("cz-next").onclick = function () { rate(fc.czPick === z.right ? 3 : 1); };
}
/* Rapport */
var TAGN = { pres: "presens", neg: "nekting", q: "spørsmål", adj: "adjektiv etter kjønn", biti: "biti", akk: "akkusativ", "akk-an": "akkusativ, levende hankjønn", dir: "hvorhen (akkusativ)", lok: "lokativ", perf: "perfektum", fut: "futurum", gen: "genitiv", num: "tall og genitiv", ins: "instrumental", "ins-uten-s": "instrumental uten s" };
function lessonTitle(L) { return L === "m" ? "Blandet repetisjon" : LES.lessons[L].title; }
function reportC(log) {
  var n = log.length, ok = log.filter(function (l) { return l[2] > 1; }).length, gl = log.filter(function (l) { return l[4] >= 0; }), gok = gl.filter(function (l) { return l[4] === 1; }).length;
  return '<div class="panel"><h2>Ordkort</h2><table class="t"><tr><td>Kort</td><td>' + n + '</td></tr><tr><td>Kunne (ikke «Igjen»)</td><td>' + pct(ok, n) + '</td></tr><tr><td>Riktig kjønn</td><td>' + (gl.length ? pct(gok, gl.length) + " (" + gok + " av " + gl.length + ")" : "–") + '</td></tr><tr><td>Median tid før du snudde</td><td>' + secs(median(log.map(function (l) { return l[3]; }))) + '</td></tr></table></div>';
}
function reportS(a) {
  var lg = a.log, nn = lg.length, okk = lg.filter(function (l) { return l[3]; }).length, med = median(lg.map(function (l) { return l[4]; }));
  var prev = sessions(a.L).filter(function (s) { return s.sid !== a.sid; }).pop(), tags = {};
  lg.forEach(function (l) { if (!l[3]) tags[l[7]] = (tags[l[7]] || 0) + 1; });
  var worst = Object.keys(tags).sort(function (x, y) { return tags[y] - tags[x]; })[0], ux = lg.filter(function (l) { return l[9]; });
  return '<div class="panel"><h2>Setninger · ' + esc(lessonTitle(a.L)) + '</h2><table class="t"><tr><td>Setninger</td><td>' + nn + '</td></tr><tr><td>Riktig</td><td>' + pct(okk, nn) + '</td></tr><tr><td>Median svartid</td><td>' + secs(med) + (prev ? ' <span class="muted">(forrige: ' + secs(prev.med) + ')</span>' : "") + '</td></tr>' + (ux.length ? '<tr><td>Unntak riktig</td><td>' + pct(ux.filter(function (l) { return l[3]; }).length, ux.length) + '</td></tr>' : "") + (worst ? '<tr><td>Flest feil</td><td>' + esc(TAGN[worst] || worst) + '</td></tr>' : "") + '<tr><td>Nivå nå</td><td>' + lvlOf(a.L) + ' av 3</td></tr></table></div>';
}
function reportO(log) {
  var n = log.length, c = [0, 0, 0, 0]; log.forEach(function (l) { c[l[2]]++; });
  var prev = oralSessions().slice(-2, -1)[0];
  return '<div class="panel"><h2>Muntlig oversettelse</h2><table class="t"><tr><td>Setninger</td><td>' + n + '</td></tr><tr><td>Riktig / nesten / feil</td><td>' + c[3] + ' / ' + c[2] + ' / ' + c[1] + '</td></tr><tr><td>Median tid før svar</td><td>' + secs(median(log.map(function (l) { return l[3]; }))) + (prev ? ' <span class="muted">(forrige: ' + secs(prev.med) + ')</span>' : "") + '</td></tr></table></div>';
}
function vReport() {
  var a = UI.arg, tt = totals(), st = streak(), h;
  if (UI.plan && a.kind !== "plan") { UI.plan.res[a.kind] = a; nextPlan(); return; }
  if (a.kind === "plan") { h = '<h1>Dagens økt er ferdig</h1>' + (a.res.c ? reportC(a.res.c.log) : "") + (a.res.s ? reportS(a.res.s) : "") + (a.res.o ? reportO(a.res.o.log) : ""); }
  else if (a.kind === "c") h = '<h1>Bra jobba!</h1>' + reportC(a.log);
  else if (a.kind === "s") h = '<h1>' + esc(lessonTitle(a.L)) + '</h1>' + reportS(a);
  else h = '<h1>Bra jobba!</h1>' + reportO(a.log);
  h += '<div class="tiles3"><div class="stat"><b>' + tt.learned + '</b><span>ord lært</span></div><div class="stat"><b>' + tt.utenat + '</b><span>ord utenat</span></div><div class="stat"><b>' + st + '</b><span>' + (st === 1 ? "dag" : "dager") + ' på rad</span></div></div>';
  if (a.kind === "s" && a.unlocked && a.unlocked.length) h += '<div class="banner">Nye småord er låst opp i ordkortene: ' + esc(a.unlocked.join(", ")) + '.</div>';
  if (a.kind === "c") h += '<button class="btn primary big" id="r-home">Ferdig</button>' + (collect().remainingNew ? '<button class="btn" id="r-more">Lær 10 nye ord til</button>' : "");
  else if (a.kind === "s") h += '<button class="btn primary big" id="r-more10">Gjør 10 setninger til</button><button class="btn" id="r-back">Tilbake til leksjonene</button>';
  else if (a.kind === "o") h += '<button class="btn primary big" id="r-o">Gjør 10 til</button><button class="btn" id="r-home">Ferdig</button>';
  else h += '<button class="btn primary big" id="r-home">Ferdig</button>';
  view.innerHTML = h;
  if ($("r-home")) $("r-home").onclick = function () { go("home"); };
  if ($("r-more")) $("r-more").onclick = function () { daily().extra++; changed(); startCards(); };
  if ($("r-more10")) $("r-more10").onclick = function () { startSent(a.L, 10); };
  if ($("r-back")) $("r-back").onclick = function () { go("lessons"); };
  if ($("r-o")) $("r-o").onclick = function () { startOral(10); };
}

/* Setninger */
function sessions(L) {
  var by = {}; S.logs.s.forEach(function (l) { if (String(l[1]) !== String(L)) return; (by[l[6]] = by[l[6]] || []).push(l); });
  return Object.keys(by).map(function (k) { var a = by[k]; return { sid: +k, t: a[0][0], n: a.length, ok: a.filter(function (l) { return l[3]; }).length, med: median(a.map(function (l) { return l[4]; })) }; }).sort(function (x, y) { return x.t - y.t; });
}
function vLessons() {
  var nd = Object.keys(S.done).length;
  var h = '<h1>Setninger</h1><p class="muted">Bygg setninger med brikkene. Når du har gjort en leksjon, låses småordene i den opp i ordkortene.</p><div class="row"><button class="btn sm" id="to-cases">Kasusoversikt</button><button class="btn sm" id="to-ux">Unntak</button><button class="btn sm" id="to-dl">Dialoger</button><button class="btn sm" id="to-dr">Bøyningsdrill</button><button class="btn sm" id="to-own">Egne setninger</button></div>';
  if (nd >= 2) h += '<button class="btn primary" id="mixed">Blandet repetisjon · alle leksjonene du har gjort</button>';
  h += '<div class="list">';
  LES.lessons.forEach(function (l, i) {
    var seen = l.items.filter(function (_, j) { return S.sent[i + "-" + j]; }).length, ss = sessions(i), last = ss[ss.length - 1];
    h += '<button class="li" data-l="' + i + '"><span class="l"><span class="lesson-n">Leksjon ' + i + (S.done[i] ? ' · <span class="done-dot">✓ gjort</span>' : "") + '</span><b>' + esc(l.title) + '</b><span>' + esc(l.sub) + '</span></span><span class="small muted" style="text-align:right">' + seen + '/20<br>nivå ' + lvlOf(i) + (last ? "<br>" + secs(last.med) : "") + '</span></button>';
  });
  h += '</div><p class="small muted">Leksjon 8–13 (dativ, aspekt, imperativ og vokativ, kondisjonal, småord og flertall) kommer senere.</p>';
  view.innerHTML = h;
  view.querySelectorAll(".li").forEach(function (b) { b.onclick = function () { go("lesson", +b.dataset.l); }; });
  $("to-cases").onclick = function () { go("cases", {}); };
  $("to-ux").onclick = function () { go("exceptions", {}); };
  $("to-dl").onclick = function () { go("dialogs"); };
  $("to-dr").onclick = function () { UI.dr = null; go("drill"); };
  $("to-own").onclick = function () { go("own"); };
  if ($("mixed")) $("mixed").onclick = function () { startSent("m", 15); };
}
function vLesson() {
  var L = UI.arg, l = LES.lessons[L], ss = sessions(L);
  var fw = BASE.filter(function (w) { return w.lk === L; });
  var h = '<button class="linkbtn" id="back">← Leksjoner</button><h1>' + esc(l.title) + '</h1>';
  if (l.case) { var cs = LES.cases.filter(function (c) { return c.id === l.case; })[0]; h += '<button class="btn sm" id="to-case" style="align-self:flex-start">Om ' + esc(cs.n.toLowerCase()) + ' i kasusoversikten</button>'; }
  h += '<div class="panel intro"><div class="tw">' + markNames(l.intro) + '</div></div>';
  if (fw.length) h += '<div class="panel"><h2>Småord i denne leksjonen</h2><p class="small">' + fw.map(function (w) { return '<b>' + esc(w.b) + '</b> ' + esc(w.n); }).join(" · ") + '</p><p class="small muted">' + (S.done[L] ? "Disse er låst opp i ordkortene." : "De låses opp i ordkortene når du har gjort leksjonen.") + '</p></div>';
  if (l.ux && l.ux.length) h += '<div class="panel"><h2>Unntak å passe på</h2><div class="stack">' + l.ux.map(function (k) { var e = UXBY[k]; return e ? '<div><b>' + esc(e.t) + '.</b> <span class="small">' + markNames(esc(e.d)) + '</span></div>' : ""; }).join("") + '</div></div>';
  h += '<button class="btn primary big" id="go20">Start (20 setninger)</button>';
  if (ss.length) h += '<button class="btn" id="go10">Gjør 10 setninger til</button><p class="small muted">' + ss.length + ' økter. Siste: ' + pct(ss[ss.length - 1].ok, ss[ss.length - 1].n) + ' riktig, median ' + secs(ss[ss.length - 1].med) + '. Nivå ' + lvlOf(L) + ' av 3.</p>';
  view.innerHTML = h;
  $("back").onclick = function () { go("lessons"); };
  if ($("to-case")) $("to-case").onclick = function () { go("cases", { id: l.case }); };
  $("go20").onclick = function () { startSent(L, 20); };
  if ($("go10")) $("go10").onclick = function () { startSent(L, 10); };
}
function vCases() {
  var h = '<button class="linkbtn" id="back">← Setninger</button><h1>Kasusoversikt</h1><p class="muted small">Bosnisk har sju kasus. Navnene kommer fra latin. Dativ og lokativ har samme endelser i entall, bare preposisjonen skiller dem.</p>';
  LES.cases.forEach(function (c) {
    var has = LES.lessons[c.L];
    h += '<div class="panel" id="case-' + c.id + '"><div class="answer-row"><span class="bs" style="font-size:1.4rem">' + esc(c.n) + '</span><span class="chip chip-n">' + esc(c.bs) + '</span></div><p class="small muted">Navnet: ' + esc(c.lat) + '</p><dl class="meta"><dt>Spør</dt><dd>' + esc(c.q) + '</dd><dt>Brukes</dt><dd>' + esc(c.use) + '</dd><dt>Eksempel</dt><dd><i>' + markNames(esc(c.ex)) + '</i></dd></dl>' + (has ? '<button class="linkbtn" data-l="' + c.L + '" style="align-self:flex-start">Gå til leksjon ' + c.L + '</button>' : '<p class="small muted">Leksjonen kommer senere.</p>') + '</div>';
  });
  view.innerHTML = h;
  $("back").onclick = function () { go("lessons"); };
  view.querySelectorAll("[data-l]").forEach(function (b) { b.onclick = function () { go("lesson", +b.dataset.l); }; });
  scrollToAnchor("case-" + (UI.arg && UI.arg.id));
}
function vExceptions() {
  var h = '<button class="linkbtn" id="back">← Setninger</button><h1>Unntak</h1><p class="muted small">Unntakene som gjelder for leksjonene så langt. Ord med et unntak har merket «Unntak» på ordkortet.</p>';
  LES.exceptions.forEach(function (e) {
    var words = BASE.filter(function (w) { return w.ux && String(w.ux).split(",").indexOf(e.id) >= 0; }).slice(0, 12).map(function (w) { return w.b; });
    h += '<div class="panel" id="ux-' + e.id + '"><h3 style="font-size:1.05rem">' + esc(e.t) + '</h3><p class="small">' + markNames(esc(e.d)) + '</p>' + (words.length ? '<p class="small muted">Ord i ordlisten: ' + esc(words.join(", ")) + '</p>' : "") + '<button class="linkbtn" data-l="' + e.L + '" style="align-self:flex-start">Trenes i leksjon ' + e.L + '</button></div>';
  });
  view.innerHTML = h;
  $("back").onclick = function () { go("lessons"); };
  view.querySelectorAll("[data-l]").forEach(function (b) { b.onclick = function () { go("lesson", +b.dataset.l); }; });
  scrollToAnchor("ux-" + (UI.arg && UI.arg.id));
}
function scrollToAnchor(id) { var el = $(id); if (el) setTimeout(function () { el.scrollIntoView({ block: "start" }); window.scrollBy(0, -70); el.classList.add("anchor-hl"); }, 30); }
function startSent(L, n) {
  var t = now(), due = [], fresh = [], lv = lvlOf(L);
  if (L !== "m") LES.lessons[L].items.forEach(function (it, j) { var k = L + "-" + j, c = S.sent[k], o = Object.assign({ key: k, L: L }, it); if (!c) fresh.push(o); else if (isDue(c, t)) due.push(o); });
  else Object.keys(S.done).forEach(function (Lk) { LES.lessons[Lk].items.forEach(function (it, j) { var k = Lk + "-" + j; if (isDue(S.sent[k], t)) due.push(Object.assign({ key: k, L: +Lk }, it)); }); });
  var items = shuffle(due).concat(n === 20 ? fresh : fresh.slice(0, 3)).slice(0, Math.ceil(n * 0.6));
  if (lv === 1 && n === 20) items = due.concat(fresh).slice(0, n);
  UI.ss = { L: L, items: items, n: n, i: 0, sid: t, log: [], requeued: {}, streak: 0 };
  fillSent(); prepItem(); go("sent");
}
function fillSent() { var ss = UI.ss; while (ss.items.length < ss.n) ss.items.push(genItem(ss.L, lvlOf(ss.L))); }
function prepItem() {
  var ss = UI.ss, it = ss.items[ss.i] = genderize(ss.items[ss.i]), pool = [];
  if (it.gen && it.lvl !== lvlOf(ss.L) && !it.again) { it = ss.items[ss.i] = genItem(ss.L, lvlOf(ss.L)); }
  if (it.parts) { it.canon.forEach(function (x) { pool.push(x); }); it.parts.forEach(function (p) { if (p.opt) p.t.forEach(function (x) { if (pool.indexOf(x) < 0) pool.push(x); }); if (p.first) p.first.forEach(function (x) { if (pool.indexOf(x) < 0) pool.push(x); }); p.t.forEach(function (x) { var need = it.canon.filter(function (y) { return y === x; }).length, have = pool.filter(function (y) { return y === x; }).length; if (need > have || have === 0) pool.push(x); }); }); }
  else { var seen = {}; it.a.forEach(function (v) { v.split(" ").forEach(function (w) { var k = w.toLowerCase(); if (!seen[k]) { seen[k] = 1; pool.push(w); } }); }); }
  var low = pool.map(function (x) { return x.toLowerCase(); });
  (it.d || []).forEach(function (w) { if (low.indexOf(w.toLowerCase()) < 0) { pool.push(w); low.push(w.toLowerCase()); } });
  ss.pool = shuffle(pool.map(properTok));
  ss.picked = []; ss.state = "ask"; ss.typed = false; ss.shown = now(); ss.ms = 0; ss.ok = null; ss.claude = null; ss.mode = "t"; ss.note = null; ss.diag = null;
}
function lvlDots(v) { return '<span class="lvl" title="Nivå ' + v + '">' + [1, 2, 3].map(function (i) { return '<i class="' + (i <= v ? "on" : "") + '"></i>'; }).join("") + '</span>'; }
function vSent() {
  var ss = UI.ss, it = ss.items[ss.i];
  var h = planBar() + '<div class="row" style="justify-content:space-between"><span class="small muted">' + esc(lessonTitle(ss.L)) + ' · ' + (ss.i + 1) + ' av ' + ss.items.length + ' · ' + (it.gen ? "nivå " + (it.lvl || 1) + " " + lvlDots(it.lvl || 1) : "fast setning") + '</span><button class="btn sm ghost" id="quit">Avslutt</button></div><div class="progress"><div style="width:' + (100 * ss.i / ss.items.length) + '%"></div></div>';
  h += '<div class="card" style="min-height:0"><p class="prompt">' + markNames(esc(it.no)) + '</p>';
  if (ss.state === "ask") {
    if (!ss.typed) {
      h += '<div class="slots" aria-label="Ditt svar">' + ss.picked.map(function (pi, k) { return '<button class="tile" data-slot="' + k + '">' + esc(ss.pool[pi]) + '</button>'; }).join("") + '</div>';
      h += '<div class="pool">' + ss.pool.map(function (w, k) { return '<button class="tile' + (ss.picked.indexOf(k) >= 0 ? " used" : "") + '" data-tile="' + k + '">' + esc(w) + '</button>'; }).join("") + '</div>';
      h += '<div class="row"><button class="btn primary" id="check"' + (ss.picked.length ? "" : " disabled") + '>Sjekk</button><button class="btn" id="know">Jeg kan den</button><button class="btn ghost" id="type">Skriv selv</button></div>';
    } else {
      h += '<div class="typed"><input type="text" id="ans" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Skriv på bosnisk"><div class="keys">' + ["č", "ć", "dž", "đ", "š", "ž"].map(function (k) { return '<button data-k="' + k + '">' + k + '</button>'; }).join("") + '</div></div>';
      h += '<div class="row"><button class="btn primary" id="check-t">Sjekk</button><button class="btn" id="know">Jeg kan den</button><button class="btn ghost" id="tiles">Bruk brikker</button></div>';
    }
  } else if (ss.state === "self") {
    h += '<div class="fb"><span class="muted">Fasit</span><span class="ans">' + markNames(esc(itemAnswer(it))) + '</span>' + altText(it) + '</div><p>Hadde du rett?</p><div class="row"><button class="btn primary" id="self-ok">Riktig</button><button class="btn" id="self-bad">Feil likevel</button></div>';
  } else {
    if (!ss.typed && ss.mode === "t") h += '<div class="slots">' + ss.picked.map(function (pi) { return '<span class="tile ' + (ss.ok ? "ok" : "bad") + '">' + esc(ss.pool[pi]) + '</span>'; }).join("") + '</div>';
    if (ss.mode === "w") h += '<p><span class="muted">Du skrev:</span> <span style="font-family:var(--font-word)">' + esc(ss.typedText) + '</span></p>';
    h += '<div class="fb">' + (ss.ok ? '<span class="ok-t">✓ Riktig' + (ss.note ? ". " + esc(ss.note) : "") + '</span>' : '<span class="bad-t">✗ Ikke helt</span>') + '<span class="ans">' + markNames(esc(itemAnswer(it))) + '</span>' + altText(it) + '</div>';
    if (!ss.ok && ss.diag && ss.diag.length) h += '<div class="diag">' + ss.diag.map(function (m) { return '<p>' + markNames(esc(m)) + '</p>'; }).join("") + '</div>';
    if (it.x) h += '<p class="small">' + markNames(esc(it.x)) + '</p>';
    if (ss.claude) h += '<div class="claude" id="claude-out">' + esc(ss.claude.text || "Claude tenker …") + '</div>' + (ss.claude.right && !ss.ok ? '<button class="btn sm" id="approve">Godkjenn som riktig</button>' : "");
    if (it.gen && it.sig && it.sig.length && !it.blocked) h += '<button class="linkbtn" id="weird" style="align-self:flex-start">Rar setning? Ikke lag denne igjen</button>';
    h += '<div class="row"><button class="btn primary" id="next">Neste</button>' + (HAS.sample && !ss.claude && ss.mode !== "s" ? (!ss.ok && ss.mode === "w" ? '<button class="btn" id="ask-mean">Hva betyr det jeg skrev?</button>' : "") + '<button class="btn" id="ask">' + (ss.ok ? "Forklar med Claude" : "Spør Claude") + '</button>' : "") + '</div>';
  }
  h += '</div>';
  view.innerHTML = h;
  $("quit").onclick = function () { endSent(true); };
  view.querySelectorAll("[data-tile]").forEach(function (b) { longPress(b, function () { var nm = NAMEFORM[b.textContent]; if (nm) showTip(b, nm + " · " + nameOrigin(nm)); }); b.addEventListener("click", function () { if (b._lp) { b._lp = false; return; } ss.picked.push(+b.dataset.tile); render(); }); });
  view.querySelectorAll("[data-slot]").forEach(function (b) { b.onclick = function () { ss.picked.splice(+b.dataset.slot, 1); render(); }; });
  if ($("check")) $("check").onclick = function () { judge(ss.picked.map(function (k) { return ss.pool[k]; }).join(" "), "t"); };
  if ($("know")) $("know").onclick = function () { ss.ms = now() - ss.shown; ss.state = "self"; render(); };
  if ($("type")) $("type").onclick = function () { ss.typed = true; render(); setTimeout(function () { var i = $("ans"); if (i) i.focus(); }, 30); };
  if ($("tiles")) $("tiles").onclick = function () { ss.typed = false; render(); };
  view.querySelectorAll("[data-k]").forEach(function (b) { b.onclick = function () { var i = $("ans"), s = i.selectionStart || i.value.length; i.value = i.value.slice(0, s) + b.dataset.k + i.value.slice(i.selectionEnd || s); i.focus(); i.selectionStart = i.selectionEnd = s + b.dataset.k.length; }; });
  if ($("ans")) $("ans").onkeydown = function (e) { if (e.key === "Enter") $("check-t").click(); };
  if ($("check-t")) $("check-t").onclick = function () { var v = $("ans").value; ss.typedText = v; judge(v, "w"); };
  if ($("self-ok")) $("self-ok").onclick = function () { finishItem(true, "s"); };
  if ($("self-bad")) $("self-bad").onclick = function () { finishItem(false, "s"); };
  if ($("next")) $("next").onclick = function () { ss.i++; if (ss.i >= ss.items.length) endSent(); else { prepItem(); render(); } };
  if ($("ask")) $("ask").onclick = function () { askClaude(false); };
  if ($("weird")) $("weird").onclick = function () { blockItem(it); };
  if ($("ask-mean")) $("ask-mean").onclick = function () { askClaude(true); };
  if ($("approve")) $("approve").onclick = function () { var last = ss.log[ss.log.length - 1]; if (last) last[3] = 1; if (it.key) S.sent[it.key] = schedule(ss.prevState, 3, now()); ss.ok = true; ss.note = "Godkjent etter vurdering fra Claude"; changed(); render(); };
}
function altText(it) { if (it.parts) return it.parts.length > 2 ? '<span class="small muted">Andre rekkefølger kan også være riktige.</span>' : ""; return it.a.length > 1 ? '<span class="small muted">Også riktig: ' + markNames(esc(it.a.slice(1).map(cap).join(" / "))) + '</span>' : ""; }
function longPress(el, fn) { var tm; el.addEventListener("pointerdown", function () { tm = setTimeout(function () { el._lp = true; fn(); }, 450); }); ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) { el.addEventListener(ev, function () { clearTimeout(tm); }); }); el.addEventListener("contextmenu", function (e) { e.preventDefault(); }); }
function judge(ans, mode) {
  var ss = UI.ss, it = ss.items[ss.i], ok = itemAccepts(it, ans), note = null;
  if (!ok) { var nd = noDia(norm(ans)); if (it.parts ? accepts(it.parts.map(function (p) { var q = Object.assign({}, p); q.t = p.t.map(noDia); if (p.first) q.first = p.first.map(noDia); return q; }), nd.split(" ")) : it.a.some(function (v) { return noDia(norm(v)) === nd; })) { ok = true; note = "Men sjekk tegnene: č, ć, š, ž, đ"; } }
  ss.ms = now() - ss.shown; ss.note = note;
  if (!ok) ss.diag = diagnose(it, ans);
  finishItem(ok, mode);
}
function finishItem(ok, mode) {
  var ss = UI.ss, it = ss.items[ss.i], t = now();
  ss.ok = ok; ss.mode = mode; ss.state = "done";
  if (!ss.ms) ss.ms = t - ss.shown;
  if (it.key) { ss.prevState = S.sent[it.key]; S.sent[it.key] = schedule(S.sent[it.key], ok ? 3 : 1, t); }
  var lv = it.gen ? it.lvl || 1 : 0;
  var entry = [t, ss.L, mode, ok ? 1 : 0, Math.round(ss.ms), it.gen ? 1 : 0, ss.sid, it.f || "", lv, it.ux ? 1 : 0];
  S.logs.s.push(entry); ss.log.push(entry);
  if (it.gen && mode !== "s") { // nivåjustering
    var cur = lvlOf(ss.L), fast = ss.ms < 6000 + 3000 * cur;
    if (ok && fast) ss.streak++; else if (!ok) ss.streak = -1; else ss.streak = 0;
    var nv = cur; if (ss.streak >= 3) { nv = Math.min(3, cur + 1); ss.streak = 0; } else if (ss.streak < 0) { nv = Math.max(1, cur - 1); ss.streak = 0; }
    if (nv !== cur) { S.lvl[ss.L] = { v: nv, ts: t }; toast(nv > cur ? "Nivå " + nv + ": lengre setninger" : "Nivå " + nv + ": litt kortere setninger"); }
  }
  if (!ok && !ss.requeued[ss.i]) { ss.requeued[ss.i] = 1; ss.items.push(Object.assign({}, it, { again: 1 })); }
  changed(); render();
}
function endSent(quit) {
  var ss = UI.ss, unlocked = [];
  if (ss.L !== "m" && ss.log.length >= 5 && !S.done[ss.L]) { S.done[ss.L] = now(); unlocked = BASE.filter(function (w) { return w.lk === ss.L; }).map(function (w) { return w.b; }); changed(); }
  if (quit) UI.plan = null;
  if (ss.log.length) go("report", { kind: "s", L: ss.L, sid: ss.sid, log: ss.log, unlocked: unlocked }); else if (UI.plan) nextPlan(); else go(ss.L === "m" ? "lessons" : "lesson", ss.L);
}

function blockItem(it) { (it.sig || []).forEach(function (g) { S.block[g] = { ts: now() }; }); it.blocked = 1; changed(); toast("Takk. Den kombinasjonen blir ikke laget igjen."); render(); }
/* Muntlig oversettelse */
function oralPool() {
  var out = [];
  Object.keys(S.done).forEach(function (L) { LES.lessons[L].items.forEach(function (it, j) { out.push(Object.assign({ okey: "f:" + L + "-" + j, src: "f" }, it)); }); });
  allWords().forEach(function (wid) { var w = W(wid), st = wordStatus(wid); if ((st === "lært" || st === "utenat") && w.ex) { var e = w.ex.split("|"); if (e[1]) out.push({ okey: "x:" + wid, src: "x", no: e[1], a: [e[0].replace(/[.!?]$/, "")] }); } });
  return out;
}
function oralPoolSize() { return oralPool().length || Object.keys(S.done).length; }
function startOral(n) {
  var t = now(), pool = oralPool(), due = [], fresh = [];
  pool.forEach(function (it) { var c = S.oral[it.okey]; if (!c) fresh.push(it); else if (isDue(c, t)) due.push(it); });
  var items = shuffle(due).concat(shuffle(fresh)).slice(0, Math.ceil(n * 0.7));
  if (Object.keys(S.done).length) while (items.length < n) { var g = genItem("m", Math.max(2, lvlOf("m"))); g.src = "g"; items.push(g); }
  if (!items.length) { toast("Gjør en leksjon eller lær noen ord først."); return go("oral"); }
  UI.os = { items: shuffle(items), i: 0, log: [], shown: now(), state: "ask" };
  go("oral");
}
function oralSessions() { var by = {}; S.logs.o.forEach(function (l) { (by[l[5]] = by[l[5]] || []).push(l); }); return Object.keys(by).map(function (k) { var a = by[k]; return { sid: +k, t: a[0][0], n: a.length, ok: a.filter(function (l) { return l[2] === 3; }).length, med: median(a.map(function (l) { return l[3]; })) }; }).sort(function (x, y) { return x.t - y.t; }); }
function vOral() {
  var os = UI.os;
  if (!os || os.i >= os.items.length) {
    var n = oralPool().length, dueN = oralPool().filter(function (it) { return isDue(S.oral[it.okey], now()); }).length;
    view.innerHTML = '<h1>Oversett muntlig</h1><div class="panel"><p>Du ser en norsk setning. Si den høyt på bosnisk, trykk <b>Vis svar</b>, og vurder deg selv.</p><p class="small muted">Setningene kommer fra leksjonene du har gjort, eksempelsetningene til ordene du har lært, og generatoren. ' + n + ' faste setninger tilgjengelig, ' + dueN + ' til repetisjon i dag.</p>' + (n || Object.keys(S.done).length ? '<button class="btn primary big" id="o-go">Start (12 setninger)</button>' : '<p>Gjør en leksjon eller lær noen ord først, så har appen setninger å gi deg.</p>') + '</div>';
    if ($("o-go")) $("o-go").onclick = function () { UI.plan = null; startOral(12); };
    return;
  }
  var it = os.items[os.i] = genderize(os.items[os.i]);
  var h = planBar() + '<div class="row" style="justify-content:space-between"><span class="small muted">Muntlig · ' + (os.i + 1) + ' av ' + os.items.length + '</span><button class="btn sm ghost" id="quit">Avslutt</button></div><div class="progress"><div style="width:' + (100 * os.i / os.items.length) + '%"></div></div>';
  h += '<div class="card" style="min-height:260px"><p class="small muted">Si dette høyt på bosnisk:</p><p class="prompt" style="font-size:1.4rem">' + markNames(esc(it.no)) + '</p>';
  if (os.state === "ask") h += '<button class="btn primary big" id="o-show" style="margin-top:auto">Vis svar</button>';
  else h += '<div class="fb"><span class="ans">' + markNames(esc(itemAnswer(it))) + '</span>' + altText(it) + (it.x ? '<span class="small">' + markNames(esc(it.x)) + '</span>' : "") + '</div>' + (it.gen && it.sig && it.sig.length && !it.blocked ? '<button class="linkbtn" id="weird" style="align-self:flex-start">Rar setning? Ikke lag denne igjen</button>' : '') + '<div class="ratings3" style="margin-top:auto"><button class="r" data-o="1">Feil</button><button class="r" data-o="2">Nesten<small>feil endelse e.l.</small></button><button class="r" data-o="3">Riktig</button></div>';
  h += '</div>';
  view.innerHTML = h;
  $("quit").onclick = function () { UI.plan = null; var lg = os.log; UI.os = null; if (lg.length) go("report", { kind: "o", log: lg }); else go("oral"); };
  if ($("weird")) $("weird").onclick = function () { blockItem(it); };
  if ($("o-show")) $("o-show").onclick = function () { os.ms = now() - os.shown; os.state = "shown"; render(); };
  view.querySelectorAll("[data-o]").forEach(function (b) { b.onclick = function () {
    var g = +b.dataset.o, t = now();
    if (it.okey) S.oral[it.okey] = schedule(S.oral[it.okey], g, t);
    var e = [t, it.okey || "g", g, Math.round(os.ms || 0), it.src || "g", os.sid || (os.sid = t)]; S.logs.o.push(e); os.log.push(e);
    if (g === 1 && !it.again) os.items.push(Object.assign({}, it, { again: 1 }));
    changed(); os.i++; os.state = "ask"; os.shown = now();
    if (os.i >= os.items.length) { var lg = os.log; UI.os = null; go("report", { kind: "o", log: lg }); } else render();
  }; });
}

/* Claude */
var HAS = { sample: null, downloads: null };
var APPVER = "__APPVER__";
var OFFLINE = !(window.claude && window.claude.use); // kjører utenfor Claude, f.eks. som installert app
function askClaude(meaning) {
  var ss = UI.ss, it = ss.items[ss.i];
  var user = ss.mode === "w" ? ss.typedText : ss.mode === "t" ? ss.picked.map(function (k) { return ss.pool[k]; }).join(" ") : null;
  var head = "Du er lærer i bosnisk (ijekavisk standard) for en nordmann som lærer kasus og grammatikk.\nOppgave: oversett til bosnisk: «" + it.no + "»\nFasit: «" + itemAnswer(it) + "»" + (it.a && it.a.length > 1 ? "\nAndre godkjente varianter: " + it.a.slice(1).join(" / ") : "") + "\nBosnisk har ganske fri ordstilling, men trykklette småord (sam, je, ću, se, te) står på plass to.";
  var prompt = meaning ? head + "\nElevens svar: «" + user + "»\nOversett først elevens svar så ordrett som mulig til norsk, slik at eleven ser hva det faktisk betyr. Si om det gir mening på bosnisk. Forklar så kort (høyst fire setninger) hva som skiller det fra fasiten og hvorfor. Start med én linje: RIKTIG hvis elevens svar også er en riktig oversettelse av oppgaven, ellers FEIL. Skriv ren tekst uten markdown." :
    head + (user ? "\nElevens svar: «" + user + "»\nStart med én linje: RIKTIG hvis elevens svar er grammatisk riktig og betyr det samme som oppgaven, ellers FEIL. Forklar så kort på norsk (høyst fire setninger) hvilke former og kasus som trengs og hvorfor, og hva som eventuelt er feil." : "\nForklar kort på norsk (høyst fire setninger) hvilke former og kasus fasiten bruker og hvorfor.") + "\nSkriv ren tekst uten markdown.";
  ss.claude = { text: "" }; render();
  HAS.sample(prompt, { modelTier: "quick", onText: function (e) { ss.claude.text = e.text; var o = $("claude-out"); if (o) o.textContent = e.text; } }).then(function (r) {
    ss.claude.text = r.text; if (user && /^\s*RIKTIG/i.test(r.text)) ss.claude.right = true; if (UI.view === "sent") render();
  }).catch(function (e) {
    var code = e && e.code; ss.claude.text = code === "rate_limited" ? "Claude er opptatt eller du har nådd grensen din. Prøv igjen litt senere." : code === "not_granted" ? "Claude er slått av for denne appen. Du kan slå det på i appens tillatelser." : "Fikk ikke svar fra Claude. Prøv igjen senere.";
    if (code === "not_granted") HAS.sample = null; if (UI.view === "sent") render();
  });
}

/* Fremgang */
function lineChart(pts, fmt, id) {
  if (pts.length < 2) return '<p class="small muted">Kurven vises etter to økter.</p>';
  var Wd = 320, Hh = 110, pl = 36, pr = 10, pt = 10, pb = 18, mx = Math.max.apply(null, pts.map(function (p) { return p.v; })), top = Math.ceil(mx / 1000 / 5) * 5 * 1000 || 5000;
  var x = function (i) { return pl + i * (Wd - pl - pr) / (pts.length - 1); }, y = function (v) { return pt + (1 - v / top) * (Hh - pt - pb); };
  var path = pts.map(function (p, i) { return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(p.v).toFixed(1); }).join(" ");
  var s = '<div class="chart" id="' + id + '"><svg viewBox="0 0 ' + Wd + ' ' + Hh + '" role="img" aria-label="Median svartid per økt">';
  [0, top / 2, top].forEach(function (g) { s += '<line x1="' + pl + '" x2="' + (Wd - pr) + '" y1="' + y(g) + '" y2="' + y(g) + '" stroke="var(--line)" stroke-width="1"/><text x="' + (pl - 6) + '" y="' + (y(g) + 4) + '" font-size="10" text-anchor="end" fill="var(--muted)">' + Math.round(g / 1000) + ' s</text>'; });
  s += '<path d="' + path + '" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
  var li = pts.length - 1; s += '<circle cx="' + x(li) + '" cy="' + y(pts[li].v) + '" r="4.5" fill="var(--accent)" stroke="var(--surface)" stroke-width="2"/>';
  pts.forEach(function (p, i) { s += '<rect x="' + (x(i) - 10) + '" y="0" width="20" height="' + Hh + '" fill="transparent" data-i="' + i + '"/>'; });
  s += '<text x="' + pl + '" y="' + (Hh - 3) + '" font-size="10" fill="var(--muted)">første økt</text><text x="' + (Wd - pr) + '" y="' + (Hh - 3) + '" font-size="10" text-anchor="end" fill="var(--muted)">siste</text></svg><div class="cap">Siste økt: ' + fmt(pts[li]) + '</div></div>';
  return s;
}
function bindChart(id, list, fmt) { var el = $(id); if (!el) return; el.querySelectorAll("rect[data-i]").forEach(function (r) { function show() { el.querySelector(".cap").textContent = "Økt " + (+r.dataset.i + 1) + ": " + fmt(list[+r.dataset.i]); } r.addEventListener("pointerenter", show); r.addEventListener("click", show); }); }
function vStats() {
  var tt = totals(), t = now(), ds = dayStart(t), h = '<h1>Fremgang</h1>';
  h += '<div class="tiles3"><div class="stat"><b>' + tt.learned + '</b><span>ord lært</span></div><div class="stat"><b>' + tt.utenat + '</b><span>ord utenat</span></div><div class="stat"><b>' + streak() + '</b><span>dager på rad</span></div></div>';
  h += '<p class="small muted">«Utenat» betyr at begge retninger har minst 21 dagers intervall. Nye ord igjen: ' + tt.ny + '. Småord som venter på leksjonen sin: ' + tt.venter + '.</p>';
  var r30 = S.logs.r.filter(function (l) { return l[0] > t - 30 * DAY; }), g30 = r30.filter(function (l) { return l[4] >= 0; });
  var s30 = S.logs.s.filter(function (l) { return l[0] > t - 30 * DAY; }), ux30 = s30.filter(function (l) { return l[9]; });
  h += '<div class="panel"><h2>Siste 30 dager</h2><table class="t"><tr><td>Ordkort vurdert</td><td>' + r30.length + '</td></tr><tr><td>Ordkort kunne (ikke «Igjen»)</td><td>' + pct(r30.filter(function (l) { return l[2] > 1; }).length, r30.length) + '</td></tr><tr><td>Riktig kjønn</td><td>' + pct(g30.filter(function (l) { return l[4] === 1; }).length, g30.length) + '</td></tr><tr><td>Setninger riktig</td><td>' + pct(s30.filter(function (l) { return l[3]; }).length, s30.length) + '</td></tr><tr><td>Setninger med unntak riktig</td><td>' + pct(ux30.filter(function (l) { return l[3]; }).length, ux30.length) + ' <span class="muted">(' + ux30.length + ')</span></td></tr><tr><td>Vanskelige ord</td><td>' + leechList().length + '</td></tr></table></div>';
  var tg = {}; s30.forEach(function (l) { if (!l[7]) return; tg[l[7]] = tg[l[7]] || [0, 0]; tg[l[7]][0]++; tg[l[7]][1] += l[3]; });
  var tk = Object.keys(tg).filter(function (k) { return tg[k][0] >= 3; }).sort(function (a, b) { return tg[a][1] / tg[a][0] - tg[b][1] / tg[b][0]; });
  if (tk.length) h += '<div class="panel"><h2>Treffsikkerhet per tema (30 dager)</h2><p class="small muted">Svakest først. Generatoren gir deg flere setninger der du bommer.</p><table class="t"><tr><th>Tema</th><th>Antall</th><th>Riktig</th></tr>' + tk.map(function (k) { return '<tr><td>' + esc(TAGN[k] || k) + '</td><td>' + tg[k][0] + '</td><td>' + pct(tg[k][1], tg[k][0]) + '</td></tr>'; }).join("") + '</table></div>';
  var fc = [0, 0, 0, 0, 0, 0, 0];
  Object.keys(S.cards).forEach(function (k) { var c = S.cards[k]; if (c.su || !c.due || c.st === 0) return; var di = Math.max(0, Math.floor((dayStart(c.due) - ds) / DAY)); if (di < 7) fc[di]++; });
  var mf = Math.max.apply(null, fc) || 1, dn = ["I dag", "I morgen"];
  h += '<div class="panel"><h2>Repetisjoner de neste 7 dagene</h2><div class="bars">' + fc.map(function (n, i) { var d = new Date(ds + i * DAY); return '<span>' + (dn[i] || d.toLocaleDateString("nb-NO", { weekday: "short", day: "numeric" })) + '</span><div class="bar" style="width:' + (100 * n / mf) + '%"></div><span>' + n + '</span>'; }).join("") + '</div></div>';
  h += '<div class="panel"><h2>Setninger: median svartid per økt</h2><p class="small muted">Lavere er bedre. Nivået står i parentes, siden lengre setninger tar lengre tid. Trykk på kurven for å se en økt.</p>';
  var charts = [], fmtS = function (s) { return secs(s.med) + ", " + pct(s.ok, s.n) + " riktig (" + new Date(s.t).toLocaleDateString("nb-NO") + ")"; };
  LES.lessons.map(function (l, i) { return i; }).concat(["m"]).forEach(function (i) {
    var ss = sessions(i).slice(-20); if (!ss.length) return;
    charts.push(["ch" + i, ss]);
    h += '<h3 style="font-size:.95rem;font-weight:600">' + (i === "m" ? "" : i + ". ") + esc(lessonTitle(i)) + ' <span class="muted small">(nivå ' + lvlOf(i) + ')</span></h3>' + lineChart(ss.map(function (s) { return { v: s.med, s: s }; }), function (p) { return fmtS(p.s); }, "ch" + i);
  });
  if (!charts.length) h += '<p class="small muted">Ingen setningsøkter ennå.</p>';
  var bm = {}; S.logs.s.forEach(function (l) { bm[l[2]] = bm[l[2]] || [0, 0]; bm[l[2]][0]++; bm[l[2]][1] += l[3]; });
  if (charts.length) h += '<table class="t"><tr><th>Svarmåte</th><th>Antall</th><th>Riktig</th></tr>' + [["t", "Brikker"], ["w", "Skrevet"], ["s", "Egenvurdert"]].map(function (m) { var v = bm[m[0]] || [0, 0]; return '<tr><td>' + m[1] + '</td><td>' + v[0] + '</td><td>' + pct(v[1], v[0]) + '</td></tr>'; }).join("") + '</table>';
  h += '</div>';
  var os = oralSessions().slice(-20);
  h += '<div class="panel"><h2>Muntlig: median tid før svar</h2>' + (os.length ? lineChart(os.map(function (s) { return { v: s.med, s: s }; }), function (p) { return secs(p.s.med) + ", " + pct(p.s.ok, p.s.n) + " riktig"; }, "cho") : '<p class="small muted">Ingen muntlige økter ennå.</p>') + '</div>';
  view.innerHTML = h;
  charts.forEach(function (c) { bindChart(c[0], c[1], fmtS); });
  bindChart("cho", os, function (s) { return secs(s.med) + ", " + pct(s.ok, s.n) + " riktig"; });
}

/* Mer */
function vMore() {
  var n = leechList().length;
  view.innerHTML = '<h1>Mer</h1><div class="list">' +
    [["words", "Ordliste", "Søk, rediger og legg til egne ord"], ["leeches", "Vanskelige ord", n ? n + " ord du sliter med" : "Ingen ennå"], ["names", "Navn", "Navnene i setningene og hvor de kommer fra"], ["settings", "Innstillinger", "Palett, tema, nye ord per dag, bobler"], ["backup", "Sikkerhetskopi", "Last ned eller gjenopprett fremgangen"], ["homescreen", "Legg appen på hjemskjermen", "Slik gjør du det i Chrome"]]
      .map(function (x) { return '<button class="li" data-v="' + x[0] + '"><span class="l"><b style="font-family:var(--font-ui);font-size:1rem">' + x[1] + '</b><span>' + x[2] + '</span></span><span class="muted">›</span></button>'; }).join("") + '</div><p class="small muted">Versjon ' + esc(APPVER) + (OFFLINE ? " · offline" : " · Claude") + '</p>';
  view.querySelectorAll("[data-v]").forEach(function (b) { b.onclick = function () { go(b.dataset.v); }; });
}
function vNames() {
  var h = '<button class="linkbtn" id="back">← Mer</button><h1>Navn</h1><p class="small muted">Trykk på et navn i en setning for å se hvor det kommer fra. Her kan du rette merkelappene.</p><div class="list">';
  LES.names.forEach(function (n) { h += '<button class="li" data-n="' + esc(n.b) + '"><span class="l"><b>' + esc(n.b) + '</b><span>' + esc(nameOrigin(n.b)) + '</span></span><span class="chip chip-' + n.g + '">' + GN[n.g][0] + '</span></button>'; });
  h += '</div>';
  view.innerHTML = h;
  $("back").onclick = function () { go("more"); };
  view.querySelectorAll("[data-n]").forEach(function (b) { b.onclick = function () {
    var nm = b.dataset.n, cur = nameOrigin(nm), wrap = document.createElement("form"); wrap.className = "panel";
    wrap.innerHTML = '<label class="f">Opprinnelse for ' + esc(nm) + '<input type="text" id="n-o" value="' + esc(cur) + '"></label><div class="row"><button class="btn primary" type="submit">Lagre</button><button class="btn" type="button" id="n-x">Avbryt</button></div>';
    b.replaceWith(wrap); $("n-o").focus();
    wrap.onsubmit = function (e) { e.preventDefault(); S.nameEdits[nm] = { o: $("n-o").value.trim(), ts: now() }; changed(); toast("Lagret"); render(); };
    $("n-x").onclick = render;
  }; });
}
function vWords() {
  var h = '<button class="linkbtn" id="back">← Mer</button><h1>Ordliste</h1><input type="search" id="wq" placeholder="Søk på bosnisk eller norsk" value="' + esc(UI.wq || "") + '"><button class="btn" id="add">Legg til eget ord</button><div class="list" id="wl"></div>';
  view.innerHTML = h;
  function list() {
    var q = norm($("wq").value), qd = noDia(q), out = [], ids = allWords();
    for (var i = 0; i < ids.length && out.length < 80; i++) { var w = W(ids[i]); if (!q || noDia(norm(w.b)).indexOf(qd) >= 0 || norm(w.n).indexOf(q) >= 0) out.push(w); }
    $("wl").innerHTML = out.map(function (w) { return '<button class="li" data-id="' + esc(w.i) + '"><span class="l"><b>' + esc(w.b) + '</b><span>' + esc(w.n) + '</span></span><span class="row" style="flex-wrap:nowrap">' + (w.t === "n" ? gChip(w) : "") + '<span class="small muted">' + wordStatus(w.i) + '</span></span></button>'; }).join("") || '<p class="muted">Ingen treff.</p>';
    $("wl").querySelectorAll("[data-id]").forEach(function (b) { b.onclick = function () { var id = b.dataset.id; go("edit", { id: isNaN(+id) ? id : +id, back: "words" }); }; });
  }
  $("wq").oninput = function () { UI.wq = this.value; list(); };
  $("back").onclick = function () { go("more"); };
  $("add").onclick = function () { go("edit", { id: null, back: "words" }); };
  list();
}
var FIELDS = [["b", "Bosnisk"], ["n", "Norsk"], ["pl", "Flertall (uregelmessig)"], ["asp", "Aspekt (verb)"], ["k", "Kasus (preposisjon)"], ["ek", "Ekavisk form"], ["ex", "Eksempel (bosnisk|norsk)"], ["cx", "Kontekstsetning for småord (bosnisk|norsk)"], ["nt", "Merknad"], ["hk", "Huskeregel"]];
function vEdit() {
  var a = UI.arg, isNew = a.id == null, w = isNew ? { t: "n", g: "m" } : W(a.id), custom = !isNew && typeof a.id === "string";
  var h = '<button class="linkbtn" id="back">← Tilbake</button><h1>' + (isNew ? "Nytt ord" : esc(w.b)) + '</h1><form class="panel" id="ef">';
  h += '<label class="f">Ordklasse<select id="f-t">' + Object.keys(TYPE).map(function (k) { return '<option value="' + k + '"' + (w.t === k ? " selected" : "") + '>' + TYPE[k] + '</option>'; }).join("") + '</select></label>';
  h += '<label class="f" id="gwrap">Kjønn<select id="f-g">' + ["m", "z", "s"].map(function (g) { return '<option value="' + g + '"' + (w.g === g ? " selected" : "") + '>' + GN[g][0] + " · " + GN[g][2] + '</option>'; }).join("") + '</select></label>';
  FIELDS.forEach(function (f) { var big = /^(nt|hk|ex|cx)$/.test(f[0]); h += '<label class="f">' + f[1] + (big ? '<textarea id="f-' + f[0] + '">' + esc(w[f[0]] || "") + '</textarea>' : '<input type="text" id="f-' + f[0] + '" value="' + esc(w[f[0]] || "") + '">') + '</label>'; });
  h += '<div class="row"><button class="btn primary" type="submit">Lagre</button>' + (!isNew && !custom && S.edits[a.id] ? '<button class="btn" type="button" id="reset">Tilbakestill til original</button>' : "") + (custom ? '<button class="btn" type="button" id="del">Slett ordet</button>' : "") + '</div><p class="small muted" id="emsg"></p></form>' + (!isNew && !custom ? '<div class="panel"><h2>Rapporter feil</h2><p class="small muted">Ser du en feil i ordet? Rett feltene over, skriv gjerne en kommentar, og send rapporten til Alexander på SMS.</p><label class="f">Kommentar (valgfritt)<textarea id="rep-c" placeholder="For eksempel: kjønnet er feil, eller oversettelsen passer ikke"></textarea></label><a class="btn primary" id="rep" href="#" style="text-decoration:none">Rapporter feil til Alexander</a><div id="rep-box" hidden><p class="small muted">Fikk du ikke opp SMS? Kopier teksten og send den selv:</p><textarea id="rep-t" readonly style="min-height:110px"></textarea><button class="btn sm" type="button" id="rep-copy">Kopier</button></div></div>' : "");
  view.innerHTML = h;
  function gvis() { $("gwrap").hidden = $("f-t").value !== "n"; }
  $("f-t").onchange = gvis; gvis();
  function back() { if (a.back === "cards") { UI.view = "cards"; render(); } else go(a.back || "words"); }
  $("back").onclick = back;
  $("ef").onsubmit = function (e) {
    e.preventDefault();
    var o = { t: $("f-t").value }; if (o.t === "n") o.g = $("f-g").value;
    FIELDS.forEach(function (f) { o[f[0]] = $("f-" + f[0]).value.trim(); });
    if (!o.b || !o.n) { $("emsg").textContent = "Fyll inn både bosnisk og norsk."; return; }
    o.ts = now();
    if (isNew) { o.i = "c" + now().toString(36); S.custom.unshift(o); BYID[o.i] = o; }
    else if (custom) Object.assign(BYID[a.id], o);
    else { var base = BYID[a.id], diff = { ts: o.ts }; Object.keys(o).forEach(function (k) { if (k !== "ts" && (o[k] || "") !== (base[k] || "")) diff[k] = o[k]; }); S.edits[a.id] = diff; }
    changed(); toast("Lagret"); back();
  };
  if ($("reset")) $("reset").onclick = function () { S.edits[a.id] = { ts: now(), reset: 1 }; changed(); toast("Tilbakestilt"); back(); };
  if ($("del")) $("del").onclick = function () { var c = BYID[a.id]; c.del = 1; c.ts = now(); changed(); toast("Slettet"); go("words"); };
  function reportText() {
    var base = BYID[a.id], lines = ["Bosnisk: feil i ordlisten", "Ord-ID: " + a.id, "Ord: " + base.b + " (" + base.n + ")"], ch = [];
    var cur = { t: $("f-t").value, g: $("f-t").value === "n" ? $("f-g").value : base.g };
    FIELDS.forEach(function (f) { cur[f[0]] = $("f-" + f[0]).value.trim(); });
    Object.keys(cur).forEach(function (k) { if ((cur[k] || "") !== (base[k] || "") && !(k === "g" && base.t !== "n" && cur.t !== "n")) { var show = function (v) { return k === "g" ? (GN[v] ? GN[v][0] : v || "") : k === "t" ? TYPE[v] || v || "" : v || ""; }; ch.push("- " + (({ t: "Ordklasse", g: "Kjønn" })[k] || (FIELDS.filter(function (f) { return f[0] === k; })[0] || [k, k])[1]) + ": «" + show(base[k]) + "» → «" + show(cur[k]) + "»"); } });
    if (ch.length) lines.push("Endringer:", ch.join("\n")); else lines.push("Ingen felt endret.");
    var c = $("rep-c").value.trim(); if (c) lines.push("Kommentar: " + c);
    return lines.join("\n");
  }
  if ($("rep")) $("rep").onclick = function () {
    var txt = reportText(), l = $("rep");
    l.href = "sms:?body=" + encodeURIComponent(txt);
    $("rep-t").value = txt; $("rep-box").hidden = false;
  };
  if ($("rep-copy")) $("rep-copy").onclick = function () { var t = $("rep-t"); navigator.clipboard.writeText(t.value).then(function () { toast("Kopiert"); }).catch(function () { t.select(); toast("Marker teksten og kopier"); }); };
}
function leechList() { return allWords().filter(function (w) { return isLeech(w) || genderMiss(w) >= 4; }); }
function vLeeches() {
  var ids = leechList();
  var h = '<button class="linkbtn" id="back">← Mer</button><h1>Vanskelige ord</h1><p class="muted small">Ord du har glemt ' + S.settings.leech + ' ganger eller mer, eller bommet på kjønnet minst 4 ganger. Skriv en huskeregel, start ordet på nytt eller sett det på pause.</p>';
  if (!ids.length) h += '<div class="panel"><p>Ingen vanskelige ord ennå. Når et ord blir glemt gang på gang, dukker det opp her.</p></div>';
  ids.forEach(function (wid) {
    var w = W(wid), r = S.cards[wid + ":r"] || {}, p = S.cards[wid + ":p"] || {}, su = r.su || p.su;
    h += '<div class="panel"><div class="answer-row"><span class="bs" style="font-size:1.4rem">' + esc(w.b) + '</span>' + gChip(w) + '</div><p>' + esc(w.n) + '</p><p class="small muted">Glemt: ' + ((r.lapses || 0) + (p.lapses || 0)) + ' ganger · Feil kjønn: ' + genderMiss(wid) + (su ? " · på pause" : "") + '</p>' + (w.hk ? '<p class="small"><b>Huskeregel:</b> ' + esc(w.hk) + '</p>' : "") + '<div class="row"><button class="btn sm" data-a="hk" data-w="' + esc(wid) + '">Huskeregel</button><button class="btn sm" data-a="reset" data-w="' + esc(wid) + '">Start på nytt</button><button class="btn sm" data-a="pause" data-w="' + esc(wid) + '">' + (su ? "Fortsett" : "Sett på pause") + '</button></div></div>';
  });
  view.innerHTML = h;
  $("back").onclick = function () { go("more"); };
  view.querySelectorAll("[data-a]").forEach(function (b) {
    b.onclick = function () {
      var wid = isNaN(+b.dataset.w) ? b.dataset.w : +b.dataset.w, keys = [wid + ":r", wid + ":p"];
      if (b.dataset.a === "hk") return go("edit", { id: wid, back: "leeches" });
      if (b.dataset.a === "reset") keys.forEach(function (k) { S.cards[k] = { st: 0, reps: 0, lapses: 0, last: now(), gm: 0 }; });
      if (b.dataset.a === "pause") { var on = !(S.cards[keys[0]] || {}).su; keys.forEach(function (k) { var c = Object.assign({ st: 0 }, S.cards[k]); if (on) c.su = 1; else delete c.su; c.last = now(); S.cards[k] = c; }); }
      changed(); render();
    };
  });
}
function applyLook() {
  var r = document.documentElement, s = S.settings;
  if (s.palette === "neretva") r.removeAttribute("data-palette"); else r.setAttribute("data-palette", s.palette);
  if (s.theme === "system") { if (UI.themed) r.removeAttribute("data-theme"); } else { r.setAttribute("data-theme", s.theme); UI.themed = 1; }
}
function vSettings() {
  var s = S.settings;
  var seg = function (id, opts, cur) { return '<div class="seg" role="group" id="' + id + '">' + opts.map(function (o) { return '<button type="button" data-v="' + o[0] + '" aria-pressed="' + (cur === o[0]) + '">' + o[1] + '</button>'; }).join("") + '</div>'; };
  view.innerHTML = '<button class="linkbtn" id="back">← Mer</button><h1>Innstillinger</h1><div class="panel"><h2>Palett</h2>' + seg("pal", [["neretva", "Neretva"], ["bascarsija", "Baščaršija"], ["crvena", "Crvena"]], s.palette) + '<h2>Tema</h2>' + seg("thm", [["system", "System"], ["light", "Lys"], ["dark", "Mørk"]], s.theme) + '<h2>Jeg er</h2>' + seg("me", [["m", "Mann · umoran sam"], ["z", "Kvinne · umorna sam"]], s.me || "m") + '</div>' +
    '<form class="panel" id="sf"><label class="f">Nye ord per dag<input type="number" id="s-new" min="1" max="100" value="' + s.newPerDay + '"></label><label class="f">Antall glipp før et ord regnes som vanskelig<input type="number" id="s-leech" min="3" max="20" value="' + s.leech + '"></label><label class="f">Navneboble: grunntid i millisekunder<input type="number" id="s-tb" min="300" max="5000" step="100" value="' + s.tipBase + '"></label><label class="f">Navneboble: ekstra tid per tegn (ms)<input type="number" id="s-tc" min="0" max="200" step="5" value="' + s.tipChar + '"></label><button class="btn primary" type="submit">Lagre</button></form>';
  $("back").onclick = function () { go("more"); };
  function segH(id, key) { $(id).querySelectorAll("button").forEach(function (b) { b.onclick = function () { s[key] = b.dataset.v; s.ts = now(); applyLook(); changed(); render(); }; }); }
  segH("pal", "palette"); segH("thm", "theme"); segH("me", "me");
  $("sf").onsubmit = function (e) { e.preventDefault(); s.newPerDay = Math.max(1, Math.min(100, +$("s-new").value || 15)); s.leech = Math.max(3, Math.min(20, +$("s-leech").value || 8)); s.tipBase = Math.max(300, Math.min(5000, +$("s-tb").value || 800)); s.tipChar = Math.max(0, Math.min(200, +$("s-tc").value || 0)); s.ts = now(); changed(); toast("Lagret"); };
}
function vBackup() {
  view.innerHTML = '<button class="linkbtn" id="back">← Mer</button><h1>Sikkerhetskopi</h1><div class="panel"><p>' + (OFFLINE ? 'Fremgangen lagres bare på denne enheten. Ta en sikkerhetskopi av og til, så mister du ingenting om nettleserdata slettes. Filen kan også flyttes mellom offline-versjonen og Claude-versjonen.' : 'Fremgangen lagres på telefonen og synkroniseres til Claude-kontoen din. En sikkerhetskopi er en fil du kan ta vare på i tillegg, og den kan flyttes til offline-versjonen.') + '</p>' + (HAS.downloads || OFFLINE ? '<button class="btn primary" id="dl">Last ned sikkerhetskopi</button>' : '<p class="small muted">Nedlasting er ikke tilgjengelig her. Kopier teksten under og lagre den et trygt sted.</p><textarea id="dump" readonly style="min-height:120px"></textarea><button class="btn" id="copy">Kopier</button>') + '</div><div class="panel"><h2>Gjenopprett</h2><p class="small muted">Velg en sikkerhetskopi. Den slås sammen med det som er her, og den nyeste vurderingen av hvert kort vinner.</p><input type="file" id="up" accept="application/json,.json"></div>';
  $("back").onclick = function () { go("more"); };
  if ($("dl") && !HAS.downloads) $("dl").onclick = function () { var url = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: "application/json" })), a = document.createElement("a"); a.href = url; a.download = "bosnisk-" + today() + ".json"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 2000); toast("Sikkerhetskopien er lastet ned"); };
  else if ($("dl")) $("dl").onclick = function () { HAS.downloads.save({ filename: "bosnisk-" + today() + ".json", data: JSON.stringify(S) }).then(function (r) { if (r && r.status === "saved") toast("Lagret"); }).catch(function () { toast("Nedlastingen ble avbrutt"); }); };
  if ($("dump")) $("dump").value = JSON.stringify(S);
  if ($("copy")) $("copy").onclick = function () { var t = $("dump"); navigator.clipboard.writeText(t.value).then(function () { toast("Kopiert"); }).catch(function () { t.select(); toast("Marker teksten og kopier"); }); };
  $("up").onchange = function () { var f = this.files[0]; if (!f) return; var rd = new FileReader(); rd.onload = function () { try { mergeAll(JSON.parse(rd.result)); indexCustom(); changed(); toast("Gjenopprettet"); go("home"); } catch (e) { toast("Filen kunne ikke leses. Velg en sikkerhetskopi fra Bosnisk."); } }; rd.readAsText(f); };
}
function vHomescreen() {
  if (OFFLINE) {
    view.innerHTML = '<button class="linkbtn" id="back">← Mer</button><h1>Installer appen</h1><div class="panel"><p>I Chrome på Android:</p><ol style="margin:0;padding-left:1.2em;display:flex;flex-direction:column;gap:6px"><li>Trykk på de tre prikkene øverst til høyre.</li><li>Velg <b>Installer app</b> (eller <b>Legg til på startsiden</b>).</li><li>Trykk <b>Installer</b>.</li></ol><p class="small muted">Appen åpnes da i eget vindu og virker uten nett. Når det kommer en ny versjon, lastes den ned automatisk neste gang du er på nett.</p></div>';
    $("back").onclick = function () { go("more"); }; return;
  }
  view.innerHTML = '<button class="linkbtn" id="back">← Mer</button><h1>Legg appen på hjemskjermen</h1><div class="panel"><p>I Chrome på Android:</p><ol style="margin:0;padding-left:1.2em;display:flex;flex-direction:column;gap:6px"><li>Åpne lenken til appen i Chrome.</li><li>Trykk på de tre prikkene øverst til høyre.</li><li>Velg <b>Legg til på startsiden</b>.</li><li>Gi snarveien navnet <b>Bosnisk</b> og trykk <b>Legg til</b>.</li></ol><p class="small muted">Du må være logget inn på claude.ai i Chrome. Chrome husker innloggingen.</p></div>';
  $("back").onclick = function () { go("more"); };
}

/* ---------- Ord i sammenheng (luke-kort) ---------- */
function clozeOK(w) { return w && w.t === "n" && w.g && !w.pt && !(w.ux && String(w.ux).indexOf("pl-irr") >= 0 && w.b === "oko"); }
function clozeFor(w) {
  // Norske former: bestemt (nb/nd) til «om …» og «med …», ubestemt (ordboksformen) til «ingen …»
  var indef = w.n.split(/[;,(]/)[0].trim(), def = w.nb || w.nd || indef, fr = [], an = w.an && w.g === "m";
  if (w.cat && w.cat.indexOf("pl") >= 0 && w.ndir) {
    fr.push({ cs: "lok", bs: cap(w.prep || "u") + " ___ sam.", no: "Jeg er " + w.nd + ".", why: (w.prep || "u") + " + lokativ: hvor." });
    fr.push({ cs: "akk", bs: "Idem " + (w.prep || "u") + " ___.", no: "Jeg drar " + w.ndir + ".", why: (w.prep || "u") + " + akkusativ: hvorhen." });
  } else {
    fr.push({ cs: "lok", bs: "Govorimo o ___.", no: "Vi snakker om " + def + ".", why: "o + lokativ: «om»." });
    var fd = w.cat && w.cat.indexOf("fd") >= 0;
    fr.push({ cs: "gen", bs: "Nema ___.", no: w.an ? cap(def) + " er ikke her." : (fd || /et$/.test(def)) ? "Det er ikke noe " + indef.replace(/^(en|et|ei) /, "") + "." : "Det er ingen " + indef + ".", why: "nema + genitiv: noe eller noen finnes ikke." });
    if (w.cat) fr.push({ cs: "akk", bs: "Vidim ___.", no: "Jeg ser " + (w.nd || def) + ".", why: "Objektet står i akkusativ." + (an ? " Levende hankjønn får -a." : w.g === "m" ? " Ting i hankjønn er like i nominativ og akkusativ." : "") });
    if (w.an) fr.push({ cs: "ins", bs: "Idem s ___.", no: "Jeg går med " + (w.nd || def) + ".", why: "s + instrumental: sammen med." });
  }
  var f = pick(fr), right = decl(w, f.cs), opts = uniq([right].concat(otherForms(w, f.cs, 3)));
  if (f.cs === "ins" && /^([sšzž]|ps|mn)/i.test(right)) f = Object.assign({}, f, { bs: f.bs.replace("s ___", "sa ___") });
  return { f: f, right: right, opts: shuffle(opts) };
}

/* ---------- Dialoger ---------- */
function vDialogs() {
  var h = '<button class="linkbtn" id="back">← Setninger</button><h1>Dialoger</h1><p class="small muted">Korte samtaler med ord og grammatikk fra leksjonene. Les høyt, prøv å forstå, og trykk på en linje for å se oversettelsen. En dialog låses opp når du har gjort leksjonen sin.</p><div class="list">';
  LES.dialogs.forEach(function (d) {
    var open = S.done[d.L], best = S.dlg[d.id];
    h += '<button class="li" data-d="' + d.id + '"' + (open ? "" : " disabled") + '><span class="l"><span class="lesson-n">Leksjon ' + d.L + (best ? ' · <span class="done-dot">✓ lest</span>' : "") + '</span><b>' + esc(d.title) + '</b><span>' + esc(open ? d.sub : "Låses opp etter leksjon " + d.L) + '</span></span><span class="muted">' + (open ? "›" : "🔒") + '</span></button>';
  });
  view.innerHTML = h + '</div>';
  $("back").onclick = function () { go("lessons"); };
  view.querySelectorAll("[data-d]").forEach(function (b) { b.onclick = function () { if (!b.disabled) { UI.dl = { id: b.dataset.d, shown: {}, all: false, ans: {} }; go("dialog"); } }; });
}
function vDialog() {
  var st = UI.dl, d = LES.dialogs.filter(function (x) { return x.id === st.id; })[0];
  if (!st.order) st.order = d.q.map(function (q) { return shuffle(q.o.map(function (_, i) { return i; })); });
  var h = '<button class="linkbtn" id="back">← Dialoger</button><h1>' + esc(d.title) + '</h1><p class="small muted">' + esc(d.sub) + (/[.?!]$/.test(d.sub) ? " " : ". ") + 'Trykk på en linje for oversettelse.</p><div class="panel" style="gap:4px">';
  d.lines.forEach(function (l, i) {
    var sh = st.all || st.shown[i];
    h += '<button class="li" data-ln="' + i + '" style="flex-direction:column;align-items:flex-start;gap:2px;text-align:left"><span class="small muted" style="width:100%">' + markNames(esc(l[0])) + '</span><span style="font-family:var(--font-word);font-size:1.12rem;width:100%">' + markNames(esc(l[1])) + '</span>' + (sh ? '<span class="small" style="width:100%">' + markNames(esc(l[2])) + '</span>' : "") + '</button>';
  });
  h += '<button class="btn sm" id="all" style="align-self:flex-start;margin-top:6px">' + (st.all ? "Skjul oversettelsen" : "Vis all oversettelse") + '</button></div><div class="panel"><h2>Forstod du?</h2>';
  d.q.forEach(function (q, qi) {
    h += '<p>' + esc(q.q) + '</p><div class="stack">' + st.order[qi].map(function (oi) { var a = st.ans[qi], cls = a == null ? "" : oi === 0 ? " ok" : a === oi ? " bad" : ""; return '<button class="tile' + cls + '" data-q="' + qi + '" data-o="' + oi + '" style="text-align:left;font-family:var(--font-ui);font-size:.95rem"' + (a != null ? " disabled" : "") + '>' + esc(q.o[oi]) + '</button>'; }).join("") + '</div>';
  });
  var done = Object.keys(st.ans).length === d.q.length;
  if (done) { var sc = d.q.filter(function (_, qi) { return st.ans[qi] === 0; }).length; h += '<p class="' + (sc === d.q.length ? "ok-t" : "") + '">' + sc + ' av ' + d.q.length + ' riktig.</p>'; }
  view.innerHTML = h + '</div>';
  $("back").onclick = function () { go("dialogs"); };
  $("all").onclick = function () { st.all = !st.all; render(); };
  view.querySelectorAll("[data-ln]").forEach(function (b) { b.addEventListener("click", function (e) { if (e.target.closest(".nm")) return; st.shown[b.dataset.ln] = !st.shown[b.dataset.ln]; render(); }); });
  view.querySelectorAll("[data-q]").forEach(function (b) { b.onclick = function () {
    st.ans[b.dataset.q] = +b.dataset.o;
    if (Object.keys(st.ans).length === d.q.length) { var sc = d.q.filter(function (_, qi) { return st.ans[qi] === 0; }).length, prev = S.dlg[d.id]; if (!prev || sc >= prev.best) S.dlg[d.id] = { best: sc, ts: now() }; changed(); }
    render();
  }; });
}

/* ---------- Bøyningsdrill ---------- */
var PRON_BS = ["ja", "ti", "on/ona", "mi", "vi", "oni"];
function drillItem() {
  var r = Math.random(), vs = LES.verbs.filter(function (v) { return v.inf !== "kupiti"; }).concat(LES.irr);
  if (r < 0.4) {
    var v = pick(vs), i = Math.floor(Math.random() * 6);
    return { type: "pres", q: v.inf + " · " + PRON_BS[i], sub: "presens", a: v.pr[i], opts: uniq([v.pr[i]].concat(shuffle(uniq(v.pr.filter(function (x) { return x !== v.pr[i]; }))).slice(0, 3))) };
  }
  if (r < 0.65) {
    var v2 = pick(vs.filter(function (x) { return x.pm; })), g = pick([["pm", "han"], ["pf", "hun"], ["pl", "de (menn)"]]);
    return { type: "perf", q: v2.inf + " · " + g[1], sub: "fortid (l-form)", a: v2[g[0]], opts: uniq([v2[g[0]], v2.pm, v2.pf, v2.pl, v2.pr[2]]).slice(0, 4) };
  }
  if (r < 0.88) {
    var p = pick(LES.pron), cs = pick(["gen", "akk", "dat", "lok", "ins"]), a = p.f[cs];
    var others = uniq(Object.keys(p.f).map(function (k) { return p.f[k]; }).concat(LES.pron.map(function (x) { return x.f[cs]; }))).filter(function (x) { return x !== a; });
    return { type: "pron", q: p.b + " · " + CASEN[cs], sub: "pronomen (" + p.no + ")", a: a, opts: [a].concat(shuffle(others).slice(0, 3)) };
  }
  var neg = chance(0.4), set = neg ? NHT : HT, j = Math.floor(Math.random() * 6);
  return { type: "fut", q: (neg ? "futurum, nektet" : "futurum") + " · " + PRON_BS[j], sub: "hjelpeverb", a: set[j], opts: uniq([set[j]].concat(shuffle(set.filter(function (x) { return x !== set[j]; })).slice(0, 3))) };
}
function startDrill() { var items = []; for (var i = 0; i < 20; i++) { var it = drillItem(); it.opts = shuffle(it.opts); items.push(it); } UI.dr = { items: items, i: 0, sid: now(), log: [], shown: now(), pick: null }; go("drill"); }
function vDrill() {
  var dr = UI.dr;
  if (!dr) {
    view.innerHTML = '<button class="linkbtn" id="back">← Setninger</button><h1>Bøyningsdrill</h1><div class="panel"><p>Korte, raske runder med verbformer, fortid, pronomen og futurum. Målet er at formene skal sitte automatisk, så tiden måles.</p><button class="btn primary big" id="go">Start (20 oppgaver)</button></div>' + drillStats();
    $("back").onclick = function () { go("lessons"); }; $("go").onclick = startDrill; return;
  }
  if (dr.i >= dr.items.length) {
    var lg = dr.log, ok = lg.filter(function (l) { return l[2]; }).length, by = {};
    lg.forEach(function (l) { by[l[1]] = by[l[1]] || [0, 0]; by[l[1]][0]++; by[l[1]][1] += l[2]; });
    var nm = { pres: "Presens", perf: "Fortid", pron: "Pronomen", fut: "Futurum" };
    view.innerHTML = '<h1>Drill ferdig</h1><div class="panel"><table class="t"><tr><td>Riktig</td><td>' + pct(ok, lg.length) + '</td></tr><tr><td>Median tid</td><td>' + secs(median(lg.map(function (l) { return l[3]; }))) + '</td></tr>' + Object.keys(by).map(function (k) { return '<tr><td>' + nm[k] + '</td><td>' + pct(by[k][1], by[k][0]) + '</td></tr>'; }).join("") + '</table></div><button class="btn primary big" id="again">En runde til</button><button class="btn" id="back">Tilbake</button>';
    $("again").onclick = startDrill; $("back").onclick = function () { UI.dr = null; go("lessons"); }; return;
  }
  var it = dr.items[dr.i];
  var h = '<div class="row" style="justify-content:space-between"><span class="small muted">Drill · ' + (dr.i + 1) + ' av ' + dr.items.length + '</span><button class="btn sm ghost" id="quit">Avslutt</button></div><div class="progress"><div style="width:' + (100 * dr.i / dr.items.length) + '%"></div></div>';
  h += '<div class="card" style="min-height:0"><p class="small muted">' + esc(it.sub) + '</p><div class="word" style="padding-block:14px 8px;font-size:1.8rem">' + esc(it.q) + '</div><div class="tiles3" style="grid-template-columns:1fr 1fr">' + it.opts.map(function (o) { var cls = dr.pick == null ? "" : o === it.a ? " ok" : o === dr.pick ? " bad" : ""; return '<button class="tile' + cls + '" data-o="' + esc(o) + '" style="padding:14px 8px"' + (dr.pick != null ? " disabled" : "") + '>' + esc(o) + '</button>'; }).join("") + '</div>';
  if (dr.pick != null && dr.pick !== it.a) h += '<button class="btn primary" id="next">Neste</button>';
  view.innerHTML = h + '</div>';
  $("quit").onclick = function () { dr.i = dr.items.length; render(); };
  view.querySelectorAll("[data-o]").forEach(function (b) { b.onclick = function () {
    if (dr.pick != null) return; var ms = now() - dr.shown, ok = b.dataset.o === it.a; dr.pick = b.dataset.o;
    var e = [now(), it.type, ok ? 1 : 0, ms, dr.sid]; S.logs.d.push(e); dr.log.push(e); changed(); render();
    if (ok) setTimeout(function () { if (UI.view === "drill" && UI.dr === dr) { dr.i++; dr.pick = null; dr.shown = now(); render(); } }, 550);
  }; });
  if ($("next")) $("next").onclick = function () { dr.i++; dr.pick = null; dr.shown = now(); render(); };
}
function drillStats() {
  var by = {}; S.logs.d.forEach(function (l) { (by[l[4]] = by[l[4]] || []).push(l); });
  var ss = Object.keys(by).map(function (k) { var a = by[k]; return { t: a[0][0], n: a.length, ok: a.filter(function (l) { return l[2]; }).length, med: median(a.map(function (l) { return l[3]; })) }; }).sort(function (a, b) { return a.t - b.t; }).slice(-5);
  if (!ss.length) return "";
  return '<div class="panel"><h2>Siste runder</h2><table class="t"><tr><th>Dato</th><th>Riktig</th><th>Median</th></tr>' + ss.map(function (s) { return '<tr><td>' + new Date(s.t).toLocaleDateString("nb-NO") + '</td><td>' + pct(s.ok, s.n) + '</td><td>' + secs(s.med) + '</td></tr>'; }).join("") + '</table></div>';
}

/* ---------- Egne setninger ---------- */
function vOwn() {
  var pr = []; Object.keys(S.done).forEach(function (L) { (LES.ownPrompts[L] || []).forEach(function (p) { pr.push(p); }); });
  if (!pr.length) pr = LES.ownPrompts["0"];
  UI.ownSug = UI.ownSug || shuffle(pr).slice(0, 3);
  var h = '<button class="linkbtn" id="back">← Setninger</button><h1>Egne setninger</h1><p class="small muted">Skriv noen setninger på bosnisk om ditt eget liv. Claude retter dem, oversetter det du faktisk skrev og forklarer feilene. Dette bruker av Claude-kvoten din.</p>';
  h += '<div class="panel"><h2>Forslag</h2><div class="stack">' + UI.ownSug.map(function (p) { return '<button class="tile" data-sug="' + esc(p) + '" style="text-align:left;font-family:var(--font-ui);font-size:.92rem">' + esc(p) + '</button>'; }).join("") + '</div><button class="linkbtn" id="newsug" style="align-self:flex-start">Andre forslag</button></div>';
  h += '<div class="panel"><p class="small muted" id="own-task">' + esc(UI.ownTask || "Velg et forslag eller skriv om hva du vil.") + '</p><textarea id="own-t" placeholder="Skriv på bosnisk …" style="min-height:120px">' + esc(UI.ownText || "") + '</textarea><div class="keys">' + ["č", "ć", "dž", "đ", "š", "ž"].map(function (k) { return '<button data-k="' + k + '">' + k + '</button>'; }).join("") + '</div>';
  h += HAS.sample ? '<button class="btn primary" id="own-go">Rett med Claude</button>' : '<p class="small muted">Claude er ikke tilgjengelig her. Åpne appen innlogget i Chrome for å bruke dette.</p>';
  if (UI.ownOut) h += '<div class="claude" id="own-out">' + esc(UI.ownOut) + '</div>';
  h += '</div>';
  if (S.own.length) h += '<div class="panel"><h2>Tidligere</h2>' + S.own.slice(-8).reverse().map(function (o, i) { return '<details><summary class="small">' + new Date(o.t).toLocaleDateString("nb-NO") + ': ' + esc(o.text.slice(0, 50)) + (o.text.length > 50 ? "…" : "") + '</summary><div class="claude" style="margin-top:6px">' + esc(o.reply) + '</div></details>'; }).join("") + '</div>';
  view.innerHTML = h;
  $("back").onclick = function () { go("lessons"); };
  $("newsug").onclick = function () { UI.ownSug = null; render(); };
  view.querySelectorAll("[data-sug]").forEach(function (b) { b.onclick = function () { UI.ownTask = b.dataset.sug; UI.ownText = $("own-t").value; render(); }; });
  $("own-t").oninput = function () { UI.ownText = this.value; };
  view.querySelectorAll("[data-k]").forEach(function (b) { b.onclick = function () { var i = $("own-t"), s = i.selectionStart || i.value.length; i.value = i.value.slice(0, s) + b.dataset.k + i.value.slice(i.selectionEnd || s); UI.ownText = i.value; i.focus(); i.selectionStart = i.selectionEnd = s + b.dataset.k.length; }; });
  if ($("own-go")) $("own-go").onclick = function () {
    var text = $("own-t").value.trim(); if (!text) { toast("Skriv minst én setning først."); return; }
    var hn = meG() === "z" ? "hun" : "han", prompt = "Du er lærer i bosnisk (ijekavisk standard) for en nordmann (" + (meG() === "z" ? "kvinne" : "mann") + ") som lærer kasus og grammatikk. Når eleven skriver om seg selv, skal adjektiv og fortid stå i " + (meG() === "z" ? "hunkjønn" : "hankjønn") + "." + (UI.ownTask ? "\nOppgaven " + hn + " fikk: «" + UI.ownTask + "»" : "") + "\n" + cap(hn) + " skrev:\n«" + text + "»\nFor hver setning, nummerert:\n1) Skriv setningen rettet (eller si at den er riktig).\n2) Oversett det " + hn + " faktisk skrev så ordrett som mulig til norsk, slik at " + hn + " ser hva det betyr, og si om det gir mening.\n3) Forklar feilene kort (kasus, kjønn, verbform, ordstilling).\nAvslutt med én setning om hva " + hn + " bør øve mer på. Skriv ren tekst uten markdown, på norsk.";
    UI.ownOut = "Claude leser …"; render();
    HAS.sample(prompt, { modelTier: "default", onText: function (e) { UI.ownOut = e.text; var o = $("own-out"); if (o) o.textContent = e.text; } }).then(function (r) {
      UI.ownOut = r.text; S.own.push({ t: now(), text: text, task: UI.ownTask || "", reply: r.text }); if (S.own.length > 50) S.own = S.own.slice(-50); changed(); if (UI.view === "own") render();
    }).catch(function (e) { UI.ownOut = e && e.code === "rate_limited" ? "Claude er opptatt eller du har nådd grensen din. Prøv igjen senere." : "Fikk ikke svar fra Claude. Prøv igjen senere."; if (UI.view === "own") render(); });
  };
}

/* ---------- Sammenslåing og synk ---------- */
function newer(a, b, k) { return !b || ((a && a[k]) || 0) > ((b && b[k]) || 0); }
function mergeCards(dst, src) { Object.keys(src || {}).forEach(function (id) { if (newer(src[id], dst[id], "last")) dst[id] = src[id]; }); }
function logKey(l) { return l[0] + "|" + l[1]; }
function mergeLogs(dst, src) { var seen = {}; dst.forEach(function (l) { seen[logKey(l)] = 1; }); (src || []).forEach(function (l) { if (!seen[logKey(l)]) { dst.push(l); seen[logKey(l)] = 1; } }); dst.sort(function (a, b) { return a[0] - b[0]; }); }
function mergeTs(dst, src) { Object.keys(src || {}).forEach(function (k) { if (newer(src[k], dst[k], "ts")) dst[k] = src[k]; }); }
function mergeMeta(m) {
  if (!m) return;
  mergeTs(S.edits, m.edits); mergeTs(S.nameEdits, m.nameEdits); mergeTs(S.lvl, m.lvl); mergeTs(S.block, m.block); mergeTs(S.dlg, m.dlg);
  Object.keys(m.done || {}).forEach(function (k) { if (!S.done[k] || m.done[k] < S.done[k]) S.done[k] = m.done[k]; });
  (m.custom || []).forEach(function (c) { var i = S.custom.findIndex(function (x) { return x.i === c.i; }); if (i < 0) S.custom.push(c); else if (newer(c, S.custom[i], "ts")) S.custom[i] = c; });
  if (m.settings && newer(m.settings, S.settings, "ts")) { S.settings = Object.assign(S.settings, m.settings); applyLook(); }
  Object.keys(m.daily || {}).forEach(function (k) { var a = S.daily[k] || { extra: 0 }; a.extra = Math.max(a.extra, (m.daily[k] || {}).extra || 0); S.daily[k] = a; });
}
function mergeOwn(l) { (l || []).forEach(function (o) { if (!S.own.some(function (x) { return x.t === o.t; })) S.own.push(o); }); S.own.sort(function (a, b) { return a.t - b.t; }); }
function mergeAll(o) { if (!o || typeof o !== "object") throw new Error("bad"); mergeCards(S.cards, o.cards); mergeCards(S.sent, o.sent); mergeCards(S.oral, o.oral); mergeMeta(o); mergeOwn(o.own); if (o.logs) ["r", "s", "o", "d"].forEach(function (k) { mergeLogs(S.logs[k], o.logs[k]); }); }
function shard(id) { var h = 0; for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0; return "c" + (Math.abs(h) % 8); }
function logDoc(t) { var d = new Date(t); return "l-" + d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + (d.getDate() <= 15 ? "a" : "b"); }
function localDocs() {
  var docs = {}; for (var i = 0; i < 8; i++) docs["c" + i] = { c: {} };
  Object.keys(S.cards).forEach(function (id) { docs[shard(id)].c[id] = S.cards[id]; });
  docs.sent = { c: S.sent }; docs.oral = { c: S.oral };
  var cut = dayKey(now() - 14 * DAY), dl = {}; Object.keys(S.daily).forEach(function (k) { if (k >= cut) dl[k] = S.daily[k]; }); S.daily = dl;
  docs.meta = { edits: S.edits, nameEdits: S.nameEdits, custom: S.custom, settings: S.settings, daily: S.daily, done: S.done, lvl: S.lvl, block: S.block, dlg: S.dlg };
  docs.own = { list: S.own };
  ["r", "s", "o", "d"].forEach(function (k) { S.logs[k].forEach(function (l) { var d = logDoc(l[0]); (docs[d] = docs[d] || { r: [], s: [], o: [], d: [] })[k].push(l); }); });
  return docs;
}
var SY = { db: null, uid: null, remote: {}, busy: false, again: false, timer: null, lastPull: 0 };
function syncStatus(s, t) { $("sync").dataset.s = s; $("sync-t").textContent = t; }
function schedulePush() { if (!SY.db) return; clearTimeout(SY.timer); SY.timer = setTimeout(push, 3000); }
function col() { return SY.db.collection("data/users/" + SY.uid); }
function push() {
  if (!SY.db) return Promise.resolve();
  if (SY.busy) { SY.again = true; return Promise.resolve(); }
  SY.busy = true; syncStatus("busy", "Synker …");
  var docs = localDocs(), chain = Promise.resolve(), failed = false;
  Object.keys(docs).forEach(function (id) { var js = JSON.stringify(docs[id]); if (SY.remote[id] === js) return; chain = chain.then(function () { return col().doc(id).set(docs[id]).then(function () { SY.remote[id] = js; }).catch(function (e) { failed = e; }); }); });
  return chain.then(function () {
    SY.busy = false;
    if (failed) syncStatus("err", failed.code === "quota_exceeded" ? "Kontolagringen er full" : "Fikk ikke synket. Lagret lokalt"); else syncStatus("ok", "Synkronisert");
    if (SY.again) { SY.again = false; push(); }
  });
}
function pull() {
  if (!SY.db) return Promise.resolve();
  syncStatus("busy", "Henter …"); SY.lastPull = now();
  var timer = setTimeout(function () { syncStatus("err", "Får ikke kontakt med kontoen. Lagret lokalt"); }, 10000);
  return col().get().then(function (snap) {
    clearTimeout(timer);
    var cards = {}, sent = null, oral = null, meta = null, own = null, logs = { r: [], s: [], o: [], d: [] };
    snap.docs.forEach(function (d) {
      var data = d.data(); if (!data) return; SY.remote[d.id] = JSON.stringify(data);
      if (/^c\d$/.test(d.id)) Object.assign(cards, data.c || {});
      else if (d.id === "sent") sent = data.c; else if (d.id === "oral") oral = data.c; else if (d.id === "meta") meta = data; else if (d.id === "own") own = data.list;
      else if (/^l-/.test(d.id)) ["r", "s", "o", "d"].forEach(function (k) { logs[k] = logs[k].concat(data[k] || []); });
    });
    mergeCards(S.cards, cards); mergeCards(S.sent, sent); mergeCards(S.oral, oral); mergeMeta(meta); mergeOwn(own); ["r", "s", "o", "d"].forEach(function (k) { mergeLogs(S.logs[k], logs[k]); });
    indexCustom(); saveLocal();
    if (["cards", "sent", "edit", "oral"].indexOf(UI.view) < 0) render();
    return push();
  }).catch(function () { clearTimeout(timer); syncStatus("err", "Fikk ikke synket. Lagret lokalt"); });
}
function startSync() {
  if (!window.claude || !window.claude.use) { syncStatus("local", "Lagret på denne enheten"); return; }
  window.claude.use("sample").then(function (s) { HAS.sample = s; if (UI.view === "sent") render(); });
  window.claude.use("downloads").then(function (d) { HAS.downloads = d; if (UI.view === "backup") render(); });
  Promise.all([window.claude.use("db"), window.claude.use("user")]).then(function (r) {
    var db = r[0], user = r[1];
    if (!db || !user) { syncStatus("local", "Lagret på denne enheten"); return; }
    return user.id().then(function (uid) {
      if (!uid) { syncStatus("local", "Lagret på denne enheten. Logg inn for å synke"); return; }
      SY.db = db; SY.uid = uid; return pull();
    });
  }).catch(function () { syncStatus("local", "Lagret på denne enheten"); });
  document.addEventListener("visibilitychange", function () {
    if (!SY.db) return;
    if (document.visibilityState === "hidden") { clearTimeout(SY.timer); push(); }
    else if (now() - SY.lastPull > 30000 && !SY.busy) pull();
  });
}

/* ---------- Blink ved oppstart: Tito eller Vučić i 1 sekund (Vučić speilvendt) ---------- */
(function () {
  var img = new Image(), shown = false, isV = Math.random() >= 0.5;
  img.onload = function () {
    if (shown) return; shown = true;
    var o = document.createElement("div");
    o.setAttribute("aria-hidden", "true");
    o.style.cssText = "position:fixed;inset:0;z-index:100;background:#000;display:flex;align-items:center;justify-content:center";
    // hele bildet vises (contain); en uskarp kopi fyller resten av skjermen
    var flip = isV ? ";transform:scaleX(-1)" : "", bg = img.cloneNode();
    bg.style.cssText = "position:absolute;inset:-40px;width:calc(100% + 80px);height:calc(100% + 80px);object-fit:cover;filter:blur(24px) brightness(0.55)" + flip;
    img.style.cssText = "position:relative;width:100%;height:100%;object-fit:contain" + flip;
    o.style.overflow = "hidden"; o.appendChild(bg); o.appendChild(img); document.body.appendChild(o);
    setTimeout(function () { o.remove(); }, 1000);
  };
  setTimeout(function () { shown = true; }, 1500); // er bildet ikke klart etter 1,5 s, hoppes blinket over
  img.src = isV ? SPLASH.vucic : SPLASH.tito;
})();

/* ---------- Oppstart ---------- */
document.querySelectorAll("nav.bottom button").forEach(function (b) { b.onclick = function () { UI.plan = null; go(b.dataset.nav); }; });
applyLook();
Promise.all([fetch("words.json").then(function (r) { return r.json(); }), fetch("lessons.json").then(function (r) { return r.json(); })]).then(function (r) {
  BASE = r[0]; LES = r[1]; BASE.forEach(function (w) { BYID[w.i] = w; }); indexCustom();
  LES.names.forEach(function (n) { NAMES[n.b] = n; }); LES.exceptions.forEach(function (e) { UXBY[e.id] = e; });
  buildIndex();
  render(); startSync();
  if (OFFLINE && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
}).catch(function (e) { view.innerHTML = '<div class="panel"><p>Ordlisten kunne ikke lastes. Sjekk nettforbindelsen og last inn siden på nytt.</p></div>'; if (window.console) console.error(e); });
})();
