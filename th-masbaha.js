/* Masbaha ring layout (reference 3): a ring of beads around a glass counter; counted beads leave the ring; tassel at the bottom. 5 worlds. */
(function (root) {
  const TF = root.ThemeFamily, DW = 720, DH = 1280, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
  const sm = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, easeOut = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
  const FONT_AR = "AmiriLocal, Amiri, 'Traditional Arabic', serif";
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  const glw = (ctx, x, y, r, rgb, a) => TF.glow(ctx, x, y, r, 'rgba(' + rgb + ',A)', a);
  const R = rng(5), BOKEH = Array.from({ length: 26 }, () => ({ x: R() * DW, y: 120 + R() * 1000, r: 8 + R() * 16, ph: R() * 6.28, v: 3 + R() * 6 }));
  const DOTS = Array.from({ length: 90 }, () => ({ x: R() * DW, y: R() * 1100, r: .5 + R() * 1.4, ph: R() * 6.28 }));
  const W = {
    desert: { name: "A Night desert (wood beads)", mat: "wood", acc: ["#ff9a4a", "#ffb877"], ring: "#ff9a4a", tassel: "#1f7a4a", glass: "8,14,32",
      bg(ctx, t, p) { TF.grad(ctx, 0, DH, [[0, "#070820"], [.5, "#241a4c"], [.8, "#4a2c58"], [1, "#150f26"]]); DOTS.forEach(s => { ctx.fillStyle = "rgba(255,255,255," + (.3 + .5 * Math.sin(t * 1.4 + s.ph) * .5 + .25).toFixed(3) + ")"; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.3); ctx.fill(); }); ctx.fillStyle = "#e9eaf6"; ctx.beginPath(); ctx.arc(610, 80, 24, 0, 6.3); ctx.fill(); ctx.fillStyle = "#241a4c"; ctx.beginPath(); ctx.arc(620, 74, 22, 0, 6.3); ctx.fill(); glw(ctx, 610, 80, 90, "220,230,255", .3); TF.dune(ctx, 1010, 60, 2.1, "#2a1c40"); TF.dune(ctx, 1090, 70, 4.3, "#1c1330"); [[60, 1010, 1.5], [130, 1030, 1.1], [90, 1060, 1.3]].forEach(a => { ctx.save(); ctx.translate(a[0], a[1]); ctx.scale(a[2], a[2]); ctx.strokeStyle = "#0c0818"; ctx.fillStyle = "#0c0818"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(8, -60, 4, -110); ctx.stroke(); for (let k = 0; k < 7; k++) { const an = -Math.PI + (k + .5) * Math.PI / 7; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(4, -110); ctx.quadraticCurveTo(4 + Math.cos(an) * 30, -110 + Math.sin(an) * 30 - 10, 4 + Math.cos(an) * 52, -110 + Math.sin(an) * 22 + 16); ctx.stroke(); } ctx.restore(); }); } },
    rain: { name: "B Rain forest (jade beads)", mat: "jade", wk: "jungle", ring: "#7dffb0", acc: ["#5fe39a", "#e8ff8a"], tassel: "#c9a24a", glass: "3,20,14" },
    sea: { name: "C Moonlit sea (pearls)", mat: "pearl", wk: "ocean", ring: "#ffd6ee", acc: ["#ffc6e6", "#9fe3ff"], tassel: "#e8d6a0", glass: "6,16,40" },
    snow: { name: "D Aurora (ice crystal)", mat: "ice", wk: "snow", ring: "#bfe8ff", acc: ["#9fe8ff", "#b7a2ff"], tassel: "#7a9ae8", glass: "4,12,30" },
    storm: { name: "E Rainy night (blue glass)", mat: "glass", wk: "rain", ring: "#7fd6ff", acc: ["#6fd0ff", "#9a8cff"], tassel: "#c9a24a", glass: "2,10,24" }
  };
  function draw(ctx, W_, H, st) {
    const w = W[st.world || "desert"], t = st.t, T = st.target || 100, taps = st.taps;
    let count = 0, c = 0, ages = [], tapTimes = [];
    if (taps) { for (let i = 0; i < taps.length; i++) if (taps[i] <= t) { count++; c += easeOut((t - taps[i]) / .45); if (t - taps[i] < 1.3) { ages.push(t - taps[i]); tapTimes.push(i); } } } else { count = st.count; c = st.c; ages = st.ages || []; tapTimes = st.tapIdx || ages.map((a, i) => i); }
    const p = st.p !== undefined ? st.p : clamp(c / T, 0, 1);
    ctx.save(); ctx.scale(W_ / DW, H / DH);
    if (w.bg) w.bg(ctx, t, p); else TF.WORLDS[w.wk].bg(ctx, t, p);
    BOKEH.forEach(b => { const a = .1 + .1 * Math.sin(t * .8 + b.ph); glw(ctx, b.x, b.y - ((t * b.v) % 40), b.r, "255,170,210", a); });
    if (st.bgOnly) { ctx.restore(); return; }
    // pill + title
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.strokeStyle = "rgba(255,255,255,.28)"; ctx.fillStyle = "rgba(20,40,70,.5)"; ctx.lineWidth = 1.5; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(300, 52, 120, 34, 17); else ctx.rect(300, 52, 120, 34); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#7fd0ff"; ctx.direction = "rtl"; ctx.font = "700 20px " + FONT_AR; ctx.fillText(st.label || "ذِكْر", 360, 69); ctx.direction = "ltr";
    ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 12; ctx.direction = "rtl";
    let fs = 92, lines = [st.ar || ""]; for (; fs >= 36; fs -= 4) { ctx.font = "700 " + fs + "px " + FONT_AR; lines = TF.wrap(ctx, st.ar || "", 640); if (lines.length * fs * 1.3 <= 150) break; }
    lines.slice(0, 3).forEach((l, i) => ctx.fillText(l, 360, 188 + (i - (lines.length - 1) / 2) * fs * 1.3)); ctx.direction = "ltr"; ctx.shadowBlur = 0;
    ctx.fillStyle = "#fff"; TF.fitLine(ctx, st.tr || "", 360, 282, 600, 26, 16, "500", "'Helvetica Neue', Arial, sans-serif"); ctx.fillStyle = "rgba(255,255,255,.7)"; TF.fitLine(ctx, st.en || "", 360, 316, 620, 20, 12, "400", "'Helvetica Neue', Arial, sans-serif");
    // ring
    const CX = 360, CY = 616, RR = 205, N = 50, gap = 26, step = (360 - gap) / (N - 1), done = c * N / T;
    const bot = 90 + gap / 2;
    // tassel
    const tx = CX, ty = CY + RR;
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(CX, CY, RR, (90 + gap / 2) * Math.PI / 180, (90 - gap / 2 + 360) * Math.PI / 180); ctx.stroke();
    const g1 = ctx.createLinearGradient(tx - 8, 0, tx + 8, 0); g1.addColorStop(0, "#7a5a20"); g1.addColorStop(.5, "#f2d27a"); g1.addColorStop(1, "#7a5a20"); ctx.fillStyle = g1; ctx.fillRect(tx - 8, ty + 6, 16, 42);
    ctx.fillStyle = w.tassel; ctx.beginPath(); ctx.moveTo(tx - 7, ty + 50); ctx.lineTo(tx + 7, ty + 50); ctx.lineTo(tx + 16, ty + 128 + Math.sin(t * 1.2) * 2); ctx.lineTo(tx - 16, ty + 128 - Math.sin(t * 1.2) * 2); ctx.closePath(); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.lineWidth = 1; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(tx + k * 3, ty + 52); ctx.lineTo(tx + k * 6.5, ty + 126); ctx.stroke(); }
    const MAT = TF.MAT[w.mat];
    for (let e = N - 1; e >= 0; e--) { const slot = e - done; if (slot < -.02) continue; const ang = (bot + slot * step) * Math.PI / 180, x = CX + RR * Math.cos(ang), y = CY + RR * Math.sin(ang), k = clamp(1 - slot * 1.4, 0, 1), r = 17 + 5 * sm(k);
      if (e > 0 && e % 17 === 0) { ctx.save(); ctx.translate(x, y); ctx.rotate(ang + Math.PI / 2); const gg = ctx.createLinearGradient(-14, 0, 14, 0); gg.addColorStop(0, "#7a5a20"); gg.addColorStop(.5, "#ffe08a"); gg.addColorStop(1, "#7a5a20"); ctx.fillStyle = gg; ctx.fillRect(-14, -5, 28, 10); ctx.restore(); }
      MAT(ctx, x, y, r, e); if (k > 0) { ctx.globalAlpha = sm(k); TF.gold(ctx, x, y, r); ctx.globalAlpha = 1; } }
    // glass counter
    const gr = ctx.createRadialGradient(CX - 30, CY - 40, 8, CX, CY, 130); gr.addColorStop(0, "rgba(" + w.glass + ",.8)"); gr.addColorStop(1, "rgba(" + w.glass + ",.95)"); ctx.shadowColor = "rgba(0,0,0,.4)"; ctx.shadowBlur = 20; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(CX, CY, 122, 0, 6.3); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(255,255,255,.14)"; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(CX, CY, 122, 0, 6.3); ctx.stroke();
    const fr = clamp(c / T, 0, 1); if (fr > 0) { const ag = ctx.createLinearGradient(CX - 122, CY + 122, CX + 122, CY - 122); ag.addColorStop(0, w.acc[0]); ag.addColorStop(1, w.acc[1]); ctx.strokeStyle = ag; ctx.lineCap = "round"; ctx.lineWidth = 8; ctx.shadowColor = w.ring; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(CX, CY, 122, -Math.PI / 2, -Math.PI / 2 + fr * 6.2832); ctx.stroke(); ctx.shadowBlur = 0; ctx.lineCap = "butt"; const ea = -Math.PI / 2 + fr * 6.2832; glw(ctx, CX + 122 * Math.cos(ea), CY + 122 * Math.sin(ea), 26, "255,170,110", .7); }
    const pu = ages.length ? 1 + .05 * Math.max(0, 1 - Math.min.apply(null, ages) * 6) : 1; ctx.fillStyle = "#fff"; ctx.font = "700 " + Math.round(92 * pu) + "px 'Helvetica Neue', Arial, sans-serif"; ctx.fillText(String(count), CX, CY - 6); ctx.fillStyle = "rgba(255,255,255,.65)"; ctx.font = "400 24px 'Helvetica Neue', Arial, sans-serif"; ctx.fillText("/" + T, CX, CY + 62);
    // +1 pops at a different place each time
    ages.forEach((a, i) => { if (a > 1.1) return; const idx = tapTimes[i] || 0, rr = rng(idx * 97 + 13), an = rr() * 6.28, d = 232 + rr() * 40; ctx.fillStyle = "rgba(255,215,160," + (.9 * (1 - a / 1.1)).toFixed(3) + ")"; ctx.font = "700 22px 'Helvetica Neue', Arial, sans-serif"; ctx.fillText("+1", CX + Math.cos(an) * d, CY + Math.sin(an) * d * .9 - a * 30); });
    if (count >= T && st.doneAr) { ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(0,0,0,.5)"; ctx.shadowBlur = 8; ctx.font = "700 34px " + FONT_AR; ctx.direction = "rtl"; ctx.fillText(st.doneAr, 360, 1000); ctx.direction = "ltr"; ctx.font = "400 16px 'Helvetica Neue', Arial, sans-serif"; ctx.fillText(st.doneEn || "", 360, 1038); ctx.shadowBlur = 0; }
    ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.shadowColor = "rgba(0,0,0,.5)"; ctx.shadowBlur = 6; ctx.font = "400 22px 'Helvetica Neue', Arial, sans-serif"; ctx.fillText(st.handle || "", 360, 1196); ctx.shadowBlur = 0;
    ctx.restore();
  }
  root.MasbahaFamily = { draw, W, DW, DH };
})(typeof window !== "undefined" ? window : globalThis);
