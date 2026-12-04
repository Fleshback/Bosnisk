/* ---------- Slåsskamp på forsiden (loop, 40 sekunder: slåsskamp eller breakdance, valgt tilfeldig hver runde) ----------
   2D-rigg med ledd: hver figur har hofte, overkropp, lår/legg og overarm/underarm.
   Vinkler måles fra loddrett ned, positivt = framover (mot motstanderen). */
var FIGHT = { raf: 0 };
var RIG = { thigh: 31, shin: 30, torso: 48, upper: 23, fore: 22, neck: 7, hrx: 17, hry: 21 };
var POSES = {
  guard: { lean: 0.10, hf: 0.28, kf: -0.22, hb: -0.22, kb: -0.05, sf: 0.55, ef: 2.15, sb: 0.35, eb: 2.35, head: 0.05 },
  jab:   { lean: 0.22, hf: 0.34, kf: -0.18, hb: -0.35, kb: -0.02, sf: 1.55, ef: 0.05, sb: 0.40, eb: 2.30, head: 0.10 },
  upper: { lean: 0.08, hf: 0.40, kf: -0.45, hb: -0.30, kb: -0.20, sf: 0.95, ef: 1.70, sb: 0.30, eb: 2.30, head: -0.10 },
  duck:  { lean: 0.38, hf: 0.65, kf: -1.10, hb: -0.10, kb: -0.80, sf: 0.80, ef: 2.10, sb: 0.50, eb: 2.30, head: 0.20 },
  kick:  { lean: -0.25, hf: 1.45, kf: -0.15, hb: -0.10, kb: 0.00, sf: 0.60, ef: 1.20, sb: -0.60, eb: 0.80, head: -0.10 },
  hit:   { lean: -0.40, hf: 0.10, kf: -0.10, hb: -0.45, kb: -0.10, sf: -0.50, ef: 0.70, sb: -0.80, eb: 0.50, head: -0.45 },
  down:  { lean: -0.10, hf: 0.15, kf: -0.30, hb: -0.10, kb: -0.20, sf: 1.60, ef: 0.20, sb: 1.20, eb: 0.40, head: -0.30 }
};
function startFight(canvas) {
  cancelAnimationFrame(FIGHT.raf); FIGHT.modes = {};
  var ctx = canvas.getContext("2d"), dpr = Math.min(2, window.devicePixelRatio || 1), T = 40, t0 = performance.now();
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var css = getComputedStyle(document.documentElement), tok = function (n) { return css.getPropertyValue(n).trim() || "#888"; };
  var C = { fg: tok("--fg"), bg: tok("--surface"), line: tok("--line") };
  var faces = {};
  function featherFace(src, key) { // ansiktet i en myk oval, laget én gang
    var img = new Image(); img.onload = function () {
      var w = 120, h = 140, c = document.createElement("canvas"); c.width = w; c.height = h; var g = c.getContext("2d");
      g.drawImage(img, -10, 0, 140, 140);
      g.globalCompositeOperation = "destination-in";
      var rg = g.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, 62); rg.addColorStop(0, "rgba(0,0,0,1)"); rg.addColorStop(0.75, "rgba(0,0,0,1)"); rg.addColorStop(1, "rgba(0,0,0,0)");
      g.save(); g.translate(w / 2, h / 2); g.scale(1, h / w); g.translate(-w / 2, -h / 2); g.fillStyle = rg; g.fillRect(0, 0, w, h); g.restore();
      faces[key] = c; if (reduce) frame(performance.now());
    }; img.src = src;
  }
  featherFace(FIGHT_HEADS.tito, "a"); featherFace(FIGHT_HEADS.vucic, "b"); if (FIGHT_HEADS.praljak) featherFace(FIGHT_HEADS.praljak, "c");
  var LOOK = {
    a: { jacket: "#C9C5B6", jacketDark: "#9E9A8B", pants: "#8C887A", pantsDark: "#6F6B5E", glove: "#C8261E", gloveDark: "#8F160F", shoe: "#2A2622", skin: "#C9A88E", tito: 1 },
    c: { jacket: "#2E2E30", jacketDark: "#1C1C1E", pants: "#2A2A2C", pantsDark: "#19191A", glove: "#D9B9A2", gloveDark: "#B8957D", shoe: "#111111", skin: "#D9B9A2", tito: 0, civil: 1 },
    b: { jacket: "#1F2C4D", jacketDark: "#141D35", pants: "#1A2542", pantsDark: "#111933", glove: "#2650B8", gloveDark: "#173478", shoe: "#141414", skin: "#D9B9A2", tito: 0 }
  };
  function size() { var r = canvas.getBoundingClientRect(); canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr); }
  size();
  function seg(t, a, b) { return Math.max(0, Math.min(1, (t - a) / (b - a))); }
  function ease(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
  function bump(t, a, b) { var x = seg(t, a, b); return Math.sin(x * Math.PI); }
  function mix(p, q, w) { if (w <= 0) return p; var o = {}; for (var k in p) o[k] = p[k] + (q[k] - p[k]) * Math.min(1, w); return o; }
  // Koreografi for 40 sekunder: hendelser med starttid. «by» er den som angriper.
  var BEATS = [
    [2.6, "jab", "A", "BUM!"], [4.15, "duck", "B"], [4.95, "upper", "A"], [6.15, "flurry", "A", 6],
    [7.7, "kick", "B"], [10.0, "say", "Ajde, ajde!", "Ma šta?!"], [12.0, "upper", "B"],
    [13.5, "quick", "A", "PAF!"], [13.8, "quick", "A", "BAM!"], [15.0, "duck", "A"], [15.8, "jab", "B", "BUM!"],
    [16.9, "kick", "A"], [19.0, "say", "Ja sam gradio Jugoslaviju!", "Ja gradim tornjeve!"],
    [21.2, "flurry", "B", 10], [24.0, "cross"], [24.6, "dizzy", 1.6], [26.4, "upper", "A"],
    [27.9, "jab", "B", "BUM!"], [29.2, "kickmiss", "B"], [30.1, "quick", "A", "PAF!"],
    [31.2, "say", "Druže, umoran sam.", "I ja, brate."], [33.6, "cross"], [34.0, "ko"]
  ];

  // ---------- Breakdance (40 s): dansebattle med boombox ----------
  var DP = {
    rockA: { lean: 0.05, hf: 0.50, kf: -0.30, hb: -0.35, kb: -0.20, sf: 1.20, ef: 1.30, sb: -0.60, eb: 1.00, head: 0.10 },
    rockB: { lean: -0.05, hf: -0.20, kf: -0.40, hb: 0.40, kb: -0.10, sf: -0.40, ef: 1.60, sb: 1.10, eb: 1.20, head: -0.05 },
    crouch: { lean: 0.60, hf: 1.40, kf: -2.20, hb: -0.60, kb: -1.60, sf: 0.30, ef: 0.20, sb: -0.20, eb: 0.30, head: 0.30 },
    sweep: { lean: 0.55, hf: 1.30, kf: -2.10, hb: 1.30, kb: -0.10, sf: 0.20, ef: 0.10, sb: -0.30, eb: 0.20, head: 0.25 },
    mill: { lean: 0, hf: 1.20, kf: 0, hb: -1.20, kb: 0, sf: 1.50, ef: 0, sb: -1.50, eb: 0, head: 0 },
    spin: { lean: 0, hf: 0.60, kf: 0, hb: -0.60, kb: 0, sf: 0.25, ef: 0.10, sb: -0.25, eb: 0.10, head: 0 },
    freeze: { lean: 0.30, hf: 1.60, kf: -1.60, hb: 0.80, kb: -1.40, sf: 0.10, ef: 0.20, sb: 0.40, eb: 0.30, head: 0.20 },
    tut: { lean: 0, hf: 0.10, kf: -0.15, hb: -0.10, kb: -0.15, sf: 1.57, ef: -1.57, sb: 0, eb: 1.57, head: 0.25 },
    robo1: { lean: 0, hf: 0.05, kf: 0, hb: -0.05, kb: 0, sf: 1.57, ef: 0, sb: -0.3, eb: 1.57, head: 0.3 },
    robo2: { lean: 0, hf: 0.35, kf: -0.5, hb: -0.05, kb: 0, sf: 0.3, ef: 1.57, sb: 1.57, eb: -1.2, head: -0.3 },
    robo3: { lean: 0.15, hf: 0.05, kf: -0.2, hb: -0.35, kb: -0.3, sf: 0.2, ef: 1.9, sb: 2.7, eb: 0.4, head: 0 },
    watch: { lean: -0.05, hf: 0.15, kf: 0, hb: -0.15, kb: 0, sf: 0.90, ef: 1.40, sb: 0.70, eb: 1.60, head: 0 }
  };
  var HIP = RIG.thigh + RIG.shin - 4;
  // roterer figuren th radianer rundt et punkt «piv» over føttene, plassert i (cx, bakken - lift)
  function around(F, th, cx, lift, facing, piv) { piv = piv || HIP; F.rot = th; F.x = cx - facing * piv * Math.sin(th); F.y = piv * Math.cos(th) - lift; }
  function dance(t, W) {
    var cx = W * 0.42, A = { x: 0, y: 0, rot: 0, p: Object.assign({}, DP.watch), bare: 1, say: null, dizzy: 0 }, B = { x: 0, y: 0, rot: 0, p: Object.assign({}, DP.watch), bare: 1, say: null, dizzy: 0 };
    var ax = cx - 58, bx = cx + 58, walk = ease(seg(t, 0, 1.3)), beat = Math.floor(t * 2) % 2;
    A.x = -70 + (ax + 70) * walk; B.x = W + 70 - (W + 70 - bx) * walk;
    if (t < 1.3) [A, B].forEach(function (F, i) { var ph = t * 9 + i; F.p = Object.assign({}, DP.watch); F.p.hf = 0.45 * Math.sin(ph); F.p.hb = -0.45 * Math.sin(ph); F.y = -Math.abs(Math.cos(ph)) * 2.5; });
    function watch(F, u) { F.p = Object.assign({}, DP.watch); F.p.head = Math.sin(u * Math.PI * 4) * 0.15; F.y = -Math.abs(Math.sin(u * Math.PI * 2)) * 2; }
    function rock(F, u) { var b = Math.floor(u * 2) % 2, w = (u * 2) % 1; F.p = mix(b ? DP.rockA : DP.rockB, b ? DP.rockB : DP.rockA, ease(w)); F.y = -Math.abs(Math.sin(u * Math.PI * 2)) * 4; }
    function foot(F, u) { F.p = mix(DP.crouch, DP.sweep, (Math.sin(u * Math.PI * 3) + 1) / 2); F.y = 30; }
    function mill(F, u, home, facing) { F.p = Object.assign({}, DP.mill); F.p.hf = 1.2 + Math.sin(u * 9) * 0.3; F.p.hb = -1.2 + Math.sin(u * 9) * 0.3; around(F, u * Math.PI * 2.4, home, 86, facing, HIP + RIG.torso / 2); }
    function spinH(F, u, home) { F.p = Object.assign({}, DP.spin); F.p.hf = 0.6 + Math.sin(u * 20) * 0.25; F.p.hb = -0.6 - Math.sin(u * 20) * 0.25; F.rot = Math.PI; F.x = home; F.y = -(HIP + RIG.torso + RIG.neck + RIG.hry * 2 + 4); F.flip = Math.floor(u * 7) % 2; }
    // electric boogie: armbølge, robot med rykk, moonwalk og poser som «popper»
    function wave(F, u) { var w = u * 7; F.p = Object.assign({}, DP.watch); F.p.lean = 0; F.p.sf = 1.57 + 0.35 * Math.sin(w); F.p.ef = 0.7 * Math.sin(w - 1.3); F.p.sb = 1.45 + 0.35 * Math.sin(w - 2.2); F.p.eb = 0.7 * Math.sin(w - 3.4); F.p.head = 0.25 * Math.sin(w - 0.6); F.p.lean = 0.08 * Math.sin(w - 1.8); F.p.kf = F.p.kb = -0.15 - 0.15 * Math.max(0, Math.sin(u * 12.6)); F.y = 3 * Math.max(0, Math.sin(u * 12.6)); }
    function robot(F, u) { var L = [DP.robo1, DP.robo2, DP.robo3, DP.tut], i = Math.floor(u * 3), w = (u * 3) % 1; F.p = mix(L[i % 4], L[(i + 1) % 4], w < 0.8 ? 0 : (w - 0.8) / 0.2); F.y = w < 0.08 ? -2 : 0; }
    function glide(F, u, home) { var ph = u * 5, s = Math.sin(ph); F.p = Object.assign({}, DP.watch); F.p.sf = 0.3 - 0.4 * s; F.p.ef = 0.6; F.p.sb = 0.3 + 0.4 * s; F.p.eb = 0.6; F.p.head = 0.1;
      F.p.hf = s > 0 ? 0.25 : -0.05; F.p.kf = s > 0 ? -0.55 : 0; F.p.hb = s > 0 ? -0.05 : 0.25; F.p.kb = s > 0 ? 0 : -0.55; F.x = home - 20 + 45 * u / 2; }
    function popIn(F, u) { F.p = Object.assign({}, DP.tut); F.y = Math.sin(u * 60) * 0.8 * Math.max(0, 1 - u * 2); }
    function freeze(F, home, facing) { F.p = Object.assign({}, DP.freeze); around(F, 2.5, home, 100, facing); }
    function turn(F, home, facing, steps, t0) { // en dansers runde: liste [varighet, trinn]
      var u = t - t0; for (var i = 0; i < steps.length; i++) { var d = steps[i][0]; if (u < d) { var k = steps[i][1];
        if (k === "rock") rock(F, u); else if (k === "foot") foot(F, u); else if (k === "mill") mill(F, u, home, facing); else if (k === "spin") spinH(F, u, home); else if (k === "freeze") freeze(F, home, facing); else if (k === "wave") wave(F, u); else if (k === "robot") robot(F, u); else if (k === "glide") glide(F, u, home); else if (k === "tut") popIn(F, u); return true; } u -= d; } return false; }
    if (t >= 1.3) { watch(A, t); watch(B, t); A.x = ax; B.x = bx; }
    if (t >= 1.3 && t < 3) { A.say = "Muzika!"; B.say = "Ajmo, druže!"; }
    if (t >= 3 && t < 7) { rock(A, t); wave(B, t - 3); }
    var mid = cx; // danseren går fram mot midten
    if (t >= 7 && t < 13) { A.x = mid - 45; turn(A, mid - 45, 1, [[2, "foot"], [2.5, "mill"], [1.5, "freeze"]], 7); B.x = mid + 78; }
    if (t >= 13 && t < 14.2) { B.say = "To je ništa!"; }
    if (t >= 14 && t < 20) { B.x = mid + 45; turn(B, mid + 45, -1, [[2, "glide"], [2.5, "wave"], [1.5, "tut"]], 14); A.x = mid - 78; }
    if (t >= 14 && t < 15.2) { B.say = "Električni bugi!"; }
    if (t >= 20 && t < 21.4) { A.say = "Šta je ovo, robot?"; }
    if (t >= 20 && t < 26) { A.x = mid - 45; turn(A, mid - 45, 1, [[2, "rock"], [2.5, "mill"], [1.5, "freeze"]], 20); B.x = mid + 78; }
    if (t >= 26 && t < 32) { B.x = mid + 45; turn(B, mid + 45, -1, [[3, "robot"], [2, "glide"], [1, "tut"]], 26); A.x = mid - 78; }
    if (t >= 32 && t < 36) { A.x = ax; B.x = bx; rock(A, t); robot(B, t - 32); }
    if (t >= 36 && t < 39.4) { freeze(A, mid - 62, 1); B.x = mid + 62; popIn(B, t - 36); if (t > 36.4) { A.say = "Bratstvo i breakdance!"; B.say = "Opa!"; } }
    return { A: A, B: B, fx: [], alpha: 1 - bump(t, 39.4, 40) * 0.9, box: cx, beat: beat };
  }
  function boombox(x, t) { // liten høyttaler med noter som svever opp
    var S = dpr, g = canvas.height - 16 * S, p = 1 + Math.max(0, Math.sin(t * Math.PI * 4)) * 0.12;
    ctx.save(); ctx.fillStyle = "#2B2B2E"; ctx.fillRect((x - 16) * S, g - 18 * S, 32 * S, 18 * S);
    ctx.fillStyle = "#9A9AA0"; ctx.fillRect((x - 6) * S, g - 24 * S, 12 * S, 3 * S);
    ctx.fillStyle = "#555"; [-9, 9].forEach(function (o) { ctx.beginPath(); ctx.arc((x + o) * S, g - 9 * S, 5.5 * S * p, 0, 7); ctx.fill(); });
    ctx.fillStyle = C.fg; ctx.font = (13 * S) + "px system-ui, sans-serif"; ctx.textAlign = "center";
    for (var i = 0; i < 4; i++) { var ph = (t * 0.5 + i / 4) % 1; ctx.globalAlpha = (1 - ph) * 0.8; ctx.fillText(i % 2 ? "♪" : "♫", (x + Math.sin(ph * 6 + i) * 14) * S, g - (24 + ph * 60) * S); }
    ctx.restore();
  }

  function scene(t, W) {
    var A = { x: 0, y: 0, rot: 0, p: Object.assign({}, POSES.guard), dizzy: 0, say: null }, B = { x: 0, y: 0, rot: 0, p: Object.assign({}, POSES.guard), dizzy: 0, say: null }, fx = [];
    var walk = ease(seg(t, 0, 1.3)), ax = W * 0.42 - 34, bx = W * 0.42 + 34;
    A.x = -70 + (ax + 70) * walk; B.x = W + 70 - (W + 70 - bx) * walk;
    if (t < 1.3) [A, B].forEach(function (F, i) { var ph = t * 9 + i; F.p.hf = 0.45 * Math.sin(ph); F.p.hb = -0.45 * Math.sin(ph); F.p.kf = -0.35 * Math.max(0, -Math.sin(ph)); F.p.kb = -0.35 * Math.max(0, Math.sin(ph)); F.y = -Math.abs(Math.cos(ph)) * 2.5; });
    if (t > 1.3 && t < 2.6) { A.say = "Bratstvo i jedinstvo!"; B.say = "Beograd na vodi!"; }
    var idle = Math.sin(t * 6) * 1.5; if (t > 1.3) { A.y += idle; B.y -= idle; }
    function pair(by) { return by === "A" ? [A, B, 1, "a", "b"] : [B, A, -1, "b", "a"]; }
    BEATS.forEach(function (ev) {
      var u = t - ev[0]; if (u < 0 || u > 4) return;
      var k = ev[1], P = ev[2] ? pair(ev[2]) : null, at = P && P[0], df = P && P[1], dir = P && P[2];
      if (k === "jab") { at.p = mix(at.p, POSES.jab, bump(u, 0, 0.55) * 1.6); var h = bump(u, 0.3, 1.3); df.p = mix(df.p, POSES.hit, h); df.x += dir * h * 26; if (u > 0.3 && u < 0.85) fx.push({ text: ev[3], who: P[4] }); }
      else if (k === "quick") { at.p = mix(at.p, POSES.jab, bump(u, 0, 0.24) * 1.5); var q = bump(u, 0.08, 0.34); df.p = mix(df.p, POSES.hit, q * 0.5); df.x += dir * q * 7; if (u > 0.08 && u < 0.25) fx.push({ text: ev[3], who: P[4] }); }
      else if (k === "duck") { at.p = mix(at.p, POSES.jab, bump(u, 0, 0.6) * 1.6); var dk = bump(u, 0, 0.8); df.p = mix(df.p, POSES.duck, dk * 1.4); df.y += dk * 10; df.x -= dir * dk * 14; if (u > 0.25 && u < 0.7) fx.push({ text: "VUŠ!", who: P[4] }); }
      else if (k === "upper") { at.p = mix(at.p, POSES.upper, bump(u, 0, 0.5) * 1.6); var up = bump(u, 0.2, 1.05); df.p = mix(df.p, POSES.hit, up); df.y -= up * 30; df.rot -= up * 0.2; if (u > 0.2 && u < 0.8) fx.push({ text: "TRAS!", who: P[4] }); }
      else if (k === "kick") { at.p = mix(at.p, POSES.kick, bump(u, 0, 0.7) * 1.5); var fl = ease(seg(u, 0.28, 0.8)) * (1 - ease(seg(u, 1.4, 2.1))); df.p = mix(df.p, POSES.hit, fl); df.x += dir * fl * 40; df.rot -= fl * 0.25; if (u > 0.28 && u < 0.9) fx.push({ text: "AU!", who: P[4] }); }
      else if (k === "kickmiss") { at.p = mix(at.p, POSES.kick, bump(u, 0, 0.7) * 1.5); var bk = bump(u, 0, 0.9); df.x += dir * bk * 18; df.p = mix(df.p, POSES.hit, bk * 0.3); if (u > 0.2 && u < 0.6) fx.push({ text: "VUŠ!", who: P[4] }); }
      else if (k === "flurry") { for (var n = 0; n < ev[3]; n++) { var s0 = n * 0.26, mine = n % 2 === 0, w = bump(u, s0, s0 + 0.24) * 1.5, hh = bump(u, s0 + 0.08, s0 + 0.34), X = mine ? pair(ev[2]) : pair(ev[2] === "A" ? "B" : "A");
          X[0].p = mix(X[0].p, POSES.jab, w); X[1].p = mix(X[1].p, POSES.hit, hh * 0.5); X[1].x += X[2] * hh * 7; if (u > s0 + 0.08 && u < s0 + 0.25) fx.push({ text: n % 3 === 2 ? "BAM!" : "PAF!", who: X[4] }); } }
      else if (k === "cross") { var c = bump(u, 0, 0.5) * 1.6, ch = bump(u, 0.28, 1.1); A.p = mix(A.p, POSES.jab, c); B.p = mix(B.p, POSES.jab, c); if (u > 0.3) { A.p = mix(A.p, POSES.hit, ch); B.p = mix(B.p, POSES.hit, ch); A.x -= ch * 14; B.x += ch * 14; } if (u > 0.3 && u < 0.8) { fx.push({ text: "BUM!", who: "a" }); fx.push({ text: "BUM!", who: "b" }); } }
      else if (k === "dizzy") { var dz = bump(u, 0, ev[2]); A.dizzy = B.dizzy = Math.min(1, dz * 1.6); A.rot += Math.sin(u * 7) * 0.08 * dz; B.rot -= Math.sin(u * 7 + 1) * 0.08 * dz; }
      else if (k === "say") { if (u < 2.0) { A.say = ev[2]; B.say = ev[3]; } }
    });
    // Knockout: begge i bakken, så tilbake for ny runde
    var down = ease(seg(t, 34.1, 34.7)) * (1 - ease(seg(t, 38.6, 39.4)));
    A.p = mix(A.p, POSES.down, down); B.p = mix(B.p, POSES.down, down); A.rot -= down * 1.45; B.rot -= down * 1.45; A.x += down * 8; B.x -= down * 18; A.dizzy = Math.max(A.dizzy, down); B.dizzy = Math.max(B.dizzy, down);
    if (t > 35.0 && t < 38.2) { A.say = "Druže…"; B.say = "Brate…"; }
    return { A: A, B: B, fx: fx, alpha: 1 - bump(t, 39.4, 40) * 0.9 };
  }
  var HOLD = { lean: 0.02, hf: 0.05, kf: 0, hb: -0.05, kb: 0, sf: 0.40, ef: 1.85, sb: -0.10, eb: 0.15, head: 0 };
  var SIP = { lean: -0.05, hf: 0.05, kf: 0, hb: -0.05, kb: 0, sf: 1.30, ef: 1.90, sb: -0.10, eb: 0.15, head: -0.3 };
  function guest(c, W, charl) { // charl: i dansescenen danser han charleston i stedet for å drikke // c: sekunder inn i besøket (0–7.5). Kommer inn fra høyre, huket ut til høyre.
    var spot = Math.min(W - 24, Math.max(W * 0.42 + 34 + 110, W * 0.8)), G = { spot: spot, x: 0, y: 0, rot: 0, p: Object.assign({}, HOLD), facing: -1, scale: 0.88, cup: 1, cupTilt: 0, dizzy: 0, hook: null, q: false, dust: 0 };
    function walk(ph) { G.p.hf = 0.4 * Math.sin(ph); G.p.hb = -0.4 * Math.sin(ph); G.p.kf = -0.3 * Math.max(0, -Math.sin(ph)); G.p.kb = -0.3 * Math.max(0, Math.sin(ph)); G.y = -Math.abs(Math.cos(ph)) * 2; }
    if (c < 2.2) { G.x = W + 50 - (W + 50 - spot) * (c / 2.2); walk(c * 8); return G; }
    G.x = spot;
    if (charl) { G.cup = 0; var ph = (c - 2.2) * 7.5, sn = Math.sin(ph), k = Math.min(1, (c - 2.2) * 3) * (c < 5.6 ? 1 : Math.max(0, 1 - (c - 5.6) * 3));
      G.p = mix(G.p, { lean: 0.12, hf: sn > 0 ? 1.15 * sn : 0.45 * sn, kf: sn > 0 ? -0.1 : -1.9 * -sn, hb: 0.05, kb: -0.25 - 0.2 * Math.abs(sn), sf: 0.3 - 1.1 * sn, ef: 0.9, sb: 0.3 + 1.1 * sn, eb: 0.9, head: 0.15 * sn }, k);
      G.y = 3 * Math.abs(sn) * k; G.x = spot + 6 * Math.sin(ph / 2) * k;
      if (c >= 2.6 && c < 3.8) G.say = "Čarlston!";
    } else {
    var s = Math.min(1, Math.max(0, (c - 2.4) / 0.6)) * (1 - Math.min(1, Math.max(0, (c - 4.8) / 0.6))); G.p = mix(G.p, SIP, s); G.sip = s; }
    if (c >= 5.4) G.hook = { k: ease(seg(c, 5.4, 5.9)) };          // kroken kommer inn fra høyre kant
    if (c >= 5.9 && c < 6.4) G.q = true;                            // «?» over hodet
    if (c >= 6.3) {                                                 // rykket ut til høyre
      var y = ease(seg(c, 6.3, 6.8));
      G.x = spot + (W + 90 - spot) * y; G.y = -10 * Math.sin(Math.min(1, y * 1.4) * Math.PI);
      G.p = mix(G.p, { lean: -0.65, hf: 1.0, kf: -0.2, hb: 0.6, kb: -0.3, sf: -0.4, ef: 0.9, sb: -0.9, eb: 0.6, head: -0.35 }, Math.min(1, y * 3));
      G.dust = seg(c, 6.3, 7.3);
    }
    return G;
  }
  function drawHook(neck, k, W, part) { // part: "back" = tuppen bak halsen, "front" = stokk og bue foran
    var S = dpr, startX = (W + 30) * S, hx = startX + (neck.x - startX) * k, hy = neck.y + 8 * S, r = 7.5 * S;
    ctx.save(); ctx.lineCap = "round"; ctx.strokeStyle = "#5C3A1E"; ctx.lineWidth = 4.5 * S; ctx.beginPath();
    if (part === "back") { ctx.arc(hx, hy, r, -Math.PI * 0.92, -Math.PI * 1.62, true); ctx.stroke(); }
    else {
      ctx.moveTo(startX + 200 * S, hy - r); ctx.lineTo(hx, hy - r); ctx.arc(hx, hy, r, -Math.PI / 2, -Math.PI * 0.92, true); ctx.stroke();
      ctx.strokeStyle = "#C9963C"; ctx.lineWidth = 1.4 * S; ctx.beginPath(); ctx.moveTo(startX + 200 * S, hy - r - 1 * S); ctx.lineTo(hx, hy - r - 1 * S); ctx.stroke();
    }
    ctx.restore();
  }
  function pt(o, a, len) { return { x: o.x + Math.sin(a) * len, y: o.y + Math.cos(a) * len }; }
  function limb(a, b, w0, w1, col, dark) { // tykk strek med avrundede ender og skygge på tvers
    var dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, w = (w0 + w1);
    var g = ctx.createLinearGradient(a.x + nx * w0, a.y + ny * w0, a.x - nx * w0, a.y - ny * w0); g.addColorStop(0, col); g.addColorStop(1, dark);
    ctx.strokeStyle = g; ctx.lineWidth = w; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  function glove(p, r, L) { var g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.2, p.x, p.y, r); g.addColorStop(0, L.glove); g.addColorStop(1, L.gloveDark); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 1.1, r, 0, 0, 7); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fillRect(p.x - r * 0.9, p.y + r * 0.45, r * 1.2, r * 0.35); }
  function shoe(p, L) { ctx.fillStyle = L.shoe; ctx.beginPath(); ctx.ellipse(p.x + 5, p.y - 2, 9, 4.5, 0, 0, 7); ctx.fill(); }
  function star(x, y, R) { ctx.beginPath(); for (var j = 0; j < 10; j++) { var a = -Math.PI / 2 + j * Math.PI / 5, rr = j % 2 ? R / 2.3 : R; ctx.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)); } ctx.closePath(); ctx.fill(); }
  function fighter(F, key, facing) {
    var L = LOOK[key], P = F.p, R = RIG, g = canvas.height / dpr - 16;
    ctx.save(); ctx.scale(dpr, dpr);
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(F.x, g + 2, 26 * (1 - Math.min(0.5, -F.y / 80)), 5, 0, 0, 7); ctx.fill();
    ctx.translate(F.x, g + F.y); ctx.scale(F.flip ? -facing : facing, 1); ctx.rotate(F.rot);
    if (F.scale) ctx.scale(F.scale, F.scale);
    var hip = { x: 0, y: -(R.thigh + R.shin) + 4 };
    var kb = pt(hip, P.hb, R.thigh), ab = pt(kb, P.hb + P.kb, R.shin);
    limb(hip, kb, 7, 6, L.pantsDark, L.pantsDark); limb(kb, ab, 6, 5, L.pantsDark, L.pantsDark); shoe(ab, L);
    var neckBase = pt(hip, Math.PI - P.lean, R.torso), shB = { x: neckBase.x - 6, y: neckBase.y + 4 }, shF = { x: neckBase.x + 6, y: neckBase.y + 4 };
    var eB = pt(shB, P.sb, R.upper), hB = pt(eB, P.sb + P.eb, R.fore);
    limb(shB, eB, 6, 5, L.jacketDark, L.jacketDark); limb(eB, hB, 5, 4.5, L.jacketDark, L.jacketDark); if (L.civil || F.bare) { ctx.fillStyle = L.skin; ctx.beginPath(); ctx.arc(hB.x, hB.y, 3.6, 0, 7); ctx.fill(); } else glove(hB, 7, L);
    var kf = pt(hip, P.hf, R.thigh), af = pt(kf, P.hf + P.kf, R.shin);
    limb(hip, kf, 7.5, 6.5, L.pants, L.pantsDark); limb(kf, af, 6.5, 5, L.pants, L.pantsDark); shoe(af, L);
    if (L.tito) { ctx.strokeStyle = "#B3261E"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(kf.x, kf.y); ctx.lineTo(af.x, af.y); ctx.stroke(); }
    var ux = Math.sin(Math.PI - P.lean), uy = Math.cos(Math.PI - P.lean), nx = -uy, ny = ux;
    var tg = ctx.createLinearGradient(hip.x - 14, 0, hip.x + 14, 0); tg.addColorStop(0, L.jacketDark); tg.addColorStop(0.55, L.jacket); tg.addColorStop(1, L.jacketDark);
    ctx.fillStyle = tg; ctx.beginPath();
    ctx.moveTo(hip.x + nx * 11, hip.y + ny * 11); ctx.lineTo(neckBase.x + nx * 15, neckBase.y + ny * 15 + 3);
    ctx.quadraticCurveTo(neckBase.x, neckBase.y - 2, neckBase.x - nx * 15, neckBase.y - ny * 15 + 3); ctx.lineTo(hip.x - nx * 11, hip.y - ny * 11); ctx.closePath(); ctx.fill();
    var mid = function (f) { return { x: hip.x + (neckBase.x - hip.x) * f, y: hip.y + (neckBase.y - hip.y) * f }; };
    if (L.tito) {
      var b1 = mid(0.12); ctx.strokeStyle = "#5A4630"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(b1.x + nx * 11, b1.y + ny * 11); ctx.lineTo(b1.x - nx * 11, b1.y - ny * 11); ctx.stroke();
      var m = mid(0.68); ["#C8261E", "#2B57C4", "#E8B53A", "#3E8E4F"].forEach(function (c, i) { ctx.fillStyle = c; ctx.fillRect(m.x - 9 + (i % 2) * 5, m.y - 3 + Math.floor(i / 2) * 4, 4, 3); });
      ctx.fillStyle = "#E3B441"; [shF, shB].forEach(function (s) { ctx.beginPath(); ctx.ellipse(s.x, s.y - 1, 7, 2.6, -P.lean, 0, 7); ctx.fill(); });
    } else {
      var c1 = mid(1), c2 = mid(0.55); ctx.fillStyle = "#EEF0F3"; ctx.beginPath(); ctx.moveTo(c1.x - 5, c1.y + 2); ctx.lineTo(c1.x + 5, c1.y + 2); ctx.lineTo(c2.x, c2.y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#B5232A"; ctx.beginPath(); ctx.moveTo(c1.x - 1.6, c1.y + 3); ctx.lineTo(c1.x + 1.6, c1.y + 3); ctx.lineTo(c2.x + 2.2, c2.y + 4); ctx.lineTo(c2.x, c2.y + 7); ctx.lineTo(c2.x - 2.2, c2.y + 4); ctx.closePath(); ctx.fill();
    }
    var nk = pt(neckBase, Math.PI - P.lean - P.head * 0.5, R.neck); ctx.strokeStyle = L.skin; ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(neckBase.x, neckBase.y); ctx.lineTo(nk.x, nk.y); ctx.stroke();
    var hc = pt(nk, Math.PI - P.lean - P.head, R.hry - 3);
    ctx.save(); ctx.translate(hc.x, hc.y); ctx.rotate((P.lean + P.head) * 0.9);
    if (faces[key]) { ctx.drawImage(faces[key], -R.hrx * 1.35, -R.hry * 1.3, R.hrx * 2.7, R.hry * 2.6); } else { ctx.fillStyle = L.skin; ctx.beginPath(); ctx.ellipse(0, 0, R.hrx, R.hry, 0, 0, 7); ctx.fill(); if (L.civil) { ctx.fillStyle = "#E9E6E0"; ctx.beginPath(); ctx.ellipse(-3, -R.hry * 0.55, R.hrx * 0.95, R.hry * 0.5, -0.2, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(2, R.hry * 0.55, R.hrx * 0.7, R.hry * 0.45, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#3A2F28"; ctx.fillRect(4, -4, 4, 2.5); } }
    ctx.restore();
    var sfA = P.sf, efA = P.ef;
    if (F.sip > 0) { // armen fører koppen til munnen (to-ledds IK), blandet inn med F.sip
      var rr = (P.lean + P.head) * 0.9, mx = R.hrx * 0.2, my = R.hry * 0.5, mo = { x: hc.x + mx * Math.cos(rr) - my * Math.sin(rr), y: hc.y + mx * Math.sin(rr) + my * Math.cos(rr) };
      var tx = mo.x + 9 - shF.x, ty = mo.y + 5 - shF.y, d = Math.min(R.upper + R.fore - 0.5, Math.hypot(tx, ty)), base = Math.atan2(tx, ty);
      var al = Math.acos(Math.max(-1, Math.min(1, (R.upper * R.upper + d * d - R.fore * R.fore) / (2 * R.upper * d))));
      var s1 = base + al, s2 = base - al, sI = pt(shF, s1, R.upper).y > pt(shF, s2, R.upper).y ? s1 : s2, eI = pt(shF, sI, R.upper);
      var eAng = Math.atan2(shF.x + tx - eI.x, shF.y + ty - eI.y) - sI;
      while (eAng - efA > Math.PI) eAng -= 2 * Math.PI; while (efA - eAng > Math.PI) eAng += 2 * Math.PI;
      sfA = P.sf + (sI - P.sf) * F.sip; efA = P.ef + (eAng - P.ef) * F.sip;
    }
    var eF = pt(shF, sfA, R.upper), hF = pt(eF, sfA + efA, R.fore);
    limb(shF, eF, 6.5, 5.5, L.jacket, L.jacketDark); limb(eF, hF, 5.5, 4.8, L.jacket, L.jacketDark);
    if (L.civil || F.bare) { ctx.fillStyle = L.skin; ctx.beginPath(); ctx.arc(hF.x, hF.y, 4, 0, 7); ctx.fill(); if (F.cup) { ctx.save(); ctx.translate(hF.x + 3, hF.y - 3); ctx.rotate(F.sip ? -1.5 * F.sip : (F.cupTilt || 0)); ctx.fillStyle = "#F4F1EA"; ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(4, -6); ctx.lineTo(3, 2); ctx.lineTo(-3, 2); ctx.closePath(); ctx.fill(); ctx.fillStyle = "#2B57C4"; ctx.fillRect(-4, -5, 8, 1.4); ctx.restore(); } } else glove(hF, 7.5, L);
    if (F.dizzy > 0.3) { ctx.fillStyle = "#F2C230"; for (var i = 0; i < 3; i++) { var an = performance.now() / 280 + i * 2.1; star(hc.x + Math.cos(an) * 24, hc.y - 22 + Math.sin(an) * 6, 4.5); } }
    var top = { x: hc.x, y: hc.y - 26 }, mt = ctx.getTransform();
    ctx.restore();
    return { x: mt.a * top.x + mt.c * top.y + mt.e, y: mt.b * top.x + mt.d * top.y + mt.f, nx: mt.a * nk.x + mt.c * nk.y + mt.e, ny: mt.b * nk.x + mt.d * nk.y + mt.f };
  }
  function bubble(x, y, text, side) { // side -1: boblen strekker seg mot venstre, 1: mot høyre
    ctx.font = (11 * dpr) + "px system-ui, sans-serif";
    var w = ctx.measureText(text).width + 12 * dpr, h = 20 * dpr, bx = side < 0 ? x - w + 14 * dpr : x - 14 * dpr, by = Math.max(h + 2 * dpr, y);
    bx = Math.max(4 * dpr, Math.min(canvas.width - w - 4 * dpr, bx));
    ctx.fillStyle = C.bg; ctx.strokeStyle = C.fg; ctx.lineWidth = 1.2 * dpr;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx, by - h, w, h, 6 * dpr); else ctx.rect(bx, by - h, w, h); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.fg; ctx.textBaseline = "middle"; ctx.fillText(text, bx + 6 * dpr, by - h / 2);
  }
  function frame(now) {
    if (!canvas.isConnected) return;
    if (canvas.width !== Math.round(canvas.getBoundingClientRect().width * dpr)) size();
    var tt = (now - t0) / 1000, round = Math.floor(tt / T), t = reduce ? 2.95 : tt % T, W = canvas.width / dpr;
    FIGHT.modes = FIGHT.modes || {}; if (FIGHT.modes[round] == null) FIGHT.modes[round] = FIGHT.force != null ? FIGHT.force : (Math.random() < 0.5 ? 1 : 0);
    var danceMode = !reduce && FIGHT.modes[round] === 1, S = danceMode ? dance(t, W) : scene(t, W);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.globalAlpha = S.alpha;
    ctx.strokeStyle = C.line; ctx.lineWidth = 1.5 * dpr; ctx.beginPath(); ctx.moveTo(0, canvas.height - 14 * dpr); ctx.lineTo(canvas.width, canvas.height - 14 * dpr); ctx.stroke();
    var tc = reduce ? -1 : ((now - t0) / 1000) % 30;
    if (tc >= 13 && tc < 20.5) {
      var vr = Math.floor((tt - (tc - 13)) / T), G = guest(tc - 13, W, !reduce && FIGHT.modes[vr] === 1);
      if (G.dust > 0 && G.dust < 1) { ctx.save(); ctx.fillStyle = "rgba(170,160,150," + (0.55 * (1 - G.dust)) + ")"; for (var d = 0; d < 5; d++) { ctx.beginPath(); ctx.arc((G.spot + (d - 2) * 9) * dpr, (canvas.height / dpr - 18 - (d % 2) * 6) * dpr, (5 + G.dust * 10 + d) * dpr, 0, 7); ctx.fill(); } ctx.restore(); }
      // tuppen tegnes bak gjesten (posisjonen til halsen fra forrige bilde), resten foran
      if (G.hook && FIGHT.neck) drawHook(FIGHT.neck, G.hook.k, W, "back");
      var gp = fighter(G, "c", G.facing); FIGHT.neck = { x: gp.nx, y: gp.ny };
      if (G.hook) drawHook(FIGHT.neck, G.hook.k, W, "front");
      if (G.say) bubble(gp.x, Math.min(gp.y - 4 * dpr, canvas.height * 0.4), G.say, 1);
      if (G.q) { ctx.save(); ctx.font = "900 " + (20 * dpr) + "px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.lineWidth = 4 * dpr; ctx.strokeStyle = C.bg; ctx.fillStyle = C.fg; ctx.strokeText("?", gp.x, gp.y - 2 * dpr); ctx.fillText("?", gp.x, gp.y - 2 * dpr); ctx.restore(); }
    }
    if (danceMode) boombox(S.box, t);
    var pa = fighter(S.A, "a", 1), pb = fighter(S.B, "b", -1);
    var topY = canvas.height * 0.4; // står de på hodet, holdes boblene oppe i bildet
    if (S.A.say) bubble(pa.x, Math.min(pa.y - 4 * dpr, topY), S.A.say, -1); if (S.B.say) bubble(pb.x, Math.min(pb.y - 4 * dpr, topY), S.B.say, 1);
    S.fx.forEach(function (f) { var p = f.who === "a" ? pa : pb; ctx.save(); ctx.font = "900 " + (18 * dpr) + "px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.lineWidth = 4 * dpr; ctx.strokeStyle = C.bg; ctx.fillStyle = "#E8A317"; ctx.translate(p.x, p.y + 48 * dpr); ctx.rotate(-0.15); ctx.strokeText(f.text, 0, 0); ctx.fillText(f.text, 0, 0); ctx.restore(); });
    ctx.globalAlpha = 1;
    if (!reduce && !document.hidden) FIGHT.raf = requestAnimationFrame(frame);
  }
  FIGHT.resume = function () { if (canvas.isConnected && !reduce) { cancelAnimationFrame(FIGHT.raf); FIGHT.raf = requestAnimationFrame(frame); } };
  FIGHT.raf = requestAnimationFrame(frame);
}
document.addEventListener("visibilitychange", function () { if (!document.hidden && FIGHT.resume) FIGHT.resume(); });
