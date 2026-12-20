/* Registry of every tasbeeh theme (38). Edit IN_APP to choose which themes open in the counter; all of them are available for Reels / posts. */
(function (root) {
  var IN_APP = null;   // null = every theme opens in the counter (each one once, in random order, before any repeats). Or list ids, e.g. ["A1","F1"]
  // ---------- sound helpers (all synthesized; work with a live or an offline AudioContext) ----------
  var NBUF = new WeakMap();
  function noiseBuf(ac) { var b = NBUF.get(ac); if (b) return b; var n = Math.floor(ac.sampleRate * 2), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0), s = 12345; for (var i = 0; i < n; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = s / 2147483648 - 1; } NBUF.set(ac, buf); return buf; }
  function osc(ac, out, type, f, when, dur, vol, f2) { var o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, when); if (f2) o.frequency.exponentialRampToValueAtTime(f2, when + dur); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol, when + .003); g.gain.exponentialRampToValueAtTime(.0001, when + dur); o.connect(g); g.connect(out); o.start(when); o.stop(when + dur + .05); }
  function nz(ac, out, when, dur, vol, ft, f, q) { var s = ac.createBufferSource(); s.buffer = noiseBuf(ac); var fl = ac.createBiquadFilter(); fl.type = ft; fl.frequency.value = f; fl.Q.value = q || 1; var g = ac.createGain(); g.gain.setValueAtTime(vol, when); g.gain.exponentialRampToValueAtTime(.0001, when + dur); s.connect(fl); fl.connect(g); g.connect(out); s.start(when); s.stop(when + dur + .02); }
  function drone(ac, out, w, dur, v, freqs, amp) { freqs.forEach(function (f, i) { var o = ac.createOscillator(), g = ac.createGain(); o.type = "sine"; o.frequency.value = f; var a = amp * v / (1 + i * .4); g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(a, w + 3); g.gain.setValueAtTime(a, Math.max(w + 3, w + dur - 3)); g.gain.linearRampToValueAtTime(0, w + dur); o.connect(g); g.connect(out); o.start(w); o.stop(w + dur); }); }
  // ambient beds: wind, night (crickets), fall (waterfall), sea (waves), rain, birds
  function amb(ac, out, a, dur, kind, v) {
    var b = a + dur, g = ac.createGain(); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + 1.2); g.gain.setValueAtTime(v, Math.max(a + 1.2, b - .8)); g.gain.linearRampToValueAtTime(0, b); g.connect(out);
    function src() { var s = ac.createBufferSource(); s.buffer = noiseBuf(ac); s.loop = true; s.start(a); s.stop(b + .1); return s; }
    function lfo(f, d, tgt) { var o = ac.createOscillator(), og = ac.createGain(); o.frequency.value = f; og.gain.value = d; o.connect(og); og.connect(tgt); o.start(a); o.stop(b + .1); }
    function band(type, f, q, vv, sw) { var s = src(), bf = ac.createBiquadFilter(); bf.type = type; bf.frequency.value = f; bf.Q.value = q; var vg = ac.createGain(); vg.gain.value = vv; s.connect(bf); bf.connect(vg); vg.connect(g); if (sw) lfo(sw[0], sw[1], vg.gain); }
    if (kind === "wind") band("bandpass", 500, .7, .05, [.15, .03]);
    if (kind === "night") { band("bandpass", 380, .7, .03, [.1, .015]); for (var k = 0; k < 2; k++) { var o = ac.createOscillator(), og = ac.createGain(); o.frequency.value = 4300 + k * 180; og.gain.value = .012; var m = ac.createOscillator(), mg = ac.createGain(); m.frequency.value = 6 + k * 1.3; mg.gain.value = .012; m.connect(mg); mg.connect(og.gain); o.connect(og); og.connect(g); o.start(a); m.start(a); o.stop(b + .1); m.stop(b + .1); } }
    if (kind === "fall") { band("lowpass", 2600, .4, .09); band("bandpass", 900, .5, .05); }
    if (kind === "sea") band("lowpass", 900, .5, .09, [.11, .07]);
    if (kind === "rain") { band("highpass", 1800, .4, .06); band("bandpass", 5000, .5, .04); }
    if (kind === "birds") { band("bandpass", 500, .7, .03, [.12, .015]); for (var t0 = a + .5; t0 < b - .5; t0 += .9 + (Math.sin(t0 * 12.9898) * 43758.5453 % 1 + 1) % 1 * 1.6) { var o2 = ac.createOscillator(), g2 = ac.createGain(), f = 2400 + ((Math.sin(t0 * 78.233) * 43758.5453 % 1 + 1) % 1) * 1600; o2.frequency.setValueAtTime(f, t0); o2.frequency.linearRampToValueAtTime(f * 1.25, t0 + .09); o2.frequency.linearRampToValueAtTime(f * .95, t0 + .16); g2.gain.setValueAtTime(0, t0); g2.gain.linearRampToValueAtTime(.025, t0 + .02); g2.gain.linearRampToValueAtTime(0, t0 + .18); o2.connect(g2); g2.connect(g); o2.start(t0); o2.stop(t0 + .2); } }
  }
  var HOOKS = { drop: null };   // app.js sets HOOKS.drop(ac,out,when,vol,k) -> plays a real water-drop sample
  var S = {
    tree: { click: function (ac, out, w, v, pf) { pf = pf || 1; osc(ac, out, "sine", 660 * pf, w, .7, .26 * v); osc(ac, out, "sine", 1320 * pf, w, .45, .1 * v); osc(ac, out, "triangle", 330 * pf, w, .5, .12 * v); nz(ac, out, w, .02, .18 * v, "bandpass", 2500, 1); osc(ac, out, "sine", 3520 * pf, w + .03, .3, .04 * v); }, pad: function (ac, out, w, d, v) { drone(ac, out, w, d, v, [110, 164.8, 220], .05); } },
    ring: { click: function (ac, out, w, v, pf) { pf = pf || 1; nz(ac, out, w, .014, .5 * v, "bandpass", 3000, 2); osc(ac, out, "sine", 1800 * pf, w, .09, .28 * v); osc(ac, out, "sine", 900 * pf, w, .16, .16 * v); osc(ac, out, "sine", 2700 * pf, w, .05, .08 * v); }, pad: function (ac, out, w, d, v) { drone(ac, out, w, d, v, [98, 146.8], .06); } },
    tally: { click: function (ac, out, w, v, pf) { pf = pf || 1; v = v * 1.6; nz(ac, out, w, .008, .7 * v, "highpass", 4000, 1); osc(ac, out, "square", 2600 * pf, w, .03, .1 * v); osc(ac, out, "sine", 140 * pf, w, .07, .34 * v, 70); nz(ac, out, w + .07, .006, .3 * v, "highpass", 5000, 1); osc(ac, out, "square", 2200 * pf, w + .07, .02, .05 * v); }, pad: function () { } },
    mas: { click: function (ac, out, w, v, pf) { pf = pf || 1; osc(ac, out, "sine", 2750 * pf, w, .05, .3 * v); osc(ac, out, "sine", 1375 * pf, w, .09, .14 * v); nz(ac, out, w, .01, .35 * v, "bandpass", 3500, 2); }, pad: null },
    tok: { click: function (ac, out, w, v, pf) { pf = pf || 1; osc(ac, out, "sine", 650 * pf, w, .14, .3 * v, 560); osc(ac, out, "sine", 1480 * pf, w, .08, .16 * v); nz(ac, out, w, .012, .25 * v, "bandpass", 2200, 1.5); }, pad: null },
    oasis: { click: function (ac, out, w, v, pf, k) { if (HOOKS.drop) HOOKS.drop(ac, out, w, v, k); else { osc(ac, out, "sine", 480, w, .3, .3 * v, 1500); osc(ac, out, "sine", 850, w + .075, .22, .1 * v, 2300); } }, pad: null }
  };
  function ambPad(kind) { return function (ac, out, w, d, v) { amb(ac, out, w, d, kind, v); }; }
  S.mas.pad = null; S.tok.pad = null;
  // ---------- theme list ----------
  var T = [];
  function add(id, fam, label, mod, world, snd, ambKind) { T.push({ id: id, fam: fam, label: label, mod: mod, world: world, snd: snd, amb: ambKind }); }
  add("A1", "Sunrise", "Sunrise beads", "sun", "", "sun");
  [["rain", "Rain"], ["jungle", "Jungle"], ["ocean", "Ocean"], ["desert", "Desert"], ["snow", "Snow"]].forEach(function (x, i) { add("B" + (i + 1), "Rain, jungle, ocean, desert, snow", x[1], "tf", x[0], "tf"); });
  [["sahara", "Sahara day", "wind"], ["night", "Arabian night", "night"], ["sunset", "Canyon sunset", "wind"], ["mountain", "Mountain waterfall", "fall"], ["island", "Island lagoon", "sea"], ["rain", "Rainy oasis", "rain"], ["dawn", "Date farm dawn", "birds"]].forEach(function (x, i) { add("C" + (i + 1), "Oasis", x[1], "oa", x[0], "oasis", x[2]); });
  [["desert", "Desert night", "wind"], ["rain", "Rain forest", "rain"], ["sea", "Sea pearl", "sea"], ["snow", "Snow aurora", "wind"], ["storm", "Rainy night", "rain"]].forEach(function (x, i) { add("D" + (i + 1), "Masbaha ring", x[1], "mb", x[0], "mas", x[2]); });
  [["beach", "Beach amber", "sea"], ["dawn", "Dawn coral", "sea"], ["desert", "Desert lapis", "wind"], ["snow", "Snow moonstone", "wind"], ["forest", "Rainy path jade", "rain"]].forEach(function (x, i) { add("E" + (i + 1), "Washed clean", x[1], "sh", x[0], "tok", x[2]); });
  [["sakura", "Night sakura"], ["jasmine", "Moonlit jasmine"], ["almond", "Dawn almond"], ["autumn", "Autumn gold"], ["winter", "Winter ice"]].forEach(function (x, i) { add("F" + (i + 1), "Blossom tree", x[1], "f5", x[0], "tree"); });
  [["teal", "Teal gold"], ["navy", "Midnight silver"], ["wine", "Wine rose gold"], ["forest", "Forest bronze"], ["slate", "Charcoal turquoise"]].forEach(function (x, i) { add("G" + (i + 1), "Golden ring", x[1], "f6", x[0], "ring"); });
  [["olive", "Olive sand", "wind"], ["navy", "Navy cream", "night"], ["clay", "Clay sage", "birds"], ["plum", "Plum blush", "sea"], ["teal", "Teal coral", "rain"]].forEach(function (x, i) { add("H" + (i + 1), "Finger counter", x[1], "f7", x[0], "tally", x[2]); });   // every theme has a background sound
  var PF = [1, 1.06, .94, 1.12, .88];
  T.forEach(function (th, idx) {
    th.inApp = !IN_APP || IN_APP.indexOf(th.id) >= 0;
    th.draw = function (ctx, W, H, st) {
      var o = {}; for (var k in st) o[k] = st[k]; o.world = th.world;
      switch (th.mod) {
        case "sun": return root.SunriseTheme.draw(ctx, W, H, o);
        case "tf": return root.ThemeFamily.draw(ctx, W, H, o);
        case "oa": return root.OasisFamily.draw(ctx, W, H, o);
        case "mb": return root.MasbahaFamily.draw(ctx, W, H, o);
        case "sh": return root.ShoreFamily.draw(ctx, W, H, o);
        case "f5": o.phrase = st.ar; return root.FlatFamily.draw5(ctx, W, H, o);
        case "f6": return root.FlatFamily.draw6(ctx, W, H, o);
        case "f7": o.phrase = st.ar; return root.FlatFamily.draw7(ctx, W, H, o);
      }
    };
    var kk = idx % 5; th.step = ({ F: 1.2, G: 1.2, H: 1.0, D: 1.0, E: .8 })[th.id.charAt(0)] || .9; th.delay = th.snd === "oasis" ? .6 : 0;
    th.click = function (ac, out, when, vol, n) {
      if (th.snd === "sun") return root.SunriseTheme.click(ac, out, when, vol);
      if (th.snd === "tf") return root.ThemeFamily.click(ac, out, when, vol);
      return S[th.snd].click(ac, out, when, vol, th.snd === "oasis" ? undefined : PF[kk], n);
    };
    th.pad = function (ac, out, when, dur, vol) {
      if (th.snd === "sun") return root.SunriseTheme.pad(ac, out, when, dur, vol);
      if (th.snd === "tf") return root.ThemeFamily.pad(ac, out, when, dur, vol);
      if (th.amb) return amb(ac, out, when, dur, th.amb, vol * 1.0);
      return S[th.snd].pad(ac, out, when, dur, vol);
    };
  });
  // ---------- helpers for the app ----------
  function get(id) { for (var i = 0; i < T.length; i++) if (T[i].id === id) return T[i]; return T[0]; }
  // "shuffle bag": every in-app theme comes up once, in random order, before any theme comes up again (remembered between visits)
  var BAG_KEY = "qaza-salah-theme-bag";
  function pickRandom(except) {
    var all = T.filter(function (x) { return x.inApp; }).map(function (x) { return x.id; }); if (!all.length) all = ["A1"];
    var bag = []; try { bag = JSON.parse(root.localStorage.getItem(BAG_KEY) || "[]"); } catch (e) { bag = []; }
    bag = bag.filter(function (id) { return all.indexOf(id) >= 0; });
    if (!bag.length) { bag = all.slice(); for (var i = bag.length - 1; i > 0; i--) { var k = Math.floor(Math.random() * (i + 1)), t = bag[i]; bag[i] = bag[k]; bag[k] = t; } if (bag.length > 1 && bag[bag.length - 1] === except) { var s = bag[0]; bag[0] = bag[bag.length - 1]; bag[bag.length - 1] = s; } }
    var id = bag.pop(); try { root.localStorage.setItem(BAG_KEY, JSON.stringify(bag)); } catch (e) { /* ignore */ }
    return get(id);
  }
  // a live pad that can be stopped: start it with `start(ac, out)`, call the returned function to fade it out
  function startPad(th, ac, out, vol) {
    if (th.snd === "sun") return root.SunriseTheme.pad(ac, out, ac.currentTime, Infinity, vol);
    var m = ac.createGain(); m.gain.value = 1; m.connect(out);
    try { th.pad(ac, m, ac.currentTime, 600, vol); } catch (e) { /* no pad */ }
    return function () { try { m.gain.cancelScheduledValues(ac.currentTime); m.gain.setValueAtTime(m.gain.value, ac.currentTime); m.gain.linearRampToValueAtTime(0, ac.currentTime + .4); setTimeout(function () { try { m.disconnect(); } catch (e) { /* ignore */ } }, 600); } catch (e) { /* ignore */ } };
  }
  // fill a canvas of any shape with a 9:16 theme picture: the picture is centred, and the extra strip is the picture's own edge stretched
  function drawCover(cv, off, W, H) {
    var ctx = cv.getContext("2d"), cw = cv.width, ch = cv.height, s = Math.min(cw / W, ch / H), dw = W * s, dh = H * s, dx = (cw - dw) / 2, dy = (ch - dh) / 2;
    ctx.imageSmoothingEnabled = true; try { ctx.imageSmoothingQuality = "high"; } catch (e) { /* ignore */ }
    if (dy > 1 || dx > 1) {
      // the extra strips are the picture's own edge colours, averaged so that no single star/pixel is stretched into a line
      var t = document.createElement("canvas"), tc = t.getContext("2d"); t.width = 24; t.height = 1; tc.imageSmoothingQuality = "high";
      if (dy > 1) { tc.clearRect(0, 0, 24, 1); tc.drawImage(off, 0, 0, W, 10, 0, 0, 24, 1); ctx.drawImage(t, 0, 0, 24, 1, 0, 0, cw, dy + 1); tc.clearRect(0, 0, 24, 1); tc.drawImage(off, 0, H - 10, W, 10, 0, 0, 24, 1); ctx.drawImage(t, 0, 0, 24, 1, 0, dy + dh - 1, cw, dy + 2); }
      if (dx > 1) { var t2 = document.createElement("canvas"), c2 = t2.getContext("2d"); t2.width = 1; t2.height = 24; c2.imageSmoothingQuality = "high"; c2.drawImage(off, 0, 0, 10, H, 0, 0, 1, 24); ctx.drawImage(t2, 0, 0, 1, 24, 0, 0, dx + 1, ch); c2.clearRect(0, 0, 1, 24); c2.drawImage(off, W - 10, 0, 10, H, 0, 0, 1, 24); ctx.drawImage(t2, 0, 0, 1, 24, dx + dw - 1, 0, dx + 2, ch); }
    }
    ctx.drawImage(off, dx, dy, dw, dh);
  }
  root.TasThemes = { list: T, get: get, pickRandom: pickRandom, startPad: startPad, drawCover: drawCover, hooks: HOOKS, IN_APP: IN_APP, amb: amb };
})(window);
