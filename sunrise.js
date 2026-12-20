/* Tasbeeh counter theme: "Sunrise beads". Own artwork, drawn with canvas.
   draw(ctx, W, H, st): st = { t (seconds), taps:[times], target, ar, tr, en, handle, doneAr, doneEn } */
(function (root) {
  const DW = 720, DH = 1280;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const sm = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const easeOut = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, k) => { const x = hex(a), y = hex(b); return "rgb(" + Math.round(lerp(x[0], y[0], k)) + "," + Math.round(lerp(x[1], y[1], k)) + "," + Math.round(lerp(x[2], y[2], k)) + ")"; };
  // sky colours (top, middle, horizon) at progress 0, .45, .8, 1
  const SKY = [
    [0, "#070b22", "#1a1c4a", "#3a3a78"],
    [.45, "#1d2257", "#4b3a86", "#9a5a9c"],
    [.8, "#3b3f8f", "#a85a97", "#f09b8a"],
    [1, "#5a6bb8", "#e88aa0", "#ffd88a"]
  ];
  function skyAt(p) {
    for (let i = 0; i < SKY.length - 1; i++) if (p <= SKY[i + 1][0]) { const k = (p - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0]); return [mix(SKY[i][1], SKY[i + 1][1], k), mix(SKY[i][2], SKY[i + 1][2], k), mix(SKY[i][3], SKY[i + 1][3], k)]; }
    const L = SKY[SKY.length - 1]; return [L[1], L[2], L[3]];
  }
  const R1 = rng(7), STARS = Array.from({ length: 110 }, () => ({ x: R1() * DW, y: R1() * DH * .55, r: .6 + R1() * 1.4, ph: R1() * 6.28 }));
  const R2 = rng(21), CLOUDS = Array.from({ length: 7 }, (_, i) => ({ x: R2() * DW, y: 120 + R2() * 520, w: 150 + R2() * 170, h: 26 + R2() * 30, v: 3 + R2() * 6, a: .5 + R2() * .5 }));
  const R3 = rng(5), BIRDS = Array.from({ length: 16 }, () => ({ x: R3() * 900, y: 380 + R3() * 260, v: 18 + R3() * 18, s: 5 + R3() * 5, ph: R3() * 6.28 }));
  const R4 = rng(99), DUST = Array.from({ length: 46 }, () => ({ x: R4() * DW, y: 600 + R4() * 600, v: 10 + R4() * 26, r: 1 + R4() * 2.2, ph: R4() * 6.28 }));
  function ridge(ctx, base, amp, seed, fill, glowCol) {
    ctx.beginPath(); ctx.moveTo(-10, DH);
    for (let x = -10; x <= DW + 10; x += 10) {
      const y = base - amp * (.55 * Math.sin(x * .006 + seed) + .3 * Math.sin(x * .017 + seed * 2.1) + .15 * Math.sin(x * .041 + seed * 3.3));
      ctx.lineTo(x, y);
    }
    ctx.lineTo(DW + 10, DH); ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }
  function shade(ctx, x, y, r) { ctx.fillStyle = "rgba(0,0,0,.26)"; ctx.beginPath(); ctx.ellipse(x + r * .12, y + r * 1.08, r * .8, r * .2, 0, 0, 6.3); ctx.fill(); }
  function ruby(ctx, x, y, r, idx) {
    shade(ctx, x, y, r);
    const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r);
    g.addColorStop(0, "#ff9fb3"); g.addColorStop(.3, "#e2315f"); g.addColorStop(.7, "#b00f3a"); g.addColorStop(1, "#5a0820");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill();
    // cut-gem facets: a star of light and dark wedges
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.clip();
    const rot = (idx || 0) * .7, n = 8;
    for (let k = 0; k < n; k++) {
      const a0 = rot + k * 6.2832 / n, a1 = a0 + 6.2832 / n, am = (a0 + a1) / 2, light = k % 2 === 0;
      ctx.fillStyle = light ? "rgba(255,140,160,.17)" : "rgba(60,0,20,.20)";
      ctx.beginPath(); ctx.moveTo(x + Math.cos(am) * r * .5, y + Math.sin(am) * r * .5); ctx.lineTo(x + Math.cos(a0) * r * 1.05, y + Math.sin(a0) * r * 1.05); ctx.lineTo(x + Math.cos(a1) * r * 1.05, y + Math.sin(a1) * r * 1.05); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = "rgba(255,200,210,.14)"; ctx.lineWidth = 1; ctx.beginPath(); for (let k = 0; k < n; k++) { const a0 = rot + k * 6.2832 / n; ctx.moveTo(x + Math.cos(a0) * r * .5, y + Math.sin(a0) * r * .5); ctx.lineTo(x + Math.cos(a0) * r, y + Math.sin(a0) * r); } ctx.stroke();
    const rim = ctx.createRadialGradient(x, y, r * .7, x, y, r); rim.addColorStop(0, "rgba(40,0,15,0)"); rim.addColorStop(1, "rgba(40,0,15,.45)"); ctx.fillStyle = rim; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.beginPath(); ctx.ellipse(x - r * .4, y - r * .45, r * .17, r * .11, -.7, 0, 6.3); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.beginPath(); ctx.arc(x + r * .28, y + r * .5, r * .06, 0, 6.3); ctx.fill();
  }
  function gold(ctx, x, y, r) {
    const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r);
    g.addColorStop(0, "#fff3b0"); g.addColorStop(.3, "#f5c940"); g.addColorStop(.72, "#c18a1c"); g.addColorStop(1, "#7a4d08");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.clip();
    ctx.strokeStyle = "rgba(110,66,4,.38)"; ctx.lineWidth = 1.3;
    for (let k = -2; k <= 2; k++) { const yy = y + k * r * .32, hw = Math.sqrt(Math.max(0, r * r - (k * r * .32) ** 2)); ctx.beginPath(); ctx.ellipse(x, yy, hw, hw * .1, 0, 0, 6.3); ctx.stroke(); }
    const rim = ctx.createRadialGradient(x, y, r * .7, x, y, r); rim.addColorStop(0, "rgba(70,40,0,0)"); rim.addColorStop(1, "rgba(70,40,0,.4)"); ctx.fillStyle = rim; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.beginPath(); ctx.ellipse(x - r * .4, y - r * .45, r * .17, r * .11, -.7, 0, 6.3); ctx.fill();
  }
  function wrap(ctx, text, maxW) {
    const words = String(text).split(/\s+/).filter(Boolean), out = []; let cur = "";
    words.forEach(w => { const tt = cur ? cur + " " + w : w; if (cur && ctx.measureText(tt).width > maxW) { out.push(cur); cur = w; } else cur = tt; });
    if (cur) out.push(cur); return out.length ? out : [""];
  }
  function fitLine(ctx, text, x, y, maxW, size, min, wt, fam) {
    let s = size; for (; s > min; s -= 1) { ctx.font = wt + " " + s + "px " + fam; if (ctx.measureText(text).width <= maxW) break; }
    ctx.font = wt + " " + s + "px " + fam; let tt = String(text);
    while (tt.length > 3 && ctx.measureText(tt).width > maxW) tt = tt.slice(0, -2);
    if (tt.length < String(text).length) tt = tt.replace(/\s+$/, "") + "\u2026";
    ctx.fillText(tt, x, y);
  }
  function pathY(x, t) { const d = (x - 360) / 360; return 768 - 105 * d * d - 22 * d + 6 * Math.sin(x * .012 + t * .8); }
  function draw(ctx, W, H, st) {
    const t = st.t, T = st.target || 100, taps = st.taps;
    let count, c, age, doneAt;
    if (taps) {
      count = 0; c = 0; for (let i = 0; i < taps.length; i++) if (taps[i] <= t) { count++; c += easeOut((t - taps[i]) / .38); }
      age = t - (count ? taps[count - 1] : -9); doneAt = doneAt;
    } else { count = st.count; c = st.c; age = st.age; doneAt = st.doneAt; }
    const p = clamp(c / T, 0, 1), pos = c;
    const FONT_AR = "AmiriLocal, Amiri, 'Traditional Arabic', serif";
    ctx.save(); ctx.scale(W / DW, H / DH);
    // sky
    const [top, mid, hor] = skyAt(p); const sg = ctx.createLinearGradient(0, 0, 0, DH * .8);
    sg.addColorStop(0, top); sg.addColorStop(.55, mid); sg.addColorStop(.8, hor); sg.addColorStop(1, hor);
    ctx.fillStyle = sg; ctx.fillRect(0, 0, DW, DH);
    // stars
    const sa = 1 - sm(p / .55);
    if (sa > 0) STARS.forEach(s => { ctx.fillStyle = "rgba(255,255,255," + (sa * (.45 + .45 * Math.sin(t * 1.6 + s.ph))).toFixed(3) + ")"; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.3); ctx.fill(); });
    // sun
    const sunK = sm((p - .42) / .58), sunY = lerp(DH * .70, DH * .478, sunK), sunR = 62;
    if (sunK > 0) {
      ctx.globalCompositeOperation = "lighter";
      const gl = ctx.createRadialGradient(360, sunY, 10, 360, sunY, 460); gl.addColorStop(0, "rgba(255,214,140," + (.75 * sunK).toFixed(3) + ")"); gl.addColorStop(.4, "rgba(255,150,130," + (.3 * sunK).toFixed(3) + ")"); gl.addColorStop(1, "rgba(255,120,150,0)");
      ctx.fillStyle = gl; ctx.fillRect(0, 0, DW, DH);
      const rayK = sm((p - .82) / .18);
      if (rayK > 0) for (let i = 0; i < 9; i++) {
        const a = -Math.PI + (i + .5) * Math.PI / 9 + .05 * Math.sin(t * .3 + i), w = .05 + .02 * Math.sin(i * 1.7);
        const rg = ctx.createRadialGradient(360, sunY, 20, 360, sunY, 1100); rg.addColorStop(0, "rgba(255,240,200," + (.26 * rayK).toFixed(3) + ")"); rg.addColorStop(1, "rgba(255,240,200,0)");
        ctx.fillStyle = rg; ctx.beginPath(); ctx.moveTo(360, sunY); ctx.lineTo(360 + Math.cos(a - w) * 1300, sunY + Math.sin(a - w) * 1300); ctx.lineTo(360 + Math.cos(a + w) * 1300, sunY + Math.sin(a + w) * 1300); ctx.closePath(); ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
      const dg = ctx.createRadialGradient(360, sunY, 0, 360, sunY, sunR); dg.addColorStop(0, "rgba(255,246,214," + sunK.toFixed(3) + ")"); dg.addColorStop(1, "rgba(255,206,120," + sunK.toFixed(3) + ")");
      ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(360, sunY, sunR, 0, 6.3); ctx.fill();
    }
    // clouds
    const cr = lerp(190, 255, p), cg = lerp(190, 205, p), cb = lerp(240, 200, p);
    CLOUDS.forEach(cl => {
      const x = ((cl.x + t * cl.v) % (DW + 400)) - 200;
      ctx.save(); ctx.translate(x, cl.y); ctx.scale(cl.w, cl.h);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); const al = (.16 + .2 * p) * cl.a;
      g.addColorStop(0, "rgba(" + (cr | 0) + "," + (cg | 0) + "," + (cb | 0) + "," + al.toFixed(3) + ")"); g.addColorStop(1, "rgba(" + (cr | 0) + "," + (cg | 0) + "," + (cb | 0) + ",0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, 6.3); ctx.fill(); ctx.restore();
    });
    // mountains
    ridge(ctx, DH * .60, 62, 1.3, mix("#2d2858", "#9573b0", p));
    const fog = ctx.createLinearGradient(0, DH * .5, 0, DH * .74); fog.addColorStop(0, "rgba(255,200,200,0)"); fog.addColorStop(1, "rgba(255,200,210," + (.12 + .2 * p).toFixed(3) + ")");
    ctx.fillStyle = fog; ctx.fillRect(0, DH * .5, DW, DH * .24);
    ridge(ctx, DH * .67, 46, 4.1, mix("#1b1844", "#5d4684", p));
    const dk = ctx.createLinearGradient(0, DH * .66, 0, DH); dk.addColorStop(0, "rgba(6,6,24,0)"); dk.addColorStop(1, "rgba(4,4,16,.94)"); ctx.fillStyle = dk; ctx.fillRect(0, DH * .66, DW, DH * .34);
    // birds
    const bk = sm((p - .3) / .3);
    if (bk > 0) { ctx.strokeStyle = "rgba(30,20,50," + (.7 * bk).toFixed(3) + ")"; ctx.lineWidth = 1.6; BIRDS.forEach(b => { const x = ((b.x + t * b.v) % (DW + 200)) - 100, y = b.y + Math.sin(t * .7 + b.ph) * 10, f = Math.sin(t * 8 + b.ph) * b.s * .5; ctx.beginPath(); ctx.moveTo(x - b.s, y - f); ctx.quadraticCurveTo(x - b.s * .4, y - b.s * .4, x, y); ctx.quadraticCurveTo(x + b.s * .4, y - b.s * .4, x + b.s, y - f); ctx.stroke(); }); }
    if (st.bgOnly) { ctx.restore(); return; }
    // top text
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 14;
    ctx.direction = "rtl";
    let fs = 118, lines = [st.ar || ""];
    for (; fs >= 40; fs -= 4) { ctx.font = "700 " + fs + "px " + FONT_AR; lines = wrap(ctx, st.ar || "", 640); if (lines.length * fs * 1.32 <= 200) break; }
    lines.slice(0, 4).forEach((l, i) => ctx.fillText(l, 360, 336 + (i - (lines.length - 1) / 2) * fs * 1.32));
    ctx.direction = "ltr"; ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(240, 448); ctx.lineTo(344, 448); ctx.moveTo(376, 448); ctx.lineTo(480, 448); ctx.stroke();
    ctx.fillStyle = "#ff8fb0"; ctx.beginPath(); ctx.moveTo(360, 441); ctx.lineTo(367, 448); ctx.lineTo(360, 455); ctx.lineTo(353, 448); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff"; fitLine(ctx, st.tr || "", 360, 496, 600, 36, 18, "500", "Georgia, 'Times New Roman', serif");
    ctx.fillStyle = "rgba(255,255,255,.82)"; fitLine(ctx, st.en || "", 360, 536, 620, 19, 12, "400", "'Helvetica Neue', Arial, sans-serif");
    // string + beads (all the same size; the one in the middle is golden and a little bigger)
    const SP = 60, list = [];
    for (let i = Math.floor(pos - 8); i <= Math.ceil(pos + 8); i++) { if (i < 0 || i > T) continue; list.push({ i, x: 360 + (i - pos) * SP, k: clamp(1 - Math.abs(i - pos) * 1.7, 0, 1) }); }
    if (list.length > 1) {
      ctx.strokeStyle = "rgba(255,240,230,.6)"; ctx.lineWidth = 1.6; ctx.beginPath();
      list.forEach((b, n) => { const y = pathY(b.x, t); n ? ctx.lineTo(b.x, y) : ctx.moveTo(b.x, y); }); ctx.stroke();
    }
    list.sort((a, b) => a.k - b.k);
    list.forEach(b => {
      const y = pathY(b.x, t), kk = sm(b.k); let r = 27 + 9 * kk;
      if (b.k > 0) r *= 1 + .1 * Math.exp(-age * 5);
      ruby(ctx, b.x, y, r, b.i);
      if (kk > 0) { ctx.globalAlpha = kk; gold(ctx, b.x, y, r, true); ctx.globalAlpha = 1; }
    });
    // tap glow, ring, +1
    const cy = pathY(360, t);
    if (count) {
      const pu = Math.exp(-age * 4.5);
      const gg = ctx.createRadialGradient(360, cy, 4, 360, cy, 120); gg.addColorStop(0, "rgba(255,120,170," + (.45 * pu).toFixed(3) + ")"); gg.addColorStop(1, "rgba(255,120,170,0)");
      ctx.fillStyle = gg; ctx.fillRect(200, cy - 140, 320, 280);
      if (age < .7) { ctx.strokeStyle = "rgba(255,255,255," + (.4 * (1 - age / .7)).toFixed(3) + ")"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(360, cy, 34 + age * 40, 0, 6.3); ctx.stroke(); }
      if (age < .55) for (let k = 0; k < 9; k++) { const an = k * 2.4 + 1, d = 20 + age * 120 * (.6 + (k % 3) * .25), al = 1 - age / .55; ctx.fillStyle = "rgba(255,170,190," + al.toFixed(3) + ")"; ctx.fillRect(360 + Math.cos(an) * d - 3, cy + Math.sin(an) * d * .8 - 3, 6, 6); }
      if (age < 1) { ctx.fillStyle = "rgba(255,215,230," + (1 - age).toFixed(3) + ")"; ctx.font = "700 26px 'Helvetica Neue', Arial, sans-serif"; ctx.fillText("+1", 424, cy - 38 - age * 44); }
    }
    ctx.strokeStyle = "rgba(255,255,255,.22)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(360, cy, 34, 0, 6.3); ctx.stroke();
    // counter circle
    const CY = 950, CR = 58;
    ctx.fillStyle = "rgba(10,8,30,.55)"; ctx.beginPath(); ctx.arc(360, CY, CR, 0, 6.3); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.16)"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(360, CY, CR, 0, 6.3); ctx.stroke();
    const fr = clamp(c / T, 0, 1);
    if (fr > 0) {
      const ag = ctx.createLinearGradient(300, CY + CR, 420, CY - CR); ag.addColorStop(0, "#ffb347"); ag.addColorStop(1, "#ff4d8d");
      ctx.strokeStyle = ag; ctx.lineCap = "round"; ctx.lineWidth = 6; ctx.shadowColor = "rgba(255,90,150," + (.4 + .5 * sm((fr - .9) / .1)).toFixed(3) + ")"; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(360, CY, CR, -Math.PI / 2, -Math.PI / 2 + fr * 6.2832); ctx.stroke(); ctx.shadowBlur = 0; ctx.lineCap = "butt";
    }
    ctx.fillStyle = "#fff"; ctx.font = "700 46px 'Helvetica Neue', Arial, sans-serif"; ctx.fillText(String(count), 360, CY - 6);
    ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.font = "400 18px 'Helvetica Neue', Arial, sans-serif"; ctx.fillText("/" + T, 360, CY + 28);
    // finished
    if (count >= T && doneAt !== undefined) {
      const dk2 = sm((t - doneAt - .4) / 1.2);
      if (dk2 > 0) {
        ctx.globalAlpha = dk2; ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(0,0,0,.4)"; ctx.shadowBlur = 10; ctx.font = "700 40px " + FONT_AR; ctx.direction = "rtl"; ctx.fillText(st.doneAr || "", 360, 1070); ctx.direction = "ltr"; ctx.shadowBlur = 0;
        ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.font = "400 17px 'Helvetica Neue', Arial, sans-serif"; ctx.fillText(st.doneEn || "", 360, 1114); ctx.globalAlpha = 1;
      }
      const dp = sm((t - doneAt) / 1.5);
      DUST.forEach(d => { const y = d.y - ((t * d.v) % 700), a = dp * (.3 + .3 * Math.sin(t * 2 + d.ph)); if (y < 300) return; ctx.fillStyle = "rgba(255,230,190," + a.toFixed(3) + ")"; ctx.beginPath(); ctx.arc(d.x + Math.sin(t + d.ph) * 14, y, d.r, 0, 6.3); ctx.fill(); });
    }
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
  root.SunriseTheme = { draw, click, pad, DW, DH };
})(typeof window !== "undefined" ? window : globalThis);
