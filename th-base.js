/* Theme family 1.x: same layout as the reference (Arabic title, wavy bead string, counter ring, handle), different worlds + bead materials. All artwork drawn in code. */
(function (root) {
  const DW = 720, DH = 1280, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
  const sm = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, easeOut = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, k) => { const x = hex(a), y = hex(b); return "rgb(" + Math.round(lerp(x[0], y[0], k)) + "," + Math.round(lerp(x[1], y[1], k)) + "," + Math.round(lerp(x[2], y[2], k)) + ")"; };
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  const FONT_AR = "AmiriLocal, Amiri, 'Traditional Arabic', serif";
  const R = rng(11);
  const STARS = Array.from({ length: 120 }, () => ({ x: R() * DW, y: R() * 700, r: .6 + R() * 1.5, ph: R() * 6.28 }));
  const RAIN = Array.from({ length: 150 }, () => ({ x: R() * 900, y: R() * 1400, v: 700 + R() * 500, l: 22 + R() * 30, a: .12 + R() * .2 }));
  const FLY = Array.from({ length: 34 }, () => ({ x: R() * DW, y: 500 + R() * 560, ph: R() * 6.28, v: 6 + R() * 10 }));
  const SNOW = Array.from({ length: 90 }, () => ({ x: R() * DW, y: R() * 1400, v: 40 + R() * 70, r: 1.2 + R() * 3, ph: R() * 6.28 }));
  const SAND = Array.from({ length: 60 }, () => ({ x: R() * DW, y: 700 + R() * 500, v: 60 + R() * 90, r: .8 + R() * 1.6 }));
  const CLOUDS = Array.from({ length: 6 }, () => ({ x: R() * DW, y: 100 + R() * 420, w: 170 + R() * 180, h: 30 + R() * 30, v: 3 + R() * 6, a: .4 + R() * .6 }));

  function grad(ctx, y0, y1, stops) { const g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach(s => g.addColorStop(s[0], s[1])); ctx.fillStyle = g; ctx.fillRect(0, y0, DW, y1 - y0); }
  function glow(ctx, x, y, r, col, a) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col.replace("A", a)); g.addColorStop(1, col.replace("A", 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
  function clouds(ctx, t, rgb, al) {
    CLOUDS.forEach(c => { const x = ((c.x + t * c.v) % (DW + 400)) - 200; ctx.save(); ctx.translate(x, c.y); ctx.scale(c.w, c.h); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, "rgba(" + rgb + "," + (al * c.a).toFixed(3) + ")"); g.addColorStop(1, "rgba(" + rgb + ",0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, 6.3); ctx.fill(); ctx.restore(); });
  }
  function stars(ctx, t, a) { if (a <= 0) return; STARS.forEach(s => { ctx.fillStyle = "rgba(255,255,255," + (a * (.4 + .5 * Math.sin(t * 1.5 + s.ph))).toFixed(3) + ")"; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.3); ctx.fill(); }); }
  function rain(ctx, t, a, slant) { ctx.lineWidth = 1.3; RAIN.forEach(d => { const y = (d.y + t * d.v) % 1400 - 60, x = (d.x - y * slant) % 800; ctx.strokeStyle = "rgba(190,215,240," + (d.a * a).toFixed(3) + ")"; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - d.l * slant, y + d.l); ctx.stroke(); }); }
  function ridge(ctx, base, amp, seed, fill, step) { ctx.beginPath(); ctx.moveTo(-10, DH); for (let x = -10; x <= DW + 10; x += step || 8) { const y = base - amp * (.55 * Math.sin(x * .006 + seed) + .3 * Math.sin(x * .017 + seed * 2.1) + .15 * Math.sin(x * .041 + seed * 3.3)); ctx.lineTo(x, y); } ctx.lineTo(DW + 10, DH); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
  function ripples(ctx, t, y0, y1, rgb, a) { for (let i = 0; i < 26; i++) { const r = rng(i * 77 + 3), x = r() * DW, y = y0 + r() * (y1 - y0), ph = (t * .5 + r()) % 1, rr = 6 + ph * 30; ctx.strokeStyle = "rgba(" + rgb + "," + (a * (1 - ph) * (.4 + .6 * (y - y0) / (y1 - y0))).toFixed(3) + ")"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(x, y, rr, rr * .28, 0, 0, 6.3); ctx.stroke(); } }
  function palm(ctx, x, base, h, lean, col, t, sw) { // a simple palm / jungle tree silhouette
    ctx.fillStyle = col; ctx.strokeStyle = col; const tx = x + lean, ty = base - h;
    ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x, base); ctx.quadraticCurveTo(x + lean * .2, base - h * .6, tx, ty); ctx.stroke();
    for (let k = 0; k < 9; k++) { const a = -Math.PI + k * Math.PI / 8 + Math.sin(t * .7 + x) * .03 * sw, L = 90 + (k % 2) * 28; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + Math.cos(a) * L * .6, ty + Math.sin(a) * L * .6 - 30, tx + Math.cos(a) * L, ty + Math.sin(a) * L * .55 + 38); ctx.stroke(); }
  }
  function broadleaf(ctx, x, base, h, col, seed) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - 6, base); ctx.lineTo(x - 5, base - h * .55); for (let k = 0; k < 14; k++) { const a = -Math.PI + k * Math.PI / 13, rr = (60 + 38 * Math.sin(k * 1.9 + seed)) * (h / 300); ctx.lineTo(x + Math.cos(a) * rr * 1.5, base - h * .55 + Math.sin(a) * rr); } ctx.lineTo(x + 5, base - h * .55); ctx.lineTo(x + 6, base); ctx.closePath(); ctx.fill(); }
  function wave(ctx, t, y, amp, len, sp, fill) { ctx.beginPath(); ctx.moveTo(-10, DH); for (let x = -10; x <= DW + 10; x += 8) ctx.lineTo(x, y + amp * Math.sin(x / len + t * sp) + amp * .4 * Math.sin(x / (len * .43) - t * sp * 1.3)); ctx.lineTo(DW + 10, DH); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
  function dune(ctx, base, amp, seed, fill) { ctx.beginPath(); ctx.moveTo(-10, DH); for (let x = -10; x <= DW + 10; x += 8) ctx.lineTo(x, base - amp * (Math.pow(Math.abs(Math.sin(x * .0065 + seed)), .8) * .7 + .3 * Math.sin(x * .013 + seed * 2))); ctx.lineTo(DW + 10, DH); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }

  // ---------- the worlds ----------
  const WORLDS = {
    rain: { name: "1.1 Rainy night", string: "rgba(190,225,255,.55)", ring: "#7fd6ff", acc1: "#6fd0ff", acc2: "#9a8cff", mat: "glass",
      bg(ctx, t, p) {
        grad(ctx, 0, DH, [[0, "#02060f"], [.45, "#07192b"], [.78, "#0b2a42"], [1, "#030a14"]]);
        const ma = lerp(1, .38, p); glow(ctx, 590, 175, 170, "rgba(210,230,255,A)", .5 * ma); ctx.fillStyle = "rgba(240,246,255," + ma.toFixed(3) + ")"; ctx.beginPath(); ctx.arc(590, 175, 34, 0, 6.3); ctx.fill();
        ctx.fillStyle = "rgba(150,170,200," + (.2 * ma).toFixed(3) + ")"; [[580, 168, 7], [598, 184, 5], [574, 188, 4]].forEach(c => { ctx.beginPath(); ctx.arc(c[0], c[1], c[2], 0, 6.3); ctx.fill(); });
        clouds(ctx, t, "30,60,90", .55 + .3 * p); ridge(ctx, 1010, 18, 2.2, "#020a14", 10);
        grad(ctx, 1010, DH, [[0, "#06192b"], [1, "#020812"]]); ripples(ctx, t, 1040, 1250, "150,200,240", .5);
        rain(ctx, t, 1, .28);
      } },
    jungle: { name: "1.2 Jungle rain", string: "rgba(200,255,220,.5)", ring: "#7dffb0", acc1: "#5fe39a", acc2: "#e8ff8a", mat: "jade",
      bg(ctx, t, p) {
        grad(ctx, 0, DH, [[0, "#04140f"], [.5, "#0b2d22"], [1, "#03100b"]]);
        const k = sm((p - .3) / .7); for (let i = 0; i < 4; i++) { const x = 120 + i * 170, g = ctx.createLinearGradient(x, 0, x + 140, 900); g.addColorStop(0, "rgba(240,255,190," + (.22 * k).toFixed(3) + ")"); g.addColorStop(1, "rgba(240,255,190,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 70, 0); ctx.lineTo(x + 330, 950); ctx.lineTo(x + 130, 950); ctx.closePath(); ctx.fill(); }
        clouds(ctx, t, "120,180,150", .22);
        const sw = 1; for (let i = 0; i < 6; i++) palm(ctx, 30 + i * 135, 1010, 330 + (i % 3) * 60, (i % 2 ? 30 : -30), "rgba(7,32,22,.85)", t, sw);
        for (let i = 0; i < 5; i++) broadleaf(ctx, 70 + i * 160, 1060, 340, "#04180f", i * 3);
        grad(ctx, 1000, DH, [[0, "rgba(3,22,15,.95)"], [1, "#020a07"]]); ripples(ctx, t, 1050, 1250, "150,230,180", .35);
        const mist = ctx.createLinearGradient(0, 760, 0, 1060); mist.addColorStop(0, "rgba(160,230,190,0)"); mist.addColorStop(1, "rgba(160,230,190," + (.22).toFixed(3) + ")"); ctx.fillStyle = mist; ctx.fillRect(0, 760, DW, 300);
        FLY.forEach(f => { const x = f.x + Math.sin(t * .4 + f.ph) * 30, y = f.y + Math.cos(t * .5 + f.ph) * 20 - t * 0, a = (.5 + .5 * Math.sin(t * 2 + f.ph)) * (.4 + .6 * p); glow(ctx, x, y, 14, "rgba(220,255,140,A)", a * .8); ctx.fillStyle = "rgba(240,255,190," + a.toFixed(3) + ")"; ctx.beginPath(); ctx.arc(x, y, 2, 0, 6.3); ctx.fill(); });
        rain(ctx, t, .55, .12);
      } },
    ocean: { name: "1.3 Ocean moon", string: "rgba(255,240,250,.6)", ring: "#ffd6ee", acc1: "#ffc6e6", acc2: "#9fe3ff", mat: "pearl",
      bg(ctx, t, p) {
        grad(ctx, 0, 1000, [[0, "#050a24"], [.55, "#13305c"], [1, "#2e6a8f"]]); stars(ctx, t, 1 - p * .5);
        const my = lerp(200, 130, sm(p)), mx = 560; glow(ctx, mx, my, 280, "rgba(255,244,214,A)", .35 + .3 * p); ctx.fillStyle = "#fff4d4"; ctx.beginPath(); ctx.arc(mx, my, 48, 0, 6.3); ctx.fill();
        clouds(ctx, t, "120,150,200", .3);
        grad(ctx, 960, DH, [[0, "#1d4f72"], [1, "#04162b"]]);
        const col = ctx.createLinearGradient(0, 960, 0, DH); col.addColorStop(0, "rgba(255,240,200,.5)"); col.addColorStop(1, "rgba(255,240,200,0)"); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(mx - 20, 960); ctx.lineTo(mx + 20, 960); ctx.lineTo(mx + 120, DH); ctx.lineTo(mx - 120, DH); ctx.fill();
        wave(ctx, t, 1010, 8, 55, .9, "rgba(12,60,95,.7)"); wave(ctx, t, 1090, 12, 70, .7, "rgba(8,40,72,.8)"); wave(ctx, t, 1180, 16, 90, .55, "rgba(4,24,48,.92)");
      } },
    desert: { name: "1.4 Desert night", string: "rgba(255,230,190,.55)", ring: "#ffcf8a", acc1: "#ffc46b", acc2: "#ff8a5b", mat: "amber",
      bg(ctx, t, p) {
        grad(ctx, 0, 1000, [[0, "#070716"], [.5, "#2a1e4a"], [1, mix("#5a3052", "#c8663e", p)]]); stars(ctx, t, 1 - p * .7);
        const mx = 110, my = 150; glow(ctx, mx, my, 240, "rgba(255,210,140,A)", .45); ctx.fillStyle = "#ffe2b0"; ctx.beginPath(); ctx.arc(mx, my, 56, 0, 6.3); ctx.fill();
        const hz = ctx.createRadialGradient(360, 1000, 20, 360, 1000, 520); hz.addColorStop(0, "rgba(255,150,80," + (.55 * sm(p)).toFixed(3) + ")"); hz.addColorStop(1, "rgba(255,150,80,0)"); ctx.fillStyle = hz; ctx.fillRect(0, 600, DW, 500);
        dune(ctx, 960, 90, 1.1, mix("#2a1a3c", "#6a3a42", p)); dune(ctx, 1060, 110, 3.4, mix("#1a1028", "#4a2638", p)); dune(ctx, 1170, 120, 5.2, mix("#0d0818", "#2a1626", p));
        SAND.forEach(s => { const x = (s.x + t * s.v) % 760 - 20, y = s.y + Math.sin(t + s.x) * 6; ctx.fillStyle = "rgba(255,210,150,.25)"; ctx.beginPath(); ctx.arc(x, y, s.r, 0, 6.3); ctx.fill(); });
      } },
    snow: { name: "1.5 Snow & aurora", string: "rgba(220,240,255,.6)", ring: "#bfe8ff", acc1: "#9fe8ff", acc2: "#b7a2ff", mat: "ice",
      bg(ctx, t, p) {
        grad(ctx, 0, DH, [[0, "#030816"], [.6, "#0b1d3c"], [1, "#050b19"]]); stars(ctx, t, .9);
        const au = .25 + .75 * sm(p); ctx.globalCompositeOperation = "lighter";
        for (let b = 0; b < 3; b++) { const g = ctx.createLinearGradient(0, 80, 0, 640); const c1 = b % 2 ? "120,255,200" : "130,160,255"; g.addColorStop(0, "rgba(" + c1 + ",0)"); g.addColorStop(.4, "rgba(" + c1 + "," + (.28 * au).toFixed(3) + ")"); g.addColorStop(1, "rgba(" + c1 + ",0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-10, 640); for (let x = -10; x <= DW + 10; x += 10) ctx.lineTo(x, 300 + b * 40 + 70 * Math.sin(x * .008 + t * .5 + b * 2) + 30 * Math.sin(x * .02 - t * .8)); ctx.lineTo(DW + 10, 640); ctx.closePath(); ctx.fill(); }
        ctx.globalCompositeOperation = "source-over";
        ridge(ctx, 900, 140, 6.2, "#122a4d"); ridge(ctx, 960, 90, 1.9, "#1b3a66");
        ridge(ctx, 1040, 40, 0.7, "#9db8da", 8); ridge(ctx, 1110, 50, 3.3, "#6f8fbd", 8); ridge(ctx, 1200, 40, 5.1, "#33497a", 8);
        SNOW.forEach(s => { const y = (s.y + t * s.v) % 1400 - 60, x = (s.x + Math.sin(t + s.ph) * 22) % 760; ctx.fillStyle = "rgba(255,255,255," + (.4 + s.r * .15).toFixed(3) + ")"; ctx.beginPath(); ctx.arc(x, y, s.r, 0, 6.3); ctx.fill(); });
      } }
  };

  // ---------- bead materials ----------
  function bShadow(ctx, x, y, r) { ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.beginPath(); ctx.ellipse(x + r * .12, y + r * 1.08, r * .8, r * .2, 0, 0, 6.3); ctx.fill(); }
  function spec(ctx, x, y, r) { ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.beginPath(); ctx.ellipse(x - r * .38, y - r * .44, r * .2, r * .12, -.7, 0, 6.3); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.beginPath(); ctx.arc(x + r * .3, y + r * .5, r * .07, 0, 6.3); ctx.fill(); }
  function ball(ctx, x, y, r, stops) { const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); stops.forEach(s => g.addColorStop(s[0], s[1])); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill(); }
  function rim(ctx, x, y, r, rgb, a) { const g = ctx.createRadialGradient(x, y, r * .7, x, y, r); g.addColorStop(0, "rgba(" + rgb + ",0)"); g.addColorStop(1, "rgba(" + rgb + "," + a + ")"); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
  const MAT = {
    glass(ctx, x, y, r, i) { ball(ctx, x, y, r, [[0, "#d8fbff"], [.3, "#43c4f0"], [.75, "#0a6aa8"], [1, "#04304f"]]); ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.clip(); const g = ctx.createRadialGradient(x + r * .3, y + r * .45, 0, x + r * .3, y + r * .45, r * .7); g.addColorStop(0, "rgba(160,240,255,.5)"); g.addColorStop(1, "rgba(160,240,255,0)"); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); rim(ctx, x, y, r, "2,30,60", .5); ctx.restore(); spec(ctx, x, y, r); },
    jade(ctx, x, y, r, i) { ball(ctx, x, y, r, [[0, "#d9ffd0"], [.35, "#2fb86b"], [.78, "#0b6a3c"], [1, "#03301c"]]); ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.clip(); ctx.strokeStyle = "rgba(220,255,200,.32)"; ctx.lineWidth = 1.2; for (let k = 0; k < 3; k++) { ctx.beginPath(); const o = (i * 1.7 + k * 2.1); ctx.moveTo(x - r, y + Math.sin(o) * r * .5); ctx.bezierCurveTo(x - r * .3, y + Math.cos(o) * r, x + r * .3, y - Math.sin(o + 1) * r, x + r, y + Math.cos(o + 2) * r * .6); ctx.stroke(); } rim(ctx, x, y, r, "0,30,10", .5); ctx.restore(); spec(ctx, x, y, r); },
    pearl(ctx, x, y, r, i) { ball(ctx, x, y, r, [[0, "#ffffff"], [.45, "#f6e6ef"], [.8, "#cdbcd8"], [1, "#8d7fa4"]]); ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.clip(); const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, "rgba(160,230,255,.28)"); g.addColorStop(.5, "rgba(255,190,230,.18)"); g.addColorStop(1, "rgba(190,255,220,.28)"); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); rim(ctx, x, y, r, "90,70,120", .35); ctx.restore(); spec(ctx, x, y, r); },
    amber(ctx, x, y, r, i) { ball(ctx, x, y, r, [[0, "#ffe3a0"], [.35, "#e69a2e"], [.78, "#8a4a10"], [1, "#3e1c05"]]); ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.clip(); ctx.strokeStyle = "rgba(80,35,5,.3)"; ctx.lineWidth = 1.1; for (let k = 1; k < 5; k++) { ctx.beginPath(); ctx.ellipse(x + r * .15, y + r * .1, r * k * .25, r * k * .2, i * .5, 0, 6.3); ctx.stroke(); } rim(ctx, x, y, r, "50,20,0", .5); ctx.restore(); spec(ctx, x, y, r); },
    wood(ctx, x, y, r, i) { ball(ctx, x, y, r, [[0, "#d8a06a"], [.3, "#8a5226"], [.75, "#55300f"], [1, "#2a1505"]]); ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.clip(); ctx.strokeStyle = "rgba(30,12,2,.28)"; ctx.lineWidth = 1; for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(x - r, y + k * r * .28 + Math.sin(i + k) * 2); ctx.bezierCurveTo(x - r * .3, y + k * r * .28 - 3, x + r * .3, y + k * r * .28 + 3, x + r, y + k * r * .28 + Math.cos(i + k) * 2); ctx.stroke(); } rim(ctx, x, y, r, "25,10,0", .5); ctx.restore(); spec(ctx, x, y, r); },
    ice(ctx, x, y, r, i) { ball(ctx, x, y, r, [[0, "#ffffff"], [.35, "#bfe6ff"], [.78, "#5b9fd8"], [1, "#25406d"]]); ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.clip(); const n = 6; for (let k = 0; k < n; k++) { const a0 = i * .6 + k * 6.2832 / n, a1 = a0 + 6.2832 / n; ctx.fillStyle = k % 2 ? "rgba(255,255,255,.2)" : "rgba(20,50,110,.18)"; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a0) * r * 1.05, y + Math.sin(a0) * r * 1.05); ctx.lineTo(x + Math.cos(a1) * r * 1.05, y + Math.sin(a1) * r * 1.05); ctx.closePath(); ctx.fill(); } rim(ctx, x, y, r, "20,40,90", .45); ctx.restore(); spec(ctx, x, y, r); }
  };
  function gold(ctx, x, y, r) { ball(ctx, x, y, r, [[0, "#fff3b0"], [.3, "#f5c940"], [.72, "#c18a1c"], [1, "#7a4d08"]]); ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.clip(); ctx.strokeStyle = "rgba(110,66,4,.38)"; ctx.lineWidth = 1.3; for (let k = -2; k <= 2; k++) { const yy = y + k * r * .32, hw = Math.sqrt(Math.max(0, r * r - (k * r * .32) ** 2)); ctx.beginPath(); ctx.ellipse(x, yy, hw, hw * .1, 0, 0, 6.3); ctx.stroke(); } rim(ctx, x, y, r, "70,40,0", .4); ctx.restore(); spec(ctx, x, y, r); }
  function wrap(ctx, text, maxW) { const words = String(text).split(/\s+/).filter(Boolean), out = []; let cur = ""; words.forEach(w => { const tt = cur ? cur + " " + w : w; if (cur && ctx.measureText(tt).width > maxW) { out.push(cur); cur = w; } else cur = tt; }); if (cur) out.push(cur); return out.length ? out : [""]; }
  function fitLine(ctx, text, x, y, maxW, size, min, wt, fam) { let s = size; for (; s > min; s--) { ctx.font = wt + " " + s + "px " + fam; if (ctx.measureText(text).width <= maxW) break; } ctx.font = wt + " " + s + "px " + fam; let tt = String(text); while (tt.length > 3 && ctx.measureText(tt).width > maxW) tt = tt.slice(0, -2); if (tt.length < String(text).length) tt = tt.trim() + "\u2026"; ctx.fillText(tt, x, y); }
  const pathY = (x, t) => 800 - 74 * Math.abs(Math.sin((x - 360) * Math.PI / 560)) + 3 * Math.sin(x * .02 + t);

  function draw(ctx, W, H, st) {
    const w = WORLDS[st.world || "rain"], t = st.t, T = st.target || 100, taps = st.taps;
    let count = 0, c = 0, age = 9;
    if (taps) { for (let i = 0; i < taps.length; i++) if (taps[i] <= t) { count++; c += easeOut((t - taps[i]) / .38); } age = t - (count ? taps[count - 1] : -9); } else { count = st.count; c = st.c; age = st.age; }
    const p = st.p !== undefined ? st.p : clamp(c / T, 0, 1), pos = c;
    ctx.save(); ctx.scale(W / DW, H / DH); w.bg(ctx, t, p); if (st.bgOnly) { ctx.restore(); return; }
    // title
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(0,0,0,.4)"; ctx.shadowBlur = 14; ctx.direction = "rtl";
    let fs = 118, lines = [st.ar || ""]; for (; fs >= 40; fs -= 4) { ctx.font = "700 " + fs + "px " + FONT_AR; lines = wrap(ctx, st.ar || "", 640); if (lines.length * fs * 1.32 <= 200) break; }
    lines.slice(0, 4).forEach((l, i) => ctx.fillText(l, 360, 336 + (i - (lines.length - 1) / 2) * fs * 1.32)); ctx.direction = "ltr"; ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(240, 448); ctx.lineTo(344, 448); ctx.moveTo(376, 448); ctx.lineTo(480, 448); ctx.stroke();
    ctx.fillStyle = w.acc1; ctx.beginPath(); ctx.moveTo(360, 441); ctx.lineTo(367, 448); ctx.lineTo(360, 455); ctx.lineTo(353, 448); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff"; fitLine(ctx, st.tr || "", 360, 496, 600, 36, 18, "500", "Georgia, 'Times New Roman', serif");
    ctx.fillStyle = "rgba(255,255,255,.82)"; fitLine(ctx, st.en || "", 360, 536, 620, 19, 12, "400", "'Helvetica Neue', Arial, sans-serif");
    // string + beads
    const SP = 30, list = []; for (let i = Math.floor(pos - 14); i <= Math.ceil(pos + 14); i++) { if (i < 0 || i > T) continue; list.push({ i, x: 360 + (i - pos) * SP, k: clamp(1 - Math.abs(i - pos) * 1.6, 0, 1) }); }
    if (list.length > 1) { ctx.strokeStyle = w.string; ctx.lineWidth = 1.4; ctx.beginPath(); list.forEach((b, n) => { const y = pathY(b.x, t); n ? ctx.lineTo(b.x, y) : ctx.moveTo(b.x, y); }); ctx.stroke(); }
    list.sort((a, b) => a.k - b.k);
    list.forEach(b => { const y = pathY(b.x, t), kk = sm(b.k); let r = 14 + 10 * kk; if (b.k > 0) r *= 1 + .1 * Math.exp(-age * 5); bShadow(ctx, b.x, y, r); MAT[w.mat](ctx, b.x, y, r, b.i); if (kk > 0) { ctx.globalAlpha = kk; gold(ctx, b.x, y, r); ctx.globalAlpha = 1; } });
    const cy = pathY(360, t);
    if (count) { const pu = Math.exp(-age * 4.5); glow(ctx, 360, cy, 120, "rgba(255,255,255,A)", .28 * pu); if (age < .7) { ctx.strokeStyle = "rgba(255,255,255," + (.4 * (1 - age / .7)).toFixed(3) + ")"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(360, cy, 34 + age * 40, 0, 6.3); ctx.stroke(); } if (age < 1) { ctx.fillStyle = "rgba(255,255,255," + (.9 * (1 - age)).toFixed(3) + ")"; ctx.font = "700 24px 'Helvetica Neue', Arial, sans-serif"; ctx.fillText("+1", 420, cy - 40 - age * 44); } }
    ctx.strokeStyle = "rgba(255,255,255,.2)"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(360, cy, 36, 0, 6.3); ctx.stroke();
    // counter
    const CY = 950, CR = 56; ctx.fillStyle = "rgba(4,10,24,.6)"; ctx.beginPath(); ctx.arc(360, CY, CR, 0, 6.3); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.16)"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(360, CY, CR, 0, 6.3); ctx.stroke();
    const fr = clamp(c / T, 0, 1); if (fr > 0) { const ag = ctx.createLinearGradient(300, CY + CR, 420, CY - CR); ag.addColorStop(0, w.acc1); ag.addColorStop(1, w.acc2); ctx.strokeStyle = ag; ctx.lineCap = "round"; ctx.lineWidth = 5; ctx.shadowColor = w.ring; ctx.shadowBlur = 8 + 14 * sm((fr - .9) / .1); ctx.beginPath(); ctx.arc(360, CY, CR, -Math.PI / 2, -Math.PI / 2 + fr * 6.2832); ctx.stroke(); ctx.shadowBlur = 0; ctx.lineCap = "butt"; }
    ctx.fillStyle = "#fff"; ctx.font = "700 44px 'Helvetica Neue', Arial, sans-serif"; ctx.fillText(String(count), 360, CY - 6); ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.font = "400 17px 'Helvetica Neue', Arial, sans-serif"; ctx.fillText("/" + T, 360, CY + 27);
    if (count >= T) { const dk = sm((t - (taps ? taps[T - 1] : (st.doneAt || 0)) - .4) / 1.2); if (dk > 0) { ctx.globalAlpha = dk; ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(0,0,0,.4)"; ctx.shadowBlur = 8; ctx.font = "700 38px " + FONT_AR; ctx.direction = "rtl"; ctx.fillText(st.doneAr || "", 360, 1068); ctx.direction = "ltr"; ctx.shadowBlur = 0; ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.font = "400 16px 'Helvetica Neue', Arial, sans-serif"; ctx.fillText(st.doneEn || "", 360, 1110); ctx.globalAlpha = 1; } }
    ctx.fillStyle = "rgba(255,255,255,.88)"; ctx.font = "500 22px 'Helvetica Neue', Arial, sans-serif"; ctx.fillText(st.handle || "", 360, 1190);
    ctx.restore();
  }
  // ---- sound, built from the reference analysis: a short bright "tick" per bead (about 2 kHz ring) over a soft low drone ----
  function click(ac, out, when, vol) {
    const v = vol === undefined ? 1 : vol, sr = ac.sampleRate, len = Math.floor(sr * .012), buf = ac.createBuffer(1, len, sr), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sr * .0028));
    const ns = ac.createBufferSource(); ns.buffer = buf; const hp = ac.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 1800; const ng = ac.createGain(); ng.gain.value = .3 * v;
    ns.connect(hp); hp.connect(ng); ng.connect(out); ns.start(when);
    [2050, 2070].forEach((f, k) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(.0001, when); g.gain.linearRampToValueAtTime(.05 * v, when + .002); g.gain.exponentialRampToValueAtTime(.0001, when + .16 + k * .03); o.connect(g); g.connect(out); o.start(when); o.stop(when + .25); });
    const lo = ac.createOscillator(), lg = ac.createGain(); lo.type = "sine"; lo.frequency.setValueAtTime(420, when); lo.frequency.exponentialRampToValueAtTime(150, when + .05); lg.gain.setValueAtTime(.0001, when); lg.gain.linearRampToValueAtTime(.12 * v, when + .002); lg.gain.exponentialRampToValueAtTime(.0001, when + .07); lo.connect(lg); lg.connect(out); lo.start(when); lo.stop(when + .1);
  }
  // soft ambient drone (harmonics of about 55 Hz that breathe slowly). Returns a function that fades it out.
  function pad(ac, out, when, dur, vol) {
    const v = vol === undefined ? 1 : vol, master = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1500;
    master.gain.setValueAtTime(.0001, when); master.gain.linearRampToValueAtTime(.4 * v, when + 2.5); master.connect(lp); lp.connect(out);
    const nodes = [];
    [[1, .9], [2, 1], [3, .6], [4, .7], [5, .35], [6, .4], [8, .22], [10, .15], [16, .08]].forEach(([m, a], k) => {
      const o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
      o.type = "sine"; o.frequency.value = 55 * m * (1 + (k % 2 ? .0012 : -.001)); g.gain.value = a * .22;
      l.frequency.value = .07 + k * .035; lg.gain.value = a * .14; l.connect(lg); lg.connect(g.gain); o.connect(g); g.connect(master); o.start(when); l.start(when); nodes.push(o, l);
    });
    const end = when + dur; if (isFinite(dur)) { master.gain.setValueAtTime(.4 * v, Math.max(when + 2.5, end - 2)); master.gain.linearRampToValueAtTime(.0001, end); nodes.forEach(n => n.stop(end + .05)); }
    return function stop(at) { const now = at === undefined ? ac.currentTime : at; try { master.gain.cancelScheduledValues(now); master.gain.setValueAtTime(master.gain.value, now); master.gain.linearRampToValueAtTime(.0001, now + .6); nodes.forEach(n => n.stop(now + .7)); } catch (e) { /* ignore */ } };
  }
  root.ThemeFamily = { draw, click, pad, MAT, gold, wrap, fitLine, glow, grad, ridge, dune, palm, stars, WORLDS, DW, DH };
})(typeof window !== "undefined" ? window : globalThis);
