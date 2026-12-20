/* Oasis family (7 locations): the original tasbeeh idea - a bead drops into the pond, a plant grows. All artwork drawn in code. */
(function (root) {
  const DW = 720, DH = 1280, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
  const sm = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, easeOut = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, k) => { const x = hex(a), y = hex(b); return "rgb(" + Math.round(lerp(x[0], y[0], k)) + "," + Math.round(lerp(x[1], y[1], k)) + "," + Math.round(lerp(x[2], y[2], k)) + ")"; };
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  const FONT_AR = "AmiriLocal, Amiri, 'Traditional Arabic', serif";
  const R = rng(31);
  const STARS = Array.from({ length: 120 }, () => ({ x: R() * DW, y: R() * 640, r: .6 + R() * 1.5, ph: R() * 6.28 }));
  const RAIN = Array.from({ length: 170 }, () => ({ x: R() * 900, y: R() * 1400, v: 800 + R() * 500, l: 22 + R() * 28, a: .15 + R() * .25 }));
  const FLY = Array.from({ length: 30 }, () => ({ x: R() * DW, y: 800 + R() * 380, ph: R() * 6.28 }));
  const BIRDS = Array.from({ length: 7 }, () => ({ x: R() * 900, y: 120 + R() * 260, v: 22 + R() * 20, s: 8 + R() * 6, ph: R() * 6.28 }));
  const CLOUDS = Array.from({ length: 6 }, () => ({ x: R() * DW, y: 60 + R() * 420, w: 150 + R() * 170, h: 24 + R() * 26, v: 3 + R() * 7, a: .5 + R() * .5 }));
  const DUST = Array.from({ length: 40 }, () => ({ x: R() * DW, y: 760 + R() * 400, v: 30 + R() * 60, r: 1 + R() * 1.6 }));

  function grad(ctx, y0, y1, stops) { const g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach(s => g.addColorStop(s[0], s[1])); ctx.fillStyle = g; ctx.fillRect(0, y0, DW, y1 - y0); }
  function glow(ctx, x, y, r, rgb, a) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "rgba(" + rgb + "," + a + ")"); g.addColorStop(1, "rgba(" + rgb + ",0)"); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
  function clouds(ctx, t, rgb, al) { CLOUDS.forEach(c => { const x = ((c.x + t * c.v) % (DW + 400)) - 200; ctx.save(); ctx.translate(x, c.y); ctx.scale(c.w, c.h); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, "rgba(" + rgb + "," + (al * c.a).toFixed(3) + ")"); g.addColorStop(1, "rgba(" + rgb + ",0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, 6.3); ctx.fill(); ctx.restore(); }); }
  function stars(ctx, t, a) { if (a <= 0) return; STARS.forEach(s => { ctx.fillStyle = "rgba(255,255,255," + (a * (.4 + .5 * Math.sin(t * 1.5 + s.ph))).toFixed(3) + ")"; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.3); ctx.fill(); }); }
  function rain(ctx, t, a, sl) { ctx.lineWidth = 1.3; RAIN.forEach(d => { const y = (d.y + t * d.v) % 1400 - 60, x = (d.x - y * sl) % 800; ctx.strokeStyle = "rgba(200,220,240," + (d.a * a).toFixed(3) + ")"; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - d.l * sl, y + d.l); ctx.stroke(); }); }
  function ridge(ctx, base, amp, seed, fill, step, sharp) { ctx.beginPath(); ctx.moveTo(-10, DH); for (let x = -10; x <= DW + 10; x += step || 8) { let v = .55 * Math.sin(x * .006 + seed) + .3 * Math.sin(x * .017 + seed * 2.1) + .15 * Math.sin(x * .041 + seed * 3.3); if (sharp) v = 1 - 2 * Math.abs(Math.sin(x * .0045 + seed)) * .8 - .25 * Math.abs(Math.sin(x * .013 + seed)); ctx.lineTo(x, base - amp * v); } ctx.lineTo(DW + 10, DH); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
  function dune(ctx, base, amp, seed, fill) { ctx.beginPath(); ctx.moveTo(-10, DH); for (let x = -10; x <= DW + 10; x += 8) ctx.lineTo(x, base - amp * (Math.pow(Math.abs(Math.sin(x * .0065 + seed)), .8) * .7 + .3 * Math.sin(x * .013 + seed * 2))); ctx.lineTo(DW + 10, DH); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
  function wave(ctx, t, y, amp, len, sp, fill) { ctx.beginPath(); ctx.moveTo(-10, DH); for (let x = -10; x <= DW + 10; x += 8) ctx.lineTo(x, y + amp * Math.sin(x / len + t * sp) + amp * .4 * Math.sin(x / (len * .43) - t * sp * 1.3)); ctx.lineTo(DW + 10, DH); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }

  // ---- plants (each drawn with its base at x,y, size s = 1 is full) ----
  function palm(ctx, x, y, s, c) { const h = 120 * s; ctx.strokeStyle = c.trunk; ctx.lineWidth = 7 * s; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 8 * s, y - h * .55, x + 4 * s, y - h); ctx.stroke(); ctx.strokeStyle = c.leaf; ctx.lineWidth = 5 * s; for (let k = 0; k < 7; k++) { const a = -Math.PI + (k + .5) * Math.PI / 7, L = 50 * s; ctx.beginPath(); ctx.moveTo(x + 4 * s, y - h); ctx.quadraticCurveTo(x + 4 * s + Math.cos(a) * L * .6, y - h + Math.sin(a) * L * .6 - 14 * s, x + 4 * s + Math.cos(a) * L, y - h + Math.sin(a) * L * .4 + 16 * s); ctx.stroke(); } ctx.lineCap = "butt"; }
  function bush(ctx, x, y, s, c) { ctx.fillStyle = c.trunk; ctx.fillRect(x - 3 * s, y - 36 * s, 6 * s, 36 * s); [[0, -46, 26], [-17, -36, 19], [17, -36, 19], [0, -60, 18]].forEach((b, i) => { ctx.fillStyle = i % 2 ? c.leaf : c.leaf2; ctx.beginPath(); ctx.arc(x + b[0] * s, y + b[1] * s, b[2] * s, 0, 6.3); ctx.fill(); }); }
  function pine(ctx, x, y, s, c) { ctx.fillStyle = c.trunk; ctx.fillRect(x - 3 * s, y - 14 * s, 6 * s, 14 * s); for (let k = 0; k < 3; k++) { ctx.fillStyle = k % 2 ? c.leaf : c.leaf2; ctx.beginPath(); ctx.moveTo(x, y - (70 - k * 4) * s + k * 0); const w = (30 - k * 5) * s, yy = y - (14 + k * 18) * s; ctx.moveTo(x, yy - 34 * s); ctx.lineTo(x + w, yy); ctx.lineTo(x - w, yy); ctx.closePath(); ctx.fill(); } }
  function reed(ctx, x, y, s, c) { ctx.strokeStyle = c.leaf; ctx.lineWidth = 3 * s; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x + k * 5 * s, y); ctx.quadraticCurveTo(x + k * 9 * s, y - 30 * s, x + k * 14 * s, y - (52 - Math.abs(k) * 6) * s); ctx.stroke(); } ctx.fillStyle = c.leaf2; ctx.beginPath(); ctx.ellipse(x + 2 * s, y - 56 * s, 4 * s, 9 * s, .2, 0, 6.3); ctx.fill(); }
  function flower(ctx, x, y, s, c) { ctx.strokeStyle = c.leaf; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 40 * s); ctx.stroke(); ctx.fillStyle = c.leaf2; ctx.beginPath(); ctx.ellipse(x - 9 * s, y - 14 * s, 9 * s, 4 * s, -.5, 0, 6.3); ctx.fill(); for (let k = 0; k < 5; k++) { const a = k * 1.2566; ctx.fillStyle = c.trunk; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 9 * s, y - 44 * s + Math.sin(a) * 9 * s, 8 * s, 0, 6.3); ctx.fill(); } ctx.fillStyle = "#ffe9a0"; ctx.beginPath(); ctx.arc(x, y - 44 * s, 6 * s, 0, 6.3); ctx.fill(); }
  const PLANT = { palm, bush, pine, reed, flower };

  // ---- 7 locations ----
  const W = {
    sahara: { name: "1 Sahara oasis (din)", plant: ["palm", "bush"], col: { trunk: "#7a5230", leaf: "#2f8a3c", leaf2: "#46a64a" }, bead: ["#bff3e6", "#2fa89a", "#0b5a5a"], pond: ["#58b6dd", "#2b86b4"], grass: ["#6faa45", "#86c457"], rim: "#a07a4a", ring: "rgba(255,255,255,.3)", text: "#fff", ink: "10,40,60",
      bg(ctx, t, p) { grad(ctx, 0, 820, [[0, "#6f9fd0"], [.7, "#f0dcb4"], [1, "#e9cd96"]]); glow(ctx, 560, 190, 180, "255,244,200", .7); ctx.fillStyle = "#fff6cf"; ctx.beginPath(); ctx.arc(560, 190, 44, 0, 6.3); ctx.fill(); clouds(ctx, t, "255,255,255", .5); dune(ctx, 800, 90, 1.2, "#dcc08c"); dune(ctx, 860, 70, 3.1, "#d2b077"); grad(ctx, 840, DH, [[0, "#e2c48f"], [1, "#cfa66a"]]); } },
    night: { name: "2 Arabian night oasis", plant: ["palm", "bush"], col: { trunk: "#3a2a22", leaf: "#1e6a52", leaf2: "#2a8466" }, bead: ["#d6f3ff", "#5aa6d8", "#1d4a82"], pond: ["#2c5f9a", "#13345c"], grass: ["#1f5a3c", "#2a7050"], rim: "#4a3a30", ring: "rgba(180,210,255,.35)", text: "#fff", ink: "0,10,30", fly: 1,
      bg(ctx, t, p) { grad(ctx, 0, 820, [[0, "#050816"], [.6, "#14234a"], [1, "#3a3f78"]]); stars(ctx, t, .95); glow(ctx, 150, 170, 220, "200,220,255", .35); ctx.fillStyle = "#f2f6ff"; ctx.beginPath(); ctx.arc(150, 170, 40, 0, 6.3); ctx.fill(); dune(ctx, 800, 90, 1.2, "#262a58"); dune(ctx, 860, 70, 3.1, "#1d2148"); grad(ctx, 840, DH, [[0, "#2a2a58"], [1, "#12132e"]]); } },
    sunset: { name: "3 Canyon sunset oasis", plant: ["palm", "bush"], col: { trunk: "#5a3622", leaf: "#3a7a38", leaf2: "#55953f" }, bead: ["#ffe6c0", "#ee9a52", "#9a3e18"], pond: ["#f0a070", "#c8604a"], grass: ["#7a9a3a", "#95b246"], rim: "#8a4a2a", ring: "rgba(255,230,200,.35)", text: "#fff", ink: "60,20,10",
      bg(ctx, t, p) { grad(ctx, 0, 820, [[0, "#3a2a68"], [.45, "#d8607a"], [1, "#ffc27a"]]); glow(ctx, 360, 760, 360, "255,200,120", .6); ctx.fillStyle = "#ffe2a8"; ctx.beginPath(); ctx.arc(360, 745, 54, 0, 6.3); ctx.fill(); clouds(ctx, t, "255,190,170", .5); ridge(ctx, 790, 150, 2.5, "#8a3a3a", 6, true); ridge(ctx, 850, 90, 5.4, "#6a2a30", 6, true); grad(ctx, 850, DH, [[0, "#c9774a"], [1, "#9a4a30"]]); } },
    mountain: { name: "4 Mountain waterfall oasis", plant: ["pine", "bush"], col: { trunk: "#4a3a2a", leaf: "#2a6a46", leaf2: "#3a8a58" }, bead: ["#e8fbff", "#8cc6e8", "#3a6a9a"], pond: ["#6fc6d8", "#2b86a0"], grass: ["#5a9a4a", "#73b25a"], rim: "#8a8a8a", ring: "rgba(255,255,255,.35)", text: "#fff", ink: "10,40,50", fall: 1,
      bg(ctx, t, p) { grad(ctx, 0, 820, [[0, "#6aa0d8"], [1, "#dcecf8"]]); clouds(ctx, t, "255,255,255", .6); ridge(ctx, 700, 260, 1.6, "#a9bcd2", 6, true); ridge(ctx, 780, 200, 4.4, "#6f8aa6", 6, true); ctx.fillStyle = "rgba(255,255,255,.8)"; for (let x = 0; x < DW; x += 12) { } grad(ctx, 800, DH, [[0, "#5f8a5a"], [1, "#3f6a44"]]); } },
    island: { name: "5 Island lagoon oasis", plant: ["palm", "flower"], col: { trunk: "#8a6a3a", leaf: "#2faa58", leaf2: "#ff7aa8" }, bead: ["#fff6e0", "#ffc86a", "#e07a3a"], pond: ["#4ee0d0", "#1a9fc0"], grass: ["#7acb58", "#94dc66"], rim: "#f2e0b0", ring: "rgba(255,255,255,.4)", text: "#fff", ink: "0,60,80",
      bg(ctx, t, p) { grad(ctx, 0, 760, [[0, "#52b4ec"], [1, "#d8f4ff"]]); clouds(ctx, t, "255,255,255", .7); glow(ctx, 580, 170, 160, "255,250,210", .6); ctx.fillStyle = "#fffbe0"; ctx.beginPath(); ctx.arc(580, 170, 38, 0, 6.3); ctx.fill(); grad(ctx, 740, 860, [[0, "#1f9fcf"], [1, "#58d2e4"]]); wave(ctx, t, 790, 5, 50, 1, "rgba(255,255,255,.35)"); wave(ctx, t, 830, 6, 60, .8, "rgba(255,255,255,.3)"); grad(ctx, 860, DH, [[0, "#f6e8c4"], [1, "#e8cf98"]]); } },
    rain: { name: "6 Rainy oasis", plant: ["palm", "bush"], col: { trunk: "#4a3a2a", leaf: "#1f7a3a", leaf2: "#2f9a48" }, bead: ["#dff8f0", "#48b6a8", "#0f5a5a"], pond: ["#5a8aa8", "#35607e"], grass: ["#3f8a3a", "#52a448"], rim: "#6a5a40", ring: "rgba(255,255,255,.3)", text: "#fff", ink: "10,30,40", rain: 1,
      bg(ctx, t, p) { grad(ctx, 0, 820, [[0, "#4a5a6a"], [1, "#9aa8b0"]]); clouds(ctx, t, "70,85,100", .9); clouds(ctx, t * 1.3 + 40, "120,135,150", .6); dune(ctx, 800, 90, 1.2, "#8a8a70"); dune(ctx, 860, 70, 3.1, "#7a7a60"); grad(ctx, 840, DH, [[0, "#7a7a5a"], [1, "#5a5a42"]]); } },
    dawn: { name: "7 Date farm at dawn", plant: ["palm", "reed"], col: { trunk: "#7a5a38", leaf: "#4a8a48", leaf2: "#6aa656" }, bead: ["#fff0d0", "#e0a85a", "#8a5a22"], pond: ["#9ac8d8", "#6a9ab8"], grass: ["#7a9a50", "#92b262"], rim: "#8a6a48", ring: "rgba(255,240,220,.35)", text: "#fff", ink: "40,30,20", mist: 1,
      bg(ctx, t, p) { grad(ctx, 0, 820, [[0, "#7a8ac0"], [.5, "#f0b6a0"], [1, "#ffe6bc"]]); glow(ctx, 360, 800, 380, "255,230,170", .7); ctx.fillStyle = "#fff0c8"; ctx.beginPath(); ctx.arc(360, 800, 60, 0, 6.3); ctx.fill(); clouds(ctx, t, "255,220,210", .5); dune(ctx, 810, 60, 1.2, "#b89a7a"); ctx.fillStyle = "#7a5a3a"; for (let k = 0; k < 9; k++) { ctx.fillRect(40 + k * 80, 760, 12, 60); } grad(ctx, 850, DH, [[0, "#c8a878"], [1, "#a8885a"]]); } }
  };

  function wrap(ctx, text, maxW) { const words = String(text).split(/\s+/).filter(Boolean), out = []; let cur = ""; words.forEach(w => { const tt = cur ? cur + " " + w : w; if (cur && ctx.measureText(tt).width > maxW) { out.push(cur); cur = w; } else cur = tt; }); if (cur) out.push(cur); return out.length ? out : [""]; }
  function fitLine(ctx, text, x, y, maxW, size, min, wt, fam) { let s = size; for (; s > min; s--) { ctx.font = wt + " " + s + "px " + fam; if (ctx.measureText(text).width <= maxW) break; } ctx.font = wt + " " + s + "px " + fam; let tt = String(text); while (tt.length > 3 && ctx.measureText(tt).width > maxW) tt = tt.slice(0, -2); if (tt.length < String(text).length) tt = tt.trim() + "\u2026"; ctx.fillText(tt, x, y); }
  function ball(ctx, x, y, r, st) { const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); g.addColorStop(0, st[0]); g.addColorStop(.5, st[1]); g.addColorStop(1, st[2]); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.beginPath(); ctx.ellipse(x - r * .35, y - r * .4, r * .22, r * .13, -.7, 0, 6.3); ctx.fill(); }
  const GOLD = ["#fff3b0", "#f0c030", "#a06a10"];
  // plant slots around the pond (like the original garden: a ring around the water, spreading outward)
  const SLOTS = (() => { const out = []; for (let k = 1; k < 9000 && out.length < 140; k++) { const r = Math.sqrt(k), th = k * 2.39996323, x = 360 + r * 25 * Math.cos(th), y = 1040 + r * 8.4 * Math.sin(th); if (x < 24 || x > 696 || y < 930 || y > 1190) continue; if (Math.pow((x - 360) / 185, 2) + Math.pow((y - 1036) / 58, 2) < 1) continue; out.push([x, y, k % 3, k]); } return out; })();

  function draw(ctx, W_, H, st) {
    const w = W[st.world || "sahara"], t = st.t, T = st.target || 100, taps = st.taps;
    let count = 0, c = 0, ages = [];
    if (taps) { for (let i = 0; i < taps.length; i++) if (taps[i] <= t) { count++; c += easeOut((t - taps[i]) / .55); if (t - taps[i] < 1.6) ages.push(t - taps[i]); } } else { count = st.count; c = st.c; ages = st.ages || []; }
    const cl = c - (st.off || 0), p = st.p !== undefined ? st.p : clamp(c / T, 0, 1);
    ctx.save(); ctx.scale(W_ / DW, H / DH);
    w.bg(ctx, t, p); if (w.rain) rain(ctx, t, 1, .22);
    // ground: oasis grass grows with the count
    const gs = .55 + .45 * p; ctx.save(); ctx.translate(360, 1040); ctx.scale(gs, gs); ctx.translate(-360, -1040);
    ctx.fillStyle = w.grass[0]; ctx.beginPath(); ctx.ellipse(360, 1040, 430, 190, 0, 0, 6.3); ctx.fill(); ctx.fillStyle = w.grass[1]; ctx.beginPath(); ctx.ellipse(360, 1056, 360, 142, 0, 0, 6.3); ctx.fill(); ctx.restore();
    // birds at half way
    const bk = sm((p - .45) / .15); if (bk > 0) { ctx.strokeStyle = "rgba(40,50,60," + (.75 * bk).toFixed(3) + ")"; ctx.lineWidth = 2; BIRDS.forEach(b => { const x = ((b.x + t * b.v) % (DW + 200)) - 100, y = b.y + Math.sin(t * .7 + b.ph) * 10, f = Math.sin(t * 8 + b.ph) * b.s * .5; ctx.beginPath(); ctx.moveTo(x - b.s, y - f); ctx.quadraticCurveTo(x - b.s * .4, y - b.s * .4, x, y); ctx.quadraticCurveTo(x + b.s * .4, y - b.s * .4, x + b.s, y - f); ctx.stroke(); }); }
    // side palms / trees
    const P1 = PLANT[w.plant[0]], P2 = PLANT[w.plant[1]]; P1(ctx, 70, 960, 1.9, w.col); P1(ctx, 655, 960, 1.9, w.col);
    // waterfall
    if (w.fall) { ctx.fillStyle = "rgba(255,255,255,.78)"; ctx.fillRect(330, 800, 60, 215); ctx.strokeStyle = "rgba(200,230,255,.8)"; ctx.lineWidth = 3; for (let k = 0; k < 8; k++) { const x = 336 + k * 7, y0 = ((t * 140 + k * 50) % 215); ctx.beginPath(); ctx.moveTo(x, 800 + y0); ctx.lineTo(x, 800 + Math.min(215, y0 + 36)); ctx.stroke(); } glow(ctx, 360, 1020, 120, "255,255,255", .35); }
    // pond
    ctx.fillStyle = w.rim; ctx.beginPath(); ctx.ellipse(360, 1036, 168, 54, 0, 0, 6.3); ctx.fill();
    const pg = ctx.createLinearGradient(0, 996, 0, 1076); pg.addColorStop(0, w.pond[0]); pg.addColorStop(1, w.pond[1]); ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(360, 1034, 152, 44, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.28)"; ctx.beginPath(); ctx.ellipse(330, 1024, 60, 11, 0, 0, 6.3); ctx.fill();
    if (w.name.indexOf("night") > 0) { glow(ctx, 360, 1034, 220, "120,170,255", .28); }
    // ripples from drops
    ages.forEach(a => { const aa = a - .6; if (aa < 0) return; for (let i = 0; i < 2; i++) { const u = clamp((aa - i * .22) / 1.0, 0, 1); if (u <= 0 || u >= 1) continue; ctx.strokeStyle = "rgba(255,255,255," + (.85 * (1 - u)).toFixed(3) + ")"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(360, 1034, 30 * (.3 + 3.1 * u), 9 * (.3 + 3.1 * u), 0, 0, 6.3); ctx.stroke(); } if (aa < .5) { const u = aa / .5; ctx.fillStyle = "rgba(220,245,255," + (1 - u * u).toFixed(3) + ")"; for (let i = 0; i < 3; i++) { const dx = (i - 1) * 16, yy = u < .6 ? -30 * (u / .6) : -30 + 34 * ((u - .6) / .4); ctx.beginPath(); ctx.arc(350 + i * 14 + dx * u, 1026 + yy, 3, 0, 6.3); ctx.fill(); } } });
    // plants
    const M = st.M || 30, list = []; for (let k = 0; k < Math.min(T, SLOTS.length, 140); k++) { const age = cl - k; if (age <= 0) continue; list.push([SLOTS[k], .12 + .88 * clamp(age / M, 0, 1), k]); }
    list.sort((a, b) => a[0][1] - b[0][1]).forEach(([s, sc, k]) => { const f = (k % 3 === 2) ? P2 : P1; f(ctx, s[0], s[1], sc * .62 * (f === palm ? 1 : 1.15), w.col); });
    if (w.mist) { const m = ctx.createLinearGradient(0, 860, 0, 1100); m.addColorStop(0, "rgba(255,240,225,0)"); m.addColorStop(1, "rgba(255,240,225,.28)"); ctx.fillStyle = m; ctx.fillRect(0, 860, DW, 240); }
    if (w.fly) FLY.forEach(f => { const x = f.x + Math.sin(t * .4 + f.ph) * 30, y = f.y + Math.cos(t * .5 + f.ph) * 20, a = (.5 + .5 * Math.sin(t * 2 + f.ph)); glow(ctx, x, y, 12, "255,230,140", a * .8); });
    if (st.bgOnly) { ctx.restore(); return; }
    // title
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(0,0,0,.4)"; ctx.shadowBlur = 10; ctx.direction = "rtl";
    let fs = 96, lines = [st.ar || ""]; for (; fs >= 36; fs -= 4) { ctx.font = "700 " + fs + "px " + FONT_AR; lines = wrap(ctx, st.ar || "", 640); if (lines.length * fs * 1.3 <= 150) break; }
    lines.slice(0, 3).forEach((l, i) => ctx.fillText(l, 360, 130 + (i - (lines.length - 1) / 2) * fs * 1.3)); ctx.direction = "ltr"; ctx.shadowBlur = 0;
    ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 8; fitLine(ctx, st.tr || "", 360, 238, 600, 32, 18, "600", "Georgia, 'Times New Roman', serif"); fitLine(ctx, st.en || "", 360, 276, 620, 18, 12, "400", "'Helvetica Neue', Arial, sans-serif"); ctx.shadowBlur = 0;
    // bead ring + counter
    const CX = 360, CYr = 560, RR = 190, N = Math.min(T, 100), gap = 34, step = (360 - gap) / Math.max(N - 1, 1), done = N === T ? c : c * N / T;
    ctx.strokeStyle = w.ring; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(CX, CYr, RR, 0, 6.3); ctx.stroke();
    for (let e = 0; e < N; e++) { const slot = e - done; if (slot < -.01) continue; const ang = (90 + gap / 2 + slot * step) * Math.PI / 180; ball(ctx, CX + RR * Math.cos(ang), CYr + RR * Math.sin(ang), clamp(RR * 6.283 * (360 - gap) / 360 / N * .42, 3.2, 9), w.bead); }
    ages.forEach(a => { if (a > .75) return; const u = a / .75, x = CX, y = u < .25 ? CYr + RR + 4 * u : CYr + RR + (1034 - CYr - RR) * Math.pow((u - .25) / .75, 1.8); ball(ctx, x, y, 11, GOLD); });
    ctx.fillStyle = "#c9a24a"; ctx.beginPath(); ctx.moveTo(CX, CYr + RR + 28); ctx.quadraticCurveTo(CX - 7, CYr + RR + 38, CX, CYr + RR + 50); ctx.quadraticCurveTo(CX + 7, CYr + RR + 38, CX, CYr + RR + 28); ctx.fill();
    const cg = ctx.createRadialGradient(CX - 40, CYr - 50, 10, CX, CYr, 160); cg.addColorStop(0, "rgba(" + w.ink + ",.78)"); cg.addColorStop(1, "rgba(" + w.ink + ",.9)"); ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6; ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(CX, CYr, 156, 0, 6.3); ctx.fill(); ctx.shadowColor = "transparent"; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = "rgba(255,255,255,.14)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(CX, CYr, 154, 0, 6.3); ctx.stroke();
    const pu = ages.length ? 1 + .04 * Math.max(0, 1 - Math.min.apply(null, ages) * 5) : 1; ctx.fillStyle = "#fff"; ctx.font = "700 " + Math.round(84 * pu) + "px 'Helvetica Neue', Arial, sans-serif"; ctx.fillText(String(count), CX, CYr - 8); ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.font = "400 26px 'Helvetica Neue', Arial, sans-serif"; ctx.fillText("of " + T, CX, CYr + 62);
    if (count >= T && st.doneAr) { ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(0,0,0,.5)"; ctx.shadowBlur = 8; ctx.font = "700 34px " + FONT_AR; ctx.direction = "rtl"; ctx.fillText(st.doneAr, 360, 770); ctx.direction = "ltr"; ctx.font = "400 16px 'Helvetica Neue', Arial, sans-serif"; ctx.fillText(st.doneEn || "", 360, 806); ctx.shadowBlur = 0; }
    ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.shadowColor = "rgba(0,0,0,.5)"; ctx.shadowBlur = 6; ctx.font = "500 22px 'Helvetica Neue', Arial, sans-serif"; ctx.fillText(st.handle || "", 360, 1238); ctx.shadowBlur = 0;
    ctx.restore();
  }
  root.OasisFamily = { draw, W, DW, DH };
})(typeof window !== "undefined" ? window : globalThis);
