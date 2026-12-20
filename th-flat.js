/* Layout 6 (gold bead ring on a dark vignette, 33) and Layout 7 (flat finger tally counter on a contour-line background, 100). */
(function (root) {
  const DW = 720, DH = 1280, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k;
  const sm = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, easeOut = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
  const FONT_AR = "AmiriLocal, Amiri, 'Traditional Arabic', serif";
  const AR_DIG = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
  function state(st) { const t = st.t, T = st.target, taps = st.taps; let count = 0, c = 0, age = 9; if (taps) { for (let i = 0; i < taps.length; i++) if (taps[i] <= t) { count++; c += easeOut((t - taps[i]) / .4); } age = t - (count ? taps[count - 1] : -9); } else { count = st.count; c = st.c; age = st.age; } return { t, T, count, c, age }; }
  function wrap(ctx, text, maxW) { const words = String(text).split(/\s+/).filter(Boolean), out = []; let cur = ""; words.forEach(w => { const tt = cur ? cur + " " + w : w; if (cur && ctx.measureText(tt).width > maxW) { out.push(cur); cur = w; } else cur = tt; }); if (cur) out.push(cur); return out.length ? out : [""]; }
  function fit(ctx, text, x, y, maxW, size, min, wt, fam) { let s = size; for (; s > min; s--) { ctx.font = wt + " " + s + "px " + fam; if (ctx.measureText(text).width <= maxW) break; } ctx.font = wt + " " + s + "px " + fam; ctx.fillText(text, x, y); }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }

  // ---------- layout 6: golden masbaha ring ----------
  const V6 = {
    teal: { name: "6.1 Teal and gold", bg: ["#0f4a4a", "#082a2e", "#02090c"], bead: ["#fff0b0", "#d4a840", "#6a4a10"], text: "#e8c878", num: "#fff", halo: "255,225,150", tassel: ["#f0d078", "#9a6a18"] },
    navy: { name: "6.2 Midnight and silver", bg: ["#1a2a5a", "#0c1636", "#03060f"], bead: ["#ffffff", "#c4cee0", "#5a6a8a"], text: "#dfe6f6", num: "#fff", halo: "200,220,255", tassel: ["#e8eef8", "#7a88a8"] },
    forest: { name: "6.4 Forest and bronze", bg: ["#1f5230", "#0e2616", "#020804"], bead: ["#ffe9b8", "#c48a3a", "#5a3a10"], text: "#e6c88a", num: "#fff", halo: "255,215,140", tassel: ["#d8a85a", "#7a4a18"] },
    slate: { name: "6.5 Charcoal and turquoise", bg: ["#2c333b", "#151a20", "#040608"], bead: ["#e0fff8", "#3cc2b0", "#145a50"], text: "#aef0e2", num: "#fff", halo: "150,255,235", tassel: ["#7adccb", "#1a6a5e"] },
    wine: { name: "6.3 Wine and rose gold", bg: ["#5a1a34", "#2e0c1c", "#0e0309"], bead: ["#ffe2d6", "#e2967a", "#8a3a2a"], text: "#f6cdb6", num: "#fff", halo: "255,200,170", tassel: ["#f8cdb8", "#a85a48"] }
  };
  function draw6(ctx, W, H, st) {
    const v = V6[st.world || "teal"], s = state(st), T = s.T, cx = 360, cy = 520, rx = 236, ry = 284, N = 33, cc = s.count, pos = cc ? ((cc - 1) % N) + 1 : 0, round = cc ? Math.floor((cc - 1) / N) + 1 : 0;
    ctx.save(); ctx.scale(W / DW, H / DH);
    const bg = ctx.createRadialGradient(cx, cy, 20, cx, cy, 720); bg.addColorStop(0, v.bg[0]); bg.addColorStop(.5, v.bg[1]); bg.addColorStop(1, v.bg[2]); ctx.fillStyle = bg; ctx.fillRect(0, 0, DW, DH);
    for (let k = 1; k <= 4; k++) { ctx.strokeStyle = "rgba(" + v.halo + "," + (.035).toFixed(3) + ")"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy, 300 + k * 70, 360 + k * 90, 0, 0, 6.3); ctx.stroke(); }
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.font = "600 22px Georgia, serif"; ctx.fillText(st.handle || "", 360, 70);
    if (st.bgOnly) { ctx.restore(); return; }
    // tassel
    const tg = ctx.createLinearGradient(0, cy + ry, 0, cy + ry + 160); tg.addColorStop(0, v.tassel[0]); tg.addColorStop(1, v.tassel[1]); ctx.fillStyle = tg; ctx.beginPath(); ctx.moveTo(352, cy + ry + 54); ctx.lineTo(368, cy + ry + 54); ctx.lineTo(392, cy + ry + 164 + Math.sin(s.t * 1.1) * 2); ctx.lineTo(328, cy + ry + 164 - Math.sin(s.t * 1.1) * 2); ctx.closePath(); ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,.2)"; ctx.lineWidth = 1; for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(360 + k * 2, cy + ry + 56); ctx.lineTo(360 + k * 9, cy + ry + 162); ctx.stroke(); }
    ctx.fillStyle = tg; ctx.beginPath(); ctx.ellipse(360, cy + ry + 34, 9, 22, 0, 0, 6.3); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.3)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(360, cy + ry + 12); ctx.lineTo(360, cy + ry + 56); ctx.stroke();
    // beads
    const gap = .6, cph = s.c ? ((s.c - 1) % N) + 1 : 0;
    for (let i = 0; i < N; i++) { const ang = Math.PI / 2 + (i + gap / 2 + .5) * (2 * Math.PI) / (N + gap), x = cx + rx * Math.cos(ang), y = cy + ry * Math.sin(ang), isAct = Math.abs(i - (cph - 1)) < 1 && s.count > 0, k = isAct ? 1 - Math.abs(i - (cph - 1)) : 0, r = 21 + 3 * k;
      if (k > 0) { const hg = ctx.createRadialGradient(x, y, 0, x, y, 40); hg.addColorStop(0, "rgba(" + v.halo + "," + (.55 * k).toFixed(3) + ")"); hg.addColorStop(1, "rgba(" + v.halo + ",0)"); ctx.fillStyle = hg; ctx.fillRect(x - 40, y - 40, 80, 80); }
      ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(x + 3, y + r * .95, r * .85, r * .2, 0, 0, 6.3); ctx.fill();
      const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); g.addColorStop(0, v.bead[0]); g.addColorStop(.5, v.bead[1]); g.addColorStop(1, v.bead[2]); ctx.globalAlpha = i < pos ? 1 : .55; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill(); ctx.globalAlpha = 1; ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.beginPath(); ctx.ellipse(x - r * .38, y - r * .42, r * .2, r * .12, -.7, 0, 6.3); ctx.fill(); }
    // texts
    ctx.fillStyle = v.text; ctx.direction = "rtl"; let fs = 68, lines = [st.ar || ""]; for (; fs >= 30; fs -= 4) { ctx.font = "700 " + fs + "px " + FONT_AR; lines = wrap(ctx, st.ar || "", 330); if (lines.length * fs * 1.25 <= 140) break; } lines.slice(0, 2).forEach((l, i) => ctx.fillText(l, cx, 398 + (i - (lines.length - 1) / 2) * fs * 1.25)); ctx.direction = "ltr";
    ctx.fillStyle = v.text; ctx.globalAlpha = .8; fit(ctx, st.tr || "", cx, 470, 320, 22, 13, "italic 400", "Georgia, serif"); ctx.globalAlpha = 1;
    const pu = 1 + .06 * Math.exp(-s.age * 6); ctx.fillStyle = v.num; ctx.font = "700 " + Math.round(130 * pu) + "px Georgia, 'Times New Roman', serif"; ctx.fillText(String(s.count), cx, 568);
    ctx.fillStyle = "#fff"; ctx.globalAlpha = .8; ctx.font = "400 26px 'Helvetica Neue', Arial, sans-serif"; ctx.fillText("of " + T, cx, 662); for (let r = 1; r <= 3; r++) { ctx.fillStyle = r <= round ? v.text : "rgba(" + v.halo + ",.25)"; ctx.beginPath(); ctx.arc(cx + (r - 2) * 22, 700, 5, 0, 6.3); ctx.fill(); } ctx.fillStyle = v.text; ctx.direction = "ltr"; ctx.globalAlpha = 1;
    if (s.count >= T && st.doneAr) { ctx.fillStyle = v.text; ctx.font = "700 36px " + FONT_AR; ctx.direction = "rtl"; ctx.fillText(st.doneAr, cx, 1090); ctx.direction = "ltr"; ctx.font = "400 17px 'Helvetica Neue', Arial, sans-serif"; ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.fillText(st.doneEn || "", cx, 1130); }
    ctx.restore();
  }

  // ---------- layout 7: flat finger counter ----------
  const V7 = {
    olive: { name: "7.1 Olive and sand", bg: "#52695a", line: "rgba(255,255,255,.10)", strap: "#d6c39a", body: "#2f4a3a", lcd: "#1a1a1a", lcdt: "#e9e3d0", text: "#f1e8cf", btn: "#ffffff" },
    navy: { name: "7.2 Navy and cream", bg: "#1d2f55", line: "rgba(255,255,255,.08)", strap: "#efe2c4", body: "#0f1c38", lcd: "#0a0a12", lcdt: "#f2ead4", text: "#f4ecd6", btn: "#ffffff" },
    plum: { name: "7.4 Plum and blush", bg: "#5c3b6e", line: "rgba(255,255,255,.10)", strap: "#f2d2da", body: "#2e1a3a", lcd: "#120a18", lcdt: "#f6e6ee", text: "#fbe9ee", btn: "#ffffff" },
    teal: { name: "7.5 Teal and coral", bg: "#216a6a", line: "rgba(255,255,255,.10)", strap: "#f4b49c", body: "#0f3a3a", lcd: "#08181a", lcdt: "#fdeee2", text: "#fff0e6", btn: "#ffffff" },
    clay: { name: "7.3 Clay and sage", bg: "#b5674a", line: "rgba(255,255,255,.12)", strap: "#e8d6b0", body: "#7a3a28", lcd: "#1c0f0a", lcdt: "#f6e8cc", text: "#fff2dc", btn: "#ffffff" }
  };
  function draw7(ctx, W, H, st) {
    const v = V7[st.world || "olive"], s = state(st), t = s.t;
    ctx.save(); ctx.scale(W / DW, H / DH); ctx.fillStyle = v.bg; ctx.fillRect(0, 0, DW, DH);
    ctx.strokeStyle = v.line; ctx.lineWidth = 2; for (let k = 0; k < 16; k++) { ctx.beginPath(); for (let x = -10; x <= DW + 10; x += 12) { const y = 120 + k * 78 + 34 * Math.sin(x * .011 + k * .9 + t * .15) + 20 * Math.sin(x * .027 - k * 1.3 + t * .1); x < 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); }
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; 
    if (st.bgOnly) { ctx.restore(); return; }
    // strap
    ctx.fillStyle = "rgba(0,0,0,.18)"; rr(ctx, 330, 452, 70, 480, 34); ctx.fill(); ctx.fillStyle = v.strap; rr(ctx, 325, 440, 70, 480, 34); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.85)"; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(360, 478 + k * 18, 4, 0, 6.3); ctx.fill(); } ctx.fillStyle = "rgba(20,20,20,.85)"; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(360, 828 + k * 18, 4, 0, 6.3); ctx.fill(); }
    // body
    ctx.fillStyle = "rgba(0,0,0,.2)"; rr(ctx, 276, 584, 160, 210, 54); ctx.fill(); ctx.fillStyle = v.body; rr(ctx, 270, 574, 160, 210, 54); ctx.fill();
    ctx.fillStyle = v.lcd; rr(ctx, 292, 614, 118, 54, 14); ctx.fill(); const flick = Math.exp(-s.age * 8); ctx.fillStyle = v.lcdt; ctx.textAlign = "right"; ctx.font = "500 " + (String(s.count).length > 2 ? 34 : 38) + "px 'Courier New', monospace"; ctx.globalAlpha = .85 + .15 * (1 - flick); ctx.fillText(String(s.count), 400, 642); ctx.globalAlpha = 1; ctx.textAlign = "center";
    const press = Math.exp(-s.age * 9); ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.arc(342, 726 + 3, 29 * (1 - .12 * press), 0, 6.3); ctx.fill(); ctx.fillStyle = v.btn; ctx.beginPath(); ctx.arc(342, 722 + 3 * press, 29 * (1 - .12 * press), 0, 6.3); ctx.fill(); ctx.beginPath(); ctx.arc(392, 706, 9, 0, 6.3); ctx.fill();
    ctx.fillStyle = v.text; ctx.font = "700 44px " + FONT_AR; ctx.direction = "rtl"; ctx.fillText(st.phrase || "", 360, 987); ctx.direction = "ltr";
    if (s.count >= s.T && st.doneAr) { ctx.font = "700 30px " + FONT_AR; ctx.direction = "rtl"; ctx.fillText(st.doneAr, 360, 1070); ctx.direction = "ltr"; ctx.font = "400 16px 'Helvetica Neue', Arial, sans-serif"; ctx.globalAlpha = .8; ctx.fillText(st.doneEn || "", 360, 1108); ctx.globalAlpha = 1; }
    ctx.globalAlpha = .75; ctx.font = "600 20px 'Helvetica Neue', Arial, sans-serif"; ctx.fillText(st.handle || "", 360, 1165); ctx.globalAlpha = 1;
    ctx.restore();
  }

  // ---------- layout 5: blossoming tree inside a bead ring ----------
  const V5 = {
    sakura: { name: "5.1 Night sakura", bg: ["#2a1740", "#150a28", "#05020c"], bead: ["#fff0b0", "#d4a840", "#6a4a10"], halo: "255,225,150", trunk: "#3a2418", bl: ["#ffd6e6", "#f08ab4"], text: "#ffe6f0", glow: "255,170,210", fall: 1 },
    jasmine: { name: "5.2 Moonlit jasmine", bg: ["#10424a", "#08242c", "#02080c"], bead: ["#ffffff", "#c4d0d8", "#5a6a78"], halo: "210,235,255", trunk: "#1c2a2a", bl: ["#ffffff", "#e6f0c8"], text: "#e8fbf6", glow: "200,255,235", moon: 1 },
    almond: { name: "5.3 Dawn almond", bg: ["#ffb27a", "#c8604a", "#4a1f3a"], bead: ["#fff2d0", "#d89a50", "#6a3a14"], halo: "255,230,170", trunk: "#4a2a1c", bl: ["#fff4ec", "#f6b4a0"], text: "#fff2e2", glow: "255,210,170", sun: 1 },
    autumn: { name: "5.4 Autumn gold", bg: ["#6a2430", "#341018", "#0e0408"], bead: ["#ffd9b0", "#d27a3a", "#6a2a0c"], halo: "255,190,120", trunk: "#2a140e", bl: ["#ffd25a", "#e0642a"], text: "#ffe2bc", glow: "255,170,90", fall: 1 },
    winter: { name: "5.5 Winter ice", bg: ["#3a4e72", "#1c2a46", "#060a14"], bead: ["#ffffff", "#b4d4f0", "#4a6a90"], halo: "200,230,255", trunk: "#222a36", bl: ["#ffffff", "#bfe0ff"], text: "#eaf4ff", glow: "190,225,255",
      snow: 1 }
  };
  const treeCache = {};
  function rng(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function tree() {
    if (treeCache.t) return treeCache.t; const R = rng(7), br = [], sites = [];
    (function grow(x, y, a, len, w, d) { const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; br.push([x, y, x2, y2, w, d]); if (d >= 3) sites.push([x2, y2, d]); if (d >= 7) return; const n = d < 2 ? 2 : (R() < .35 ? 3 : 2); for (let k = 0; k < n; k++) { const da = (k - (n - 1) / 2) * (.55 + R() * .3) + (R() - .5) * .3; grow(x2, y2, a + da, len * (.72 + R() * .1), w * .68, d + 1); } })(360, 860, -Math.PI / 2, 120, 22, 0);
    for (let i = sites.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); const tmp = sites[i]; sites[i] = sites[j]; sites[j] = tmp; }
    return treeCache.t = { br, sites };
  }
  function bloom(ctx, x, y, r, v, rot) { for (let k = 0; k < 5; k++) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot + k * 1.2566); const g = ctx.createRadialGradient(0, -r * .6, 0, 0, -r * .6, r); g.addColorStop(0, v.bl[0]); g.addColorStop(1, v.bl[1]); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -r * .62, r * .42, r * .62, 0, 0, 6.3); ctx.fill(); ctx.restore(); } ctx.fillStyle = "rgba(255,210,120,.95)"; ctx.beginPath(); ctx.arc(x, y, r * .22, 0, 6.3); ctx.fill(); }
  function draw5(ctx, W, H, st) {
    const v = V5[st.world || "sakura"], s = state(st), T = s.T, t = s.t, cx = 360, cy = 600, rr0 = 300, N = 33, TR = tree();
    ctx.save(); ctx.scale(W / DW, H / DH);
    const bg = ctx.createRadialGradient(cx, cy, 30, cx, cy, 800); bg.addColorStop(0, v.bg[0]); bg.addColorStop(.55, v.bg[1]); bg.addColorStop(1, v.bg[2]); ctx.fillStyle = bg; ctx.fillRect(0, 0, DW, DH);
    if (v.moon) { ctx.fillStyle = "rgba(255,250,225,.92)"; ctx.beginPath(); ctx.arc(560, 330, 38, 0, 6.3); ctx.fill(); const mg = ctx.createRadialGradient(560, 330, 30, 560, 330, 140); mg.addColorStop(0, "rgba(255,250,225,.3)"); mg.addColorStop(1, "rgba(255,250,225,0)"); ctx.fillStyle = mg; ctx.fillRect(400, 170, 320, 320); }
    if (v.sun) { const sg = ctx.createRadialGradient(cx, 820, 10, cx, 820, 420); sg.addColorStop(0, "rgba(255,240,190,.75)"); sg.addColorStop(1, "rgba(255,200,140,0)"); ctx.fillStyle = sg; ctx.fillRect(0, 400, DW, 700); }
    if (!v.sun) { ctx.fillStyle = "rgba(255,255,255,.7)"; for (let k = 0; k < 40; k++) { const R = rng(k + 3), x = R() * DW, y = R() * 480, tw = .5 + .5 * Math.sin(t * 1.5 + k); ctx.globalAlpha = .15 + .5 * tw * R(); ctx.beginPath(); ctx.arc(x, y, 1 + R() * 1.4, 0, 6.3); ctx.fill(); } ctx.globalAlpha = 1; }
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.font = "600 22px Georgia, serif"; ctx.fillText(st.handle || "", 360, 70);
    // inner glow
    const ig = ctx.createRadialGradient(cx, cy + 40, 20, cx, cy + 40, rr0); ig.addColorStop(0, "rgba(" + v.glow + ",.22)"); ig.addColorStop(1, "rgba(" + v.glow + ",0)"); ctx.fillStyle = ig; ctx.fillRect(0, 280, DW, 700);
    // branches
    ctx.lineCap = "round"; TR.br.forEach(b => { ctx.strokeStyle = v.trunk; ctx.lineWidth = b[4]; ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(b[2], b[3]); ctx.stroke(); });
    // blossoms
    const M = TR.sites.length, shown = Math.min(M, Math.floor(s.count / T * M + (s.count >= T ? M : 0)));
    const lastAge = s.age;
    for (let j = 0; j < M; j++) { const need = Math.ceil((j + 1) * T / M); let ag; if (s.count >= need) { if (st.taps) { ag = t - st.taps[need - 1]; } else ag = s.count === need ? s.age : 9; } else continue; const gr = easeOut(ag / .7), site = TR.sites[j], r = (11 + (site[2] - 3) * 1.3) * (v.sun ? 1.0 : 1) * gr; if (r < .5) continue; const sw = Math.sin(t * .8 + j) * 1.5; bloom(ctx, site[0] + sw, site[1], r, v, j); }
    // falling petals
    if (v.fall || v.snow) { ctx.globalAlpha = .8; for (let k = 0; k < (v.snow ? 36 : 14); k++) { const R = rng(k * 5 + 1), sp = .05 + R() * .08, y = ((t * (v.snow ? 60 : 38) * (.6 + R()) + R() * 1280) % 1280), x = (R() * DW + Math.sin(t * .8 + k) * 30 + 720) % 720; if (s.count < 2 && !v.snow) continue; ctx.fillStyle = v.snow ? "rgba(255,255,255,.85)" : "rgb(" + v.glow + ")"; ctx.beginPath(); ctx.ellipse(x, y, v.snow ? 3 : 5, v.snow ? 3 : 2.6, k, 0, 6.3); ctx.fill(); } ctx.globalAlpha = 1; }
    // ground
    ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.beginPath(); ctx.ellipse(cx, 868, 150, 14, 0, 0, 6.3); ctx.fill();
    if (st.bgOnly) { ctx.restore(); return; }
    // ring
    const pos = s.count ? ((s.count - 1) % N) + 1 : 0, cph = s.c ? ((s.c - 1) % N) + 1 : 0, gap = .6;
    for (let i = 0; i < N; i++) { const ang = -Math.PI / 2 + (i + gap / 2 + .5) * (2 * Math.PI) / (N + gap), x = cx + rr0 * Math.cos(ang), y = cy + rr0 * Math.sin(ang), k = (s.count > 0 && Math.abs(i - (cph - 1)) < 1) ? 1 - Math.abs(i - (cph - 1)) : 0, r = 17 + 3 * k;
      if (k > 0) { const hg = ctx.createRadialGradient(x, y, 0, x, y, 44); hg.addColorStop(0, "rgba(" + v.halo + "," + (.6 * k).toFixed(3) + ")"); hg.addColorStop(1, "rgba(" + v.halo + ",0)"); ctx.fillStyle = hg; ctx.fillRect(x - 44, y - 44, 88, 88); }
      const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); g.addColorStop(0, v.bead[0]); g.addColorStop(.5, v.bead[1]); g.addColorStop(1, v.bead[2]); ctx.globalAlpha = i < pos ? 1 : .55; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill(); ctx.globalAlpha = 1; ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.beginPath(); ctx.ellipse(x - r * .38, y - r * .42, r * .2, r * .12, -.7, 0, 6.3); ctx.fill(); }
    // texts
    ctx.fillStyle = v.text; ctx.direction = "rtl"; fit(ctx, st.ar || "", cx, 190, 600, 70, 30, "700", FONT_AR); ctx.direction = "ltr";
    ctx.globalAlpha = .8; fit(ctx, st.tr || "", cx, 252, 560, 24, 13, "italic 400", "Georgia, serif"); ctx.globalAlpha = 1;
    const pu = 1 + .06 * Math.exp(-s.age * 6); ctx.fillStyle = "#fff"; ctx.font = "700 " + Math.round(96 * pu) + "px Georgia, 'Times New Roman', serif"; ctx.fillText(String(s.count), cx, 1010);
    ctx.fillStyle = "#fff"; ctx.globalAlpha = .8; ctx.font = "400 26px 'Helvetica Neue', Arial, sans-serif"; ctx.fillText("of " + T, cx, 1070); ctx.direction = "ltr"; ctx.globalAlpha = 1;
    if (s.count >= T && st.doneAr) { ctx.font = "700 32px " + FONT_AR; ctx.direction = "rtl"; ctx.fillText(st.doneAr, cx, 1150); ctx.direction = "ltr"; ctx.font = "400 16px 'Helvetica Neue', Arial, sans-serif"; ctx.globalAlpha = .8; ctx.fillText(st.doneEn || "", cx, 1190); ctx.globalAlpha = 1; }
    ctx.restore();
  }
  root.FlatFamily = { draw5, draw6, draw7, V5, V6, V7 };
})(typeof window !== "undefined" ? window : globalThis);
