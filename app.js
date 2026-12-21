/* Sirat-e-Mustaqeem (Qaza Salah Tracker) - screens and buttons. Calculations live in core.js. */
(() => {
  "use strict";
  const C = window.SalahCore;
  const NAMES = C.NAMES;
  const COLORS = ["#91D2EC", "#F4D477", "#E7A078", "#7773B8", "#244A7C"];
  const $ = id => document.getElementById(id);

  // "now" can be replaced by the automatic tests (window.__SALAH_NOW__). Normal use is the real clock.
  const now = () => (window.__SALAH_NOW__ ? new Date(window.__SALAH_NOW__) : new Date());
  const todayKey = () => C.dateKey(now());

  // ---------- storage (falls back to memory if the browser blocks storage) ----------
  let storageOk = true;
  function pickStorage() {
    try {
      const t = "__salah_test__";
      window.localStorage.setItem(t, "1"); window.localStorage.removeItem(t);
      return window.localStorage;
    } catch (e) {
      storageOk = false;
      const mem = {};
      return { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
    }
  }
  const storage = pickStorage();
  // ---------- sounds: Allahu Akbar at prayer time (same file for everybody) + message bell ----------
  const SND_KEY = "qaza-salah-sound-v1";
  const L = k => (window.I18N ? window.I18N.t(k) : k);   // menu/label language (English / Roman Urdu / Urdu)
  let snd = { azan: true, bell: true };
  try { const s = JSON.parse(storage.getItem(SND_KEY) || "null"); if (s && typeof s === "object") snd = { azan: s.azan !== false, bell: s.bell !== false }; } catch (e) { /* defaults */ }
  let azanEl = null, audioCtx = null;
  function azanAudio() { if (!azanEl) { azanEl = new Audio("allahu-akbar.mp3"); azanEl.preload = "auto"; } return azanEl; }
  function playAzan() { try { const el = azanAudio(); el.currentTime = 0; const p = el.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* blocked */ } }
  function stopAzan() { try { if (azanEl) { azanEl.pause(); azanEl.currentTime = 0; } } catch (e) { /* ignore */ } }
  function chime() {   // short two-note bell (made on the phone, no file needed)
    if (!snd.bell) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; audioCtx = audioCtx || new AC(); if (audioCtx.state === "suspended") audioCtx.resume();
      [[880, 0], [1320, .16]].forEach(n => { const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime + n[1];
        o.type = "sine"; o.frequency.value = n[0]; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(.25, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .55); o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + .6); });
    } catch (e) { /* ignore */ }
  }
  // phones only allow sound after one touch: unlock once
  document.addEventListener("pointerdown", function unlock() { document.removeEventListener("pointerdown", unlock); try { const AC = window.AudioContext || window.webkitAudioContext; if (AC) { audioCtx = audioCtx || new AC(); audioCtx.resume && audioCtx.resume(); } const el = azanAudio(); el.muted = true; const p = el.play(); const done = () => { el.pause(); el.currentTime = 0; el.muted = false; }; if (p && p.then) p.then(done).catch(done); else done(); } catch (e) { /* ignore */ } }, { once: true });
  function saveSnd() { try { storage.setItem(SND_KEY, JSON.stringify(snd)); } catch (e) { /* ignore */ } paintSndUi(); }
  function paintSndUi() { if (!$("sndAzanBtn")) return; $("sndAzanBtn").querySelector("small").textContent = snd.azan ? "On: plays when the app is open at prayer time" : "Off"; $("sndBellBtn").querySelector("small").textContent = snd.bell ? "On: a bell rings when a new message arrives" : "Off"; }
  let azanPlayed = ""; try { azanPlayed = storage.getItem("qaza-salah-azan-played") || ""; } catch (e) { /* ignore */ }
  function azanTick() {
    if (!snd.azan || document.hidden || !ST) return;
    const n = ST.nowPlace(), t = ST.times(Number(n.key.slice(0, 4)), Number(n.key.slice(5, 7)), Number(n.key.slice(8, 10)));
    ["fajr", "zuhr", "asr", "maghrib", "isha"].forEach(p => { const d = (n.hours - t[p]) * 3600, k = n.key + "|" + p; if (d >= 0 && d < 45 && azanPlayed.indexOf(k) < 0) { azanPlayed = (azanPlayed + "," + k).split(",").slice(-12).join(","); try { storage.setItem("qaza-salah-azan-played", azanPlayed); } catch (e) { /* ignore */ } playAzan(); toast("Allahu Akbar · " + p.charAt(0).toUpperCase() + p.slice(1) + " ka waqt ho gaya"); } });
  }
  // ---------- theme: Light / Dark / Auto / Custom (20 background + 20 design colours) ----------
  const TH_KEY = "qaza-salah-theme-v1";
  const TH_COLORS = [["Black", "#111111"], ["White", "#ffffff"], ["Grey", "#787a87"], ["Tan", "#9a6146"], ["Chocolate", "#57423c"], ["Pastel yellow", "#f7f6ae"], ["Yellow", "#feca16"], ["Orange", "#ff8f21"], ["Sage", "#93a187"], ["Forest", "#304747"],
    ["Seafoam", "#87f7e3"], ["Teal", "#00958f"], ["Pastel blue", "#c5d4e1"], ["Lagoon", "#007890"], ["Deep sea", "#11286b"], ["Bubblegum", "#ffb6c2"], ["Coral", "#f26f77"], ["Magenta", "#c2026f"], ["Maroon", "#732c37"], ["Lavender", "#b3a4bb"]];
  const hex2 = h => { h = h.replace("#", ""); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
  const toHex = c => "#" + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const mixC = (a, b, t) => { const x = hex2(a), y = hex2(b); return toHex(x.map((v, i) => v * (1 - t) + y[i] * t)); };
  const lumC = h => { const c = hex2(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const contrastC = (a, b) => { const x = lumC(a), y = lumC(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  function cardTheme(bg, card) {   // Custom: only the page background and the cards change; text, buttons and prayer colours stay exactly as in Light
    return Object.assign({}, TH_LIGHT, { bg, surface: card, soft: mixC(card, "#000000", .04), line: mixC(card, "#1e2932", .12) });
  }
  function themeVars(bg, accent) {
    const light = lumC(bg) > .35, ink = light ? "#1b2228" : "#f1f1ec";
    const surface = light ? mixC(bg, "#ffffff", .6) : mixC(bg, "#ffffff", .09);
    let ac = accent; if (contrastC(ac, bg) < 2.2) ac = mixC(ac, ink, .55);
    const onAc = contrastC(ac, "#ffffff") >= contrastC(ac, "#111111") ? "#ffffff" : "#111111";
    return { bg, surface, ink, ink2: mixC(ink, bg, .18), muted: mixC(ink, bg, .45), line: mixC(bg, ink, .14), soft: light ? mixC(bg, "#000000", .04) : mixC(bg, "#ffffff", .06), accent: ac, onAccent: onAc, mint: mixC(ac, surface, .86), shadow: light ? "rgba(26,44,58,.07)" : "rgba(0,0,0,.35)" };
  }
  const TH_LIGHT = { bg: "#f6f1e6", surface: "#ffffff", ink: "#1e2932", ink2: "#34434e", muted: "#78838b", line: "#e8e2d4", soft: "#f3efe4", accent: "#0d6c59", onAccent: "#fffaf0", mint: "#e1f0e9", shadow: "rgba(26,44,58,.07)" };
  const TH_DARK = { bg: "#0f191e", surface: "#18272e", ink: "#eaf1ef", ink2: "#cdd9d6", muted: "#93a4a3", line: "#28393f", soft: "#1f3037", accent: "#3bb596", onAccent: "#06201a", mint: "#1b3a37", shadow: "rgba(0,0,0,.35)" };
  let theme = { mode: "light", bg: 1, ac: 11 };
  try { const t = JSON.parse(storage.getItem(TH_KEY) || "null"); if (t && typeof t === "object") theme = { mode: ["light", "dark", "auto", "custom"].indexOf(t.mode) >= 0 ? t.mode : "light", bg: Math.max(0, Math.min(19, Math.floor(Number(t.bg)) || 0)), ac: Math.max(0, Math.min(19, Math.floor(Number(t.ac)) || 0)) }; } catch (e) { /* default */ }
  const sysDark = () => { try { return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches; } catch (e) { return false; } };
  function applyTheme() {
    const v = theme.mode === "dark" || (theme.mode === "auto" && sysDark()) ? TH_DARK : theme.mode === "custom" ? cardTheme(TH_COLORS[theme.bg][1], TH_COLORS[theme.ac][1]) : TH_LIGHT, r = document.documentElement.style;
    r.setProperty("--bg", v.bg); r.setProperty("--surface", v.surface); r.setProperty("--ink", v.ink); r.setProperty("--ink2", v.ink2); r.setProperty("--muted", v.muted); r.setProperty("--line", v.line);
    r.setProperty("--soft", v.soft); r.setProperty("--accent", v.accent); r.setProperty("--on-accent", v.onAccent); r.setProperty("--mint", v.mint); r.setProperty("--shadow", "0 12px 34px " + v.shadow);
    document.documentElement.setAttribute("data-theme", theme.mode); document.documentElement.style.colorScheme = v === TH_DARK ? "dark" : "light";
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute("content", v.bg);
  }
  applyTheme();
  try { window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { if (theme.mode === "auto") applyTheme(); }); } catch (e) { /* old browser */ }
  function renderThemeUi() {
    document.querySelectorAll("#thModes [data-m]").forEach(b => b.classList.toggle("on", b.dataset.m === theme.mode));
    $("thCustom").hidden = theme.mode !== "custom";
    [["thBg", "bg", "thBgName"], ["thAc", "ac", "thAcName"]].forEach(x => {
      $(x[0]).innerHTML = TH_COLORS.map((c, i) => '<button type="button" data-i="' + i + '" class="' + (theme[x[1]] === i ? "on" : "") + '" style="background:' + c[1] + ';--tick:' + (lumC(c[1]) > .5 ? "#111" : "#fff") + '" aria-label="' + c[0] + '"></button>').join("");
      $(x[2]).textContent = TH_COLORS[theme[x[1]]][0];
    });
  }
  function setTheme(p) { theme = Object.assign({}, theme, p); try { storage.setItem(TH_KEY, JSON.stringify(theme)); } catch (e) { /* ignore */ } applyTheme(); renderThemeUi(); }
  $("thModes").addEventListener("click", e => { const b = e.target.closest("[data-m]"); if (b) setTheme({ mode: b.dataset.m }); });
  $("thBg").addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (b) setTheme({ bg: Number(b.dataset.i) }); });
  $("thAc").addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (b) setTheme({ ac: Number(b.dataset.i) }); });
  renderThemeUi();

  const RKEY = "qaza-salah-ranges-v1";
  const readRanges = () => { try { const r = JSON.parse(storage.getItem(RKEY) || "null"); return r && typeof r.q === "string" && typeof r.c === "string" ? r : null; } catch (e) { return null; } };
  const needRanges = () => { const r = readRanges(); return !r || !!r.blank; };   // true until the person has chosen their own dates
  let savedRanges = readRanges();
  if (!savedRanges) {
    // Somebody who already uses the app on this phone keeps the dates they have always had.
    // A brand-new visitor starts completely blank (no name, no Qaza), so nobody sees anyone else's numbers.
    let had = false; try { had = !!(storage.getItem(C.KEYS.qaza) || storage.getItem(C.KEYS.current) || storage.getItem(C.KEYS.legacy)); } catch (e) { had = false; }
    try { const t = todayKey(); storage.setItem(RKEY, JSON.stringify(had ? { q: C.DEFAULT_RANGES.qaza, c: C.DEFAULT_RANGES.current } : { q: t, c: t, blank: true })); } catch (e) { /* ignore */ }
    savedRanges = readRanges();
  }
  if (savedRanges) { C.setRanges(savedRanges.q, savedRanges.c, true); window.SalahInsights.setStart(savedRanges.c); }
  const store = C.createStore(storage, { getTodayKey: todayKey });
  const loadInfo = store.load();
  const habits = window.SalahHabits.createHabits(storage, { getTodayKey: todayKey });
  habits.load();

  // ---------- state ----------
  let view = "overview";          // "overview" | "qaza" | "current"
  let selected = null;            // selected date key (only while the day sheet is open)
  const cal = { qaza: { year: Number(C.getRanges().qazaStart.slice(0, 4)), month: Number(C.getRanges().qazaStart.slice(5, 7)) - 1 }, current: C.activeCurrentMonth(todayKey()) };
  let toastTimer;
  let lastDay = todayKey();
  let habitDate = todayKey();     // the day shown on the Habits screen
  let editingHabit = null;        // id of the habit being renamed (null = adding a new one)

  const fmtN = n => Number(n).toLocaleString("en-US");
  const pct1 = p => p.toFixed(1) + "%";
  const monthIndex = c => c.year * 12 + c.month;
  const longDate = key => { const [y, m, d] = key.split("-").map(Number); return d + " " + C.MONTHS[m - 1] + " " + y; };
  const shortDate = key => { const [y, m, d] = key.split("-").map(Number); return d + " " + C.MONTHS[m - 1].slice(0, 3) + " " + y; };

  function qazaStartMonth() {
    const last = store.lastCompletedQazaMonth();
    return last ? { year: last.year, month: last.month } : { year: Number(C.getRanges().qazaStart.slice(0, 4)), month: Number(C.getRanges().qazaStart.slice(5, 7)) - 1 };
  }

  // ---------- overview ----------
  function renderOverview() {
    const cm = C.activeCurrentMonth(todayKey());
    const ms = store.monthStats("current", cm.year, cm.month);
    $("currentTitle").textContent = C.monthTitle(cm.year, cm.month) + " Progress";
    $("currentDone").textContent = fmtN(ms.done);
    $("currentCaption").textContent = "of " + fmtN(ms.target) + " prayers completed (" + ms.days + " days × 5)";
    $("currentBar").style.width = ms.pct + "%";
    $("currentRemaining").textContent = fmtN(ms.remaining) + " remaining";
    $("currentPercent").textContent = pct1(ms.pct);
    $("prayerBars").innerHTML = NAMES.map((n, i) =>
      `<span class="pbar-row" data-prayer="${n}"><span class="pbar-name">${n}</span>` +
      `<span class="pbar-track"><i style="width:${ms.perPrayerPct[i]}%;background:${COLORS[i]}"></i></span>` +
      `<span class="pbar-count">${ms.perPrayer[i]}/${ms.days}</span></span>`).join("");

    const q = store.qazaStats();
    $("qazaDone").textContent = fmtN(q.done);
    $("qazaCaption").textContent = "of " + fmtN(q.total) + " Qaza prayers completed";
    $("qazaRemaining").textContent = fmtN(q.remaining) + " remaining";
    $("qazaPercent").textContent = pct1(q.pct);
    $("qazaBar").style.width = q.pct + "%";
    if (!q.total) $("qazaCaption").textContent = "Tap to set up your Qaza";
    $("qazaBars").innerHTML = NAMES.map((n, i) =>
      `<span class="pbar-row" data-qprayer="${n}"><span class="pbar-name">${n}</span>` +
      `<span class="pbar-track"><i style="width:${q.perPrayerPct[i]}%;background:${COLORS[i]}"></i></span>` +
      `<span class="pbar-count tot">${fmtN(q.perPrayer[i])}/${fmtN(Math.round(q.perPrayerTotal))}</span></span>`).join("");
    renderHabitStats();
    if (typeof renderGoalCard === "function") { try { renderGoalCard(); } catch (e) { /* not ready yet */ } }
    if (typeof renderInsights === "function") { try { renderInsights(); } catch (e) { /* not ready yet */ } }
    $("todayLabel").textContent = now().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }

  // ---------- habits (Daily Arc Challenge) ----------
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shortKey = key => key.slice(8, 10) + "-" + key.slice(5, 7) + "-" + key.slice(2, 4);

  function renderHabitStats() {
    const today = todayKey(), y = Number(today.slice(0, 4)), m0 = Number(today.slice(5, 7)) - 1;
    const rows = [
      ["Today", habits.dayScore(today), "habits done"],
      [C.monthTitle(y, m0), habits.monthStats(y, m0), "habit checks this month"],
      [String(y), habits.yearStats(y), "habit checks this year"]
    ];
    $("habitStats").innerHTML = rows.map(r =>
      `<span class="hstat"><span class="hstat-top"><span class="hstat-label">${esc(r[0])}</span><span class="hstat-pct">${pct1(r[1].pct)}</span></span>` +
      `<span class="progress-track"><i style="width:${r[1].pct}%"></i></span>` +
      `<span class="hstat-detail">${fmtN(r[1].done)} / ${fmtN(r[1].total)} ${r[2]}</span></span>`).join("");
  }

  function renderHabits() {
    if (view !== "habits") return;
    const key = habitDate, today = todayKey(), list = habits.applicable(key), done = new Set(habits.doneIds(key));
    const info = habits.dayInfo(key), sc = habits.dayScore(key);
    $("habitDayTitle").textContent = "Day " + info.day + "/" + info.daysInMonth + " • Date: " + shortKey(key);
    const locked = key > today;
    $("habitList").innerHTML = list.length ? list.map((h, i) =>
      `<button class="habit-row${done.has(h.id) ? " done" : ""}" data-id="${esc(h.id)}" aria-pressed="${done.has(h.id)}"${locked ? " disabled" : ""}>` +
      `<span class="habit-name">${i + 1}. ${esc(h.name)}</span><span class="habit-mark">${done.has(h.id) ? "✓" : "✗"}</span></button>`).join("")
      : '<p class="tracker-hint">No habits were active on this day.</p>';
    $("habitScoreText").textContent = "Score = " + sc.done + "/" + sc.total + " = " + pct1(sc.pct);
    $("habitScoreBar").style.width = sc.pct + "%";
    $("habitNext").disabled = key >= today;
    $("habitPrev").disabled = key <= window.SalahHabits.MIN_DATE;
    $("habitTodayBtn").hidden = key === today;
  }
  function shiftHabitDay(delta) {
    const [y, m, d] = habitDate.split("-").map(Number), t = new Date(Date.UTC(y, m - 1, d + delta));
    habitDate = C.dateKey(new Date(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()));
    renderHabits();
  }

  function renderHabitEditor() {
    $("habitEditList").innerHTML = habits.editable(todayKey()).map(h =>
      `<div class="habit-edit-row"><span class="habit-name">${esc(h.name)}${h.fridayOnly ? "<small>Only on Fridays</small>" : ""}</span>` +
      `<span class="habit-edit-actions"><button class="mini-btn" data-act="rename" data-id="${esc(h.id)}">Rename</button>` +
      `<button class="mini-btn danger" data-act="remove" data-id="${esc(h.id)}">Remove</button></span></div>`).join("");
  }
  function showHabitForm(id) {
    editingHabit = id || null;
    const cur = id ? habits.editable(todayKey()).find(h => h.id === id) : null;
    $("habitName").value = cur ? cur.name : ""; $("habitFri").checked = false;
    $("habitFriRow").hidden = !!id;                  // the Friday rule is chosen once, when the habit is created
    $("habitForm").hidden = false; $("habitAddBtn").hidden = true;
    $("habitName").focus();
  }
  function hideHabitForm() { $("habitForm").hidden = true; $("habitAddBtn").hidden = false; editingHabit = null; }
  function openHabitEditor() { hideHabitForm(); renderHabitEditor(); $("habitModal").hidden = false; }
  function closeHabitEditor() { $("habitModal").hidden = true; hideHabitForm(); renderHabits(); renderOverview(); }
  function habitsChanged() { renderHabitEditor(); renderHabits(); renderOverview(); syncSoon(); }

  // ---------- calendar ----------
  function ring(rec) {
    const r = 19, circ = 2 * Math.PI * r, seg = circ / 5, gap = 3.4;
    return `<svg class="ring" viewBox="0 0 48 48" aria-hidden="true">${NAMES.map((_, i) =>
      `<circle cx="24" cy="24" r="${r}" style="--c:${COLORS[i]}" stroke-dasharray="${seg - gap} ${circ - seg + gap}" stroke-dashoffset="${-(i * seg + gap / 2)}" class="${rec[i] ? "on" : ""}"></circle>`).join("")}</svg>`;
  }

  function renderCalendar() {
    if (view !== "qaza" && view !== "current") return;
    const tracker = view, c = cal[tracker], today = todayKey();
    $("monthTitle").textContent = C.monthTitle(c.year, c.month);
    const grid = $("calendarGrid"); grid.innerHTML = "";
    const first = new Date(c.year, c.month, 1), days = C.daysInMonth(c.year, c.month);
    for (let i = 0; i < first.getDay(); i++) { const b = document.createElement("div"); b.className = "blank"; grid.append(b); }
    for (let d = 1; d <= days; d++) {
      const key = C.dateKey(new Date(c.year, c.month, d));
      const b = document.createElement("button");
      b.className = "day-cell" + (key === today && tracker === "current" ? " today" : "") + (key === selected ? " selected" : "");
      b.disabled = !store.canEdit(tracker, key);
      b.dataset.date = key;
      b.setAttribute("aria-label", longDate(key));
      b.innerHTML = ring(store.getRecord(tracker, key)) + `<span class="day-number">${d}</span>`;
      b.addEventListener("click", () => openDay(key));
      grid.append(b);
    }
    const idx = monthIndex(c);
    if (tracker === "qaza") {
      const R = C.getRanges(), si = Number(R.qazaStart.slice(0, 4)) * 12 + Number(R.qazaStart.slice(5, 7)) - 1, ei = Number(R.qazaEnd.slice(0, 4)) * 12 + Number(R.qazaEnd.slice(5, 7)) - 1;
      $("prevMonth").disabled = idx <= si;
      $("nextMonth").disabled = idx >= ei;
    } else {
      const cs = C.getRanges().currentStart; $("prevMonth").disabled = idx <= Number(cs.slice(0, 4)) * 12 + Number(cs.slice(5, 7)) - 1;
      $("nextMonth").disabled = false;
    }
  }

  function refreshAll() { renderOverview(); renderCalendar(); renderHabits(); }

  // The greeting shows the person's own name in Urdu (bold). Nobody's name is built into the app.
  function applyName() {
    const pr = cloudOn && cloud.isSignedIn() ? cloud.getProfile() : null;
    const name = pr && pr.name ? pr.name : "";
    let ur = ""; try { ur = (storage.getItem("qaza-salah-urdu-name") || "").trim(); } catch (e) { /* ignore */ }
    const show = ur || name, el = $("welcomeName");
    el.textContent = show; el.hidden = !show; el.setAttribute("lang", ur ? "ur" : "en"); el.setAttribute("dir", ur ? "rtl" : "ltr");
  }
  // After signing in, ask once for the name in Urdu (it is written in the Urdu greeting).
  function maybeAskUrduName() {
    if (!(cloudOn && cloud.isSignedIn())) return;
    let have = "", asked = ""; try { have = (storage.getItem("qaza-salah-urdu-name") || "").trim(); asked = storage.getItem("qaza-salah-urdu-asked") || ""; } catch (e) { /* ignore */ }
    if (have || asked === "1" || overlayOpen()) return;
    try { storage.setItem("qaza-salah-urdu-asked", "1"); } catch (e) { /* ignore */ }
    openInput({ title: "Your name in Urdu · اپنا نام اردو میں لکھیں", placeholder: "مثلاً عبداللہ مصطفیٰ (Abdullah Mustafa)", button: "Save", value: "", caps: false,
      go: async v => { try { storage.setItem("qaza-salah-urdu-name", v.trim()); } catch (e) { /* ignore */ } applyName(); } });
    $("circleInput").setAttribute("lang", "ur"); $("circleInput").setAttribute("dir", "rtl");
  }
  function updateNav() { const on = !!(typeof cloudOn !== "undefined" && cloudOn); $("chatNav").hidden = !on; document.querySelector(".bottom-nav").classList.toggle("seven", on); }

  // ---------- navigation ----------
  const LASTKEY = "qaza-salah-last-view-v1";
  const VIEWS = ["overview", "explore", "namaz", "duas", "goals", "habits", "qaza", "current", "circles", "tasbeeh", "quran", "hadith", "seerah", "kids", "learn", "todo", "chats"];
  var navDepth = 0, lockY = 0, lockOn = false;
  const overlays = () => Array.from(document.querySelectorAll(".modal-backdrop, .drawer-backdrop"));
  function overlayOpen() { return overlays().some(m => !m.hidden); }
  function closeOverlays() {
    overlays().filter(m => !m.hidden).forEach(m => { const b = m.querySelector(".close-btn") || m.querySelector("#confirmCancel") || m.querySelector("#qzLater"); if (b) b.click(); else m.click(); });
  }
  // While a pop-up is open the page behind it must not scroll (also stops "scroll chaining" on iPhone).
  function syncLock() {
    const open = overlayOpen();
    if (open && !lockOn) { lockY = window.scrollY; document.body.style.top = -lockY + "px"; document.body.classList.add("lock"); lockOn = true; }
    else if (!open && lockOn) { document.body.classList.remove("lock"); document.body.style.top = ""; lockOn = false; window.scrollTo(0, lockY); }
  }
  // Back: iPhone has no back button, so the app has its own; Android's back button uses the same history.
  function goBack() { if (navDepth > 0) { try { history.back(); return; } catch (e) { /* fall through */ } } showView("overview"); }
  window.addEventListener("popstate", e => {
    if (overlayOpen()) { closeOverlays(); try { history.pushState({ v: view, d: navDepth }, ""); } catch (x) { /* ignore */ } return; }
    const st = e.state;
    if (!st || !st.v) { navDepth = 0; showView("overview", { pop: true }); return; }
    navDepth = st.d || 0; showView(st.v === "chat" ? "chats" : st.v, { pop: true });
  });
  // which bottom tab lights up for which screen
  function tabFor(v) { if (v === "overview" || v === "quran" || v === "namaz" || v === "explore") return v; if (v === "qaza" || v === "current") return "namaz"; if (v === "chats" || v === "chat" || v === "circles") return !$("chatNav").hidden ? "chats" : "explore"; return "explore"; }
  function showView(next, opts) {
    opts = opts || {};
    if (next === "overview") renderTd();
    if (next === "namaz") next = "current";             // the Namaz tab opens Current Namaz (with the Qaza button)
    if (typeof wizardGate === "function" && wzReady && wizardGate(next)) next = "overview";
    const prevView = view;
    view = next; selected = null;
    $("backBtn").hidden = next === "overview";
    if (next !== "chat") { try { storage.setItem(LASTKEY, next); } catch (e) { /* ignore */ } }
    if (!opts.pop && next !== prevView) { navDepth++; try { history.pushState({ v: next, d: navDepth }, ""); } catch (e) { /* ignore */ } }
    if (next === "habits") habitDate = todayKey();
    { const tab = tabFor(next); document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.tab === tab)); }
    $("overviewSection").hidden = next !== "overview";
    $("exploreSection").hidden = next !== "explore";
    $("namazSection").hidden = next !== "namaz";
    $("duasSection").hidden = next !== "duas";
    $("goalsSection").hidden = next !== "goals";
    if (next === "explore") renderExplore();
    if (next === "namaz") renderNamazHub();
    if (next === "duas") renderDuas();
    if (next === "goals") renderGoals();
    if (next === "hadith" && !$("hsBooks").firstChild) hsHome();
    $("habitsSection").hidden = next !== "habits";
    $("trackerSection").hidden = next !== "qaza" && next !== "current";
    $("circlesSection").hidden = next !== "circles";
    $("tasbeehSection").hidden = next !== "tasbeeh";
    $("chatSection").hidden = next !== "chat";
    $("chatsSection").hidden = next !== "chats";
    if (next === "chats") renderChats();
    if (next !== "chat") stopChatPoll();
    $("quranSection").hidden = next !== "quran";
    $("hadithSection").hidden = next !== "hadith";
    $("kidsSection").hidden = next !== "kids";
    $("learnSection").hidden = next !== "learn";
    $("seerahSection").hidden = next !== "seerah";
    if (next === "seerah") renderSeerah();
    $("todoSection").hidden = next !== "todo";
    
    if (next === "kids") { renderKids(); refreshContentViews(); }
    if (next === "learn") { renderLearn(learnOpen); refreshContentViews(); }
    if (next === "todo") renderTodo();
    if (next === "quran") openQuranHome();
    if (next === "tasbeeh") { renderTasbeeh(); refreshLib(); refreshContentViews(); }
    if (next === "circles") renderCircles(false);
    renderNzNext();
    if (next === "qaza") {
      cal.qaza = qazaStartMonth();                 // month of the last completed Qaza prayer
      $("trackerEyebrow").textContent = "HISTORICAL QAZA";
      $("trackerTitle").textContent = "Qaza Tracker";
      $("todayBtn").textContent = "Latest";
      $("trackerHint").textContent = "Select a date to update its five prayer records.";
    } else if (next === "current") {
      cal.current = C.activeCurrentMonth(todayKey()); // this month
      $("trackerEyebrow").textContent = "DAILY RECORD";
      $("trackerTitle").textContent = "Current";
      $("todayBtn").textContent = "Today";
      $("trackerHint").textContent = "Select a date to update its five prayer records. Future days stay locked.";
    }
    $("qazaDatesBtn").hidden = !(next === "qaza");
    $("qazaHowBtn").hidden = next !== "qaza"; $("qazaBulkBtn").hidden = next !== "qaza";
    refreshAll();
    lockY = 0; window.scrollTo(0, 0);
  }

  function shiftMonth(delta) {
    const c = cal[view], d = new Date(c.year, c.month + delta, 1);
    cal[view] = { year: d.getFullYear(), month: d.getMonth() };
    renderCalendar();
  }

  // ---------- day sheet ----------
  function openDay(key) {
    if ((view !== "qaza" && view !== "current") || !store.canEdit(view, key)) return;
    selected = key;
    $("modalType").textContent = view === "qaza" ? "QAZA RECORD" : "CURRENT RECORD";
    $("dayTitle").textContent = longDate(key);
    renderDayRows();
    $("dayModal").hidden = false;
    renderCalendar();
  }
  function renderDayRows() {
    const vals = store.getRecord(view, selected);
    $("prayerList").innerHTML = NAMES.map((name, i) =>
      `<label class="prayer-row"><span class="prayer-left"><i class="prayer-dot" style="--p:${COLORS[i]}"></i>${name}</span>` +
      `<span class="prayer-state"><span>${vals[i] ? "Completed" : "Pending"}</span><input type="checkbox" data-index="${i}" ${vals[i] ? "checked" : ""}></span></label>`).join("");
    const n = vals.filter(Boolean).length;
    $("dayProgress").textContent = n + " of 5 completed";
    $("dayBar").style.width = (n * 20) + "%";
  }
  // Tell the server which Current prayers are done (for friend streaks). Only today and yesterday count; offline is retried at the next start.
  function streakPush(key) {
    if (!(cloudOn && cloud.isSignedIn()) || !key) return;
    const bits = store.getRecord("current", key).map(b => (b ? "1" : "0")).join("");
    cloud.streakSync(key, bits).then(() => { if (view === "chats") renderChats(); }).catch(() => { /* offline or SQL not run yet */ });
  }
  function streakPushRecent() { const t = todayKey(), y = C.dateKey(new Date(now().getTime() - 86400000)); streakPush(t); if (y >= C.getRanges().currentStart) streakPush(y); }
  function saveDay(vals) {
    const res = store.setRecord(view, selected, vals);
    if (!res.ok) toast(res.error);
    else if (view === "current") streakPush(selected);
    renderDayRows(); refreshAll(); syncSoon();
  }
  function closeDay() { $("dayModal").hidden = true; selected = null; renderCalendar(); }

  // ---------- small helpers ----------
  function toast(msg) {
    const t = $("toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 3200);
  }

  let confirmResolve = null;
  function confirmDialog(o) {
    return new Promise(resolve => {
      confirmResolve = resolve;
      $("confirmTitle").textContent = o.title;
      $("confirmText").textContent = o.message;
      $("confirmOk").textContent = o.ok || "OK";
      $("confirmCancel").textContent = o.cancel || "Cancel";
      $("confirmCancel").hidden = !!o.single;
      $("confirmModal").hidden = false;
    });
  }
  function closeConfirm(result) {
    $("confirmModal").hidden = true;
    const r = confirmResolve; confirmResolve = null;
    if (r) r(result);
  }

  const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  // iPhone: open the share sheet (choose "Save to Files"). Computer: normal download.
  async function saveFile(name, text, mime) {
    const blob = new Blob([text], { type: mime });
    if (isIOS()) {
      try {
        const file = new File([blob], name, { type: mime });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: name });
          return "shared";
        }
      } catch (e) { if (e && e.name === "AbortError") return "cancelled"; }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return "downloaded";
  }
  async function readFile(file) {
    if (file.text) return file.text();
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsText(file); });
  }
  const countPrayers = map => Object.keys(map).reduce((s, k) => s + map[k].split("").filter(c => c === "1").length, 0);
  const stamp = () => todayKey();
  const dayWord = n => fmtN(n) + (n === 1 ? " day" : " days");

  // ---------- Google Drive sync ----------
  const cloudConf = window.APP_CONFIG || {};
  const cloud = window.SalahCloud ? window.SalahCloud.createCloud({ url: cloudConf.supabaseUrl, anonKey: cloudConf.supabaseAnonKey, storage, fetchFn: (u, o) => window.fetch(u, o) }) : null;
  const cloudOn = !!(cloud && cloud.configured);       // online account feature switched on (config.js filled)
  const SKIP_KEY = "qaza-salah-account-skip-v1";
  let syncer = null, driveSyncer = null, accountSyncer = null;
  const accountMode = () => !!accountSyncer && syncer === accountSyncer;
  const stateText = state => ({ idle: "Connected", syncing: "Syncing...", synced: accountMode() ? "Saved online" : "Saved to Drive", offline: "Offline", error: "Sync problem" })[state] || "";
  const onDataChanged = () => { refreshAll(); if (!$("settingsModal").hidden) renderSettings(); };
  driveSyncer = window.SalahSync.createSync({
    store, habits, storage,
    fetchFn: (u, o) => window.fetch(u, o),
    onStatus: st => { if (syncer === driveSyncer) renderSyncStatus(st); },
    onDataChanged
  });
  if (cloudOn) accountSyncer = window.SalahSync.createSync({
    store, habits, storage, transport: cloud.transport, configKey: "qaza-salah-account-sync-v1",
    fetchFn: (u, o) => window.fetch(u, o),
    onStatus: st => { if (syncer === accountSyncer) renderSyncStatus(st); },
    onDataChanged
  });
  syncer = (cloudOn && cloud.isSignedIn() && accountSyncer.isConnected()) ? accountSyncer : driveSyncer;
  if (accountMode()) driveSyncer.pause();
  function renderSyncStatus(st) {
    const chip = $("syncChip");
    chip.hidden = st.state === "off";
    chip.textContent = "☁ " + stateText(st.state);
    chip.className = "sync-chip state-" + st.state;
    const box = accountMode() ? $("accountSyncText") : $("syncStatusText");
    if (box) {
      const last = st.lastSync ? " Last synced: " + new Date(st.lastSync).toLocaleString("en-GB") + "." : "";
      const wait = syncer && syncer.pending() ? " " + syncer.pending() + " change(s) waiting to be sent." : "";
      const problem = st.lastError && st.state !== "synced" ? " Last problem (" + new Date(st.lastError.at).toLocaleTimeString("en-GB") + "): " + st.lastError.message : "";
      box.textContent = (st.state === "error" || st.state === "offline" ? st.message : stateText(st.state)) + "." + last + wait + (st.state === "error" || st.state === "offline" ? "" : problem);
    }
  }
  const syncSoon = () => { if (syncer.isConnected()) syncer.schedule(); };

  // ---------- circles (friends) ----------
  let circlesTimer = null, circlesShown = false;
  function dotsHtml(m, shared) {
    if (!shared) return '<span class="dots"><small>private</small></span>';
    const on = n => (m || "").charAt(n) === "1";
    const done = [0, 1, 2, 3, 4].filter(on).length;
    return '<span class="dots">' + [0, 1, 2, 3, 4].map(i => '<i class="' + (on(i) ? "on" : "") + '" style="--c:' + COLORS[i] + '"></i>').join("") + '<small>' + done + '/5</small></span>';
  }
  let chatNew = {};
  const chatSeen = id => { try { return Number(storage.getItem("qaza-salah-chat-seen-" + id)) || 0; } catch (e) { return 0; } };
  async function renderCircles(quiet) {
    const list = $("circlesList");
    const signedIn = cloudOn && cloud.isSignedIn();
    $("circleJoinBtn").disabled = $("circleCreateBtn").disabled = !signedIn;
    if (!signedIn) {
      list.innerHTML = '<p class="circles-empty">Sign in to see your friends here.</p><button class="primary-btn" id="circlesSignIn">Sign in or create account</button>';
      $("circlesSignIn").addEventListener("click", openAccount);
      return;
    }
    if (!quiet || !circlesShown) list.innerHTML = '<p class="circles-empty">Loading...</p>';
    try {
      const day = todayKey();
      const [circles, status, latest] = await Promise.all([cloud.myCircles(), cloud.circleStatus(day), cloud.chatLatest().catch(() => [])]);
      chatNew = {}; (latest || []).forEach(x => { if (x.last_id > chatSeen(x.circle_id)) chatNew[x.circle_id] = true; });
      if (view !== "circles") return;
      circlesShown = true;
      if (!circles.length) { list.innerHTML = '<p class="circles-empty">You are not in a circle yet.<br>Create one and share its code with your friends, or join a friend\'s circle with their code.</p>'; return; }
      list.innerHTML = circles.map(c => {
        const rows = status.filter(x => x.circle_id === c.id).map(x =>
          '<div class="member-row' + (x.me ? " me" : "") + '"><b>' + esc(x.name) + (x.me ? " (You)" : "") + (x.owner ? ' <em class="admin-tag">Admin</em>' : "") + '</b>' + dotsHtml(x.m, x.shared) +
          (c.owner && !x.me ? '<button class="mem-remove" data-rm="' + esc(x.user_id) + '" data-circle="' + esc(c.id) + '" data-name="' + esc(x.name) + '" data-cname="' + esc(c.name) + '" aria-label="Remove ' + esc(x.name) + '">Remove</button>' : "") + '</div>').join("");
        return '<div class="circle-card"><div class="circle-top"><h3>' + esc(c.name) + '</h3><button class="circle-code" data-code="' + esc(c.code) + '" aria-label="Share the circle code">' + esc(c.code) + '</button></div>' +
          '<button class="chat-open" data-chat="' + esc(c.id) + '" data-name="' + esc(c.name) + '">💬 Chat' + (chatNew[c.id] ? ' <i class="chat-dot"></i>' : '') + '</button><p class="circle-meta">' + c.members + (c.members === 1 ? " member" : " members") + ' · today ' + longDate(day) + '</p>' + rows +
          '<div class="circle-foot">' + (c.owner ? '<button class="circle-act" data-rename="' + esc(c.id) + '" data-name="' + esc(c.name) + '">✎ Rename</button><button class="circle-act danger" data-del="' + esc(c.id) + '" data-name="' + esc(c.name) + '">Delete circle</button>' : "") +
          '<button class="circle-leave" data-leave="' + esc(c.id) + '" data-name="' + esc(c.name) + '">Leave circle</button></div></div>';
      }).join("");
    } catch (e) {
      if (view !== "circles") return;
      list.innerHTML = '<p class="circles-empty">' + esc(e.kind ? e.message : "Could not reach the server. Check your internet and press Refresh.") + '</p>';
    }
  }
  async function shareCode(code) {
    const text = "Join my circle on Sirat-e-Mustaqeem. Circle code: " + code;
    try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(text); toast("Code copied: " + code); } catch (e) { toast("Circle code: " + code); }
  }
  // one small input box used for: create circle, join circle, change name
  let inputGo = null;
  function openInput(o) {
    $("circleModalTitle").textContent = o.title; $("circleInput").placeholder = o.placeholder; $("circleInput").value = o.value || "";
    $("circleInput").setAttribute("autocapitalize", o.caps ? "characters" : "words");
    $("circleGo").textContent = o.button; $("circleError").hidden = true; inputGo = o.go; $("circleModal").hidden = false;
    setTimeout(() => $("circleInput").focus(), 50);
  }
  async function runInput() {
    const btn = $("circleGo"); btn.disabled = true; $("circleError").hidden = true;
    try { await inputGo($("circleInput").value.trim()); $("circleModal").hidden = true; }
    catch (e) { $("circleError").textContent = e.kind ? e.message : "Could not reach the server. Check your internet and try again."; $("circleError").hidden = false; }
    btn.disabled = false;
  }

  // ---------- online account ----------
  let accMode = "in";
  function setAccMode(m) {
    accMode = m;
    document.querySelectorAll("#accountTabs .seg-btn").forEach(b => b.classList.toggle("active", b.dataset.mode === m));
    $("accName").hidden = m !== "up"; $("accountTitle").textContent = m === "up" ? "Create account" : "Sign in";
    $("accGo").textContent = m === "up" ? "Create account" : "Sign in"; $("accError").hidden = true;
    $("accPass").setAttribute("autocomplete", m === "up" ? "new-password" : "current-password");
  }
  function openAccount() { if (!cloudOn) return; setAccMode("in"); $("accError").hidden = true; $("accountModal").hidden = false; }
  function closeAccount(skip) { $("accountModal").hidden = true; if (skip) { try { storage.setItem(SKIP_KEY, "1"); } catch (e) { /* ignore */ } } }
  function afterAccountChange() { applyName(); updateNav(); renderTd(); if (!(cloudOn && cloud.isSignedIn())) { cAdmin = false; tAdmin = false; } admAt = 0; refreshAdmin(); updateShareBtns(); refreshAll(); if (!$("settingsModal").hidden) renderSettings(); if (view === "circles") renderCircles(false); }
  async function accountGo() {
    const btn = $("accGo"); btn.disabled = true; $("accError").hidden = true;
    const r = accMode === "up" ? await cloud.signUp($("accName").value, $("accEmail").value, $("accPass").value) : await cloud.signIn($("accEmail").value, $("accPass").value);
    btn.disabled = false;
    if (!r.ok) { $("accError").textContent = r.error; $("accError").hidden = false; return; }
    $("accPass").value = "";
    driveSyncer.pause(); syncer = accountSyncer;           // from now on the online account is the one place records are saved
    closeAccount(false); afterAccountChange(); toast("Signed in. Saving your records online...");
    if (await pullRanges()) { location.reload(); return; }
    pushRanges();
    const res = await accountSyncer.connectAccount();
    if (!res.ok && !res.superseded) toast(res.error);
    else toast("Your records are saved online.");
    afterAccountChange();
  }
  async function accountSignOut() {
    const ok = await confirmDialog({ title: "Sign out?", message: "Records stay on this phone and in your online account. Sign in again any time.", ok: "Sign out" });
    if (!ok) return;
    cloud.signOut(); accountSyncer.disconnect();
    syncer = driveSyncer; driveSyncer.resume();
    if (driveSyncer.isConnected()) { store.markAllDirty(); habits.markAllDirty(); driveSyncer.syncNow(true); }   // Google Drive (if you had it) catches up
    try { storage.setItem(SKIP_KEY, "1"); } catch (e) { /* ignore */ }
    renderSyncStatus(syncer.getStatus()); afterAccountChange(); toast("Signed out.");
  }

  // ---------- settings ----------
  function renderSettings() {
    const c = store.dayCounts();
    $("settingsInfo").textContent = (accountMode() ? "Records are saved on this phone and in your online account. " : driveSyncer.isConnected() ? "Records are saved on this phone and in your Google Drive. " : "Records are saved on this device only. ") + "Qaza: " + dayWord(c.qaza) + " with records. Current: " + dayWord(c.current) + " with records. Habits: " + dayWord(habits.dayCount()) + " recorded." +
      (storageOk ? "" : " WARNING: this browser is blocking storage, so records will be lost when you close the app.") +
      (location.protocol === "file:" ? " NOTE: you opened this as a plain file. Chrome and Edge can lose recent changes in this mode. Download a backup now and use the app from the web address on your iPhone." : "");
    const on = driveSyncer.isConnected(), drive = !accountMode();
    $("driveHeading").hidden = !drive; $("syncOff").hidden = !drive || on; $("syncOn").hidden = !drive || !on;
    $("accountBox").hidden = !cloudOn;
    const signedIn = cloudOn && cloud.isSignedIn();
    $("accountOut").hidden = signedIn; $("accountIn").hidden = !signedIn;
    if (signedIn) {
      const u = cloud.getUser(), pr = cloud.getProfile() || {};
      $("accountWho").textContent = "Signed in as " + (pr.name || "(no name)") + " (" + (u.email || "") + ").";
      $("accShareTitle").textContent = pr.share_current === false ? "Friends cannot see my Current prayers (tap to allow)" : "Friends can see my Current prayers (tap to stop)";
    }
    if (on && drive || accountMode()) renderSyncStatus(syncer.getStatus());
    const snap = store.getSnapshotInfo();
    $("snapshotBtn").hidden = !snap;
    if (snap) $("snapshotInfo").textContent = "Safety copy made " + new Date(snap.createdAt).toLocaleString("en-GB") + " (" + snap.reason + ").";
  }
  function openSettings() { try { $("urNameInput").value = storage.getItem("qaza-salah-urdu-name") || ""; } catch (e) { /* ignore */ } renderSettings(); $("settingsModal").hidden = false; }
  function closeSettings() { $("settingsModal").hidden = true; }

  async function doBackup() {
    const r = await saveFile("qaza-salah-backup-" + stamp() + ".json", JSON.stringify(Object.assign(store.exportData(), { habits: habits.exportData() }), null, 2), "application/json");
    if (r !== "cancelled") toast(r === "shared" ? "Backup ready. Choose Save to Files." : "Backup file downloaded.");
  }
  async function doRestoreFile(file) {
    let obj;
    try { obj = JSON.parse(await readFile(file)); } catch (e) { await confirmDialog({ title: "Cannot read file", message: "This file is not a valid backup (.json).", ok: "OK", single: true }); return; }
    const v = store.validateBackup(obj);
    if (!v.ok) { await confirmDialog({ title: "Cannot restore", message: v.error, ok: "OK", single: true }); return; }
    const cur = store.dayCounts();
    const hv = obj && obj.habits ? habits.validate(obj.habits) : null;
    const hNote = hv && hv.ok ? " Daily Arc Challenge habits in the file (" + fmtN(Object.keys(hv.days).length) + " days) replace the current habits too; that part cannot be undone here (Drive keeps daily backups)." : "";
    const ok = await confirmDialog({
      title: "Replace all records?",
      message: "The backup has Qaza: " + fmtN(Object.keys(v.qaza).length) + " days (" + fmtN(countPrayers(v.qaza)) + " prayers) and Current: " + fmtN(Object.keys(v.current).length) + " days (" + fmtN(countPrayers(v.current)) + " prayers). " +
        "This replaces the records now on this device (Qaza " + fmtN(cur.qaza) + " days, Current " + fmtN(cur.current) + " days). A safety copy of Qaza and Current is saved first, so you can undo that part in Settings." + hNote,
      ok: "Replace records"
    });
    if (!ok) return;
    const res = store.restore(obj);
    if (!res.ok) { toast(res.error); return; }
    if (hv && hv.ok) { const hr = habits.importAll(obj.habits); if (!hr.ok) { toast("Prayer records restored, but habits could not be: " + hr.error); renderSettings(); refreshAll(); syncSoon(); return; } }
    toast("Backup restored."); renderSettings(); refreshAll(); syncSoon();
  }
  async function doCsvImport(file) {
    const parsed = store.parseCsv(await readFile(file));
    const plan = store.planImport(parsed.rows);
    const usable = plan.qaza.length + plan.current.length;
    if (!usable) {
      await confirmDialog({ title: "Nothing to import", message: "No rows had a date inside the Qaza range (" + longDate(C.getRanges().qazaStart) + " to " + longDate(C.getRanges().qazaEnd) + ") or the Current range (" + longDate(C.getRanges().currentStart) + " to today). Check that the first column is the date, written like 2010-03-21.", ok: "OK", single: true });
      return;
    }
    let msg = "Found " + fmtN(usable) + " dates from " + shortDate(plan.first) + " to " + shortDate(plan.last) + ": Qaza " + fmtN(plan.qaza.length) + " days, Current " + fmtN(plan.current.length) + " days. " +
      "This adds " + fmtN(plan.prayersToAdd) + " completed prayers. Nothing already completed is removed.";
    const skipped = plan.outOfRange + parsed.invalid;
    if (skipped) msg += " " + fmtN(skipped) + " rows will be skipped (date missing or outside both ranges).";
    if (parsed.ambiguous) msg += " Dates like 3/4/2010 were read as month/day. If that is wrong, cancel and format the date column as yyyy-mm-dd first.";
    const ok = await confirmDialog({ title: "Import these records?", message: msg, ok: "Import" });
    if (!ok) return;
    const res = store.applyImport(plan);
    if (!res.ok) { toast(res.error); return; }
    toast("Import finished."); renderSettings(); refreshAll(); syncSoon();
  }
  async function doCsvExport(tracker) {
    const r = await saveFile("qaza-salah-" + tracker + "-" + stamp() + ".csv", store.toCsv(tracker), "text/csv");
    if (r !== "cancelled") toast(r === "shared" ? "CSV ready. Choose Save to Files." : "CSV file downloaded.");
  }
  async function doSnapshotUndo() {
    const snap = store.getSnapshotInfo(); if (!snap) return;
    const ok = await confirmDialog({
      title: "Go back to the safety copy?",
      message: "This replaces the records now on this device with the copy made " + new Date(snap.createdAt).toLocaleString("en-GB") + ". Your present records are saved as a new safety copy first.",
      ok: "Go back"
    });
    if (!ok) return;
    const res = store.restore(snap.data);
    if (!res.ok) { toast(res.error); return; }
    toast("Safety copy restored."); renderSettings(); refreshAll(); syncSoon();
  }

  // ---------- events ----------
  function onCard(el, fn) {
    el.addEventListener("click", fn);
    el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); } });
  }
  onCard($("currentJump"), () => showView("current"));
  onCard($("qazaJump"), () => showView("qaza"));
  onCard($("habitsJump"), () => showView("habits"));
  $("prayerBars").addEventListener("click", () => showView("current"));
  $("habitPrev").addEventListener("click", () => shiftHabitDay(-1));
  $("habitNext").addEventListener("click", () => shiftHabitDay(1));
  $("habitTodayBtn").addEventListener("click", () => { habitDate = todayKey(); renderHabits(); });
  $("habitList").addEventListener("click", e => {
    const b = e.target.closest(".habit-row"); if (!b || b.disabled) return;
    const id = b.dataset.id, isDone = new Set(habits.doneIds(habitDate)).has(id);
    const r = habits.setDone(habitDate, id, !isDone);
    if (!r.ok) toast(r.error);
    renderHabits(); renderOverview(); syncSoon();
  });
  $("habitEditBtn").addEventListener("click", openHabitEditor);
  $("closeHabitModal").addEventListener("click", closeHabitEditor);
  $("habitModal").addEventListener("click", e => { if (e.target === $("habitModal")) closeHabitEditor(); });
  $("habitAddBtn").addEventListener("click", () => showHabitForm(null));
  $("habitCancel").addEventListener("click", hideHabitForm);
  $("habitSave").addEventListener("click", () => {
    const r = editingHabit ? habits.renameHabit(editingHabit, $("habitName").value) : habits.addHabit($("habitName").value, $("habitFri").checked);
    if (!r.ok) { toast(r.error); return; }
    hideHabitForm(); habitsChanged();
  });
  $("habitEditList").addEventListener("click", async e => {
    const b = e.target.closest("button[data-act]"); if (!b) return;
    const id = b.dataset.id, h = habits.editable(todayKey()).find(x => x.id === id); if (!h) return;
    if (b.dataset.act === "rename") { showHabitForm(id); return; }
    const ok = await confirmDialog({ title: "Remove this habit?", message: "\u201c" + h.name + "\u201d will not appear or count from today onwards. Past days keep the score they already had.", ok: "Remove" });
    if (!ok) return;
    const r = habits.removeHabit(id);
    if (!r.ok) toast(r.error); else habitsChanged();
  });
  document.querySelectorAll(".nav-item").forEach(b => b.addEventListener("click", () => { const t = b.dataset.tab; if (t === "qibla") openQibla(); else if (t === "settings") openSettings(); else showView(t); }));
  $("prevMonth").addEventListener("click", () => shiftMonth(-1));
  $("nextMonth").addEventListener("click", () => shiftMonth(1));
  $("todayBtn").addEventListener("click", () => {
    if (view === "qaza") cal.qaza = qazaStartMonth(); else if (view === "current") cal.current = C.activeCurrentMonth(todayKey());
    renderCalendar();
  });

  $("closeModal").addEventListener("click", closeDay);
  $("dayModal").addEventListener("click", e => { if (e.target === $("dayModal")) closeDay(); });
  $("prayerList").addEventListener("change", e => {
    const i = e.target && e.target.dataset ? e.target.dataset.index : undefined;
    if (i === undefined || selected === null) return;
    const vals = store.getRecord(view, selected); vals[Number(i)] = e.target.checked;
    saveDay(vals);
  });
  $("markAll").addEventListener("click", () => { if (selected) saveDay([true, true, true, true, true]); });
  $("clearDay").addEventListener("click", async () => {
    if (!selected) return;
    if (!store.getRecord(view, selected).some(Boolean)) return;
    const key = selected;
    const ok = await confirmDialog({ title: "Clear this date?", message: "All completed prayers on " + longDate(key) + " will be cleared.", ok: "Clear date" });
    if (ok && selected === key) saveDay([false, false, false, false, false]);
  });

  $("settingsBtn").addEventListener("click", openSettings);
  $("closeSettings").addEventListener("click", closeSettings);
  $("settingsModal").addEventListener("click", e => { if (e.target === $("settingsModal")) closeSettings(); });
  $("backupBtn").addEventListener("click", doBackup);
  $("restoreBtn").addEventListener("click", () => { $("restoreFile").value = ""; $("restoreFile").click(); });
  $("restoreFile").addEventListener("change", e => { const f = e.target.files[0]; if (f) doRestoreFile(f); });
  $("csvImportBtn").addEventListener("click", () => { $("csvFile").value = ""; $("csvFile").click(); });
  $("csvFile").addEventListener("change", e => { const f = e.target.files[0]; if (f) doCsvImport(f); });
  $("csvQazaBtn").addEventListener("click", () => doCsvExport("qaza"));
  $("csvCurrentBtn").addEventListener("click", () => doCsvExport("current"));
  $("snapshotBtn").addEventListener("click", doSnapshotUndo);
  $("syncConnectBtn").addEventListener("click", async () => {
    const btn = $("syncConnectBtn"); btn.disabled = true; toast("Connecting...");
    const r = await syncer.connect($("syncLink").value, $("syncSecret").value);
    btn.disabled = false;
    if (!r.ok) { await confirmDialog({ title: "Could not connect", message: r.error, ok: "OK", single: true }); }
    else { $("syncLink").value = ""; $("syncSecret").value = ""; toast("Connected. Your records are now saved to Google Drive."); refreshAll(); }
    renderSettings();
  });
  $("syncNowBtn").addEventListener("click", async () => {
    const r = await syncer.syncNow(true);          // true = start fresh even if an old attempt looks stuck
    if (!r.superseded) toast(r.ok ? "Synced with Google Drive." : r.error);
    renderSettings();
  });
  $("syncCheckBtn").addEventListener("click", async () => {
    const btn = $("syncCheckBtn"); btn.disabled = true; toast("Checking... (up to 1 minute)");
    let res;
    try { res = await syncer.diagnose(); } catch (e) { res = { ok: false, steps: [{ ok: false, title: "Check", detail: String(e && e.message || e) }] }; }
    btn.disabled = false;
    const lines = res.steps.map(st => (st.ok ? "\u2713 " : "\u2717 ") + st.title + ": " + st.detail);
    await confirmDialog({ title: res.ok ? "Connection is fine" : "Problem found", message: lines.join("\n\n") + (res.ok ? "\n\nPress Sync now once, then the chip should say Saved to Drive." : ""), ok: "OK", single: true });
    renderSettings();
  });
  $("syncCodeBtn").addEventListener("click", async () => {
    const box = $("syncCodeBox"); box.value = syncer.makeCode(); box.hidden = false; box.focus(); box.select();
    try { await navigator.clipboard.writeText(box.value); toast("Connection code copied."); } catch (e) { toast("Touch and hold the code, then Copy."); }
  });
  $("syncDisconnectBtn").addEventListener("click", async () => {
    const ok = await confirmDialog({ title: "Disconnect from Google Drive?", message: "Records on this phone and in Drive both stay. New changes will no longer be sent to Drive until you connect again.", ok: "Disconnect" });
    if (!ok) return;
    syncer.disconnect(); $("syncCodeBox").hidden = true; $("syncCodeBox").value = ""; toast("Disconnected."); renderSettings();
  });
  // online account + circles
  document.querySelectorAll("#accountTabs .seg-btn").forEach(b => b.addEventListener("click", () => setAccMode(b.dataset.mode)));
  $("accGo").addEventListener("click", accountGo);
  $("accPass").addEventListener("keydown", e => { if (e.key === "Enter") accountGo(); });
  $("accSkip").addEventListener("click", () => closeAccount(true));
  $("accountClose").addEventListener("click", () => closeAccount(true));
  $("accountOpenBtn").addEventListener("click", () => { closeSettings(); openAccount(); });
  $("accOutBtn").addEventListener("click", accountSignOut);
  $("accNameBtn").addEventListener("click", () => openInput({ title: "Change my name", placeholder: "Your name", button: "Save", value: (cloud.getProfile() || {}).name || "",
    go: async v => { if (!v) throw new Error("Please type your name."); await cloud.saveProfile({ name: v }); applyName(); renderSettings(); toast("Name saved."); } }));
  $("accShareBtn").addEventListener("click", async () => {
    const cur = (cloud.getProfile() || {}).share_current !== false;
    try { await cloud.saveProfile({ share_current: !cur }); toast(!cur ? "Friends can see your Current prayers." : "Friends can no longer see your Current prayers."); } catch (e) { toast(e.kind ? e.message : "Could not reach the server."); }
    renderSettings();
  });
  $("accSyncNowBtn").addEventListener("click", async () => {
    const r = await accountSyncer.syncNow(true);
    if (!r.superseded) toast(r.ok ? "Saved online." : r.error);
    renderSettings();
  });
  $("accCheckBtn").addEventListener("click", async () => {
    const btn = $("accCheckBtn"); btn.disabled = true; toast("Checking...");
    let res; try { res = await accountSyncer.diagnose(); } catch (e) { res = { ok: false, steps: [{ ok: false, title: "Check", detail: String(e && e.message || e) }] }; }
    btn.disabled = false;
    const lines = res.steps.map(st => (st.ok ? "\u2713 " : "\u2717 ") + st.title + ": " + st.detail);
    await confirmDialog({ title: res.ok ? "Connection is fine" : "Problem found", message: lines.join("\n\n"), ok: "OK", single: true });
    renderSettings();
  });
  $("circlesRefresh").addEventListener("click", () => renderCircles(false));
  $("circleCreateBtn").addEventListener("click", () => openInput({ title: "Create circle", placeholder: "Circle name, e.g. Dost", button: "Create",
    go: async v => { if (!v) throw new Error("Please type a name for the circle."); const c = await cloud.createCircle(v); toast("Circle created. Code: " + c.code); renderCircles(false); } }));
  $("circleJoinBtn").addEventListener("click", () => openInput({ title: "Join with code", placeholder: "6-letter code", button: "Join", caps: true,
    go: async v => { if (!v) throw new Error("Please type the 6-letter code."); const c = await cloud.joinCircle(v); toast("Joined " + c.name + "."); renderCircles(false); } }));
  $("circleGo").addEventListener("click", runInput);
  $("circleInput").addEventListener("keydown", e => { if (e.key === "Enter") runInput(); });
  $("circleClose").addEventListener("click", () => { $("circleModal").hidden = true; });
  $("circlesList").addEventListener("click", async e => {
    const code = e.target.closest("[data-code]"), leave = e.target.closest("[data-leave]"), chat = e.target.closest("[data-chat]");
    const ren = e.target.closest("[data-rename]"), del = e.target.closest("[data-del]"), rm = e.target.closest("[data-rm]");
    if (chat) { openChat("circle", chat.dataset.chat, chat.dataset.name); return; }
    if (ren) { openInput({ title: "Rename circle", placeholder: "Circle name", button: "Save", value: ren.dataset.name,
      go: async v => { if (!v) throw new Error("Please type a name for the circle."); await cloud.circleRename(ren.dataset.rename, v); toast("Circle renamed."); renderCircles(false); } }); return; }
    if (del) {
      const ok = await confirmDialog({ title: "Delete this circle?", message: del.dataset.name + " will be deleted for everybody, with its group chat. This cannot be undone.", ok: "Delete" });
      if (!ok) return;
      try { await cloud.circleDelete(del.dataset.del); toast("Circle deleted."); } catch (err) { toast(err.kind ? err.message : "Could not reach the server."); }
      renderCircles(false); return;
    }
    if (rm) {
      const ok = await confirmDialog({ title: "Remove " + rm.dataset.name + "?", message: rm.dataset.name + " will no longer be in " + rm.dataset.cname + ". They can join again with the code.", ok: "Remove" });
      if (!ok) return;
      try { await cloud.circleRemoveMember(rm.dataset.circle, rm.dataset.rm); toast("Removed."); } catch (err) { toast(err.kind ? err.message : "Could not reach the server."); }
      renderCircles(false); return;
    }
    if (code) shareCode(code.dataset.code);
    else if (leave) {
      const ok = await confirmDialog({ title: "Leave this circle?", message: "You will no longer see " + leave.dataset.name + " and they will no longer see you.", ok: "Leave" });
      if (!ok) return;
      try { await cloud.leaveCircle(leave.dataset.leave); toast("You left the circle."); } catch (err) { toast(err.kind ? err.message : "Could not reach the server."); }
      renderCircles(false);
    }
  });
  $("confirmOk").addEventListener("click", () => closeConfirm(true));
  $("confirmCancel").addEventListener("click", () => closeConfirm(false));
  $("confirmModal").addEventListener("click", e => { if (e.target === $("confirmModal")) closeConfirm(false); });

  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (!$("confirmModal").hidden) closeConfirm(false);
    else if (!$("tasEditModal").hidden) $("tasEditModal").hidden = true;
    else if (!$("tasbihModal").hidden) closeTasbih();
    else if (!$("logoModal").hidden) $("logoModal").hidden = true;
    else if (!$("aodModal").hidden) closeAod();
    else if (!$("qiblaModal").hidden) closeQibla();
    else if (!$("notifModal").hidden) $("notifModal").hidden = true;
    else if (!$("circleModal").hidden) $("circleModal").hidden = true;
    else if (!$("accountModal").hidden) closeAccount(true);
    else if (!$("settingsModal").hidden) closeSettings();
    else if (!$("habitModal").hidden) closeHabitEditor();
    else if (!$("dayModal").hidden) closeDay();
    else if (view === "quran" && !$("qReader").hidden) $("qBack").click();
  });

  // New day (or coming back to the app): update the month title, today ring and totals.
  function checkNewDay() {
    const k = todayKey();
    if (k !== lastDay) {
      const habitsWasToday = habitDate === lastDay;
      lastDay = k;
      if (typeof loadAyahOfDay === "function") { loadAyahOfDay(); renderTasOverview(); }
      if (habitsWasToday) habitDate = k;
      if (view === "current") cal.current = C.activeCurrentMonth(k);
      refreshAll();
    }
  }
  function syncIfStale() {
    const st = syncer.getStatus();
    if (syncer.isConnected() && !syncer.isRunning() && (Date.now() - (st.lastSync || 0) > 15000 || syncer.pending() > 0)) syncer.syncNow();
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { checkNewDay(); syncIfStale(); } });
  window.addEventListener("online", () => { if (syncer.isConnected()) syncer.syncNow(); });
  $("syncChip").addEventListener("click", openSettings);
  setInterval(() => { checkNewDay(); if (!document.hidden) syncIfStale(); if (!document.hidden && view === "circles" && cloudOn && cloud.isSignedIn()) renderCircles(true); }, 60000);

  // ---------- prayer times + Qibla ----------
  const ST = window.SalahTimes;
  // ---- Fiqh: Hanafi or Jafria (changes the prayer times, azaan time and countdown) ----
  const FIQH_KEY = "qaza-salah-fiqh-v1";
  const FIQH_NOTE = {
    hanafi: "Calculated on your phone (Karachi method, Hanafi Asr). Mosque timetables can differ by a minute or two.",
    jafria: "Calculated on your phone (Jafria: Fajr 16°, Maghrib 4° after sunset, Isha 14°, Asr shadow x1). Mosque timetables can differ by a minute or two."
  };
  try { const f = storage.getItem(FIQH_KEY); if (f) ST.setFiqh(f); } catch (e) { /* Hanafi */ }
  function paintFiqh() {
    const f = ST.getFiqh();
    document.querySelectorAll("#fiqhModes [data-f]").forEach(b => b.classList.toggle("on", b.dataset.f === f));
    if ($("timesMethodNote")) $("timesMethodNote").textContent = FIQH_NOTE[f] || FIQH_NOTE.hanafi;
  }
  // tell the server which fiqh this person follows, so notifications come at the right time (ignored quietly if offline)
  function syncFiqh() { try { if (typeof cloudOn !== "undefined" && cloudOn && cloud.isSignedIn() && cloud.pushFiqh) { const r = cloud.pushFiqh(ST.getFiqh()); if (r && r.catch) r.catch(() => {}); } } catch (e) { /* ignore */ } }
  function setFiqhChoice(f) {
    ST.setFiqh(f); try { storage.setItem(FIQH_KEY, ST.getFiqh()); } catch (e) { /* ignore */ }
    paintFiqh(); syncFiqh(); renderTimes(); renderHijri();
    toast((ST.getFiqh() === "jafria" ? "Jafria" : "Hanafi") + " fiqh ke auqaat lag gaye");
  }
  $("fiqhModes").addEventListener("click", e => { const b = e.target.closest("[data-f]"); if (b) setFiqhChoice(b.dataset.f); });
  // ---- language of the menus and labels ----
  function paintLang() { const g = I18N.getLang(); document.querySelectorAll(".lang-bar [data-l]").forEach(b => b.classList.toggle("on", b.dataset.l === g)); }
  document.addEventListener("click", e => { const b = e.target.closest(".lang-bar [data-l]"); if (b) { I18N.setLang(b.dataset.l); paintLang(); } });
  I18N.onChange(() => { paintLang(); try { renderTimes(); renderSndBtn(); renderHijri(); } catch (e) { /* ignore */ } });
  paintLang();
  paintFiqh();
  const TNAMES = { fajr: "Fajr", sunrise: "Sunrise", zuhr: "Zuhr", asr: "Asr", maghrib: "Maghrib", isha: "Isha" };
  const TCOLOR = { fajr: COLORS[0], zuhr: COLORS[1], asr: COLORS[2], maghrib: COLORS[3], isha: COLORS[4] };
  // ---- arc card on Overview: sun travels along the arc of the prayer that is running now ----
  const UR_PN = { fajr: "فجر", zuhr: "ظہر", asr: "عصر", maghrib: "مغرب", isha: "عشاء" };
  function prayerWindow() {
    const n = ST.nowPlace(), pp = n.key.split("-").map(Number), t = ST.times(pp[0], pp[1], pp[2]), h = n.hours;
    let name, s, e, running = true;
    if (h < t.fajr) { const yk = ST.addDays(n.key, -1).split("-").map(Number); name = "isha"; s = ST.times(yk[0], yk[1], yk[2]).isha - 24; e = t.fajr; }
    else if (h < t.sunrise) { name = "fajr"; s = t.fajr; e = t.sunrise; }
    else if (h < t.zuhr) { name = "zuhr"; s = t.sunrise; e = t.zuhr; running = false; }
    else if (h < t.asr) { name = "zuhr"; s = t.zuhr; e = t.asr; }
    else if (h < t.maghrib) { name = "asr"; s = t.asr; e = t.maghrib; }
    else if (h < t.isha) { name = "maghrib"; s = t.maghrib; e = t.isha; }
    else { const tk = ST.addDays(n.key, 1).split("-").map(Number); name = "isha"; s = t.isha; e = ST.times(tk[0], tk[1], tk[2]).fajr + 24; }
    return { name, s, e, h, running, t };
  }
  const arcPt = f => [170 - 140 * Math.cos(Math.PI * f), 118 - 104 * Math.sin(Math.PI * f)];
  const arcPath = (f0, f1) => { let d = ""; const N = Math.max(2, Math.ceil((f1 - f0) * 48)); for (let i = 0; i <= N; i++) { const p = arcPt(f0 + (f1 - f0) * i / N); d += (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); } return d; };
  const fmtLeft = hrs => { const s = Math.max(0, Math.floor(hrs * 3600)), H = Math.floor(s / 3600), M = Math.floor(s % 3600 / 60), S = s % 60; return H > 0 ? H + "h " + M + "m" : M + "m " + String(S).padStart(2, "0") + "s"; };
  function renderArc() {
    if (!$("arcCard")) return;
    const w = prayerWindow(), f = Math.max(0, Math.min(1, (w.h - w.s) / (w.e - w.s))), p = arcPt(f);
    $("arcDone").setAttribute("d", f > 0.002 ? arcPath(0, f) : ""); $("arcRest").setAttribute("d", f < 0.998 ? arcPath(f, 1) : "");
    $("arcSun").setAttribute("cx", p[0].toFixed(1)); $("arcSun").setAttribute("cy", p[1].toFixed(1)); $("arcGlow").setAttribute("cx", p[0].toFixed(1)); $("arcGlow").setAttribute("cy", p[1].toFixed(1));
    const nm = TNAMES[w.name];
    const lg = window.I18N ? I18N.getLang() : "en", NXT = { en: "NEXT", ru: "AGLI", ur: "اگلی" }, pn = lg === "ur" ? UR_PN[w.name] : L(nm).toUpperCase();
    $("arcName").textContent = (w.running ? "" : NXT[lg] + " · ") + pn;
    $("arcLeft").textContent = fmtLeft(w.e - w.h);
    const SUBS = { en: [" time ends in", " time starts in"], ru: [" ka waqt khatam hone mein", " ka waqt shuru hone mein"], ur: [" کا وقت ختم ہونے میں", " کا وقت شروع ہونے میں"] };
    $("arcSub").textContent = L(nm) + SUBS[lg][w.running ? 0 : 1];
    const rec = store.getRecord("current", todayKey()), FR = ["fajr", "zuhr", "asr", "maghrib", "isha"];
    $("arcRow").innerHTML = FR.map((k, i) => '<span class="arc-t' + (w.running && k === w.name ? " cur" : "") + '"><small>' + TNAMES[k] + '</small><b>' + ST.fmt(w.t[k]).replace(/ (AM|PM)/, "") + '</b><i class="arc-dot' + (rec[i] ? " ok" : "") + '">' + (rec[i] ? "✓" : "") + '</i></span>').join("");
    const sn = Number($("streakNow").textContent) || 0; $("arcStreak").textContent = sn + " din lagataar";
  }
  $("arcRow").addEventListener("click", () => showView("current"));
  $("arcStreak").addEventListener("click", () => showView("namaz"));
  function renderNzNext() {
    if (!$("nzNext")) return;
    const n = ST.next(), m = Math.max(0, Math.round(n.left / 60));
    $("nzName").textContent = L(TNAMES[n.name]) + " · " + ST.fmt(n.at).replace(/ (AM|PM)/, " $1");
    $("nzLeft").textContent = (m >= 60 ? Math.floor(m / 60) + "h " : "") + (m % 60) + "m baqi";
    const cur = view === "current"; $("nzNext").hidden = !cur; $("prevBtn").hidden = !cur;
    $("nzSwitchTxt").textContent = cur ? "Qaza Tracker · قضا نمازیں" : "Current Namaz · آج کی نماز";
  }
  // ---- Track previous namaz (Current): add old regular prayers for a date range ----
  const pvChecks = () => [...document.querySelectorAll("#pvPrayers input")].map(x => x.checked);
  function pvMsg(en, ur, ok) { const m = $("pvMsg"); m.innerHTML = esc(en) + (ur ? '<br><span lang="ur" dir="rtl">' + esc(ur) + '</span>' : ""); m.classList.toggle("ok", !!ok); m.hidden = false; }
  function openPrev() {
    const r = C.getRanges(), t = todayKey();
    $("pvFrom").min = r.currentStart; $("pvFrom").max = t; $("pvTo").min = r.currentStart; $("pvTo").max = t;
    $("pvFrom").value = ""; $("pvTo").value = t; document.querySelectorAll("#pvPrayers input").forEach(x => { x.checked = false; });
    $("pvInfo").textContent = "Current tracker starts on " + longDate(r.currentStart) + ". Us se pehle ki namazein add karni hon to \"Qaza\" mein \"Change my Qaza dates\" se Qaza ki end date pehle ki karo.";
    $("pvMsg").hidden = true; $("prevModal").hidden = false;
  }
  function applyPrev() {
    const f = $("pvFrom").value, to = $("pvTo").value, r = C.getRanges(), t = todayKey(), on = pvChecks();
    if (!wzDate(f) || !wzDate(to)) return pvMsg("Please choose both dates.", "براہ کرم دونوں تاریخیں منتخب کریں۔");
    if (f > to) return pvMsg("The 'from' date must be before the 'to' date.", "شروع کی تاریخ آخری تاریخ سے پہلے ہونی چاہیے۔");
    if (f < r.currentStart) return pvMsg("Current tracker starts on " + longDate(r.currentStart) + ". Choose a date from then, or move your Qaza end date earlier.", "کرنٹ ٹریکر " + longDate(r.currentStart) + " سے شروع ہوتا ہے۔");
    if (to > t) return pvMsg("The 'to' date cannot be in the future.", "آخری تاریخ آنے والے دن کی نہیں ہو سکتی۔");
    if (!on.some(Boolean)) return pvMsg("Tick at least one prayer.", "کم از کم ایک نماز پر نشان لگائیں۔");
    let days = 0, bad = 0;
    for (let k = f; k <= to; k = wzNextDay(k)) {
      const rec = store.getRecord("current", k).slice(); on.forEach((v, i) => { if (v) rec[i] = true; });
      const res = store.setRecord("current", k, rec); if (res.ok) days++; else bad++;
    }
    cal.current = { year: Number(f.slice(0, 4)), month: Number(f.slice(5, 7)) - 1 };
    refreshAll();
    if (bad) return pvMsg("Some days could not be saved (" + bad + ").", "");
    pvMsg(days + " days updated ✓", "ہو گیا ✓", true); toast(days + " din ki namazein add ho gayin");
  }
  $("prevBtn").addEventListener("click", openPrev);
  $("pvClose").addEventListener("click", () => { $("prevModal").hidden = true; }); $("pvCancel").addEventListener("click", () => { $("prevModal").hidden = true; });
  $("pvSave").addEventListener("click", applyPrev);
  $("nzSwitch").addEventListener("click", () => showView(view === "current" ? "qaza" : "current"));
  function renderTimes() {
    renderArc(); renderNzNext();
    const n = ST.next(), cur = ST.current();
    $("timesNext").textContent = TNAMES[n.name] + (n.tomorrow ? " (tomorrow)" : "");
    $("timesCount").textContent = "in " + ST.countdown(n.left);
    $("timesList").innerHTML = ST.ORDER.map(k =>
      '<div class="time-row' + (k === "sunrise" ? " sun" : "") + (k === cur ? " now" : "") + (k === n.name && !n.tomorrow ? " next" : "") + '" style="--p:' + (TCOLOR[k] || "#c9d2d8") + '"><span class="l"><i></i>' + TNAMES[k] + '</span><span class="t">' + ST.fmt(n.today[k]) + '</span></div>').join("");
  }
  let heading = null, compassOn = false;
  const QPOS_KEY = "qaza-salah-qibla-pos-v1";
  let qPlace = null, qPlaceName = "LAHORE";
  try { const p = JSON.parse(storage.getItem(QPOS_KEY) || "null"); if (p && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180) { qPlace = { lat: p.lat, lng: p.lng }; qPlaceName = "YOUR PLACE"; } } catch (e) { /* Lahore */ }
  const kmToKaaba = p => { const R = 6371, r = Math.PI / 180, dl = (39.8262 - p.lng) * r, d1 = (21.4225 - p.lat) * r; const x = Math.sin(d1 / 2) ** 2 + Math.cos(p.lat * r) * Math.cos(21.4225 * r) * Math.sin(dl / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
  function paintQiblaPlace() {
    const p = qPlace || ST.PLACE;
    $("qiblaPlace").textContent = "QIBLA · " + (qPlace ? Math.abs(qPlace.lat).toFixed(2) + (qPlace.lat >= 0 ? "°N " : "°S ") + Math.abs(qPlace.lng).toFixed(2) + (qPlace.lng >= 0 ? "°E" : "°W") : "LAHORE");
    $("qiblaDist").textContent = "Kaaba is about " + fmtN(Math.round(kmToKaaba(p))) + " km from here";
  }
  function locateQibla() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(pos => {
      qPlace = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      try { storage.setItem(QPOS_KEY, JSON.stringify(qPlace)); } catch (e) { /* ignore */ }
      drawCompass();
    }, () => { if (!qPlace) $("qiblaDist").textContent += " (location is off, so Lahore is used: allow Location for this app for your exact Qibla)"; }, { enableHighAccuracy: false, timeout: 9000, maximumAge: 6 * 3600 * 1000 });
  }
  function drawCompass() {
    paintQiblaPlace();
    const q = ST.qibla(qPlace || undefined);
    $("qiblaDeg").textContent = "Qibla is " + q.toFixed(0) + "° from North" + (heading === null ? "" : " · you face " + Math.round(heading) + "°");
    $("compassDial").style.transform = "rotate(" + (heading === null ? 0 : -heading) + "deg)";
    $("qPivot").style.transform = "rotate(" + q + "deg)";
    const aligned = heading !== null && Math.abs(((q - heading + 540) % 360) - 180) <= 4;
    $("compass").classList.toggle("aligned", aligned);
    if (aligned) $("qiblaDeg").textContent = "✓ Aap Qibla ki taraf hain";
  }
  function onOrient(e) {
    let h = null;
    if (typeof e.webkitCompassHeading === "number") h = e.webkitCompassHeading;           // iPhone
    else if (e.absolute && typeof e.alpha === "number") h = (360 - e.alpha) % 360;          // Android
    if (h !== null && !isNaN(h)) { heading = h; drawCompass(); }
  }
  async function startCompass() {
    try {
      const D = window.DeviceOrientationEvent;
      if (D && typeof D.requestPermission === "function") {
        const r = await D.requestPermission();
        if (r !== "granted") { $("qiblaInfo").textContent = "Compass permission was not given. Qibla is still shown from North. To allow it: close the app, open it again, tap Start compass and choose Allow."; return; }
      }
      if (!compassOn) {
        compassOn = true;
        window.addEventListener("deviceorientationabsolute", onOrient, true);
        window.addEventListener("deviceorientation", onOrient, true);
      }
      $("qiblaStart").textContent = "Compass is on";
      setTimeout(() => { if (heading === null) $("qiblaInfo").textContent = "This phone is not giving compass readings. Use the number above: face North, then turn to the Qibla angle."; }, 3000);
    } catch (e) { $("qiblaInfo").textContent = "The compass could not start on this phone. Use the number above: face North, then turn to the Qibla angle."; }
  }
  function openQibla() { drawCompass(); $("qiblaModal").hidden = false; locateQibla(); }
  function closeQibla() { $("qiblaModal").hidden = true; }
  $("qiblaBtn").addEventListener("click", openQibla);
  $("qiblaClose").addEventListener("click", closeQibla);
  $("qiblaClose2").addEventListener("click", closeQibla);
  $("qiblaStart").addEventListener("click", startCompass);
  $("qiblaModal").addEventListener("click", e => { if (e.target === $("qiblaModal")) closeQibla(); });
  setInterval(() => { if (!document.hidden && view === "overview") renderTimes(); }, 1000);
  setInterval(() => { if (!document.hidden) renderHijri(); }, 60000);

  // ---------- streak, weekly report, Hijri ----------
  const SI = window.SalahInsights, HKEY = "qaza-salah-hijri-adjust";
  // The Hijri date correction (-1 / 0 / +1) is set ONLY by the app admin and is the same for everybody (saved online as shared content "hijri").
  const HKEY_G = "qaza-salah-hijri-global-v1";
  const okAdj = v => (v === -1 || v === 1 ? v : 0);
  let HADJ = 0; try { HADJ = okAdj(Number(storage.getItem(HKEY_G))); } catch (e) { HADJ = 0; }
  const getAdj = () => HADJ;
  function paintHijriAdmin() { const on = isAdm(); if ($("hijriMinus")) { $("hijriMinus").hidden = !on; $("hijriPlus").hidden = !on; } }
  async function loadHijriAdj() {
    if (typeof cloudOn === "undefined" || !cloudOn) return;
    try {
      const l = await cloud.contentList("hijri"), r = Array.isArray(l) && l.find(x => x && x.id === "adjust" && !x.removed);
      const v = okAdj(r && r.data ? Number(r.data.adj) : 0);
      if (v !== HADJ) { HADJ = v; try { storage.setItem(HKEY_G, String(v)); } catch (e) { /* ignore */ } renderHijri(); }
    } catch (e) { /* offline or SQL not run yet: keep the saved value */ }
  }
  const UR_DIG = "۰۱۲۳۴۵۶۷۸۹", urNum = n => String(n).replace(/\d/g, d => UR_DIG[d]);
  const UR_HMONTH = ["محرم", "صفر", "ربیع الاول", "ربیع الثانی", "جمادی الاول", "جمادی الثانی", "رجب", "شعبان", "رمضان", "شوال", "ذوالقعدہ", "ذوالحجہ"];
  const UR_MONTH = ["جنوری", "فروری", "مارچ", "اپریل", "مئی", "جون", "جولائی", "اگست", "ستمبر", "اکتوبر", "نومبر", "دسمبر"];
  const UR_WD = ["اتوار", "پیر", "منگل", "بدھ", "جمعرات", "جمعہ", "ہفتہ"];
  const EN_MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function renderHijri() {
    const n = ST.nowPlace(), t = ST.times(Number(n.key.slice(0, 4)), Number(n.key.slice(5, 7)), Number(n.key.slice(8, 10)));
    $("dateEn").textContent = Number(n.key.slice(8, 10)) + " " + EN_MONTH[Number(n.key.slice(5, 7)) - 1] + " " + n.key.slice(0, 4);
    $("dateUr").textContent = urNum(Number(n.key.slice(8, 10))) + " " + UR_MONTH[Number(n.key.slice(5, 7)) - 1] + " " + urNum(n.key.slice(0, 4));
    const h = SI.hijri(n.key, getAdj(), n.hours >= t.maghrib);
    const isAdmin = isAdm();   // only the admin sees the correction mark
    $("hijriText").textContent = h ? urNum(h.day) + " " + UR_HMONTH[h.m - 1] + " " + urNum(h.year) + (isAdmin && getAdj() ? " (" + (getAdj() > 0 ? "+۱" : "-۱") + ")" : "") : "";
    paintHijriAdmin();
  }
  async function nudgeHijri(d) {
    if (!isAdm()) return;
    const old = HADJ, v = Math.max(-1, Math.min(1, old + d)); if (v === old) return;
    HADJ = v; try { storage.setItem(HKEY_G, String(v)); } catch (e) { /* ignore */ } renderHijri();
    if (cloudOn && cloud.isSignedIn()) {
      try { await cloud.contentSave("hijri", "adjust", { adj: v }); toast("Hijri date sab ke liye badal gayi."); }
      catch (e) { HADJ = old; try { storage.setItem(HKEY_G, String(old)); } catch (e2) { /* ignore */ } renderHijri(); toast(e && e.kind ? e.message : "Save nahi hua. Internet check karo."); }
    }
  }
  $("streakStrip").addEventListener("click", () => { const open = $("weekPanel").hidden; $("weekPanel").hidden = !open; $("streakStrip").setAttribute("aria-expanded", String(open)); });
  function renderInsights() {
    const get = k => store.getRecord("current", k), t = todayKey();
    const st = SI.streaks(get, t), w = SI.week(get, t);
    $("streakNow").textContent = st.current; $("streakBest").textContent = st.best; $("weekPct").textContent = Math.round(w.pct) + "%";
    $("weekBars").innerHTML = NAMES.map((nm, i) => '<span class="wk-row"><span class="wk-name">' + nm + '</span><span class="wk-track"><i style="width:' + w.perPct[i] + '%;background:' + COLORS[i] + '"></i></span><span class="wk-count">' + w.per[i] + '/' + w.days + '</span></span>').join("");
    $("weekNote").textContent = w.days && w.done ? "Strongest: " + NAMES[w.strongest] + ". Needs the most care: " + NAMES[w.weakest] + "." : "Tick your Current prayers and your streak and weekly report will appear here.";
  }
  $("hijriMinus").addEventListener("click", () => nudgeHijri(-1));
  $("hijriPlus").addEventListener("click", () => nudgeHijri(1));

  // ---------- tasbeeh library ----------
  const TLIB_KEY = "qaza-salah-tasbeeh-lib-v1", TCNT_KEY = "qaza-salah-tasbeeh-counts-v1";
  const SLOTS = { daily: "Daily", morning: "Morning", evening: "Evening", after_fajr: "After Fajr", after_zuhr: "After Zuhr", after_asr: "After Asr", after_maghrib: "After Maghrib", after_isha: "After Isha", after_prayer: "After every prayer", bedtime: "Before sleeping", weekday: "Special day" };
  const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const WD_UR = ["اتوار", "پیر", "منگل", "بدھ", "جمعرات", "جمعہ", "ہفتہ"];
  const B = n => "00000000-0000-4000-8000-00000000000" + n;
  const BUILTIN = [   // shown until the online list arrives (same as the first 5 in the database)
    { id: B(1), title: "SubhanAllah wa bihamdihi", ar: "سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ", ur: "اللہ پاک ہے اور اسی کی تعریف ہے۔", en: "Glory be to Allah, and praise is His.", ctx: "حدیث: جس نے دن میں سو مرتبہ \"سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ\" کہا، اس کے گناہ معاف کر دیے جاتے ہیں، چاہے سمندر کی جھاگ کے برابر ہوں۔ (بخاری، مسلم)", slot: "daily", weekday: null, target: 100 },
    { id: B(2), title: "SubhanAllahi wa bihamdihi, SubhanAllahil Azeem", ar: "سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ، سُبْحَانَ اللّٰهِ الْعَظِيمِ", ur: "اللہ پاک ہے اور اسی کی تعریف ہے، عظمت والا اللہ پاک ہے۔", en: "Glory be to Allah and praise is His; glory be to Allah, the Most Great.", ctx: "حدیث: دو کلمے ہیں جو زبان پر ہلکے، میزان میں بھاری اور رحمٰن کو بہت پیارے ہیں۔ (بخاری، مسلم)", slot: "daily", weekday: null, target: 100 },
    { id: B(3), title: "La hawla wa la quwwata illa billah", ar: "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللّٰهِ", ur: "گناہ سے بچنے کی طاقت اور نیکی کرنے کی قوت صرف اللہ کی توفیق سے ہے۔", en: "There is no power and no strength except with Allah.", ctx: "حدیث: یہ کلمہ جنت کے خزانوں میں سے ایک خزانہ ہے۔ (بخاری، مسلم)", slot: "daily", weekday: null, target: 100 },
    { id: B(4), title: "Astaghfirullah", ar: "أَسْتَغْفِرُ اللّٰهَ", ur: "میں اللہ سے بخشش مانگتا ہوں۔", en: "I seek forgiveness from Allah.", ctx: "حدیث: نبی ﷺ جب نماز سے سلام پھیرتے تو تین مرتبہ \"أَسْتَغْفِرُ اللّٰهَ\" پڑھتے۔ (مسلم)", slot: "after_prayer", weekday: null, target: 3 },
    { id: B(5), title: "Durood on Friday", ar: "اللّٰهُمَّ صَلِّ عَلٰى مُحَمَّدٍ وَعَلٰى آلِ مُحَمَّدٍ", ur: "اے اللہ! محمد ﷺ اور آلِ محمد پر رحمت نازل فرما۔", en: "O Allah, send blessings upon Muhammad and upon the family of Muhammad.", ctx: "حدیث: جمعہ کے دن مجھ پر کثرت سے درود بھیجا کرو۔ (ابو داؤد، ابن ماجہ)", slot: "weekday", weekday: 5, target: 100 }
  ];
  const str = (v, n) => String(v === undefined || v === null ? "" : v).slice(0, n);
  function cleanTas(x) {
    if (!x || typeof x !== "object" || !x.id || !String(x.title || "").trim()) return null;
    const slot = Object.prototype.hasOwnProperty.call(SLOTS, x.slot) ? x.slot : "daily";
    const wd = Number(x.weekday), tg = Math.floor(Number(x.target));
    return { id: str(x.id, 60), title: str(x.title, 80), ar: str(x.ar, 3000), ur: str(x.ur, 3000), en: str(x.en, 3000), ctx: str(x.ctx, 3000), slot,
      weekday: slot === "weekday" && wd >= 0 && wd <= 6 && x.weekday !== null ? Math.floor(wd) : null, target: tg >= 1 && tg <= 100000 ? tg : 33 };
  }
  let tbase = BUILTIN.map(cleanTas), tlib = tbase, tAdmin = false, tFilter = "all", tOpen = null, tEditing = null, tDay = null;
  try { const r = JSON.parse(storage.getItem(TLIB_KEY) || "null"); if (Array.isArray(r)) tbase = r.map(cleanTas).filter(Boolean); } catch (e) { /* use the built-in list */ }
  let tcnt = { counts: {}, total: {}, days: {}, by: {}, cday: {} };
  try { const r = JSON.parse(storage.getItem(TCNT_KEY) || "null"); if (r && typeof r === "object") ["counts", "total"].forEach(k => { if (r[k] && typeof r[k] === "object") Object.keys(r[k]).forEach(id => { const v = Math.floor(Number(r[k][id])); if (Number.isFinite(v) && v >= 0) tcnt[k][id] = v; }); }); if (r && r.days && typeof r.days === "object") Object.keys(r.days).forEach(k => { const v = Math.floor(Number(r.days[k])); if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Number.isFinite(v) && v > 0) tcnt.days[k] = v; });
    if (r && r.by && typeof r.by === "object") Object.keys(r.by).forEach(id => { const o = r.by[id]; if (o && typeof o === "object") { tcnt.by[id] = {}; Object.keys(o).forEach(k => { const v = Math.floor(Number(o[k])); if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Number.isFinite(v) && v > 0) tcnt.by[id][k] = v; }); } }); } catch (e) { /* start fresh */ }
  try { const r = JSON.parse(storage.getItem(TCNT_KEY) || "null"); if (r && r.cday && typeof r.cday === "object") Object.keys(r.cday).forEach(id => { if (/^\d{4}-\d{2}-\d{2}$/.test(r.cday[id])) tcnt.cday[id] = r.cday[id]; }); } catch (e) { /* ignore */ }
  // ---- built-in daily / weekly / after-prayer tasbeeh (always present, added to the online list) ----
  const BUNDLED = ([["b1000000-0000-4000-8000-000000000001", "La ilaha illa anta subhanaka inni kuntu minaz-zalimin", "لَا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ", "تیرے سوا کوئی معبود نہیں، تو پاک ہے، بے شک میں ظالموں میں سے ہو گیا۔", "There is no god but You, glory be to You; indeed I was among the wrongdoers.", "حضرت یونس علیہ السلام کی دعا (قرآن ۲۱:۸۷)۔ حدیث: جو مسلمان اس سے دعا کرے اللہ اس کی دعا قبول فرماتا ہے (ترمذی ۳۵۰۵)۔", "daily", null, 100], ["b1000000-0000-4000-8000-000000000002", "Rabbi inni lima anzalta ilayya min khayrin faqir", "رَبِّ إِنِّي لِمَا أَنزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ", "اے میرے رب! جو بھی بھلائی تو میری طرف اتارے، میں اس کا محتاج ہوں۔", "My Lord, I am in need of whatever good You send down to me.", "رزق اور بھلائی کے لیے حضرت موسیٰ علیہ السلام کی دعا (قرآن ۲۸:۲۴)۔", "daily", null, 100], ["b1000000-0000-4000-8000-000000000003", "Ya Fattahu Ya Wahhabu Ya Razzaq", "يَا فَتَّاحُ يَا وَهَّابُ يَا رَزَّاقُ", "اے کھولنے والے! اے بہت عطا کرنے والے! اے رزق دینے والے!", "O Opener, O Bestower, O Provider.", "رزق کی کشادگی کے لیے اللہ کے ناموں سے پکارنا۔ یہ روزانہ کا معمول ہے، کسی حدیث میں 100 کا عدد مقرر نہیں۔", "daily", null, 100], ["b1000000-0000-4000-8000-000000000004", "Ya Hayyu Ya Qayyumu bi-rahmatika astaghith", "يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ", "اے زندہ! اے سب کو قائم رکھنے والے! میں تیری رحمت کے وسیلے سے مدد مانگتا ہوں۔", "O Ever-Living, O Sustainer, I seek help through Your mercy.", "نبی ﷺ کی دعا (مستدرک حاکم ۲۰۰۰)۔ 100 کا عدد روزانہ کے معمول کے لیے رکھا گیا ہے۔", "daily", null, 100], ["b1000000-0000-4000-8000-000000000005", "Hasbunallahu wa ni'mal wakeel", "حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ", "ہمیں اللہ کافی ہے اور وہ بہترین کارساز ہے۔", "Allah is enough for us, and He is the best disposer of affairs.", "قرآن ۳:۱۷۳۔ حضرت ابراہیم علیہ السلام نے آگ میں ڈالے جانے کے وقت یہی کہا (بخاری ۴۵۶۳)۔", "daily", null, 100], ["b1000000-0000-4000-8000-000000000006", "Astaghfirullahal Azim", "أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ", "میں عظمت والے اللہ سے بخشش مانگتا ہوں۔", "I seek forgiveness from Allah, the Magnificent.", "نبی ﷺ دن میں سو بار توبہ کیا کرتے تھے (مسلم ۲۷۰۲)۔", "daily", null, 100], ["b1000000-0000-4000-8000-000000000007", "La ilaha illallahu wahdahu la sharika lah", "لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ", "اللہ کے سوا کوئی معبود نہیں، وہ اکیلا ہے، اس کا کوئی شریک نہیں، بادشاہی اور تعریف اسی کی ہے اور وہ ہر چیز پر قادر ہے۔", "There is no god but Allah alone, without partner; His is the dominion and the praise, and He has power over all things.", "حدیث: جو دن میں سو بار پڑھے اس کے لیے دس غلام آزاد کرنے کا ثواب ہے اور سو نیکیاں لکھی جاتی ہیں (بخاری ۳۲۹۳، مسلم ۲۶۹۱)۔", "daily", null, 100], ["b1000000-0000-4000-8000-000000000008", "La hawla wa la quwwata illa billah", "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ", "گناہ سے بچنے کی طاقت اور نیکی کی قوت صرف اللہ کی توفیق سے ہے۔", "There is no might or power except with Allah.", "حدیث: یہ جنت کے خزانوں میں سے ایک خزانہ ہے (بخاری ۶۳۸۴، مسلم ۲۷۰۴)۔", "daily", null, 100], ["b1000000-0000-4000-8000-000000000009", "Rabbi hab li hukman wa alhiqni bis-salihin", "رَبِّ هَبْ لِي حُكْمًا وَأَلْحِقْنِي بِالصَّالِحِينَ", "اے میرے رب! مجھے صحیح فیصلہ عطا فرما اور مجھے نیک لوگوں کے ساتھ ملا دے۔", "My Lord, grant me wisdom and join me with the righteous.", "حضرت ابراہیم علیہ السلام کی دعا (قرآن ۲۶:۸۳)۔", "daily", null, 100], ["b1000000-0000-4000-8000-000000000010", "Allahumma faqqihna fid-din", "اللَّهُمَّ فَقِّهْنَا فِي الدِّينِ", "اے اللہ! ہمیں دین کی سمجھ عطا فرما۔", "O Allah, grant us understanding of the religion.", "روزانہ کی دعا (فہرست کی تصویر سے)۔", "daily", null, 100], ["b1000000-0000-4000-8000-000000000011", "Allahummaghfir li", "اللَّهُمَّ اغْفِرْ لِي", "اے اللہ! مجھے بخش دے۔", "O Allah, forgive me.", "مختصر استغفار کی دعا (فہرست کی تصویر سے)۔", "daily", null, 100], ["b1000000-0000-4000-8000-000000000012", "Durood-e-Pak", "اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَعَلَىٰ آلِ مُحَمَّدٍ وَبَارِكْ وَسَلِّمْ", "اے اللہ! محمد ﷺ اور آلِ محمد پر رحمت، برکت اور سلامتی نازل فرما۔", "O Allah, send blessings, favour and peace upon Muhammad and his family.", "حدیث: جو مجھ پر ایک بار درود بھیجے اللہ اس پر دس رحمتیں بھیجتا ہے (مسلم ۴۰۸)۔", "daily", null, 1000], ["b1000000-0000-4000-8000-000000000013", "Allahumma inni as'aluka husnal khatimah", "اللَّهُمَّ إِنِّي أَسْأَلُكَ حُسْنَ الْخَاتِمَةِ", "اے اللہ! میں تجھ سے اچھے انجام کا سوال کرتا ہوں۔", "O Allah, I ask You for a good ending.", "اچھے خاتمے کی دعا۔ تصویروں میں حوالہ نہیں، 33 کا عدد روزانہ کے لیے رکھا گیا ہے۔", "daily", null, 33], ["b1000000-0000-4000-8000-000000000014", "Allahumma urzuqni tawbatan nasuha qablal maut", "اللَّهُمَّ ارْزُقْنِي تَوْبَةً نَصُوحًا قَبْلَ الْمَوْتِ", "اے اللہ! مجھے موت سے پہلے سچی توبہ نصیب فرما۔", "O Allah, grant me sincere repentance before death.", "سچی توبہ کی دعا۔ تصویروں میں حوالہ نہیں، 33 کا عدد روزانہ کے لیے رکھا گیا ہے۔", "daily", null, 33], ["b1000000-0000-4000-8000-000000000015", "Ya Muqallibal quloob thabbit qalbi ala deenik", "يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَىٰ دِينِكَ", "اے دلوں کو پھیرنے والے! میرے دل کو اپنے دین پر ثابت قدم رکھ۔", "O Turner of hearts, keep my heart firm upon Your religion.", "نبی ﷺ اکثر یہ دعا کرتے تھے (ترمذی ۲۱۴۰)۔", "daily", null, 33], ["b1000000-0000-4000-8000-000000000016", "Rabbana atina fid-dunya hasanatan", "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ", "اے ہمارے رب! ہمیں دنیا میں بھلائی دے اور آخرت میں بھی بھلائی دے اور ہمیں آگ کے عذاب سے بچا۔", "Our Lord, give us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.", "قرآن ۲:۲۰۱۔ نبی ﷺ کی سب سے زیادہ پڑھی جانے والی دعا (بخاری ۴۵۲۲)۔", "daily", null, 33], ["b1000000-0000-4000-8000-000000000020", "Subhanallahi wa bihamdihi", "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", "اللہ پاک ہے اور اسی کی تعریف ہے۔", "Glory be to Allah and praise be to Him.", "اتوار کی تسبیح۔ حدیث: جو دن میں سو بار کہے اس کے گناہ سمندر کی جھاگ کے برابر ہوں تو بھی معاف ہوں گے (بخاری ۶۴۰۵)۔", "weekday", 0, 100], ["b1000000-0000-4000-8000-000000000021", "Ya Dhal Jalali wal Ikram", "يَا ذَا الْجَلَالِ وَالْإِكْرَامِ", "اے بزرگی اور عزت والے!", "O Possessor of Majesty and Honour.", "اتوار کا ذکر۔ اللہ کی صفت (قرآن ۵۵:۲۷)۔ دن کے لحاظ سے 100 بار کا معمول۔", "weekday", 0, 100], ["b1000000-0000-4000-8000-000000000022", "Astaghfirullaha rabbi min kulli dhanbin wa atubu ilayh", "أَسْتَغْفِرُ اللَّهَ رَبِّي مِنْ كُلِّ ذَنْبٍ وَأَتُوبُ إِلَيْهِ", "میں اپنے رب اللہ سے تمام گناہوں کی بخشش مانگتا ہوں اور اسی کی طرف رجوع کرتا ہوں۔", "I seek forgiveness from Allah, my Lord, for every sin, and I turn to Him in repentance.", "پیر کی تسبیح۔ حدیث: مبارک ہو اس کو جسے اپنے نامۂ اعمال میں زیادہ استغفار ملا (ابن ماجہ ۳۸۱۸)۔", "weekday", 1, 100], ["b1000000-0000-4000-8000-000000000023", "Subhanallahi walhamdulillahi wa la ilaha illallahu wallahu akbar", "سُبْحَانَ اللَّهِ وَالْحَمْدُ لِلَّهِ وَلَا إِلَٰهَ إِلَّا اللَّهُ وَاللَّهُ أَكْبَرُ", "اللہ پاک ہے، تمام تعریف اللہ کے لیے ہے، اللہ کے سوا کوئی معبود نہیں اور اللہ سب سے بڑا ہے۔", "Glory be to Allah, praise be to Allah, there is no god but Allah, and Allah is the Greatest.", "منگل کی تسبیح۔ یہ پسندیدہ کلمات میں سے ہے (مسلم ۲۱۳۷)۔ دن کے لحاظ سے 100 بار کا معمول۔", "weekday", 2, 100], ["b1000000-0000-4000-8000-000000000024", "Ya Arhamar Rahimeen", "يَا أَرْحَمَ الرَّاحِمِينَ", "اے سب رحم کرنے والوں سے زیادہ رحم کرنے والے!", "O Most Merciful of the merciful.", "منگل کا ذکر۔ اللہ کی صفت (قرآن ۷:۱۵۱)۔ دن کے لحاظ سے 100 بار کا معمول۔", "weekday", 2, 100], ["b1000000-0000-4000-8000-000000000025", "Allahumma inni as'alukal jannatal firdaws bighayri hisab", "اللَّهُمَّ إِنِّي أَسْأَلُكَ الْجَنَّةَ الْفِرْدَوْسَ بِغَيْرِ حِسَابٍ", "اے اللہ! میں تجھ سے جنت الفردوس بغیر حساب کے مانگتا ہوں۔", "O Allah, I ask You for Paradise al-Firdaws without reckoning.", "بدھ کی دعا۔ حدیث: جنت مانگو تو فردوس مانگو (ترمذی ۲۵۳۱)۔", "weekday", 3, 100], ["b1000000-0000-4000-8000-000000000027", "Subhanallahi wa bihamdihi, Subhanallahil Azim", "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ", "اللہ پاک ہے اور اسی کی تعریف ہے، اللہ پاک ہے جو عظمت والا ہے۔", "Glory and praise be to Allah; glory be to Allah, the Magnificent.", "جمعرات کی تسبیح۔ حدیث: دو کلمے زبان پر ہلکے اور ترازو میں بھاری ہیں (بخاری ۶۶۸۲)۔", "weekday", 4, 100], ["b1000000-0000-4000-8000-000000000029", "Ya Rabbal Alameen", "يَا رَبَّ الْعَالَمِينَ", "اے تمام جہانوں کے رب!", "O Lord of all the worlds.", "ہفتے کا ذکر۔ اللہ کی صفت (قرآن ۱:۲)۔ دن کے لحاظ سے 100 بار کا معمول۔", "weekday", 6, 100], ["b1000000-0000-4000-8000-000000000031", "Rabbighfir warham wa anta khayrur rahimin", "رَبِّ اغْفِرْ وَارْحَمْ وَأَنتَ خَيْرُ الرَّاحِمِينَ", "اے میرے رب! بخش دے اور رحم فرما، اور تو سب سے بہتر رحم کرنے والا ہے۔", "My Lord, forgive and have mercy, for You are the best of the merciful.", "جمعہ کی تسبیح۔ قرآن ۲۳:۱۱۸۔ دن کے لحاظ سے 100 بار کا معمول۔", "weekday", 5, 100], ["b1000000-0000-4000-8000-000000000017", "Tasbeeh-e-Fatima (after every prayer)", "سُبْحَانَ اللّٰهِ ×٣٣ · الْحَمْدُ لِلّٰهِ ×٣٣ · اللّٰهُ أَكْبَرُ ×٣٤", "ہر نماز کے بعد: 33 بار سبحان اللہ، 33 بار الحمد للہ اور 34 بار اللہ اکبر۔", "After every prayer: SubhanAllah 33 times, Alhamdulillah 33 times and Allahu Akbar 34 times.", "ایک ہی تسبیح ہے: 33 پر الحمد للہ اور 66 پر اللہ اکبر خود بدل جائے گا۔", "after_prayer", null, 100]]).map(r => cleanTas({ id: r[0], title: r[1], ar: r[2], ur: r[3], en: r[4], ctx: r[5], slot: r[6], weekday: r[7], target: r[8] })).filter(Boolean);
  // ---- Allah's 99 names: every name 100 times, 3-4 names a day, all 99 names finished within the month ----
  let ASMLIB = null, tmergeKey = "", tmergeBase = null;
  const asmaDay = key => { const d = Number(key.slice(8, 10)); if (d > 30) return null; return [Math.floor((d - 1) * 99 / 30), Math.floor(d * 99 / 30)]; };
  function asmaMonthDone(key) {
    const mon = key.slice(0, 7); let n = 0;
    for (let i = 1; i <= 99; i++) { const o = tcnt.by["asma-" + i]; if (o && Object.keys(o).some(k => k.slice(0, 7) === mon && o[k] >= 100)) n++; }
    return n;
  }
  function mergeLib(force) {
    const key = ST.nowPlace().key; if (!force && tmergeKey === key && tmergeBase === tbase) return;
    tmergeKey = key; tmergeBase = tbase;
    let off = false; try { off = storage.getItem("qaza-salah-test-nobundle") === "1"; } catch (e) { /* ignore */ }
    if (off) { tlib = tbase; return; }
    const have = {}; tbase.forEach(t => { have[t.id] = 1; });
    const names = [], r = asmaDay(key);
    if (ASMLIB && r) for (let i = r[0]; i < r[1]; i++) {
      const x = ASMLIB[i]; if (!x) continue;
      names.push(cleanTas({ id: "asma-" + (i + 1), title: x.e + " · Asma-ul-Husna " + (i + 1) + "/99", ar: x.a, ur: x.u, en: "", slot: "daily", weekday: null, target: 100,
        ctx: "آج کے اسماء الحسنیٰ: " + (r[0] + 1) + " سے " + r[1] + " تک۔ ہر نام 100 بار۔ روزانہ 3 یا 4 نام پڑھنے سے مہینے کے آخر تک سب 99 نام مکمل ہوں گے۔ اس مہینے مکمل: " + asmaMonthDone(key) + " / 99۔" }));
    }
    tlib = names.concat(tbase, BUNDLED.filter(t => !have[t.id]));
  }
  const tasMerge = () => { try { mergeLib(); } catch (e) { /* ignore */ } };
  const loadAsmaLib = () => fetchJson("asma.json").then(a => { ASMLIB = a; if (!ASM) ASM = a; mergeLib(true); renderTasToday(); if (!$("tasbeehSection").hidden) renderTasbeeh(); }).catch(() => {});
  // each tasbeeh counts toward TODAY's goal: when a new day starts the counter begins again from 0 (totals are kept)
  function tasRoll() { tasMerge(); const k = ST.nowPlace().key; Object.keys(tcnt.counts).forEach(id => { if (tcnt.cday[id] === undefined) tcnt.cday[id] = k; else if (tcnt.cday[id] !== k) { tcnt.counts[id] = 0; tcnt.cday[id] = k; } }); }
  const tasBump = (id, n) => { tasRoll(); tcnt.counts[id] = Math.max(0, (tcnt.counts[id] || 0) + n); tcnt.cday[id] = ST.nowPlace().key; };
  const tasPrune = o => { const keys = Object.keys(o).sort(); while (keys.length > 400) delete o[keys.shift()]; };
  const tasDayAdd = (n, id) => {
    const k = ST.nowPlace().key;
    tcnt.days[k] = Math.max(0, (tcnt.days[k] || 0) + n); if (!tcnt.days[k]) delete tcnt.days[k]; tasPrune(tcnt.days);
    if (id) { const o = tcnt.by[id] || (tcnt.by[id] = {}); o[k] = Math.max(0, (o[k] || 0) + n); if (!o[k]) delete o[k]; tasPrune(o); }
  };
  function tasStats(id) {
    const key = ST.nowPlace().key, mon = key.slice(0, 7), o = tcnt.by[id] || {}; let m = 0;
    Object.keys(o).forEach(k => { if (k.slice(0, 7) === mon) m += o[k]; });
    return { today: o[key] || 0, month: m, all: tcnt.total[id] || 0 };
  }
  const tasStatLine = id => { const s = tasStats(id); return "Today " + fmtN(s.today) + " · This month " + fmtN(s.month) + " · All time " + fmtN(s.all); };
  function renderTasOverview() {
    const key = ST.nowPlace().key, mon = key.slice(0, 7); let m = 0, all = 0;
    Object.keys(tcnt.days).forEach(k => { if (k.slice(0, 7) === mon) m += tcnt.days[k]; });
    Object.keys(tcnt.total).forEach(id => { all += tcnt.total[id]; });
    [["", ""], ["2", "2"]].forEach(x => { const s = x[0]; if (!$("tasToday" + s)) return; $("tasToday" + s).textContent = fmtN(tcnt.days[key] || 0); $("tasMonth" + s).textContent = fmtN(m); $("tasAll" + s).textContent = fmtN(all); });
    const base = new Date(key + "T00:00:00Z"), vals = [], wds = []; for (let i = 6; i >= 0; i--) { const dt = new Date(base.getTime() - i * 864e5); vals.push(tcnt.days[dt.toISOString().slice(0, 10)] || 0); wds.push(dt.getUTCDay()); }
    const mx = Math.max(1, ...vals);
    const bars = vals.map((v, i) => '<button type="button" class="tas-day' + (i === 6 ? " today" : "") + '" data-wd="' + wds[i] + '" aria-label="' + WEEKDAYS[wds[i]] + '"><i style="height:' + Math.max(3, Math.round(v / mx * 14)) + 'px"' + (v ? ' class="on"' : "") + '></i><small>' + WD3[wds[i]] + '</small><small class="ur" lang="ur">' + WD_UR[wds[i]] + '</small></button>').join("");
    $("tasBars").innerHTML = bars; if ($("tasBars2")) $("tasBars2").innerHTML = bars;
  }
  const tasDayOpen = e => { const b = e.target.closest("[data-wd]"); if (!b) return; e.stopPropagation(); tFilter = "day"; tDay = Number(b.dataset.wd); showView("tasbeeh"); renderTasbeeh(); };
  $("tasBars").addEventListener("click", tasDayOpen);
  function renderTasToday() {
    const el = $("tasTodayCards"); if (!el) return; tasRoll();
    const wd = todayWd(); let items = tlib.filter(t => t.slot === "weekday" && t.weekday === wd);
    if (!items.length) { const d = tlib.find(t => ["daily", "morning", "evening", "bedtime"].indexOf(t.slot) >= 0); if (d) items = [d]; }
    if (tdNow) items = items.filter(t => t.id !== tdNow.id);   // already shown as the first row
    el.hidden = !items.length; ttGroupShow();
    el.innerHTML = items.map(t => {
      const c = tcnt.counts[t.id] || 0, pc = Math.min(100, Math.round(c / t.target * 100));
      return '<button class="tt-card" data-tt="' + esc(t.id) + '"><span class="tt-top"><b>' + esc(t.title) + '</b><span class="tt-num' + (c >= t.target ? " full" : "") + '">' + fmtN(c) + ' / ' + fmtN(t.target) + (c >= t.target ? " ✓" : "") + '</span></span><span class="tt-ar" lang="ar" dir="rtl">' + esc(t.ar) + '</span><span class="tt-bar"><i style="width:' + pc + '%"></i></span><small class="' + (c >= t.target ? "tt-done" : "") + '">' + (c >= t.target ? "✓ Completed" : WEEKDAYS[wd] + ' · <span lang="ur">' + WD_UR[wd] + '</span><em>tap to count</em>') + '</small></button>';
    }).join("");
  }
  function ttGroupShow() { const g = $("ttGroup"); if (!g) return; const any = !($("tdCard").hidden && $("tasTodayCards").hidden); g.hidden = !any; $("tasTodayCap").hidden = !any; }
  const tasSave = () => { renderTd(); renderTasToday(); renderTasOverview(); try { storage.setItem(TCNT_KEY, JSON.stringify(tcnt)); } catch (e) { /* ignore */ } };
  const tasById = id => tlib.find(t => t.id === id) || null;
  const todayWd = () => new Date(ST.nowPlace().key + "T12:00:00Z").getUTCDay();
  const slotLabel = t => t.id.indexOf("asma-") === 0 ? "Aaj ka naam · Asma-ul-Husna" : t.slot === "weekday" ? "Every " + WEEKDAYS[t.weekday] : SLOTS[t.slot];
  const FILTERS = [["asma", "Asma-ul-Husna · اسماء الحسنیٰ"], ["all", "All · سب"], ["daily", "Daily · روزانہ"], ["day", "Weekly · ہفتہ وار"], ["prayer", "After prayer · نماز کے بعد"]];
  const WD3 = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  function tasVisible(t) {
    if (tFilter === "prayer") return t.slot.indexOf("after_") === 0;
    if (tFilter === "day") {
      return t.slot === "weekday" && t.weekday === (tDay === null ? todayWd() : tDay);
    }
    if (tFilter === "daily") return t.slot !== "weekday" && t.slot.indexOf("after_") !== 0;
    return true;
  }
  function renderTasbeeh() {
    tasRoll();
    $("tasFilters").innerHTML = FILTERS.map(f => '<button class="chip' + (f[0] === tFilter ? " active" : "") + '" data-f="' + f[0] + '">' + f[1] + '</button>').join("");
    const isAs = tFilter === "asma";
    $("asmaCard").hidden = !isAs; $("tasNote").hidden = false;
    $("tasAddBtn").hidden = !tAdmin || isAs;
    const wd = todayWd(), selWd = tDay === null ? wd : tDay;
    $("tasDays").hidden = tFilter !== "day";
    if (tFilter === "day") {
      $("tasDays").innerHTML = WD3.map((d, i) => '<button class="tas-dchip' + (i === selWd ? " active" : "") + (i === wd ? " today" : "") + '" data-wd="' + i + '"><b>' + d + '</b><small lang="ur">' + WD_UR[i] + '</small></button>').join("") +
        '<p class="tas-dtitle"><b>' + WEEKDAYS[selWd] + '</b> · <span lang="ur" dir="rtl">' + WD_UR[selWd] + '</span>' + (selWd === wd ? " · " + longDate(ST.nowPlace().key) : "") + '</p>';
    }
    const items = tasOrdered();
    $("tasList").innerHTML = items.length ? items.map(t => {
      const c = tcnt.counts[t.id] || 0, isToday = t.slot === "weekday" && t.weekday === wd;
      return '<button class="tas-item' + (isToday ? " today" : "") + (isDone(t) ? " done" : "") + '" data-id="' + esc(t.id) + '"><span class="tas-item-top"><span class="tas-cat">' + esc(isToday ? "Today · " + WEEKDAYS[wd] + " · " + WD_UR[wd] : slotLabel(t)) + '</span><span class="tas-badge">' + (c % t.target) + ' / ' + t.target + '</span></span><span class="tas-goal"><i style="width:' + Math.round((c > 0 && c % t.target === 0 ? t.target : c % t.target) / t.target * 100) + '%"></i></span>' + (tAdmin ? '<span class="edit-pen" role="button" data-tedit="' + esc(t.id) + '">✎ Edit</span>' : '') +
        '<p class="tas-ar" lang="ar" dir="rtl">' + esc(t.ar) + '</p><p class="tas-tr">' + esc(t.title) + '</p>' + (t.en ? '<p class="tas-en">' + esc(t.en) + '</p>' : '') +
        (t.ctx ? '<p class="tas-src" lang="ur" dir="auto">' + esc(t.ctx) + '</p>' : '') + '<p class="tas-stats">' + esc(tasStatLine(t.id)) + '</p></button>';
    }).join("") : '<p class="circles-empty">' + (tFilter === "day" ? WEEKDAYS[selWd] + " ki tasbeeh abhi nahi hai." : "Nothing here yet.") + '</p>';
    if (isAs) { renderAsma(); if (asJustOpened) { asJustOpened = false; setTimeout(() => $("asmaCard").scrollIntoView({ behavior: "smooth", block: "start" }), 60); } }
  }
  let asJustOpened = false;
  const NOTE_DEFAULT = "The same tasbeeh list for everybody. Tap one to read it and count.";
  async function refreshLib() {
    if (!cloudOn) { $("tasNote").textContent = NOTE_DEFAULT + " (Online account is not set up, so only the built-in list is shown.)"; return; }
    let note = NOTE_DEFAULT, listOk = true;
    try {
      const list = await cloud.tasbeehList();
      if (Array.isArray(list)) { tbase = list.map(cleanTas).filter(Boolean); try { storage.setItem(TLIB_KEY, JSON.stringify(tbase)); } catch (e) { /* ignore */ } }
    } catch (e) { listOk = false; note = e && e.kind ? NOTE_DEFAULT + " (The online list is not available right now. Showing the saved list.)" : "No internet. Showing the saved list."; }
    tAdmin = false;
    try { tAdmin = await cloud.tasbeehIsAdmin(); } catch (e) { tAdmin = false;  }
    updateShareBtns();
    $("tasNote").textContent = note;
    renderTasToday(); renderTasbeeh();
    if (!$("tasbihModal").hidden) renderTasbih();
  }

  // ---------- Tasbeeh scene: bead ring, pond and a garden that grows ----------
  const NS = "http://www.w3.org/2000/svg", SCX = 180, SCY = 120, SCR = 100, GAPD = 26;
  const SC = { id: null, N: 0, P: 0, T: 0, sty: [], palms: [], pos: [], win: false, done: 0, cycle: 0, rr: 4, plants: [], total0: 0 };
  function scPositions(P) {
    const out = [];
    if (P <= 100) {
      const q = Math.sqrt(100 / Math.max(P, 100));
      for (let k = 1; k < 9000 && out.length < P; k++) {
        const r = Math.sqrt(k), th = k * 2.39996323, x = 180 + r * 12.5 * q * Math.cos(th), y = 378 + r * 4.4 * q * Math.sin(th);
        if (x < 16 || x > 344 || y < 318 || y > 452) continue;
        if (Math.pow((x - 180) / 98, 2) + Math.pow((y - 384) / 34, 2) < 1) continue;
        out.push([Math.round(x), Math.round(y)]);
      }
      return out;
    }
    // big garden (500 / 1000): spread over the whole ground, growing outward from the pond
    const rmax = Math.sqrt(P * 1.35);
    for (let k = 1; k < P * 6 && out.length < P; k++) {
      const f = Math.sqrt(k) / rmax, th = k * 2.39996323, x = 180 + f * 172 * Math.cos(th), y = 380 + f * 80 * Math.sin(th);
      if (x < 10 || x > 350 || y < 298 || y > 458) continue;
      if (Math.pow((x - 180) / 96, 2) + Math.pow((y - 383) / 33, 2) < 1) continue;
      out.push([Math.round(x), Math.round(y)]);
    }
    return out;
  }
  const scEl = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); Object.keys(attrs || {}).forEach(k => e.setAttribute(k, attrs[k])); if (parent) parent.appendChild(e); return e; };
  function scTree(g, k, noShadow) {
    const palm = k % 3 === 1, hue = [["#3f8f3c", "#4fa646"], ["#2f7d45", "#44a05a"], ["#5a9a2f", "#74b73c"]][k % 3];
    if (!noShadow) scEl("ellipse", { cx: 0, cy: 0, rx: 15, ry: 4, fill: "rgba(30,60,20,.28)" }, g);
    if (palm) {
      scEl("path", { d: "M-2.5 0 Q5 -30 0 -62 L4.5 -62 Q10 -30 2.5 0Z", fill: "#8a6a42" }, g);
      [[-34, -8], [-12, -22], [14, -22], [36, -8], [0, -26]].forEach(l => scEl("path", { d: "M2 -62 Q" + (2 + l[0] * .6) + " " + (-62 + l[1] - 10) + " " + (2 + l[0]) + " " + (-62 + l[1] + 14), stroke: hue[k % 2], "stroke-width": 6, "stroke-linecap": "round", fill: "none" }, g));
    } else {
      scEl("rect", { x: -3, y: -36, width: 6, height: 36, fill: "#7a5233", rx: 2 }, g);
      scEl("circle", { cx: 0, cy: -50, r: 22, fill: hue[0] }, g); scEl("circle", { cx: -14, cy: -40, r: 14, fill: hue[1] }, g); scEl("circle", { cx: 14, cy: -40, r: 14, fill: hue[1] }, g); scEl("circle", { cx: 0, cy: -64, r: 13, fill: hue[1] }, g);
    }
  }
  function scBuildAll() {
    const svg = $("tasSvg"); svg.innerHTML = "";
    svg.innerHTML = '<defs><linearGradient id="scSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#86a9d1"/><stop offset=".6" stop-color="#e9d6b6"/></linearGradient><linearGradient id="scSand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2c48f"/><stop offset="1" stop-color="#cfa66a"/></linearGradient><radialGradient id="scBead" cx=".35" cy=".3"><stop offset="0" stop-color="#9fe0cf"/><stop offset="1" stop-color="#3f8f86"/></radialGradient><radialGradient id="scGold" cx=".35" cy=".3"><stop offset="0" stop-color="#fff0a8"/><stop offset="1" stop-color="#d49a1c"/></radialGradient></defs>' +
      '<rect width="360" height="300" fill="url(#scSky)"/><path d="M0 290 Q60 262 130 282 T260 276 T360 284 V300 H0Z" fill="#dcc08c"/><rect y="285" width="360" height="175" fill="url(#scSand)"/>' +
      '<g id="scGrass" style="transform-origin:180px 378px"><ellipse cx="180" cy="378" rx="200" ry="82" fill="#6faa45"/><ellipse cx="180" cy="384" rx="170" ry="62" fill="#7dbb4e"/></g>' +
      '<g id="scSide"></g><g id="scBirds" opacity="0"><path d="M60 70 q6 -7 12 0 q6 -7 12 0" stroke="#4d5560" fill="none" stroke-width="1.6"/><path d="M290 48 q5 -6 10 0 q5 -6 10 0" stroke="#4d5560" fill="none" stroke-width="1.6"/></g>' +
      '<ellipse cx="180" cy="380" rx="76" ry="22" fill="#a07a4a"/><ellipse cx="180" cy="379" rx="70" ry="18" fill="#58a9d3"/><ellipse cx="170" cy="376" rx="30" ry="6" fill="rgba(255,255,255,.28)"/>' +
      '<g id="scRip"></g><g id="scPlants"></g>' +
      '<circle cx="180" cy="120" r="94" fill="none" stroke="rgba(60,70,80,.18)" stroke-width="1"/><g id="scBeads"></g><g id="scFall"></g>' +
      '<path d="M180 218 q-6 8 0 16 q6 -8 0 -16z" fill="#c9a24a"/>';
    const defs = svg.querySelector("defs"); for (let v = 0; v < 3; v++) { const dg = scEl("g", { id: "scT" + v }, defs); scTree(dg, v, true); }
    const side = $("scSide");
    [[22, 0.9], [338, 0.9]].forEach((p, i) => { const g = scEl("g", { transform: "translate(" + p[0] + " 330) scale(" + (i ? -p[1] : p[1]) + " " + p[1] + ")" }, side); scTree(g, 1); });
    SC.id = null; SC.N = 0; SC.P = 0;
  }
  const SC_PALMS = [[22, 330, 1], [338, 330, 1], [48, 440, 0.8], [312, 442, 0.8], [92, 304, 0.7], [268, 304, 0.7], [16, 400, 0.85], [344, 398, 0.85], [128, 456, 0.75], [236, 456, 0.75]];
  function scBuildPalms(T) {
    const n = T <= 100 ? 2 : Math.min(10, 2 + Math.round(8 * (Math.min(T, 1000) - 100) / 900)), side = $("scSide"); side.innerHTML = ""; SC.palms = [];
    for (let i = 0; i < n; i++) { const p = SC_PALMS[i], g = scEl("g", { transform: "translate(" + p[0] + " " + p[1] + ") scale(" + (p[0] > 180 ? -p[2] * 0.9 : p[2] * 0.9) + " " + p[2] * 0.9 + ")" }, side); scTree(g, 1); SC.palms.push(g); }
  }
  function scBuildPlants(P, T) {
    SC.P = P; scBuildPalms(T);
    const pl = $("scPlants"); pl.innerHTML = ""; SC.plants = []; SC.pos = scPositions(P);
    SC.pos.map((p, k) => ({ p, k })).sort((a, b) => a.p[1] - b.p[1]).forEach(o => {
      const g = scEl("g", { class: "sc-plant" }, pl); g.style.transform = "translate(" + o.p[0] + "px," + o.p[1] + "px) scale(0)"; if (P > 100) scEl("use", { href: "#scT" + (o.k % 3) }, g); else scTree(g, o.k); SC.plants[o.k] = g;
    });
  }
  function scBuildRing(N) {
    const g = $("scBeads"); g.innerHTML = "";
    const rr = Math.max(1.9, Math.min(7.2, (2 * Math.PI * SCR * (360 - GAPD) / 360 / Math.max(N - 1, 1)) * 0.42)); SC.rr = rr;
    for (let b = 0; b < N; b++) { const c = scEl("circle", { cx: SCX + SCR, cy: SCY, r: rr, fill: "url(#scBead)", class: "sc-bead" }, g); c.style.transformOrigin = SCX + "px " + SCY + "px"; }
    SC.N = N;
  }
  const scAngle = (j, N) => 90 + GAPD / 2 + (N > 1 ? j * (360 - GAPD) / (N - 1) : 0);
  function scDrop(done0) {
    const N = SC.N, a = scAngle(0, N) * Math.PI / 180, x0 = SCX + SCR * Math.cos(a), y0 = SCY + SCR * Math.sin(a);
    const c = scEl("circle", { r: SC.rr + 0.9, fill: "url(#scGold)", cx: x0, cy: y0 }, $("scFall")), t0 = performance.now();
    const step = ts => {
      const t = ts - t0;
      if (t >= 800) { c.remove(); scSplash(); return; }
      let x, y;
      if (t < 260) { const u = t / 260; x = x0 + (180 - x0) * u; y = y0 + (228 - y0) * u; }
      else { const u = (t - 260) / 540; x = 180; y = 228 + (372 - 228) * u * u; }
      c.setAttribute("cx", x); c.setAttribute("cy", y); requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function scSplash() {
    const g = $("scRip"); if (!g) return;
    [0, 1].forEach(i => { const e = scEl("ellipse", { cx: 180, cy: 379, rx: 16, ry: 4.6, fill: "none", stroke: "rgba(255,255,255,.85)", "stroke-width": 1.4, class: "sc-rip" }, g); e.style.animationDelay = (i * 0.22) + "s"; setTimeout(() => e.remove(), 1500); });
    tasPlayDrop();
    for (let i = 0; i < 3; i++) { const d = scEl("circle", { cx: 172 + i * 8, cy: 372, r: 1.8, fill: "#9fd6ee", class: "sc-drop" }, g); d.style.setProperty("--dx", (i - 1) * 9 + "px"); setTimeout(() => d.remove(), 800); }
  }
  function scUpdate(t, c, animate) {
    if (!$("tasSvg").firstChild) scBuildAll();
    const T = t.target, win = T > 100, N = Math.min(T, 100), P = win ? Math.min(T, 10000) : N;
    if (SC.id !== t.id || SC.N !== N || SC.win !== win) { scBuildRing(N); SC.id = t.id; SC.done = -1; SC.cycle = -1; SC.win = win; animate = false; }
    if (SC.P !== P || SC.T !== T) { SC.T = T; scBuildPlants(P, T); SC.sty = []; }
    const cycle = c > 0 ? Math.floor((c - 1) / T) : 0, shown = c - cycle * T;
    const units = (cycle * T + shown) * P / T, done = win ? shown : Math.floor(shown * N / T + 1e-9), total = Math.floor(units + 1e-9);
    const ring = $("scBeads"), beads = ring.children;
    if (cycle !== SC.cycle) { ring.classList.add("sc-nt"); }
    if (win) {
      // 100 beads in view; one falls and the next one slides into the 100th place. Near the end the ring empties.
      for (let e = 0; e < N; e++) {
        const el = beads[e], slot = (((e - shown) % N) + N) % N, vis = shown + slot < T, jump = el._s === undefined || Math.abs(slot - el._s) > 1;
        if (jump && !ring.classList.contains("sc-nt")) { el.style.transition = "none"; }
        el.style.opacity = vis ? "1" : "0"; el.style.transform = "rotate(" + scAngle(slot, N) + "deg)"; el._s = slot;
        if (el.style.transition === "none" && !ring.classList.contains("sc-nt")) { void el.getBoundingClientRect(); el.style.transition = ""; }
      }
    } else {
      for (let b = 0; b < N; b++) { const el = beads[b]; if (b < done) el.style.opacity = "0"; else { el.style.opacity = "1"; el.style.transform = "rotate(" + scAngle(b - done, N) + "deg)"; } }
    }
    if (cycle !== SC.cycle) requestAnimationFrame(() => requestAnimationFrame(() => ring.classList.remove("sc-nt")));
    const M = P >= 100 ? 30 : Math.max(3, Math.round(P * 0.3)), base = P > 100 ? 0.5 * Math.pow(100 / P, 0.4) : 0.5;
    for (let k = 0; k < P; k++) {
      const g = SC.plants[k], p = SC.pos[k]; if (!g || !p) continue;
      const age = units - k, gr = age <= 0 ? 0 : Math.min(1, age / M), sc = age <= 0 ? 0 : 0.1 + 0.9 * gr;
      const isNew = animate && k === total - 1 && total > SC.total0;
      const st = "translate(" + p[0] + "px," + p[1] + "px) scale(" + (sc * base).toFixed(3) + ")";
      if (SC.sty[k] !== st) { SC.sty[k] = st; g.style.transitionDelay = isNew ? ".8s" : "0s"; g.style.transform = st; }
    }
    const prog = Math.min(1, total / P);
    { const gx = T > 100 ? 1 + 0.45 * Math.min(1, (T - 100) / 900) : 1; $("scGrass").style.transform = "scale(" + ((0.5 + 0.5 * prog) * gx).toFixed(3) + ")"; }
    const frac = win ? (cycle * T + shown) / T : prog;
    SC.palms.forEach((g, i) => g.setAttribute("opacity", cycle > 0 || frac >= (i < 2 ? 0.2 : 0.2 + (i - 1) * 0.08) ? 1 : 0)); $("scBirds").setAttribute("opacity", frac >= 0.5 || cycle > 0 ? 1 : 0);
    if (animate && SC.done >= 0 && done === SC.done + 1 && cycle === SC.cycle) scDrop(done);
    SC.done = done; SC.cycle = cycle; SC.total0 = total;
  }

  const isDone = t => (tcnt.counts[t.id] || 0) >= t.target;
  function tasOrdered() {
    const wd = todayWd();
    return tlib.filter(tasVisible).sort((a, b) => (isDone(a) - isDone(b)) || ((b.slot === "weekday" && b.weekday === wd) - (a.slot === "weekday" && a.weekday === wd)));
  }
  function nextTasbihId() {
    const ord = tasOrdered(), i = ord.findIndex(x => x.id === tOpen), cur = ord[i];
    if (cur && !isDone(cur)) { const n = ord.slice(i + 1).find(x => !isDone(x)); if (n) return n.id; }
    const n2 = ord.find(x => !isDone(x) && x.id !== tOpen); return n2 ? n2.id : null;
  }
  // Tasbeeh-e-Fatima is ONE tasbeeh of 100: the words change at 33 and at 66
  const FATIMA = "b1000000-0000-4000-8000-000000000017";
  const FPH = [
    { ar: "سُبْحَانَ اللّٰهِ", tr: "SubhanAllah", ur: "اللہ پاک ہے۔", en: "Glory be to Allah.", rng: "1–33" },
    { ar: "الْحَمْدُ لِلّٰهِ", tr: "Alhamdulillah", ur: "سب تعریف اللہ کے لیے ہے۔", en: "All praise is for Allah.", rng: "34–66" },
    { ar: "اللّٰهُ أَكْبَرُ", tr: "Allahu Akbar", ur: "اللہ سب سے بڑا ہے۔", en: "Allah is the Greatest.", rng: "67–100" }
  ];
  const fatimaPhase = shown => FPH[shown < 33 ? 0 : shown < 66 ? 1 : 2];
  function renderTasbih(animate) {
    tasRoll();
    const t = tasById(tOpen); if (!t) { $("tasbihModal").hidden = true; return; }
    const c = tcnt.counts[t.id] || 0, shown = c > 0 && c % t.target === 0 ? t.target : c % t.target;
    $("tasbihSlot").textContent = slotLabel(t).toUpperCase();
    const ph = t.id === FATIMA && t.target === 100 ? fatimaPhase(shown) : null;
    $("tasbihTitle").textContent = t.title;
    $("tasbihAr").textContent = t.ar;
    $("tasbihPhrase").hidden = !ph; $("tasbihPhrase").textContent = ph ? ph.ar : ""; $("tasbihTap").classList.toggle("fat", !!ph);
    $("tasbihCount").textContent = shown; $("tasbihTarget").textContent = "of " + t.target;
    sunUpdate(t, c, shown, animate === true);
    $("tasbihStats").textContent = tasStatLine(t.id);
    $("tasbihInfo").textContent = "Rounds completed: " + Math.floor(c / t.target) + " · Total counted: " + fmtN(tcnt.total[t.id] || 0);
    [["tasbihUr", "tasUrBlock", t.ur], ["tasbihEn", "tasEnBlock", t.en], ["tasbihCtx", "tasCtxBlock", t.ctx]].forEach(x => { $(x[0]).textContent = x[2]; $(x[1]).hidden = !x[2]; });
    $("tasbihCtx").dir = /[؀-ۿ]/.test(t.ctx) ? "rtl" : "ltr";
    $("tasEditBtn").hidden = !tAdmin; updateShareBtns();
    const nx = nextTasbihId(), done = isDone(t); $("tasbihNext").hidden = false; $("tasbihNext").classList.toggle("ready", done);
    $("tasbihNext").textContent = nx ? (done ? "Mukammal \u2713  Next tasbeeh \u203A" : "Next tasbeeh \u203A") : (done ? "Mukammal \u2713  Sab ho gayin" : "Baqi koi tasbeeh nahi");
  }
  function tasTap() {
    const t = tasById(tOpen); if (!t) return;
    sunTapSound();
    tasBump(t.id, 1); tcnt.total[t.id] = (tcnt.total[t.id] || 0) + 1; tasDayAdd(1, t.id); tasSave();
    const nowC = tcnt.counts[t.id] % t.target;
    if (t.id === FATIMA && (nowC === 33 || nowC === 66)) { toast("Ab: " + fatimaPhase(nowC).tr + " (" + fatimaPhase(nowC).rng + ")"); try { navigator.vibrate && navigator.vibrate([40, 30, 40]); } catch (e) { /* ignore */ } }
    else if (tcnt.counts[t.id] % t.target === 0) { toast("Round of " + t.target + " complete"); try { navigator.vibrate && navigator.vibrate([60, 40, 60]); } catch (e) { /* ignore */ } }
    else { try { navigator.vibrate && navigator.vibrate(12); } catch (e) { /* ignore */ } }
    renderTasbih(true);
  }
  $("tasbihNext").addEventListener("click", () => {
    const nx = nextTasbihId();
    if (!nx) { toast("Aaj ki saari tasbeeh mukammal"); closeTasbih(); return; }
    tOpen = nx; sunPickTheme(); renderTasbih(); $("tasbihModal").querySelector(".tas-sheet").scrollTop = 0; sunStartBg();
  });
  function openTasbih(id) { tOpen = id; sunPickTheme(); $("tasbihModal").hidden = false; $("tasbihModal").querySelector(".tas-sheet").scrollTop = 0; renderTasbih(); sunStartBg(); }
  function closeTasbih() { sunStopPad(); $("tasbihModal").hidden = true; tOpen = null; renderTasbeeh(); renderTasToday(); }
  // admin: add / edit
  function fillSelects() {
    $("tasSlot").innerHTML = Object.keys(SLOTS).map(k => '<option value="' + k + '">' + SLOTS[k] + '</option>').join("");
    $("tasDay").innerHTML = WEEKDAYS.map((d, i) => '<option value="' + i + '">' + d + '</option>').join("");
  }
  function openTasEdit(t) {
    tEditing = t ? t.id : null; fillSelects();
    $("tasEditTitle").textContent = t ? "Edit tasbeeh" : "Add tasbeeh";
    $("tasTitle").value = t ? t.title : ""; $("tasAr").value = t ? t.ar : ""; $("tasUr").value = t ? t.ur : ""; $("tasEn").value = t ? t.en : ""; $("tasCtx").value = t ? t.ctx : "";
    $("tasSlot").value = t ? t.slot : "daily"; $("tasDay").value = String(t && t.weekday !== null ? t.weekday : 5); $("tasTarget").value = t ? t.target : 33;
    $("tasDayWrap").hidden = $("tasSlot").value !== "weekday"; $("tasDelete").hidden = !t; $("tasError").hidden = true; $("tasEditModal").hidden = false;
  }
  async function saveTas() {
    const item = { id: tEditing, title: $("tasTitle").value.trim(), ar: $("tasAr").value.trim(), ur: $("tasUr").value.trim(), en: $("tasEn").value.trim(), ctx: $("tasCtx").value.trim(),
      slot: $("tasSlot").value, weekday: $("tasSlot").value === "weekday" ? Number($("tasDay").value) : null, target: Math.floor(Number($("tasTarget").value)) };
    const fail = m => { $("tasError").textContent = m; $("tasError").hidden = false; };
    if (!item.title) return fail("Please type a short title.");
    if (!(item.target >= 1 && item.target <= 100000)) return fail("Count must be between 1 and 100000.");
    $("tasSave").disabled = true;
    try { await cloud.tasbeehSave(item); $("tasEditModal").hidden = true; toast("Saved for everybody."); await refreshLib(); }
    catch (e) { fail(e.kind ? e.message : "Could not reach the server. Check your internet and try again."); }
    $("tasSave").disabled = false;
  }
  $("tasManualAdd").addEventListener("click", () => {
    const t = tasById(tOpen); if (!t) return;
    const n = Math.floor(Number($("tasManualN").value));
    if (!Number.isFinite(n) || n < 1 || n > 100000) { toast("Write a number from 1 to 100000"); return; }
    tasBump(t.id, n); tcnt.total[t.id] = (tcnt.total[t.id] || 0) + n; tasDayAdd(n, t.id); tasSave();
    $("tasManualN").value = ""; toast(n + " added"); renderTasbih();
  });
  $("sndAzanBtn").addEventListener("click", () => { snd.azan = !snd.azan; saveSnd(); });
  $("sndBellBtn").addEventListener("click", () => { snd.bell = !snd.bell; saveSnd(); if (snd.bell) chime(); });
  $("sndTestBtn").addEventListener("click", () => { if (azanEl && !azanEl.paused) stopAzan(); else playAzan(); });
  paintSndUi(); setInterval(azanTick, 1000);
  $("tasTodayCards").addEventListener("click", e => { const b = e.target.closest("[data-tt]"); if (b) openTasbih(b.dataset.tt); });
  $("tasBack").addEventListener("click", () => showView("overview"));
  $("tasDays").addEventListener("click", e => { const b = e.target.closest("[data-wd]"); if (b) { tDay = Number(b.dataset.wd); renderTasbeeh(); } });


  // ---------- Asma-ul-Husna clock (top of the Tasbeeh page) ----------
  const AS_KEY = "qaza-salah-asma-v1";
  let ASM = null, asS = { i: 0, open: true }, asBuilt = false;
  try { const j = JSON.parse(storage.getItem(AS_KEY) || "null"); if (j) asS = { i: Math.max(0, Math.min(99, +j.i || 0)), open: j.open !== false }; } catch (e) { /* ignore */ }
  const asSave = () => { try { storage.setItem(AS_KEY, JSON.stringify(asS)); } catch (e) { /* ignore */ } };
  async function renderAsma() {
    try { if (!ASM) ASM = await fetchJson("asma.json"); } catch (e) { $("asBody").innerHTML = '<p class="times-note">Asma-ul-Husna load nahi hue.</p>'; return; }
    const body = $("asBody");
    body.hidden = false;
    if (!asBuilt) {
      const step = 360 / 99; let t = "";
      ASM.forEach((n, k) => { t += '<text class="as-n" data-k="' + k + '" transform="rotate(' + (k * step - 90).toFixed(3) + ' 180 180)" x="346" y="180" text-anchor="end" dominant-baseline="central">' + esc(n.e) + '</text>'; });
      let ticks = ""; for (let q = 0; q < 4; q++) ticks += '<line x1="180" y1="6" x2="180" y2="17" class="as-tick" transform="rotate(' + (q * 90) + ' 180 180)"/>';
      body.innerHTML = '<div class="as-rem"><span>REMAINING</span><b id="asRem">99</b></div><div class="as-bar" id="asBar">' + "<i></i>".repeat(12) + '</div>' +
        '<button class="as-clock" id="asClock" aria-label="Read the next name"><svg viewBox="0 0 360 360" role="img"><circle cx="180" cy="180" r="176" class="as-rim"/><circle cx="180" cy="180" r="112" class="as-in"/>' + ticks + t +
        '<g id="asHand" style="transform-origin:180px 180px"><line x1="180" y1="180" x2="338" y2="180" class="as-hand"/><circle cx="180" cy="180" r="4.5" class="as-pin"/></g>' +
        '<circle cx="180" cy="180" r="40" class="as-hub"/><path d="M190 158a24 24 0 1 0 0 44a19 19 0 1 1 0-44z" class="as-moon"/></svg></button>' +
        '<div class="as-name" id="asName"></div><div class="as-row"><button class="mini-btn" id="asPrev">‹ Back</button><button class="mini-btn" id="asReset">↺ Restart</button></div>';
      asBuilt = true;
    }
    asPaint(true);
  }
  function asPaint(first) {
    if (!ASM || !asBuilt) return;
    const i = asS.i, rem = 99 - i, step = 360 / 99, done = i >= 99, k = Math.min(i, 98);
    $("asRem").textContent = rem;
    const filled = Math.ceil(rem / 99 * 12), hue = Math.round(120 * (1 - rem / 99));
    $("asBar").querySelectorAll("i").forEach((e, x) => { e.style.background = x < filled ? "hsl(" + hue + " 70% 48%)" : ""; });
    $("asBar").style.setProperty("--ah", hue);
    $("asHand").style.transform = "rotate(" + (k * step - 90) + "deg)"; $("asHand").style.transition = first ? "none" : "";
    document.querySelectorAll("#asClock .as-n").forEach(n => { const x = +n.dataset.k; n.classList.toggle("done", x < i); n.classList.toggle("cur", x === i && !done); });
    const n = ASM[k];
    $("asName").innerHTML = done ? '<div class="as-en">Masha-Allah</div><p class="as-ur" lang="ur">۹۹ نام مکمل ہوئے</p><p class="as-hint">Dobara shuru karne ke liye Restart dabayein</p>' :
      '<div class="as-en">' + esc(n.e) + '</div><div class="as-ar" lang="ar" dir="rtl">' + esc(n.a) + '</div><p class="as-ur" lang="ur" dir="rtl">' + esc(n.u) + '</p><p class="as-hint">' + (i + 1) + ' / 99 · parh kar clock par tap karein</p>';
  }
  $("asmaCard").addEventListener("click", e => {
    if (e.target.closest("#asClock")) { if (asS.i < 99) { asS.i++; asSave(); asPaint(false); } return; }
    if (e.target.closest("#asPrev")) { if (asS.i > 0) { asS.i--; asSave(); asPaint(false); } return; }
    if (e.target.closest("#asReset")) { asS.i = 0; asSave(); asPaint(false); }
  });

  // ---------- Azkaar (inside Tasbeeh page) ----------
  const AZK_KEY = "qaza-salah-azkaar-v1";
  let AZ = null, azSec = 1, azCnt = { day: "", c: {} }, azOpt = { tr: false, en: true, ur: true };
  const AZO_KEY = "qaza-salah-azk-opts-v1";
  try { const j = JSON.parse(storage.getItem(AZO_KEY) || "null"); if (j) azOpt = { tr: !!j.tr, en: !!j.en, ur: !!j.ur }; } catch (e) { /* ignore */ }
  try { const j = JSON.parse(storage.getItem(AZK_KEY) || "null"); if (j && j.c) azCnt = j; } catch (e) { /* ignore */ }
  function azRoll() { const k = ST.nowPlace().key; if (azCnt.day !== k) azCnt = { day: k, c: {} }; }
  // ---------- Masnoon Duain: search + category cards + dua list ----------
  const DU = { sec: null, q: "", n: 30, idx: null, sug: [["Safar · سفر", "سفر"], ["Sone ki dua · سونے", "سونے"], ["Istighfar · استغفار", "استغفار"]] };
  const duaCard = it => {
    const o = azOpt, c = azCnt.c[it.n] || 0, note = !it.ar;
    return '<section class="az-card">' + (it.h || it.c ? '<p class="az-h" lang="ur" dir="rtl">' + (it.h ? esc(it.h) : "") + (it.c ? ' <b class="az-x">× ' + it.c + '</b>' : "") + '</p>' : "") +
      (it.ar ? '<p class="az-ar" lang="ar" dir="rtl">' + esc(it.ar) + '</p>' : "") +
      (it.tr && o.tr ? '<p class="az-tr" dir="ltr">' + esc(it.tr) + '</p>' : "") +
      (it.ur && (o.ur || note) ? '<p class="az-ur" lang="ur" dir="rtl">' + esc(it.ur) + '</p>' : "") +
      (it.en && (o.en || note) ? '<p class="az-en" dir="ltr">' + esc(it.en) + '</p>' : "") +
      (it.rp ? '<p class="az-rp">' + esc(it.rp) + (it.rpu ? ' · <span lang="ur">' + esc(it.rpu) + '</span>' : "") + '</p>' : "") +
      (it.r ? '<p class="az-ref" dir="auto">' + esc(it.r) + (it.ru ? ' · <span lang="ur">' + esc(it.ru) + '</span>' : "") + '</p>' : "") +
      (it.bu ? '<details class="az-bg"><summary>Pas-e-manzar · پس منظر</summary><p lang="ur" dir="rtl">' + esc(it.bu) + '</p></details>' : "") +
      (it.c ? '<button class="az-tap' + (c >= it.c ? " full" : "") + '" data-azc="' + it.n + '" data-max="' + it.c + '">' + c + ' / ' + it.c + (c >= it.c ? " ✓" : " · tap") + '</button>' : "") + '</section>';
  };
  const duaTog = () => '<div class="az-opts">' + [["tr", "Roman"], ["en", "English"], ["ur", "اردو"]].map(x => '<button class="chip' + (azOpt[x[0]] ? " active" : "") + '" data-azo="' + x[0] + '">' + x[1] + '</button>').join("") + '</div>';
  function duaIndex() {
    if (DU.idx) return DU.idx;
    DU.idx = [];
    AZ.forEach(sec => sec.items.forEach(it => DU.idx.push({ sec, it, t: hkNorm([it.h, it.ar, it.tr, it.en, it.ur, sec.te, sec.tu, sec.subs[it.s] ? sec.subs[it.s].te + " " + sec.subs[it.s].tu : ""].join(" ")) })));
    return DU.idx;
  }
  async function renderDuas() {
    const body = $("duasBody");
    try { if (!AZ) AZ = await fetchJson("azkaar.json"); } catch (e) { body.innerHTML = '<p class="times-note">Duain load nahi huin. Internet check karke dobara kholo.</p>'; return; }
    if (view !== "duas") return;
    azRoll();
    $("duSug").innerHTML = DU.sug.map((s, i) => '<button class="chip" data-dsug="' + i + '">' + s[0] + '</button>').join("");
    const inSec = DU.sec !== null, q = DU.q.trim();
    $("duasTop").hidden = inSec;
    if (inSec) {
      const sec = AZ.find(x => x.id === DU.sec) || AZ[0], multi = sec.subs.length > 1;
      let last = -1, html = '<div class="sr-nav"><button class="secondary-btn" data-dback="1">‹ Sab categories</button></div><p class="az-count">' + esc(sec.te) + ' · <span lang="ur">' + esc(sec.tu) + '</span> · ' + sec.items.length + ' duain</p>' + duaTog();
      sec.items.forEach(it => { if (multi && it.s !== last) { last = it.s; const sb = sec.subs[it.s]; html += '<h3 class="az-sub">' + esc(sb.te) + ' · <span lang="ur">' + esc(sb.tu) + '</span></h3>'; } html += duaCard(it); });
      body.innerHTML = html; return;
    }
    if (!q) {
      $("duSugT").hidden = false;
      body.innerHTML = '<div class="xgrid">' + AZ.map((s, i) => xcard("", ["sun", "sun", "duas", "duas", "namaz", "namaz", "current", "duas", "duas", "duas", "duas", "qaza", "kids", "qaza", "quran", "tasbeeh", "qibla", "seerah", "book"][i] || "duas", esc(s.te), s.items.length + " duain", "Open", ["y", "p", "b", "v", "g", "y", "p", "b", "v", "g", "y", "p", "b", "v", "g", "y", "p", "b", "v"][i % 19]).replace('data-go=""', 'data-dsec="' + s.id + '"')).join("") + '</div>';
      return;
    }
    $("duSugT").hidden = true;
    const ws = hkNorm(q).split(/\s+/).filter(Boolean);
    const res = duaIndex().filter(x => ws.every(w => x.t.indexOf(w) >= 0)), secs = AZ.filter(s => ws.every(w => hkNorm(s.te + " " + s.tu).indexOf(w) >= 0));
    let html = '<div class="hs-head"><button class="mini-btn" data-dclear="1">‹ Wapas</button><span>“' + esc(q) + '” · ' + res.length + ' natije</span></div>';
    if (secs.length) html += '<p class="az-count">Sections</p><div class="xgrid">' + secs.map(s => xcard("", "duas", esc(s.te), s.items.length + " duain", "Open", "g").replace('data-go=""', 'data-dsec="' + s.id + '"')).join("") + '</div>';
    if (!res.length) html += '<p class="times-note">Kuch nahi mila. Koi aur lafz (Urdu, English ya Roman) try karo.</p>';
    else html += duaTog() + res.slice(0, DU.n).map(x => '<p class="az-sub">' + esc(x.sec.te) + ' · <span lang="ur">' + esc(x.sec.tu) + '</span></p>' + duaCard(x.it)).join("") + (res.length > DU.n ? '<button class="secondary-btn hs-deep" data-dmore="1">Aur dikhao (' + (res.length - DU.n) + ')</button>' : "");
    body.innerHTML = html;
  }
  const duSearch = () => { DU.q = $("duSearch").value; DU.n = 30; DU.sec = null; renderDuas(); };
  $("duGo").addEventListener("click", duSearch);
  $("duSearch").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); $("duSearch").blur(); duSearch(); } });
  $("duSearch").addEventListener("search", () => { if (!$("duSearch").value) duSearch(); });
  $("duSug").addEventListener("click", e => { const b = e.target.closest("[data-dsug]"); if (!b) return; const s = DU.sug[+b.dataset.dsug]; $("duSearch").value = s[1]; duSearch(); });
  $("duasBody").addEventListener("click", e => {
    const ob = e.target.closest("[data-azo]");
    if (ob) { azOpt[ob.dataset.azo] = !azOpt[ob.dataset.azo]; try { storage.setItem(AZO_KEY, JSON.stringify(azOpt)); } catch (er) { /* ignore */ } renderDuas(); return; }
    const sc = e.target.closest("[data-dsec]"); if (sc) { DU.sec = +sc.dataset.dsec; renderDuas(); window.scrollTo(0, 0); return; }
    if (e.target.closest("[data-dback]")) { DU.sec = null; renderDuas(); window.scrollTo(0, 0); return; }
    if (e.target.closest("[data-dclear]")) { DU.q = ""; $("duSearch").value = ""; renderDuas(); return; }
    if (e.target.closest("[data-dmore]")) { DU.n += 30; renderDuas(); return; }
    const t = e.target.closest("[data-azc]"); if (!t) return;
    azRoll(); const n = t.dataset.azc, mx = +t.dataset.max, c = azCnt.c[n] || 0;
    azCnt.c[n] = c >= mx ? 0 : c + 1;
    try { storage.setItem(AZK_KEY, JSON.stringify(azCnt)); } catch (er) { /* ignore */ }
    const v = azCnt.c[n]; t.textContent = v + " / " + mx + (v >= mx ? " ✓" : " · tap"); t.classList.toggle("full", v >= mx);
  });
  $("tasFilters").addEventListener("click", e => { const b = e.target.closest("[data-f]"); if (b) { asJustOpened = b.dataset.f === "asma"; tFilter = b.dataset.f; renderTasbeeh(); } });
  $("tasList").addEventListener("click", e => { const p = e.target.closest("[data-tedit]"); if (p) { e.stopPropagation(); const t = tasById(p.dataset.tedit); if (t) openTasEdit(t); return; } const b = e.target.closest("[data-id]"); if (b) openTasbih(b.dataset.id); });
  $("tasAddBtn").addEventListener("click", () => { openTasEdit(null); if (tFilter === "day") { $("tasSlot").value = "weekday"; $("tasDay").value = String(tDay === null ? todayWd() : tDay); $("tasDayWrap").hidden = false; } });
  $("tasEditBtn").addEventListener("click", () => { const t = tasById(tOpen); if (t) openTasEdit(t); });
  $("tasSlot").addEventListener("change", () => { $("tasDayWrap").hidden = $("tasSlot").value !== "weekday"; });
  $("tasEditClose").addEventListener("click", () => { $("tasEditModal").hidden = true; });
  $("tasSave").addEventListener("click", saveTas);
  $("tasDelete").addEventListener("click", async () => {
    const t = tasById(tEditing); if (!t) return;
    const ok = await confirmDialog({ title: "Delete this tasbeeh?", message: "\"" + t.title + "\" will be removed for everybody.", ok: "Delete" }); if (!ok) return;
    try { await cloud.tasbeehDelete(t.id); $("tasEditModal").hidden = true; $("tasbihModal").hidden = true; tOpen = null; toast("Deleted."); await refreshLib(); }
    catch (e) { toast(e.kind ? e.message : "Could not reach the server."); }
  });
  $("tasbihClose").addEventListener("click", e => { e.stopPropagation(); closeTasbih(); });
  $("tasbihModal").addEventListener("click", e => { if (e.target === $("tasbihModal")) closeTasbih(); });
  $("tasScene").addEventListener("click", tasTap);
  $("tasbihUndo").addEventListener("click", () => { tasRoll(); const t = tasById(tOpen); if (t && (tcnt.counts[t.id] || 0) > 0) { tcnt.counts[t.id]--; tcnt.total[t.id] = Math.max(0, (tcnt.total[t.id] || 0) - 1); tasDayAdd(-1, t.id); tasSave(); renderTasbih(); } });
  $("tasbihReset").addEventListener("click", async () => {
    const t = tasById(tOpen); if (!t || !(tcnt.counts[t.id] > 0)) return;
    const ok = await confirmDialog({ title: "Start this count again?", message: "The count goes back to 0. The total on this phone is kept.", ok: "Reset" });
    if (ok) { tcnt.counts[t.id] = 0; tasSave(); renderTasbih(); }
  });

  // ---------- Quran ----------
  const SQ = window.SalahQuran, QKEY = "qaza-salah-quran-v1", QPREF = "qaza-salah-quran-prefs-v1";
  let qs = SQ.empty();
  try { qs = SQ.clean(JSON.parse(storage.getItem(QKEY) || "null")); } catch (e) { /* start fresh */ }
  let qPrefs = { ur: true, en: true };
  try { const p = JSON.parse(storage.getItem(QPREF) || "null"); if (p && typeof p === "object") qPrefs = { ur: p.ur !== false, en: p.en !== false }; } catch (e) { /* defaults */ }
  let qMeta = null, qAr = null, qUr = null, qEn = null, qLoading = null, qCur = null, qFilter = "", qLastSync = 0, qPushT = null, qTab = "surah";
  const PARAS = [[1,1,"الم","Alif Laam Meem"],[2,142,"سَيَقُولُ","Sayaqool"],[2,253,"تِلْكَ الرُّسُلُ","Tilkar Rusul"],[3,93,"لَنْ تَنَالُوا","Lan Tanaloo"],[4,24,"وَالْمُحْصَنَاتُ","Wal Muhsanat"],[4,148,"لَا يُحِبُّ اللَّهُ","La Yuhibbullah"],[5,82,"وَإِذَا سَمِعُوا","Wa Iza Samiu"],[6,111,"وَلَوْ أَنَّنَا","Wa Lau Annana"],[7,88,"قَالَ الْمَلَأُ","Qalal Malao"],[8,41,"وَاعْلَمُوا","Walamu"],[9,93,"يَعْتَذِرُونَ","Yatazeroon"],[11,6,"وَمَا مِنْ دَابَّةٍ","Wa Ma Min Dabbah"],[12,53,"وَمَا أُبَرِّئُ","Wa Ma Ubarrio"],[15,1,"رُبَمَا","Rubama"],[17,1,"سُبْحَانَ الَّذِي","Subhanal Lazi"],[18,75,"قَالَ أَلَمْ","Qal Alam"],[21,1,"اقْتَرَبَ","Iqtaraba"],[23,1,"قَدْ أَفْلَحَ","Qad Aflaha"],[25,21,"وَقَالَ الَّذِينَ","Wa Qalal Lazina"],[27,56,"أَمَّنْ خَلَقَ","Amman Khalaq"],[29,46,"اتْلُ مَا أُوحِيَ","Utlu Ma Uhiya"],[33,31,"وَمَنْ يَقْنُتْ","Wa Man Yaqnut"],[36,28,"وَمَا لِيَ","Wa Mali"],[39,32,"فَمَنْ أَظْلَمُ","Faman Azlam"],[41,47,"إِلَيْهِ يُرَدُّ","Ilaihi Yuraddu"],[46,1,"حم","Ha Meem"],[51,31,"قَالَ فَمَا خَطْبُكُمْ","Qala Fama Khatbukum"],[58,1,"قَدْ سَمِعَ اللَّهُ","Qad Samiallahu"],[67,1,"تَبَارَكَ الَّذِي","Tabarakal Lazi"],[78,1,"عَمَّ","Amma"]].map((p, i) => ({ n: i + 1, s: p[0], a: p[1], ar: p[2], t: p[3] }));
  const fetchJson = f => fetch(f).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  const qCounts = () => qMeta.map(x => x.c);
  const qStore = () => { try { storage.setItem(QKEY, JSON.stringify(qs)); } catch (e) { /* ignore */ } };
  const qSurahName = s => qMeta[s - 1].t;
  async function qLoadMeta() { if (!qMeta) qMeta = await fetchJson("quran-meta.json"); }
  async function qLoadAll() {
    await qLoadMeta();
    if (qAr && qUr && qEn) return;
    if (!qLoading) qLoading = Promise.all([fetchJson("quran-ar.json"), fetchJson("quran-ur.json"), fetchJson("quran-en.json")]).then(r => { qAr = r[0]; qUr = r[1]; qEn = r[2]; }).finally(() => { qLoading = null; });
    await qLoading;
  }
  async function qSync(force) {
    if (!cloudOn || !cloud.isSignedIn()) return;
    if (!force && Date.now() - qLastSync < 60000) return;
    qLastSync = Date.now();
    try {
      const remote = await cloud.quranGet(), merged = SQ.merge(qs, remote || {}), changed = !SQ.same(merged, qs);
      qs = merged; qStore();
      if (!remote || !SQ.same(merged, remote)) await cloud.quranSave(qs);
      if (changed && view === "quran") { if (!$("qHome").hidden) renderQHome(); else if (qCur && qAr) paintReadMarks(); }
    } catch (e) { /* offline: stays on this phone and syncs next time */ }
  }
  function qPushSoon() { clearTimeout(qPushT); qPushT = setTimeout(() => qSync(true), 2500); }
  function qChanged() { qStore(); qPushSoon(); }
  const nowMs = () => Date.now();

  function renderQHome() {
    if (!qMeta) return;
    const p = SQ.progress(qs, qCounts());
    $("qProgNum").textContent = fmtN(p.done) + " of " + fmtN(p.total) + " ayaat";
    $("qProgBar").style.width = p.pct + "%";
    const bm = SQ.bookmarks(qs).length;
    $("qProgSub").textContent = pct1(p.pct) + " read · " + bm + " bookmark" + (bm === 1 ? "" : "s") + (qs.last ? "" : " · Tap ✓ on an ayah to mark how far you have read.");
    $("qContinue").textContent = qs.last ? "Continue · " + qSurahName(qs.last.s) + " " + qs.last.s + ":" + qs.last.a : "Start with Al-Fatihah";
    const f = qFilter.trim().toLowerCase();
    document.querySelectorAll("#qTabs [data-qt]").forEach(b => b.classList.toggle("on", b.dataset.qt === qTab));
    $("qSearch").placeholder = qTab === "para" ? "Search a para (name or number)" : "Search a surah (name or number)";
    if (qTab === "para") {
      const ps = PARAS.filter(x => !f || String(x.n) === f || x.t.toLowerCase().indexOf(f) >= 0 || x.ar.indexOf(qFilter.trim()) >= 0);
      $("qSurahs").className = "qcards para";
      $("qSurahs").innerHTML = ps.length ? ps.map(x => '<button class="qcard" data-para="' + x.n + '"><span class="qc-no">' + x.n + '</span><span class="qc-lab"><small lang="ur">پارہ ' + urNum(x.n) + '</small><b lang="ar" dir="rtl">' + esc(x.ar) + '</b><em>' + esc(x.t) + '</em></span><span class="qc-foot">' + esc((qMeta[x.s - 1] || {}).t || "") + ' ' + x.s + ':' + x.a + '</span></button>').join("") : '<p class="circles-empty">No para found.</p>';
      return;
    }
    const rows = qMeta.filter(x => !f || String(x.n) === f || x.t.toLowerCase().indexOf(f) >= 0 || x.e.toLowerCase().indexOf(f) >= 0 || x.ar.indexOf(qFilter.trim()) >= 0);
    $("qSurahs").className = "qcards surah";
    $("qSurahs").innerHTML = rows.length ? rows.map(x => {
      const r = SQ.readCount(qs, qCounts(), x.n), full = r >= x.c;
      return '<button class="qcard' + (full ? " done" : "") + '" data-s="' + x.n + '"><span class="qc-no">' + x.n + '</span>' + (full ? '<span class="qc-tick">✓</span>' : "") + '<span class="qc-lab"><b lang="ar" dir="rtl">' + esc(x.ar) + '</b><em>' + esc(x.t) + '</em></span><span class="qc-foot">' + x.c + ' ayaat' + (r > 0 && !full ? ' · ' + Math.round(r / x.c * 100) + '%' : "") + '</span>' +
        (r > 0 && !full ? '<span class="qc-mini"><i style="width:' + (r / x.c * 100) + '%"></i></span>' : "") + '</button>';
    }).join("") : '<p class="circles-empty">No surah found.</p>';
  }
  async function openQuranHome() {
    $("qHome").hidden = false; $("qReader").hidden = true; $("qMarks").hidden = true;
    try { await qLoadMeta(); renderQHome(); } catch (e) { $("qSurahs").innerHTML = '<p class="circles-empty">Could not load the Quran list. Check your internet once; after that it works offline.</p>'; }
    qLoadAll().catch(() => {});            // start loading the text in the background
    qSync(false);
  }
  function applyQPrefs() { $("qAyahs").classList.toggle("no-ur", !qPrefs.ur); $("qAyahs").classList.toggle("no-en", !qPrefs.en); $("qUrOn").checked = qPrefs.ur; $("qEnOn").checked = qPrefs.en; }
  function paintReadMarks() {
    if (!qCur) return;
    const r = SQ.readCount(qs, qCounts(), qCur), c = qCounts()[qCur - 1];
    document.querySelectorAll("#qAyahs .q-ayah").forEach(el => {
      const a = Number(el.dataset.a); el.classList.toggle("read", a <= r);
      el.querySelector('[data-act="bm"]').classList.toggle("on", SQ.isBookmarked(qs, qCur, a));
      el.querySelector('[data-act="bm"]').textContent = SQ.isBookmarked(qs, qCur, a) ? "★" : "☆";
      el.querySelector('[data-act="read"]').classList.toggle("on", a === r);
    });
    $("qFinish").textContent = r >= c ? "Surah marked as fully read ✓ (tap to undo)" : "Mark this surah as fully read ✓";
  }
  async function openReader(s, a) {
    $("qHome").hidden = true; $("qMarks").hidden = true; $("qReader").hidden = false; qCur = s; qStart = { s, a: a || 1 };
    $("qHead").innerHTML = '<p class="circles-empty">Loading…</p>'; $("qAyahs").innerHTML = "";
    try { await qLoadAll(); } catch (e) {
      $("qHead").innerHTML = '<p class="circles-empty">Could not load the Quran text. Check your internet (needed only the first time), then try again.</p><button class="primary-btn" id="qRetry" style="width:100%">Try again</button>';
      $("qRetry").addEventListener("click", () => openReader(s, a)); return;
    }
    const m = qMeta[s - 1];
    $("qHead").innerHTML = '<span class="q-name-ar" lang="ar">' + esc(m.ar) + '</span><b>' + m.n + '. ' + esc(m.t) + '</b><small>' + esc(m.e) + ' · ' + m.c + ' ayaat · ' + (m.ty === "meccan" ? "Meccan" : "Medinan") + '</small>' +
      (s !== 1 && s !== 9 ? '<p class="q-bism" lang="ar" dir="rtl">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</p>' : "");
    $("qAyahs").innerHTML = qAr[s - 1].map((t, i) => '<div class="q-ayah" data-a="' + (i + 1) + '" id="qa' + (i + 1) + '"><div class="q-ayah-top"><span class="q-badge">' + s + ':' + (i + 1) + '</span><span class="q-acts">' +
      '<button class="q-act" data-act="bm" aria-label="Bookmark">☆</button><button class="q-act" data-act="read" aria-label="Mark as read up to here">✓</button></span></div>' +
      '<p class="q-ar" lang="ar" dir="rtl">' + esc(t) + '</p><p class="q-ur" lang="ur" dir="rtl">' + esc(qUr[s - 1][i]) + '</p><p class="q-en">' + esc(qEn[s - 1][i]) + '</p></div>').join("");
    $("qPrev").disabled = s <= 1; $("qNext").disabled = s >= 114;
    applyQPrefs(); paintReadMarks();
    window.scrollTo(0, 0);
    if (a && a > 1) { const el = $("qa" + a); if (el) { el.scrollIntoView({ block: "start" }); el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 2200); } }
    qSync(false);
  }
  function resumePoint(s) { const r = SQ.readCount(qs, qCounts(), s); return r > 0 && r < qCounts()[s - 1] ? r + 1 : 1; }
  function trackLast() {
    if (view !== "quran" || $("qReader").hidden || !qCur) return;
    const els = document.querySelectorAll("#qAyahs .q-ayah"); let a = 0;
    for (const el of els) { if (el.getBoundingClientRect().bottom > 100) { a = Number(el.dataset.a); break; } }
    if (a && (!qs.last || qs.last.s !== qCur || qs.last.a !== a)) { qs.last = { s: qCur, a, t: nowMs() }; qChanged(); }
  }
  let qScrollT = null;
  window.addEventListener("scroll", () => { if (view !== "quran" || $("qReader").hidden) return; clearTimeout(qScrollT); qScrollT = setTimeout(trackLast, 500); }, { passive: true });
  async function openMarks() {
    $("qHome").hidden = true; $("qReader").hidden = true; $("qMarks").hidden = false;
    const list = SQ.bookmarks(qs);
    if (!list.length) { $("qMarksList").innerHTML = '<p class="circles-empty">No bookmarks yet. Open any surah and tap ☆ on an ayah.</p>'; return; }
    try { await qLoadAll(); } catch (e) { $("qMarksList").innerHTML = '<p class="circles-empty">Could not load the Quran text. Check your internet.</p>'; return; }
    $("qMarksList").innerHTML = list.map(x => '<button class="q-mark-row" data-s="' + x.s + '" data-a="' + x.a + '"><b>' + esc(qSurahName(x.s)) + ' · ' + x.s + ':' + x.a + '</b><p lang="ar" dir="rtl">' + esc(qAr[x.s - 1][x.a - 1]) + '</p></button>').join("");
  }
  $("qSurahs").addEventListener("click", e => {
    const p = e.target.closest("[data-para]");
    if (p) { const x = PARAS[Number(p.dataset.para) - 1]; if (x) openReader(x.s, x.a); return; }
    const b = e.target.closest("[data-s]"); if (b) { const s = Number(b.dataset.s); openReader(s, resumePoint(s)); }
  });
  $("qTabs").addEventListener("click", e => { const b = e.target.closest("[data-qt]"); if (!b) return; qTab = b.dataset.qt; qFilter = ""; $("qSearch").value = ""; renderQHome(); });
  $("qSearch").addEventListener("input", e => { qFilter = e.target.value; renderQHome(); });
  $("qContinue").addEventListener("click", () => { if (qs.last) openReader(qs.last.s, qs.last.a); else openReader(1, 1); });

  // ---------- Goals: "Read 10 ayat" (counts the ayat you mark with the tick in the Quran) ----------
  const GKEY = "qaza-salah-goal-v1";
  let goal = { n: 10, day: "", base: 0 };
  try { const g = JSON.parse(storage.getItem(GKEY) || "null"); if (g && g.n > 0) goal = { n: Math.min(1000, Math.floor(g.n)), day: String(g.day || ""), base: Number(g.base) || 0 }; } catch (e) { /* defaults */ }
  const goalSave = () => { try { storage.setItem(GKEY, JSON.stringify(goal)); } catch (e) { /* ignore */ } };
  // Ayat you read today are also counted when you bookmark (☆) or tick (✓) an ayah: everything from where you opened the surah up to that ayah.
  const GCOV = "qaza-salah-goal-cov-v1";
  let gcov = { day: "", cov: {} };
  try { const g = JSON.parse(storage.getItem(GCOV) || "null"); if (g && g.cov) gcov = { day: String(g.day || ""), cov: g.cov }; } catch (e) { /* defaults */ }
  let qStart = { s: 0, a: 1 };
  function gcovAdd(s, from, to) {
    const k = todayKey(); if (gcov.day !== k) gcov = { day: k, cov: {} };
    if (!(to >= from)) return;
    const list = (gcov.cov[s] || []).concat([[from, to]]).sort((x, y) => x[0] - y[0]), out = [];
    list.forEach(r => { const l = out[out.length - 1]; if (l && r[0] <= l[1] + 1) l[1] = Math.max(l[1], r[1]); else out.push([r[0], r[1]]); });
    gcov.cov[s] = out;
    try { storage.setItem(GCOV, JSON.stringify(gcov)); } catch (e) { /* ignore */ }
  }
  function gcovCount() { if (gcov.day !== todayKey()) return 0; let n = 0; Object.keys(gcov.cov).forEach(s => gcov.cov[s].forEach(r => { n += r[1] - r[0] + 1; })); return n; }
  function gcovMark(s, a) { if (qStart.s === s && a >= qStart.a) { gcovAdd(s, qStart.a, a); qStart.a = a + 1; } else gcovAdd(s, a, a); }
  // ayat marked as read today = total read now - total read when today started (or the ayat you read and marked/bookmarked, whichever is more)
  async function goalState() {
    try { await qLoadMeta(); } catch (e) { return null; }
    const tot = SQ.progress(qs, qCounts()).done, k = todayKey();
    if (goal.day !== k) { goal.day = k; goal.base = tot; goalSave(); } else if (tot < goal.base) { goal.base = tot; goalSave(); }
    const p = Math.max(tot - goal.base, gcovCount()), last = qs.last ? { s: qs.last.s, name: qSurahName(qs.last.s), ar: qMeta[qs.last.s - 1].ar, a: Math.min(SQ.readCount(qs, qCounts(), qs.last.s) || qs.last.a, qCounts()[qs.last.s - 1]) } : null;
    return { p, n: goal.n, last, total: tot };
  }
  async function renderGoalCard() {
    const g = await goalState(); if (!g || !$("goalCard")) return;
    $("goalT").textContent = "Read " + g.n + " ayat"; $("goalN").textContent = Math.min(g.p, g.n) + " / " + g.n;
    $("goalBar").style.width = Math.min(100, g.p / g.n * 100) + "%";
    $("goalSub").textContent = g.p >= g.n ? "✓ Mashallah, aaj ka goal poora" : (g.last ? g.last.name + " · ayat " + g.last.a + " tak parh liya · tap karke wahin se parho" : "Tap karo aur Quran parhna shuru karo");
  }
  async function goalOpenQuran() {
    showView("quran");
    try { await qLoadMeta(); } catch (e) { return; }
    if (qs.last) { const s = qs.last.s, c = qCounts()[s - 1], r = SQ.readCount(qs, qCounts(), s); openReader(s, Math.min(c, r + 1)); } else openReader(1, 1);
  }
  $("goalCard").addEventListener("click", goalOpenQuran);
  async function renderGoals() {
    const body = $("goalsBody"); body.innerHTML = '<p class="times-note">Load ho raha hai…</p>';
    const g = await goalState(); if (view !== "goals") return;
    if (!g) { body.innerHTML = '<p class="times-note">Quran ki list load nahi hui. Internet check karke dobara kholo.</p>'; return; }
    const done = Math.min(g.p, g.n), C2 = 2 * Math.PI * 50, off = C2 * (1 - done / g.n);
    body.innerHTML = '<div class="gcard"><small>AAJ KA GOAL · TODAY GOAL</small><b>Read ' + g.n + ' ayat · <span lang="ur">قرآن پڑھیں</span></b>' +
      '<div class="gring"><svg viewBox="0 0 120 120" width="150"><circle cx="60" cy="60" r="50" fill="none" stroke="var(--line)" stroke-width="12"/><circle cx="60" cy="60" r="50" fill="none" stroke="var(--accent)" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + C2.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 60 60)"/></svg><div class="gr-n"><b>' + done + '</b><span>of ' + g.n + ' ayat</span></div></div>' +
      '<div class="glast"><small>Aakhri parhi hui · Bookmark</small>' + (g.last ? '<b>' + esc(g.last.name) + ' · <span lang="ur">' + esc(g.last.ar) + '</span></b><span>Ayat ' + g.last.a + ' tak parh liya</span>' : '<b>Abhi shuru nahi kiya</b><span>Surah Al-Fatihah se shuru karo</span>') + '</div>' +
      '<button class="primary-btn" id="goalGo" style="width:100%">Quran kholo (wahin se)</button>' +
      '<p class="times-note">Quran mein ayat parhne ke baad us ayat par ✓ dabao. Jitni ayat aaj ✓ ho jayen, goal mein ginti barhti hai.</p>' +
      '<div class="gstep"><span>Roz ka goal</span><button class="mini-btn" data-gn="-5">−5</button><b>' + g.n + '</b><button class="mini-btn" data-gn="5">+5</button></div></div>';
  }
  $("goalsBody").addEventListener("click", e => {
    if (e.target.closest("#goalGo")) { goalOpenQuran(); return; }
    const s = e.target.closest("[data-gn]"); if (s) { goal.n = Math.max(1, Math.min(1000, goal.n + Number(s.dataset.gn))); goalSave(); renderGoals(); renderGoalCard(); }
  });
  $("qMarksBtn").addEventListener("click", openMarks);
  $("qMarksBack").addEventListener("click", openQuranHome);
  $("qMarksList").addEventListener("click", e => { const b = e.target.closest("[data-s]"); if (b) openReader(Number(b.dataset.s), Number(b.dataset.a)); });
  $("qBack").addEventListener("click", () => { trackLast(); qCur = null; openQuranHome(); window.scrollTo(0, 0); });
  $("qPrev").addEventListener("click", () => { if (qCur > 1) openReader(qCur - 1, 1); });
  $("qNext").addEventListener("click", () => { if (qCur < 114) openReader(qCur + 1, 1); });
  $("qUrOn").addEventListener("change", e => { qPrefs.ur = e.target.checked; try { storage.setItem(QPREF, JSON.stringify(qPrefs)); } catch (x) { /* ignore */ } applyQPrefs(); });
  $("qEnOn").addEventListener("change", e => { qPrefs.en = e.target.checked; try { storage.setItem(QPREF, JSON.stringify(qPrefs)); } catch (x) { /* ignore */ } applyQPrefs(); });
  $("qAyahs").addEventListener("click", e => {
    const btn = e.target.closest("[data-act]"), box = e.target.closest(".q-ayah"); if (!btn || !box) return;
    const a = Number(box.dataset.a), t = nowMs();
    if (btn.dataset.act === "bm") { const on = SQ.toggleBookmark(qs, qCur, a, t); if (on) gcovMark(qCur, a); toast(on ? "Bookmarked " + qCur + ":" + a : "Bookmark removed"); }
    else { const cur = SQ.readCount(qs, qCounts(), qCur); SQ.setRead(qs, qCur, cur === a ? a - 1 : a, t); qs.last = { s: qCur, a, t }; if (cur !== a) gcovMark(qCur, a); toast(cur === a ? "Read mark removed" : "Marked as read up to " + qCur + ":" + a); }
    qChanged(); paintReadMarks();
  });
  $("qFinish").addEventListener("click", () => {
    const c = qCounts()[qCur - 1], full = SQ.readCount(qs, qCounts(), qCur) >= c;
    SQ.setRead(qs, qCur, full ? 0 : c, nowMs()); qChanged(); paintReadMarks(); toast(full ? "Surah read mark removed" : qSurahName(qCur) + " marked as read");
  });

  // ---------- ayah of the day ----------
  let aodNow = null;
  async function loadAyahOfDay() {
    try {
      const list = await fetchJson("ayah-of-day.json"), d = SQ.ayahOfDay(list, ST.nowPlace().key); if (!d) return;
      aodNow = d;
      $("aodLabel").textContent = "AYAH OF THE DAY · " + d.n.toUpperCase() + " " + d.r;
      $("aodAr").textContent = d.ur; $("aodCard").classList.toggle("long", d.ur.length > 110); $("aodFullAr").textContent = d.ar; $("aodUr").textContent = d.ur; $("aodEn").textContent = d.en; $("aodCard").hidden = false;
    } catch (e) { $("aodCard").hidden = true; }
  }
  const closeAod = () => { $("aodModal").hidden = true; };
  onCard($("aodCard"), () => { if (aodNow) $("aodModal").hidden = false; });
  $("aodClose").addEventListener("click", closeAod); $("aodClose2").addEventListener("click", closeAod);
  $("aodModal").addEventListener("click", e => { if (e.target === $("aodModal")) closeAod(); });
  $("aodOpen").addEventListener("click", async () => { if (!aodNow) return; closeAod(); showView("quran"); try { await qLoadMeta(); } catch (e) { /* shown by the reader */ } openReader(aodNow.s, aodNow.a); });

  // ---------- prayer notifications (Web Push) ----------
  const VAPID_PUBLIC = "BCncyKznesmwjLyFP_d8PoRJ5QzY3teZgyij6IgRNbECDWkyXsGGmRVSgVmkglbe0kIqYsvGGbNOjJfPWccJm_o";
  const NOTIF_DEFAULT = { enabled: false, lead: 0, prayers: "11111", friends: true };
  var notif = { enabled: false, lead: 0, prayers: "11111", friends: true }, notifSub = null;
  const pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const b64ToBytes = b => { const p = "=".repeat((4 - b.length % 4) % 4), r = atob((b + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(r, c => c.charCodeAt(0)); };
  async function currentSub() { try { const reg = await navigator.serviceWorker.ready; return await reg.pushManager.getSubscription(); } catch (e) { return null; } }
  const subKeys = sub => { const j = sub.toJSON(); return { endpoint: j.endpoint, p256dh: j.keys && j.keys.p256dh, auth: j.keys && j.keys.auth }; };
  function paintNotif() {
    const on = notif.enabled && !!notifSub && typeof Notification !== "undefined" && Notification.permission === "granted";
    $("notifBody").hidden = !on; $("notifOnBtn").hidden = on || !pushSupported();
    $("notifFriendsBtn").querySelector("small").textContent = notif.friends ? "On: you get an alert when a friend prays or writes." : "Off";
    $("notifFriendsBtn").classList.toggle("is-on", !!notif.friends);
    document.querySelectorAll("#notifLead .chip").forEach(b => b.classList.toggle("active", Number(b.dataset.lead) === notif.lead));
    document.querySelectorAll("#notifPrayers .chip").forEach(b => b.classList.toggle("active", notif.prayers.charAt(Number(b.dataset.p)) === "1"));
    $("notifOpenSub").textContent = on ? "On · " + (notif.lead ? notif.lead + " min before" : "at prayer time") : "Get an alert at prayer time, even when the app is closed.";
    if (!pushSupported()) $("notifStatus").textContent = isIOS()
      ? "On iPhone, notifications work only from the Home Screen app (iOS 16.4 or newer). Open Sirat-e-Mustaqeem from its Home Screen icon, not from Safari, then come back here."
      : "This browser does not support notifications.";
    else if (typeof Notification !== "undefined" && Notification.permission === "denied") $("notifStatus").textContent = "Notifications are blocked for this app. On iPhone: Settings, Notifications, Qaza Salah, Allow Notifications. Then come back here.";
    else if (on) $("notifStatus").textContent = "Notifications are on for this phone. Times are for Lahore.";
    else $("notifStatus").textContent = "Tap the button to get a notification at prayer time. iPhone will ask once for permission.";
  }
  async function openNotif() {
    $("notifModal").hidden = false; closeSettings();
    if (!(cloudOn && cloud.isSignedIn())) { $("notifStatus").textContent = "Sign in to your online account first."; $("notifBody").hidden = true; $("notifOnBtn").hidden = true; return; }
    paintNotif();
    try { const g = await cloud.pushGet(); notif = g ? { enabled: !!g.enabled, lead: Number(g.lead) || 0, prayers: g.prayers || "11111", friends: g.friends !== false } : Object.assign({}, NOTIF_DEFAULT); } catch (e) { /* offline: keep what we have */ }
    notifSub = pushSupported() ? await currentSub() : null; paintNotif();
  }
  async function notifTurnOn() {
    const btn = $("notifOnBtn"); btn.disabled = true;
    try {
      const perm = await Notification.requestPermission();                       // must be called straight from the tap
      if (perm !== "granted") { paintNotif(); return; }
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(VAPID_PUBLIC) });
      notif.enabled = true; notifSub = sub;
      await cloud.pushSave(subKeys(sub), true, notif.lead, notif.prayers); syncFiqh();
      toast("Notifications are on.");
    } catch (e) { toast(e && e.kind ? e.message : "Could not turn on notifications. Check your internet and try again."); }
    finally { btn.disabled = false; paintNotif(); }
  }
  async function notifSave() {
    try { await cloud.pushSave(notifSub ? subKeys(notifSub) : null, notif.enabled, notif.lead, notif.prayers); } catch (e) { toast(e && e.kind ? e.message : "Could not reach the server."); }
    paintNotif();
  }
  async function notifTurnOff() {
    notif.enabled = false;
    try { if (notifSub) { const ep = notifSub.endpoint; await cloud.pushRemove(ep); await notifSub.unsubscribe(); notifSub = null; } await cloud.pushSave(null, false, notif.lead, notif.prayers); toast("Notifications are off."); }
    catch (e) { toast(e && e.kind ? e.message : "Could not reach the server."); }
    paintNotif();
  }
  $("notifOpenBtn").addEventListener("click", openNotif);
  $("notifClose").addEventListener("click", () => { $("notifModal").hidden = true; });
  $("notifModal").addEventListener("click", e => { if (e.target === $("notifModal")) $("notifModal").hidden = true; });
  $("notifOnBtn").addEventListener("click", notifTurnOn);
  $("notifFriendsBtn").addEventListener("click", async () => { notif.friends = !notif.friends; paintNotif(); try { await cloud.pushFriends(notif.friends); } catch (e) { notif.friends = !notif.friends; paintNotif(); toast(e && e.kind ? e.message : "Could not reach the server."); } });
  $("notifOffBtn").addEventListener("click", notifTurnOff);
  $("notifLead").addEventListener("click", e => { const b = e.target.closest("[data-lead]"); if (!b) return; notif.lead = Number(b.dataset.lead); notifSave(); });
  $("notifPrayers").addEventListener("click", e => { const b = e.target.closest("[data-p]"); if (!b) return; const i = Number(b.dataset.p), a = notif.prayers.split(""); a[i] = a[i] === "1" ? "0" : "1"; notif.prayers = a.join(""); notifSave(); });
  $("notifTestBtn").addEventListener("click", async () => {
    const btn = $("notifTestBtn"); btn.disabled = true; toast("Sending...");
    try { const r = await cloud.pushTest(); toast(r && r.sent ? "Test sent. Look at your notifications." : "Nothing was sent. Turn notifications off and on again."); }
    catch (e) { toast(e && e.kind ? e.message : "Could not reach the server."); }
    finally { btn.disabled = false; }
  });

  // ---------- offline prayer alarms: a Calendar file (.ics) with an alarm for every prayer ----------
  // iPhone web apps cannot schedule their own offline alerts, but the Calendar app can. Alarms there ring on time with no internet.
  const ICS_KEY = "qaza-salah-ics-until-v1";
  var icsLead = 0, icsDays = 60;
  const icsUrl = () => new URL("calendar/prayer-alarms-" + ST.getFiqh() + "-" + icsLead + ".ics", location.href).href;
  function buildPrayerIcs(days, lead) {
    const fiqh = ST.getFiqh(), place = ST.PLACE || { tz: 5 };
    const names = [["fajr", "Fajr"], ["zuhr", "Zuhr"], ["asr", "Asr"], ["maghrib", "Maghrib"], ["isha", "Isha"]];
    const p2 = n => String(n).padStart(2, "0");
    const stamp = ms => { const d = new Date(ms); return d.getUTCFullYear() + p2(d.getUTCMonth() + 1) + p2(d.getUTCDate()) + "T" + p2(d.getUTCHours()) + p2(d.getUTCMinutes()) + "00Z"; };
    const today = ST.nowPlace(place).key;
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Sirat-e-Mustaqeem//Prayer alarms//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Sirat-e-Mustaqeem Prayers", "X-WR-TIMEZONE:UTC"];
    const nowStamp = stamp(Date.now()); let lastKey = today;
    for (let i = 0; i < days; i++) {
      const key = ST.addDays(today, i), o = ST.ymd(key), t = ST.times(o.y, o.m, o.d, place, fiqh); lastKey = key;
      for (const [k, label] of names) {
        const ms = Date.UTC(o.y, o.m - 1, o.d) + Math.round((t[k] - place.tz) * 60) * 60000;
        lines.push("BEGIN:VEVENT", "UID:sm-" + fiqh + "-" + key + "-" + k + "@siratemustaqeem", "DTSTAMP:" + nowStamp, "DTSTART:" + stamp(ms), "DTEND:" + stamp(ms + 10 * 60000),
          "SUMMARY:" + label + (lead ? " in " + lead + " min" : " time") + " - Sirat-e-Mustaqeem", "DESCRIPTION:" + label + " prayer time (" + (fiqh === "jafria" ? "Jafria" : "Hanafi") + ").",
          "TRANSP:TRANSPARENT", "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + label + (lead ? " in " + lead + " minutes" : " time"), "TRIGGER:-PT" + lead + "M", "END:VALARM", "END:VEVENT");
      }
    }
    lines.push("END:VCALENDAR");
    return { text: lines.join("\r\n") + "\r\n", until: lastKey };
  }
  async function icsExport() {
    const r = buildPrayerIcs(90, icsLead), file = new File([r.text], "Sirat-e-Mustaqeem-Prayers.ics", { type: "text/calendar" });
    try { storage.setItem(ICS_KEY, JSON.stringify({ until: r.until, fiqh: ST.getFiqh() })); } catch (e) { /* ignore */ }
    paintIcs();
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "Prayer alarms" }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    const url = URL.createObjectURL(file), a = document.createElement("a"); a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  function paintIcs() {
    document.querySelectorAll("#icsLead .chip").forEach(b => b.classList.toggle("active", Number(b.dataset.l) === icsLead));
    $("icsSub").textContent = "Uses your chosen fiqh (" + (ST.getFiqh() === "jafria" ? "Jafria" : "Hanafi") + "). All 5 prayers, until 31 Dec 2027. If you change fiqh, add again.";
  }
  $("icsLead").addEventListener("click", e => { const b = e.target.closest("[data-l]"); if (!b) return; icsLead = Number(b.dataset.l); paintIcs(); });
  $("icsBtn").addEventListener("click", () => {
    try { storage.setItem(ICS_KEY, JSON.stringify({ until: "2027-12-31", fiqh: ST.getFiqh() })); } catch (e) { /* ignore */ }
    toast("If Calendar does not open, use Copy the link and paste it in Safari.");
    window.open(icsUrl(), "_blank");
  });
  $("icsCopyBtn").addEventListener("click", async () => {
    const u = icsUrl();
    try { await navigator.clipboard.writeText(u); toast("Link copied. Paste it in Safari."); }
    catch (e) { window.prompt("Copy this link and open it in Safari:", u); }
  });
  $("icsShareBtn").addEventListener("click", icsExport);
  paintIcs();
  // remind once a day when the Calendar alarms are about to run out
  try { const j = JSON.parse(storage.getItem(ICS_KEY) || "null"), td = ST.nowPlace(ST.PLACE).key;
    if (j && j.until && ST.addDays(td, 5) >= j.until && storage.getItem(ICS_KEY + "-seen") !== td) { storage.setItem(ICS_KEY + "-seen", td); setTimeout(() => toast("Your Calendar prayer alarms end on " + j.until + ". Open Settings, Prayer notifications to add more."), 3500); } } catch (e) { /* ignore */ }

  // ---------- chat: circles (group) and friends (private) ----------
  var chatKind = "circle", chatCircle = null, chatTimer = null, chatLastId = 0, chatBusy = false, chatFrom = "chats", chatFriend = null;
  function stopChatPoll() { clearInterval(chatTimer); chatTimer = null; }
  const seenKey = () => "qaza-salah-chat-seen-" + (chatKind === "dm" ? "dm-" : "") + chatCircle;
  const chatTime = iso => { const d = new Date(iso); if (isNaN(d)) return ""; const h = d.getHours() % 12 || 12, m = String(d.getMinutes()).padStart(2, "0"); return d.getDate() + " " + C.MONTHS[d.getMonth()].slice(0, 3) + ", " + h + ":" + m + (d.getHours() >= 12 ? " PM" : " AM"); };
  const clock = iso => { const d = new Date(iso); if (isNaN(d)) return ""; const h = d.getHours() % 12 || 12; return h + ":" + String(d.getMinutes()).padStart(2, "0") + (d.getHours() >= 12 ? " PM" : " AM"); };
  const dayLabel = iso => { const d = new Date(iso); if (isNaN(d)) return ""; const t0 = new Date(); t0.setHours(0, 0, 0, 0); const diff = Math.round((t0 - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000); return diff <= 0 ? "Today" : diff === 1 ? "Yesterday" : d.getDate() + " " + C.MONTHS[d.getMonth()] + " " + d.getFullYear(); };
  function paintChat(msgs, force) {
    const box = $("chatList"), last = msgs.length ? msgs[msgs.length - 1].id : 0;
    if (!force && last === chatLastId && String(msgs.length) === box.dataset.n) return;
    const near = box.scrollHeight - box.scrollTop - box.clientHeight < 80 || chatLastId === 0;
    if (chatLastId && last > chatLastId && msgs.length && !msgs[msgs.length - 1].me) chime();
    chatLastId = last; box.dataset.n = String(msgs.length);
    let prevDay = "", html = "";
    msgs.forEach(m => {
      const dl = dayLabel(m.at); if (dl !== prevDay) { html += '<div class="chat-day"><span>' + esc(dl) + '</span></div>'; prevDay = dl; }
      if (m.kind === "prayer") {
        html += '<div class="chat-msg pray' + (m.me ? " me" : "") + '" style="--pc:' + (COLORS[m.prayer] || "#0d6c55") + '"><p class="pray-t">' + esc(PNAMES[m.prayer] || "") + ' ✓</p><p class="pray-ar" lang="ar" dir="rtl">' + esc(m.body) + '</p><span class="chat-meta">' + esc(clock(m.at)) + '</span></div>';
        return;
      }
      html += '<div class="chat-msg' + (m.me ? " me" : "") + '">' + (m.me || chatKind === "dm" ? "" : '<p class="chat-who">' + esc(m.name) + '</p>') + '<p class="chat-body" dir="auto">' + esc(m.body) + '</p><span class="chat-meta">' + esc(clock(m.at)) + (m.me ? ' <button class="chat-del" data-del="' + m.id + '" aria-label="Delete message">×</button>' : "") + '</span></div>';
    });
    box.innerHTML = msgs.length ? html : '<p class="circles-empty">' + (chatKind === "dm" ? "Koi message nahi. Namaz parho, ya pehla message likho." : "No messages yet. Say salam!") + '</p>';
    if (near) box.scrollTop = box.scrollHeight;
    try { if (last) storage.setItem(seenKey(), String(last)); } catch (e) { /* ignore */ }
    checkUnread();
  }
  async function loadChat(force) {
    if (!chatCircle || chatBusy || view !== "chat") return; chatBusy = true;
    try { paintChat(await (chatKind === "dm" ? cloud.dmList(chatCircle) : cloud.chatList(chatCircle)), force); } catch (e) { if (force) $("chatList").innerHTML = '<p class="circles-empty">' + esc(e.kind ? e.message : "Could not reach the server. Check your internet.") + '</p>'; }
    chatBusy = false;
  }
  function paintThreadHead(kind, friend) {
    const s = friend && stk[friend.id];
    $("waAv").innerHTML = kind === "dm" && friend ? ringSvg(s ? s.me : "00000", s ? s.them : "00000", 44, (friend.name || "?").trim().charAt(0).toUpperCase()) : '<span class="wa-circ">◎</span>';
    $("waSub").textContent = kind === "dm" ? (s && s.streak ? "🔥 " + s.streak + " din ki streak" : "") : "Circle chat";
    const box = $("waStreak");
    if (kind === "dm" && friend) {
      const me = s ? s.me : "00000", th = s ? s.them : "00000", n = bothCount(me, th);
      box.hidden = false;
      box.innerHTML = '<div class="ws-top"><b>' + (s && s.streak ? flame(s) + " " : "") + 'Aaj: ' + n + '/5 · ' + (n * 20) + '%</b><small>' + (s && s.best ? "Best " + s.best : "") + '</small></div><div class="ws-dots">' +
        PNAMES.map((p, k) => '<span class="ws-dot' + (me[k] === "1" && th[k] === "1" ? " on" : "") + '" style="--pc:' + COLORS[k] + '"><i></i>' + p + '<em>' + (me[k] === "1" ? "✓" : "·") + (th[k] === "1" ? "✓" : "·") + '</em></span>').join("") + '</div>' +
        (s && s.shared === false ? '<small class="ws-note">Dost ne apni namaz share karna band kiya hua hai.</small>' : "");
    } else box.hidden = true;
  }
  function openChat(kind, id, name, friend) {
    chatKind = kind; chatCircle = id; chatLastId = 0; chatFriend = friend || null; chatFrom = view === "circles" ? "circles" : "chats";
    $("chatTitle").textContent = name; $("chatList").innerHTML = '<p class="circles-empty">Loading...</p>';
    $("chatNote").textContent = kind === "dm" ? "Only you and " + name + " can read this." : "Only people in this circle can read this.";
    $("chatActions").hidden = true; $("chatMore").hidden = kind !== "dm"; $("emojiPanel").hidden = true; paintThreadHead(kind, friend);
    if (kind === "dm" && friend) $("chatLabelBtn").textContent = friend.label === "family" ? "Move to Friends" : "Move to Family";
    showView("chat"); loadChat(true); stopChatPoll(); chatTimer = setInterval(() => { if (!document.hidden) loadChat(false); }, 5000);
  }
  async function sendChat() {
    const v = $("chatInput").value.trim(); if (!v || !chatCircle) return;
    $("chatSend").disabled = true;
    try { await (chatKind === "dm" ? cloud.dmSend(chatCircle, v) : cloud.chatSend(chatCircle, v)); $("chatInput").value = ""; chatLastId = 0; await loadChat(true); }
    catch (e) { toast(e.kind ? e.message : "Could not send. Check your internet."); }
    $("chatSend").disabled = false;
  }
  $("chatSend").addEventListener("click", sendChat);
  $("chatInput").addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendChat(); } });
  $("chatBack").addEventListener("click", () => { showView(chatFrom); });
  $("chatMore").addEventListener("click", () => { $("chatActions").hidden = !$("chatActions").hidden; });
  $("chatList").addEventListener("click", async e => {
    const b = e.target.closest("[data-del]"); if (!b) return;
    try { await (chatKind === "dm" ? cloud.dmDelete(Number(b.dataset.del)) : cloud.chatDelete(Number(b.dataset.del))); chatLastId = 0; loadChat(true); } catch (err) { toast("Could not delete."); }
  });
  const EMOJIS = "😊 😀 😂 🤣 😍 🥰 😘 😇 🙂 😉 😎 🤗 🤔 😢 😭 😔 😴 🤲 🙏 🕋 🕌 🌙 ⭐ 📿 📖 ❤️ 💚 💙 🤍 🌹 🌸 ☀️ 🌧️ ✨ 🎉 🎁 👍 👏 💪 🤝 👋 ✅ ❌ 🔥 💯 🍽️ ☕ 🍎 🏠 🚗 ✈️ 📞 💬 🎂 😅 😁 🥹 😌 🤲🏻 🫶".split(" ");
  $("emojiPanel").innerHTML = EMOJIS.map(x => '<button type="button" data-emo="' + x + '">' + x + '</button>').join("");
  $("emojiBtn").addEventListener("click", () => { $("emojiPanel").hidden = !$("emojiPanel").hidden; });
  $("emojiPanel").addEventListener("click", e => {
    const b = e.target.closest("[data-emo]"); if (!b) return; const t = $("chatInput"), s = t.selectionStart == null ? t.value.length : t.selectionStart, en = t.selectionEnd == null ? s : t.selectionEnd;
    t.value = t.value.slice(0, s) + b.dataset.emo + t.value.slice(en); const p = s + b.dataset.emo.length; try { t.setSelectionRange(p, p); } catch (x) { /* ignore */ } t.focus();
  });
  $("chatLabelBtn").addEventListener("click", async () => {
    if (!chatFriend) return; const to = chatFriend.label === "family" ? "friend" : "family";
    try { await cloud.friendLabel(chatFriend.id, to); chatFriend.label = to; $("chatLabelBtn").textContent = to === "family" ? "Move to Friends" : "Move to Family"; toast("Moved to " + (to === "family" ? "Family" : "Friends") + "."); } catch (e) { toast(e.kind ? e.message : "Could not change."); }
  });
  $("chatRemoveBtn").addEventListener("click", async () => {
    if (!chatFriend) return;
    const ok = await confirmDialog({ title: "Remove " + chatFriend.name + "?", message: "You will no longer be friends and your messages with them are deleted.", ok: "Remove" });
    if (!ok) return;
    try { await cloud.friendRemove(chatFriend.id); toast("Removed."); showView("chats"); } catch (e) { toast(e.kind ? e.message : "Could not remove."); }
  });

  // ---------- chat hub: username, requests, friends, circles ----------
  let hubData = null, dmNew = {}, circNew = {};
  const dmSeen = id => { try { return Number(storage.getItem("qaza-salah-chat-seen-dm-" + id)) || 0; } catch (e) { return 0; } };
  const bellKnown = {};
  async function checkUnread() {
    if (!cloudOn || !cloud.isSignedIn()) { $("chatNavDot").hidden = true; return; }
    try {
      const [d, c] = await Promise.all([cloud.dmLatest(), cloud.chatLatest()]);
      dmNew = {}; circNew = {}; let ring = false;
      (d || []).forEach(x => { if (x.last_id > dmSeen(x.friend_id)) { dmNew[x.friend_id] = true; const k = "d" + x.friend_id; if (bellKnown[k] !== undefined && x.last_id > bellKnown[k]) ring = true; } bellKnown["d" + x.friend_id] = x.last_id; });
      (c || []).forEach(x => { if (x.last_id > chatSeen(x.circle_id)) { circNew[x.circle_id] = true; const k = "c" + x.circle_id; if (bellKnown[k] !== undefined && x.last_id > bellKnown[k]) ring = true; } bellKnown["c" + x.circle_id] = x.last_id; });
      if (ring && !document.hidden && view !== "chat") { chime(); toast("New message"); }
      $("chatNavDot").hidden = !(Object.keys(dmNew).length || Object.keys(circNew).length);
    } catch (e) { /* offline */ }
  }
  // ---------- streaks (per friend): 5 colour arcs fill when BOTH of you pray that prayer today; a flame + number counts the days ----------
  var stk = {}, lastMsg = {};
  const PNAMES = ["Fajr", "Zuhr", "Asr", "Maghrib", "Isha"];
  function ringSvg(me, them, size, letter) {
    const r = size / 2 - 4, c = size / 2, gap = 9, span = 72 - gap, pt = a => { const t = (a - 90) * Math.PI / 180; return [(c + r * Math.cos(t)).toFixed(2), (c + r * Math.sin(t)).toFixed(2)]; };
    let arcs = "";
    for (let k = 0; k < 5; k++) {
      const a0 = k * 72 + gap / 2, a1 = a0 + span, p0 = pt(a0), p1 = pt(a1), both = me[k] === "1" && them[k] === "1", one = me[k] === "1" || them[k] === "1";
      arcs += '<path d="M' + p0[0] + " " + p0[1] + " A" + r + " " + r + " 0 0 1 " + p1[0] + " " + p1[1] + '" fill="none" stroke="' + (both || one ? COLORS[k] : "#e1dccf") + '" stroke-opacity="' + (both ? 1 : one ? 0.4 : 1) + '" stroke-width="4" stroke-linecap="round"/>';
    }
    return '<svg class="sring" viewBox="0 0 ' + size + " " + size + '" width="' + size + '" height="' + size + '" aria-hidden="true">' + arcs + '<text x="' + c + '" y="' + (c + 5) + '" text-anchor="middle" font-size="' + Math.round(size * 0.36) + '" font-weight="700" fill="#0d6c55">' + esc(letter) + '</text></svg>';
  }
  const bothCount = (me, them) => { let n = 0; for (let k = 0; k < 5; k++) if (me[k] === "1" && them[k] === "1") n++; return n; };
  function flame(s) {
    if (!s || !s.streak) return "";
    const late = !s.today_done && new Date().getHours() >= 21;
    return '<span class="flame' + (s.today_done ? " lit" : "") + '" title="' + s.streak + ' day streak">' + (late ? "⌛" : "🔥") + '<b>' + s.streak + '</b></span>';
  }
  const lastTime = iso => { const d = new Date(iso); if (isNaN(d)) return ""; const t0 = new Date(); t0.setHours(0, 0, 0, 0); const diff = Math.round((t0 - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
    if (diff <= 0) { const h = d.getHours() % 12 || 12; return h + ":" + String(d.getMinutes()).padStart(2, "0") + (d.getHours() >= 12 ? " PM" : " AM"); } return diff === 1 ? "Yesterday" : d.getDate() + " " + C.MONTHS[d.getMonth()].slice(0, 3); };
  function previewOf(m) {
    if (!m) return "";
    if (m.kind === "prayer") return (m.me ? "You: " : "") + (PNAMES[m.prayer] || "") + " ✓ · " + m.body;
    return (m.me ? "You: " : "") + String(m.body).replace(/\s+/g, " ").slice(0, 60);
  }
  const friendRow = f => {
    const s = stk[f.id] || { me: "00000", them: "00000", streak: 0 }, lm = lastMsg[f.id], n = bothCount(s.me, s.them);
    return '<button class="fr-row wa-row" data-open="' + esc(f.id) + '"><span class="fr-av ring-av">' + ringSvg(s.me, s.them, 52, (f.name || "?").trim().charAt(0).toUpperCase()) + '</span><span class="fr-mid"><span class="wa-line"><b>' + esc(f.name) + '</b><small class="wa-time">' + (lm ? esc(lastTime(lm.at)) : "") + '</small></span>' +
      '<span class="wa-line"><small class="wa-prev" dir="auto">' + (lm ? esc(previewOf(lm)) : (n ? "Aaj " + n + "/5 saath" : "Streak shuru karo: namaz parho 🔥")) + '</small><span class="wa-end">' + flame(s) + (dmNew[f.id] ? '<i class="wa-badge chat-dot"></i>' : "") + '</span></span></span></button>';
  };
  async function renderChats() {
    const body = $("chatsBody");
    if (!(cloudOn && cloud.isSignedIn())) { body.innerHTML = '<p class="circles-empty">Sign in to chat with friends and family.</p><button class="primary-btn" id="chatsSignIn">Sign in or create account</button>'; $("chatsSignIn").addEventListener("click", openAccount); return; }
    if (!hubData) body.innerHTML = '<p class="circles-empty">Loading...</p>';
    try {
      const [ov, circles, so, dl] = await Promise.all([cloud.friendsOverview(), cloud.myCircles(), cloud.streakOverview().catch(() => []), cloud.dmLast().catch(() => []), checkUnread()]);
      stk = {}; (so || []).forEach(x => { stk[x.id] = x; }); lastMsg = {}; (dl || []).forEach(x => { lastMsg[x.friend_id] = x; });
      if (view !== "chats") return;
      hubData = ov;
      if (!ov.username) { body.innerHTML = '<div class="hub-card"><h3>Choose your username</h3><p class="settings-info">Friends will find you with it. 3 to 20 letters, numbers or _ (for example asim_s). You can use it only once, choose carefully.</p><input class="text-input" id="chUser" maxlength="20" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="username"><button class="primary-btn" id="chUserSave" style="width:100%">Save username</button><p class="qz-error" id="chUserErr" hidden></p></div>'; return; }
      const acc = ov.items.filter(x => x.status === "accepted"), inc = ov.items.filter(x => x.status === "pending_in"), out = ov.items.filter(x => x.status === "pending_out");
      const byLast = (p, q) => String((lastMsg[q.id] || {}).at || "").localeCompare(String((lastMsg[p.id] || {}).at || ""));
      const fam = acc.filter(x => x.label === "family").sort(byLast), fr = acc.filter(x => x.label !== "family").sort(byLast);
      body.innerHTML = '<p class="settings-info">Your username: <b>@' + esc(ov.username) + '</b></p>' +
        '<div class="hub-card"><h3>Add by username</h3><div class="hub-add"><input class="text-input" id="chAddUser" maxlength="21" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="@username"><select class="text-input" id="chAddLabel"><option value="friend">Friend</option><option value="family">Family</option></select><button class="primary-btn" id="chAddBtn">Add</button></div><p class="qz-error" id="chAddErr" hidden></p></div>' +
        (inc.length ? '<h3 class="hub-h">Requests</h3>' + inc.map(x => '<div class="fr-req"><span class="fr-av">' + esc((x.name || "?").charAt(0).toUpperCase()) + '</span><span class="fr-mid"><b>' + esc(x.name) + '</b><small>@' + esc(x.username || "") + ' wants to add you</small></span><span class="fr-btns"><button class="primary-btn" data-acc="' + esc(x.id) + '" data-lab="friend">Friend</button><button class="primary-btn" data-acc="' + esc(x.id) + '" data-lab="family">Family</button><button class="secondary-btn" data-dec="' + esc(x.id) + '">No</button></span></div>').join("") : "") +
        (fam.length ? '<h3 class="hub-h">Family</h3>' + fam.map(friendRow).join("") : "") +
        '<h3 class="hub-h">Friends</h3>' + (fr.length ? fr.map(friendRow).join("") : '<p class="circles-empty">No friends yet. Add someone by username above.</p>') +
        (out.length ? '<h3 class="hub-h">Waiting for answer</h3>' + out.map(x => '<div class="fr-req"><span class="fr-av">' + esc((x.name || "?").charAt(0).toUpperCase()) + '</span><span class="fr-mid"><b>' + esc(x.name) + '</b><small>@' + esc(x.username || "") + ' · request sent</small></span><button class="secondary-btn" data-cancel="' + esc(x.id) + '">Cancel</button></div>').join("") : "") +
        '<h3 class="hub-h">Circles</h3>' + (circles.length ? circles.map(c => '<button class="fr-row" data-circ="' + esc(c.id) + '" data-name="' + esc(c.name) + '"><span class="fr-av">◎</span><span class="fr-mid"><b>' + esc(c.name) + '</b><small>' + c.members + (c.members === 1 ? " member" : " members") + ' · group chat</small></span>' + (circNew[c.id] ? '<i class="chat-dot"></i>' : "") + '<span class="arrow">›</span></button>').join("") : '<p class="circles-empty">You are not in a circle yet.</p>') +
        '<button class="secondary-btn hub-circles" id="chManageCircles">Create or join a circle</button>';
    } catch (e) {
      if (view !== "chats") return;
      body.innerHTML = '<p class="circles-empty">' + esc(e.kind ? e.message : "Could not reach the server. Check your internet and press Refresh.") + '</p>';
    }
  }
  $("chatsRefresh").addEventListener("click", () => { hubData = null; renderChats(); });
  $("chatsBody").addEventListener("click", async e => {
    const t = e.target, q = s => t.closest(s);
    try {
      if (q("#chUserSave")) {
        const r = await cloud.setUsername($("chUser").value); toast("Username saved: @" + r.username); renderChats();
      } else if (q("#chAddBtn")) {
        const r = await cloud.friendRequest($("chAddUser").value, $("chAddLabel").value); toast(r.accepted ? "You are now connected." : "Request sent."); renderChats();
      } else if (q("[data-acc]")) { await cloud.friendRespond(q("[data-acc]").dataset.acc, true, q("[data-acc]").dataset.lab); renderChats(); }
      else if (q("[data-dec]")) { await cloud.friendRespond(q("[data-dec]").dataset.dec, false, "friend"); renderChats(); }
      else if (q("[data-cancel]")) { await cloud.friendRemove(q("[data-cancel]").dataset.cancel); renderChats(); }
      else if (q("[data-open]")) { const f = hubData.items.find(x => x.id === q("[data-open]").dataset.open); if (f) openChat("dm", f.id, f.name, f); }
      else if (q("[data-circ]")) openChat("circle", q("[data-circ]").dataset.circ, q("[data-circ]").dataset.name);
      else if (q("#chManageCircles")) showView("circles");
    } catch (err) {
      const box = $("chUserErr") && q("#chUserSave") ? $("chUserErr") : $("chAddErr");
      if (box && (q("#chUserSave") || q("#chAddBtn"))) { box.textContent = err.kind ? err.message : "Could not reach the server."; box.hidden = false; } else toast(err.kind ? err.message : "Could not reach the server.");
    }
  });
  setInterval(() => { if (!document.hidden) checkUnread(); }, 20000);

  // ---------- Qaza start wizard (new people) ----------
  var wzReady = false; const wz = { step: 0, edit: false, pending: null };
  const wzNeeded = () => needRanges() && (store.dayCounts().qaza + store.dayCounts().current === 0);
  const wzYears = (a, b) => (C.dayNumber(b) - C.dayNumber(a)) / 365.25;
  const wzDate = k => typeof k === "string" && C.isValidKey(k);
  const wzErr = (en, ur) => { $("qzError").innerHTML = esc(en) + '<br><span lang="ur" dir="rtl">' + esc(ur) + '</span>'; $("qzError").hidden = false; };
  const wzNextDay = k => { const [y, m, d] = k.split("-").map(Number), t = new Date(Date.UTC(y, m - 1, d + 1)); return t.getUTCFullYear() + "-" + String(t.getUTCMonth() + 1).padStart(2, "0") + "-" + String(t.getUTCDate()).padStart(2, "0"); };
  // Qaza end date (optional): Current then starts the day after it. Empty = Qaza ends yesterday, Current starts today.
  const wzCurrent = () => { const e = $("qzEnd") && $("qzEnd").value; return wzDate(e) && e < todayKey() ? wzNextDay(e) : (wz.edit ? C.getRanges().currentStart : todayKey()); };
  const wzTitles = ["Welcome", "Puberty (bulugh)", "Regular years", "Qaza start date"];
  function wzShow() {
    document.querySelectorAll("#qzWizard .qz-step").forEach(s => { s.hidden = Number(s.dataset.qz) !== wz.step; });
    document.querySelectorAll("#qzDots i").forEach((d, i) => d.classList.toggle("on", i <= wz.step));
    $("qzTitle").textContent = wzTitles[wz.step]; $("qzStepLbl").textContent = "QAZA TRACKER · " + (wz.step + 1) + " / 4";
    $("qzBack").style.visibility = wz.step === 0 ? "hidden" : "visible";
    $("qzNext").textContent = wz.step === 3 ? "Start tracking" : "Next"; $("qzError").hidden = true;
  }
  function wzSince() {
    const b = $("qzBulugh").value, cur = wzCurrent();
    if (!wzDate(b) || b >= cur) { $("qzSince").textContent = ""; return; }
    const y = wzYears(b, cur), yy = Math.floor(y), mm = Math.floor((y - yy) * 12);
    $("qzSince").innerHTML = "Since then: <b>" + yy + " years " + mm + " months</b><br><span lang=\"ur\" dir=\"rtl\">اس وقت سے: <b>" + urNum(yy) + " سال " + urNum(mm) + " مہینے</b></span>";
  }
  function wzSummary() {
    const s = $("qzStart").value, cur = wzCurrent();
    if (!wzDate(s) || s >= cur) { $("qzSummary").textContent = ""; return; }
    const days = C.dayNumber(cur) - C.dayNumber(s), pr = days * 5, endK = C.getRanges && (function (k) { const [y, m, d] = k.split("-").map(Number); const t = new Date(Date.UTC(y, m - 1, d - 1)); return t.getUTCFullYear() + "-" + String(t.getUTCMonth() + 1).padStart(2, "0") + "-" + String(t.getUTCDate()).padStart(2, "0"); })(cur);
    $("qzSummary").innerHTML = "Qaza: <b>" + longDate(s) + "</b> to <b>" + longDate(endK) + "</b> = " + fmtN(days) + " days = <b>" + fmtN(pr) + " prayers</b>." + (wz.edit ? "" : "<br>Your Current tracker starts on (" + longDate(cur) + ").") +
      '<br><span lang="ur" dir="rtl">قضا: <b>' + urNum(days) + "</b> دن = <b>" + urNum(pr) + "</b> نمازیں۔" + (wz.edit ? "" : " آپ کا کرنٹ ٹریکر اوپر کی تاریخ سے شروع ہو گا۔") + "</span>";
  }
  function openWizard(edit) {
    wz.edit = !!edit; wz.step = edit ? 3 : 0; const r = C.getRanges();
    $("qzBulugh").max = todayKey(); $("qzStart").max = todayKey();
    $("qzEnd").max = todayKey(); $("qzEnd").value = "";
    if (edit) { $("qzStart").value = r.qazaStart; $("qzBulugh").value = r.qazaStart; $("qzEnd").value = r.qazaEnd < r.qazaStart ? "" : r.qazaEnd; }
    wzShow(); wzSummary(); $("qzWizard").hidden = false;
  }
  function wzNext() {
    const cur = wzCurrent();
    if (wz.step === 1) {
      const b = $("qzBulugh").value; if (!wzDate(b) || b >= cur) return wzErr("Please choose a date before today.", "براہ کرم آج سے پہلے کی کوئی تاریخ منتخب کریں۔");
      const y = wzYears(b, cur); $("qzYearsEn").textContent = y.toFixed(1); $("qzYearsUr").textContent = urNum(y.toFixed(1)).replace(".", "٫"); $("qzRegular").max = y.toFixed(1);
    }
    if (wz.step === 2) {
      const v = Number($("qzRegular").value), b = $("qzBulugh").value;
      if ($("qzRegular").value === "" || !Number.isFinite(v) || v < 0 || v > wzYears(b, cur)) return wzErr("Write a number between 0 and " + wzYears(b, cur).toFixed(1) + ".", "۰ اور " + urNum(wzYears(b, cur).toFixed(1)).replace(".", "٫") + " کے درمیان کوئی عدد لکھیں۔");
      const [y, m, d] = b.split("-").map(Number), t = new Date(Date.UTC(y, m - 1, d + Math.round(v * 365.25)));
      let s = t.getUTCFullYear() + "-" + String(t.getUTCMonth() + 1).padStart(2, "0") + "-" + String(t.getUTCDate()).padStart(2, "0");
      if (s >= cur) { const [yy, mm, dd] = cur.split("-").map(Number), u = new Date(Date.UTC(yy, mm - 1, dd - 1)); s = u.getUTCFullYear() + "-" + String(u.getUTCMonth() + 1).padStart(2, "0") + "-" + String(u.getUTCDate()).padStart(2, "0"); }
      $("qzStart").value = s; wzSummary();
    }
    if (wz.step === 3) {
      const s = $("qzStart").value, b = $("qzBulugh").value;
      if (!wzDate(s) || s >= cur) return wzErr("Please choose a start date before " + longDate(cur) + ".", longDate(cur) + " سے پہلے کی شروع کی تاریخ منتخب کریں۔");
      if (!wz.edit && wzDate(b) && s < b) return wzErr("The Qaza start cannot be before puberty.", "قضا کی شروعات بلوغت سے پہلے نہیں ہو سکتی۔");
      if ($("qzEnd").value && wzDate($("qzEnd").value) && $("qzEnd").value < s) return wzErr("The Qaza end date cannot be before the start date.", "قضا کی آخری تاریخ شروع کی تاریخ سے پہلے نہیں ہو سکتی۔");
      if (!C.setRanges(s, cur)) return wzErr("These dates are not valid.", "یہ تاریخیں درست نہیں ہیں۔");
      try { storage.setItem(RKEY, JSON.stringify({ q: s, c: cur })); storage.removeItem("qaza-salah-ranges-pushed"); } catch (e) { /* ignore */ }
      SI.setStart(cur); pushRanges();
      const want = wz.pending || "qaza"; $("qzWizard").hidden = true;
      cal.qaza = qazaStartMonth(); cal.current = C.activeCurrentMonth(todayKey());
      showView(want); toast("Saved. Your Qaza starts on " + longDate(s) + "."); return;
    }
    wz.step++; wzShow();
  }
  $("qzNext").addEventListener("click", wzNext);
  $("qzBack").addEventListener("click", () => { if (wz.step > 0 && !(wz.edit && wz.step === 3)) { wz.step--; wzShow(); } });
  $("qzLater").addEventListener("click", () => { $("qzWizard").hidden = true; showView("overview"); });
  $("qzBulugh").addEventListener("input", wzSince); $("qzStart").addEventListener("input", wzSummary); $("qzEnd").addEventListener("input", wzSummary);
  $("qazaDatesBtn").addEventListener("click", () => { wz.pending = "qaza"; openWizard(true); });
  const pushRanges = async () => {
    const r = readRanges(); if (!r || r.blank || !cloudOn || !cloud.isSignedIn()) return;
    try { await cloud.settingsSave({ ranges: { q: r.q, c: r.c } }); storage.setItem("qaza-salah-ranges-pushed", "1"); } catch (e) { /* tries again next start */ }
  };
  // A person who already set their dates on another phone gets the same dates here (before records are merged).
  async function pullRanges() {
    if (!cloudOn || !cloud.isSignedIn() || !needRanges()) return false;
    try {
      const s = await cloud.settingsGet();
      if (s && s.ranges && C.setRanges(s.ranges.q, s.ranges.c)) { storage.setItem(RKEY, JSON.stringify({ q: s.ranges.q, c: s.ranges.c })); storage.setItem("qaza-salah-ranges-pushed", "1"); return true; }
    } catch (e) { /* offline */ }
    return false;
  }
  wzReady = true;
  function wizardGate(next) {
    if ((next === "qaza" || next === "current") && wzNeeded()) { wz.pending = next; openWizard(false); return true; }
    return false;
  }

  // ---------- Hadith (today's hadith + all hadith) ----------
  var HAD = null, hadTopic = "", hadNow = null, learnOpen = null, LEARN = null, KIDS = null;
  async function hadLoad() { if (!HAD) HAD = await fetchJson("hadith.json"); return HAD; }
  async function loadHadithOfDay() {
    try { await hadLoad(); const d = SQ.ayahOfDay(HAD, ST.nowPlace().key); if (!d) return; hadNow = d; $("hadUr").textContent = d.ur; $("hadCard").classList.toggle("long", d.ur.length > 140); $("hadSrc").textContent = d.src + " · " + d.num; $("hadCard").hidden = false; }
    catch (e) { $("hadCard").hidden = true; }
  }
  function openHadith(d) {
    if (!d) return; hadNow = d;
    $("hadLabel").textContent = "HADITH · " + d.src.toUpperCase() + " " + d.num;
    $("hadAr").textContent = d.ar || ""; $("hadAr").hidden = !d.ar; $("hadUrFull").textContent = d.ur; $("hadEn").textContent = d.en;
    $("hadRef").innerHTML = '<p><b lang="ur">حوالہ</b><span>' + esc(d.src) + ", Hadith " + esc(d.num) + '</span></p>' +
      '<p><b lang="ur">راوی</b><span lang="ur" dir="rtl">' + esc(d.nar) + '</span></p>' +
      '<p><b lang="ur">کتاب / باب</b><span lang="ur" dir="rtl">' + esc(d.kit) + '</span></p>' +
      '<p><b lang="ur">موضوع</b><span lang="ur" dir="rtl">' + esc(d.topic) + '</span></p>' +
      '<p><b lang="ur">درجہ</b><span lang="ur" dir="rtl">' + esc(d.grade) + '</span></p>';
    $("hadModal").hidden = false;
  }
  onCard($("hadCard"), () => { if (hadNow) openHadith(hadNow); });
  const closeHad = () => { $("hadModal").hidden = true; };
  $("hadClose").addEventListener("click", closeHad); $("hadClose2").addEventListener("click", closeHad);
  $("hadModal").addEventListener("click", e => { if (e.target === $("hadModal")) closeHad(); });
  $("hadOpen").addEventListener("click", () => { closeHad(); showView("hadith"); });
  $("hadithQuranBtn").addEventListener("click", () => showView("quran"));
  $("qHadithBtn").addEventListener("click", () => showView("hadith"));


  // ---------- Hadith search (Sihah Sitta) ----------
  const HK = { idx: null, files: {}, show: { a: true, u: true, e: true } };
  const HS = { s: null, br: null, q: "", rows: null, book: null, pg: 0, deep: false, running: false, stop: false, cur: null };
  const HS_PER = 15;
  const HS_TOPICS = [["نماز", "prayer", "namaz salah"], ["روزہ", "fasting", "roza ramadan"], ["زکوٰۃ", "zakat charity", "zakat"], ["حج", "hajj pilgrimage", "hajj"], ["نیت", "intention", "niyyat niyat"], ["صبر", "patience", "sabr"], ["والدین", "parents", "walidain maa baap"], ["توبہ", "repent", "tauba"], ["جنت", "paradise", "jannat"], ["جہنم", "hell fire", "jahannam dozakh"], ["اخلاق", "character manners", "akhlaq"], ["علم", "knowledge", "ilm"], ["صدقہ", "charity sadaqah", "sadaqah sadqa"], ["نکاح", "marriage", "nikah shadi"], ["وضو", "ablution wudu", "wudu wazu"], ["دعا", "supplication dua", "dua"], ["سچ", "truth truthful", "sach"], ["ایمان", "faith belief", "iman"], ["قرآن", "quran", "quran"], ["غصہ", "anger", "gussa ghussa"], ["سلام", "greeting salam", "salam"], ["پڑوسی", "neighbour neighbor", "padosi"], ["رزق", "provision sustenance", "rizq"], ["موت", "death", "maut"], ["قیامت", "judgement day resurrection", "qayamat"], ["ذکر", "remembrance dhikr", "zikr dhikr"], ["حیا", "modesty", "haya"], ["یتیم", "orphan", "yateem"], ["جھوٹ", "lie lying", "jhoot"], ["مسجد", "mosque", "masjid"]];
  const hkNorm = x => String(x || "").replace(/[ً-ٰٟۖ-ۭ‌-‏ـ]/g, "").replace(/[يىۓے]/g, "ی").replace(/[كک]/g, "ک").replace(/[ةۃہھ]/g, "ه").replace(/[أإآٱ]/g, "ا").replace(/ؤ/g, "و").replace(/ئ/g, "ی").toLowerCase();
  const BOOK_HINTS = { bukhari: ["bukhari", "بخاری"], muslim: ["muslim", "مسلم"], abudawood: ["abudawood", "abu dawood", "abu dawud", "dawood", "ابوداود", "ابوداؤد"], nasai: ["nasai", "nasa'i", "نسائی"], tirmadhi: ["tirmidhi", "tirmizi", "tirmadhi", "ترمذی"], ibnemajah: ["ibnemajah", "ibn majah", "ibn maja", "majah", "ابن ماجہ"] };
  async function hkGunzip(buf) {
    if (typeof DecompressionStream === "undefined") throw new Error("nogz");
    const ds = new DecompressionStream("gzip"), w = ds.writable.getWriter(); w.write(buf); w.close();
    return JSON.parse(await new Response(ds.readable).text());
  }
  // The data normally lives in the "hadith" folder; if it was uploaded loose next to index.html, that works too.
  async function hkGet(f) {
    let r = null; try { r = await fetch("hadith/" + f); } catch (e) { r = null; }
    if (!r || !r.ok) r = await fetch(f);
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r;
  }
  const hkLoad = async name => hkGunzip(await (await hkGet(name + ".hz")).arrayBuffer());
  async function hkFile(name) { if (!HK.files[name]) HK.files[name] = await hkLoad(name); return HK.files[name]; }
  async function hkReady() {
    if (!HK.idx) HK.idx = await (await hkGet("index.json")).json();
    if (!HS.s) {
      const raw = await hkLoad("search"); HS.s = {};
      HK.idx.forEach(b => { HS.s[b.k] = (raw[b.k] || []).map(r => ({ n: r[0], ci: r[1], p: r[2], h: r[3], hn: hkNorm(r[3] + " " + b.ch[r[1]].t) })); });
    }
  }
  const bookOf = k => HK.idx.find(b => b.k === k);
  function hsExpand(q) {
    const alts = [], t = q.trim(); if (!t) return alts;
    const words = x => hkNorm(x).split(/\s+/).filter(Boolean);
    alts.push(words(t));
    const low = t.toLowerCase();
    HS_TOPICS.forEach(tp => { if (low === hkNorm(tp[0]) || tp[1].split(" ").indexOf(low) >= 0 || tp[2].split(" ").indexOf(low) >= 0) { alts.push(words(tp[0])); tp[1].split(" ").forEach(w => alts.push([w])); } });
    return alts;
  }
  const hsMatch = (text, alts) => alts.some(ws => ws.every(w => text.indexOf(w) >= 0));
  function hsNumberQuery(q) {
    const m = q.trim().match(/^(?:(.+?)\s+)?(\d{1,5})$/); if (!m) return null;
    let keys = HK.idx.map(b => b.k);
    if (m[1]) { const h = hkNorm(m[1]).trim(); const hit = Object.keys(BOOK_HINTS).filter(k => BOOK_HINTS[k].some(x => hkNorm(x) === h || hkNorm(x).indexOf(h) === 0 || h.indexOf(hkNorm(x)) === 0)); if (!hit.length) return null; keys = hit; }
    return { n: +m[2], keys };
  }
  async function hsRun(q) {
    HS.q = q; HS.rows = null; HS.book = null; HS.pg = 0; HS.deep = false; HS.stop = true;
    HS.br = null;
    const out = $("hsOut"); if (!q.trim()) { out.innerHTML = ""; $("hsTopics").hidden = false; $("hsSugT").hidden = false; $("hsBooks").hidden = false; return; }
    out.innerHTML = '<p class="times-note">Dhoond raha hun…</p>';
    try { await hkReady(); } catch (e) { out.innerHTML = '<p class="times-note">Hadith load nahi huay. Internet check karke dobara koshish karo (iPhone iOS 16.4 ya naya chahiye).</p>'; return; }
    const rows = {}, nq = hsNumberQuery(q);
    if (nq) { nq.keys.forEach(k => { const r = HS.s[k].find(x => x.n === nq.n); if (r) rows[k] = [Object.assign({ k }, r)]; }); HS.numQ = true; }
    else {
      HS.numQ = false; const alts = hsExpand(q);
      HK.idx.forEach(b => { const l = HS.s[b.k].filter(r => hsMatch(r.hn, alts)); if (l.length) rows[b.k] = l.map(r => Object.assign({ k: b.k }, r)); });
    }
    HS.rows = rows; hsPaint();
  }
  function hsPaint() {
    const out = $("hsOut"), rows = HS.rows || {}, keys = HK.idx.map(b => b.k).filter(k => rows[k]), total = keys.reduce((s, k) => s + rows[k].length, 0);
    $("hsTopics").hidden = true; $("hsSugT").hidden = true; $("hsBooks").hidden = true;
    const deepBtn = HS.numQ ? "" : (HS.running ? '<button class="secondary-btn hs-deep" id="hsStop">Rok do · stop</button>' : (HS.deep ? "" : '<button class="secondary-btn hs-deep" id="hsDeep">🔍 Poore text mein dhundo (Arabic · Urdu · English)</button>'));
    const head = '<div class="hs-head"><button class="mini-btn" id="hsClear">‹ Topics</button><span>“' + esc(HS.q) + '” · ' + total + ' natije</span></div>';
    if (!total) { out.innerHTML = head + '<p class="times-note">Titles mein kuch nahi mila.' + (HS.numQ ? " Ye number nahi mila." : " Neeche se poore text mein dhoondo ya koi aur lafz try karo.") + '</p>' + deepBtn + '<p class="times-note" id="hsProg"></p>'; return; }
    if (HS.book && rows[HS.book]) {
      const b = bookOf(HS.book), list = rows[HS.book], pages = Math.max(1, Math.ceil(list.length / HS_PER)); HS.pg = Math.min(HS.pg, pages - 1);
      out.innerHTML = head + '<div class="hs-sub"><button class="secondary-btn" id="hsBack">‹ Kitabein</button><b>' + esc(b.te) + ' · <span lang="ur">' + esc(b.tu) + '</span></b></div>' +
        list.slice(HS.pg * HS_PER, HS.pg * HS_PER + HS_PER).map(r => hsRow(r, b)).join("") +
        '<div class="sr-pn"><button class="secondary-btn" data-hsp="1"' + (HS.pg >= pages - 1 ? " disabled" : "") + '>‹ Agla</button><span class="hs-pg">' + (HS.pg + 1) + ' / ' + pages + '</span><button class="secondary-btn" data-hsp="-1"' + (HS.pg <= 0 ? " disabled" : "") + '>Pichla ›</button></div>' + deepBtn + '<p class="times-note" id="hsProg"></p>';
      return;
    }
    out.innerHTML = head + '<p class="az-count">Kis kitab mein dekhna hai? · کون سی کتاب</p>' + keys.map(k => { const b = bookOf(k); return '<button class="learn-card" data-hsb="' + k + '"><span class="learn-ic">❝</span><span class="learn-t"><b>' + esc(b.te) + '</b><span lang="ur">' + esc(b.tu) + '</span></span><span class="hs-cnt">' + rows[k].length + '</span><span class="arrow">›</span></button>'; }).join("") + deepBtn + '<p class="times-note" id="hsProg"></p>';
  }
  const hsRow = (r, b) => '<button class="hs-row" data-hsr="' + r.k + ':' + r.ci + ':' + r.p + '"><span class="hs-no">' + esc(b.te.replace("Sahih ", "").replace("Sunan ", "").replace("Jami at-", "")) + ' ' + r.n + '</span><span class="hs-t" lang="ur" dir="rtl">' + esc(r.h || b.ch[r.ci].t) + '</span>' + (r.sn ? '<span class="hs-sn" dir="auto">' + esc(r.sn) + '</span>' : '') + '<small lang="ur" dir="rtl">' + esc(b.ch[r.ci].t) + '</small></button>';
  async function hsDeep() {
    if (HS.running || HS.numQ) return; HS.running = true; HS.stop = false; const q = HS.q, alts = hsExpand(q), start = HS.rows || {};
    const nameList = []; HK.idx.forEach(b => { const seen = {}; b.ch.forEach(c => { if (!seen[c.f]) { seen[c.f] = 1; nameList.push([b.k, c.f]); } }); });
    hsPaint(); let done = 0;
    const lat = alts.every(ws => ws.every(w => /^[\x00-\x7f]+$/.test(w)));
    for (const [k, f] of nameList) {
      if (HS.stop || HS.q !== q) break;
      let data; try { data = await hkLoad(f); } catch (e) { continue; }
      const b = bookOf(k), byId = {}; b.ch.forEach((c, ci) => { byId[String(c.id)] = ci; });
      const rows = HS.rows[k] || (HS.rows[k] = []), have = {}; rows.forEach(r => { have[r.ci + ":" + r.p] = r; });
      Object.keys(data).forEach(id => { const ci = byId[id]; data[id].forEach((h, p) => {
        const txt = lat ? hkNorm(h.e) : hkNorm((h.u || "") + " " + (h.a || "") + " " + (h.e || ""));
        if (!hsMatch(txt, alts)) return;
        const sn = ((lat ? h.e : h.u) || h.e || h.a || "").slice(0, 110), ex = have[ci + ":" + p];
        if (ex) ex.sn = sn; else { const r = { k, n: +(String(h.no).match(/(\d+)\s*$/) || [0, 0])[1], ci, p, h: h.h, sn }; rows.push(r); have[ci + ":" + p] = r; }
      }); });
      done++; const pr = $("hsProg"); if (pr) pr.textContent = "Scan: " + done + " / " + nameList.length + " hisse…";
      if (done % 6 === 0) { const keep = HS.book; hsPaint(); HS.book = keep; }
      await new Promise(r => setTimeout(r, 0));
    }
    if (HS.q === q) { HS.running = false; HS.deep = !HS.stop; HS.rows = HS.rows; Object.keys(HS.rows).forEach(k => HS.rows[k].sort((x, y) => x.n - y.n)); hsPaint(); const pr = $("hsProg"); if (pr) pr.textContent = HS.stop ? "Ruk gaya." : "Poora scan mukammal."; }
    HS.running = false;
  }
  async function hsOpen(k, ci, p) {
    const b = bookOf(k), ch = b.ch[ci]; HS.cur = { k, ci, p };
    $("hkModal").hidden = false; $("hkBook").textContent = (b.te + " · " + b.tu).toUpperCase(); $("hkTitle").textContent = ch.t; $("hkRead").innerHTML = '<p class="times-note">Load ho raha hai…</p>';
    let data; try { data = await hkFile(ch.f); } catch (e) { $("hkRead").innerHTML = '<p class="times-note">Ye hadith load nahi hui. Internet check karke dobara koshish karo.</p>'; return; }
    const list = data[String(ch.id)] || [], h = list[p]; if (!h) return;
    const sh = HK.show; hkNow = { ar: h.a || "", ur: h.u || "", en: h.e || "", ref: b.te + " \u00B7 Hadith " + h.no }; updateShareBtns();
    $("hkRead").innerHTML = '<div class="hk-opts"><button class="chip' + (sh.a ? " active" : "") + '" data-hko="a">عربی</button><button class="chip' + (sh.u ? " active" : "") + '" data-hko="u">اردو</button><button class="chip' + (sh.e ? " active" : "") + '" data-hko="e">English</button><span>' + (p + 1) + ' / ' + list.length + '</span></div>' +
      '<section class="hk-card"><div class="hk-top"><b>' + esc(h.no) + '</b>' + (h.g ? '<span lang="ur">' + esc(h.g) + '</span>' : "") + '</div>' + (h.h ? '<p class="hk-h" lang="ur" dir="rtl">' + esc(h.h) + '</p>' : "") +
      (sh.a && h.a ? '<p class="hk-ar" lang="ar" dir="rtl">' + esc(h.a) + '</p>' : "") + (sh.u && h.u ? '<p class="hk-ur" lang="ur" dir="rtl">' + esc(h.u) + '</p>' : "") + (sh.e && h.e ? '<p class="hk-en" dir="ltr">' + esc(h.e) + '</p>' : "") + '</section>' +
      '<div class="sr-pn"><button class="secondary-btn" data-hkn="1"' + (p >= list.length - 1 ? " disabled" : "") + '>‹ Agla</button><button class="secondary-btn" data-hkn="-1"' + (p <= 0 ? " disabled" : "") + '>Pichla ›</button></div>';
  }
  function hsTopics() { $("hsTopics").innerHTML = [0, 5, 4, 6, 8].map(i => { const t = HS_TOPICS[i]; return '<button class="chip" data-hst="' + i + '"><span lang="ur">' + t[0] + '</span> · ' + t[2].split(" ")[0] + '</button>'; }).join(""); }
  hsTopics();
  // the six book cards (browse a whole book: chapters -> hadith)
  const HS_BOOKS = [["bukhari", "Sahih Bukhari", "صحیح بخاری", "7,282", "g"], ["muslim", "Sahih Muslim", "صحیح مسلم", "7,564", "y"], ["abudawood", "Abu Dawood", "سنن ابی داود", "5,267", "p"], ["nasai", "Sunan Nasai", "سنن نسائی", "5,737", "v"], ["tirmadhi", "Jami Tirmizi", "جامع ترمذی", "3,958", "b"], ["ibnemajah", "Ibn Majah", "سنن ابن ماجہ", "4,341", "r"]];
  const hsHome = () => { $("hsBooks").innerHTML = '<div class="xgrid">' + HS_BOOKS.map(b => xcard("", "book", b[1], '<span lang="ur">' + b[2] + '</span><br>' + b[3] + ' ahadees', "Open", b[4]).replace('data-go=""', 'data-hsbk="' + b[0] + '"')).join("") + '</div>'; };
  async function hsBrowse() {
    if (!$("hsBooks").firstChild) hsHome();
    const out = $("hsOut"), br = HS.br; if (!$("hsBooks").firstChild) hsHome(); if (!br) { out.innerHTML = ""; $("hsBooks").hidden = false; $("hsTopics").hidden = false; $("hsSugT").hidden = false; return; }
    $("hsBooks").hidden = true; $("hsTopics").hidden = true; $("hsSugT").hidden = true;
    out.innerHTML = '<p class="times-note">Load ho raha hai…</p>';
    try { await hkReady(); } catch (e) { out.innerHTML = '<p class="times-note">Hadith load nahi huay. Internet check karke dobara koshish karo.</p>'; return; }
    const b = bookOf(br.k);
    if (br.ci === null) {
      out.innerHTML = '<div class="hs-sub"><button class="secondary-btn" data-hbb="books">‹ Kitabein</button><b>' + esc(b.te) + ' · <span lang="ur">' + esc(b.tu) + '</span></b></div>' +
        b.ch.map((c, i) => '<button class="sr-row" data-hbc="' + i + '"><span class="sr-n">' + (i + 1) + '</span><span lang="ur" dir="rtl">' + esc(c.t) + '</span><small>' + c.n + '</small></button>').join(""); return;
    }
    const list = HS.s[br.k].filter(r => r.ci === br.ci).map(r => Object.assign({ k: br.k }, r)), pages = Math.max(1, Math.ceil(list.length / HS_PER)); HS.pg = Math.min(HS.pg, pages - 1);
    out.innerHTML = '<div class="hs-sub"><button class="secondary-btn" data-hbb="chapters">‹ Abwab</button><b lang="ur" dir="rtl">' + esc(b.ch[br.ci].t) + '</b></div>' +
      list.slice(HS.pg * HS_PER, HS.pg * HS_PER + HS_PER).map(r => hsRow(r, b)).join("") +
      '<div class="sr-pn"><button class="secondary-btn" data-hsp="1"' + (HS.pg >= pages - 1 ? " disabled" : "") + '>‹ Agla</button><span class="hs-pg">' + (HS.pg + 1) + ' / ' + pages + '</span><button class="secondary-btn" data-hsp="-1"' + (HS.pg <= 0 ? " disabled" : "") + '>Pichla ›</button></div>';
  }
  $("hsBooks").addEventListener("click", e => { const b = e.target.closest("[data-hsbk]"); if (!b) return; HS.br = { k: b.dataset.hsbk, ci: null }; HS.pg = 0; hsBrowse(); window.scrollTo(0, 0); });
  const hsSubmit = () => { const q = $("hsInput").value; hsRun(q); };
  $("hsGo").addEventListener("click", hsSubmit);
  $("hsInput").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); $("hsInput").blur(); hsSubmit(); } });
  $("hsInput").addEventListener("search", () => { if (!$("hsInput").value) hsRun(""); });
  $("hsTopics").addEventListener("click", e => { const b = e.target.closest("[data-hst]"); if (!b) return; const t = HS_TOPICS[+b.dataset.hst]; $("hsInput").value = t[0]; hsRun(t[0]); });
  $("hsOut").addEventListener("click", e => {
    if (e.target.closest("#hsClear")) { HS.stop = true; $("hsInput").value = ""; hsRun(""); return; }
    if (e.target.closest("#hsDeep")) { hsDeep(); return; }
    if (e.target.closest("#hsStop")) { HS.stop = true; return; }
    const bk = e.target.closest("[data-hsb]"); if (bk) { HS.book = bk.dataset.hsb; HS.pg = 0; hsPaint(); window.scrollTo(0, 0); return; }
    if (e.target.closest("#hsBack")) { HS.book = null; hsPaint(); return; }
    const hb = e.target.closest("[data-hbb]"); if (hb) { if (hb.dataset.hbb === "chapters") HS.br.ci = null; else HS.br = null; HS.pg = 0; hsBrowse(); window.scrollTo(0, 0); return; }
    const hc = e.target.closest("[data-hbc]"); if (hc) { HS.br.ci = +hc.dataset.hbc; HS.pg = 0; hsBrowse(); window.scrollTo(0, 0); return; }
    const pg = e.target.closest("[data-hsp]"); if (pg && !pg.disabled) { HS.pg += +pg.dataset.hsp; if (HS.br) hsBrowse(); else hsPaint(); window.scrollTo(0, 0); return; }
    const r = e.target.closest("[data-hsr]"); if (r) { const x = r.dataset.hsr.split(":"); hsOpen(x[0], +x[1], +x[2]); }
  });
  $("hkClose").addEventListener("click", () => { $("hkModal").hidden = true; });
  $("hkModal").addEventListener("click", e => {
    if (e.target === $("hkModal")) { $("hkModal").hidden = true; return; }
    const o = e.target.closest("[data-hko]"); if (o && HS.cur) { HK.show[o.dataset.hko] = !HK.show[o.dataset.hko]; if (!HK.show.a && !HK.show.u && !HK.show.e) HK.show.u = true; hsOpen(HS.cur.k, HS.cur.ci, HS.cur.p); return; }
    const n = e.target.closest("[data-hkn]"); if (n && !n.disabled && HS.cur) hsOpen(HS.cur.k, HS.cur.ci, HS.cur.p + +n.dataset.hkn);
  });

  // ---------- Editable content (Kids duain / Islam seekhain): shared by everybody, only the admin can change ----------
  const CKEY = "qaza-salah-content-v1";
  let CONTENT = { kids: [], learn: [] }, cAdmin = false;
  try { const r = JSON.parse(storage.getItem(CKEY) || "null"); if (r && Array.isArray(r.kids) && Array.isArray(r.learn)) CONTENT = r; } catch (e) { /* ignore */ }
  const S = (v, n) => (typeof v === "string" ? v : "").slice(0, n || 4000);
  function cleanKid(d, id) { return { id: String(id), te: S(d.te, 120), tu: S(d.tu, 200), ar: S(d.ar, 2000), ur: S(d.ur, 2000), en: S(d.en, 2000), src: S(d.src, 600) }; }
  function cleanLearn(d, id) {
    const blocks = (Array.isArray(d.blocks) ? d.blocks : []).slice(0, 60).map(b => b && typeof b === "object" ? { h: S(b.h, 200), t: b.t === "steps" ? "steps" : "list", items: (Array.isArray(b.items) ? b.items : []).slice(0, 80).map(x => S(x, 1500)), ar: (Array.isArray(b.ar) ? b.ar : []).slice(0, 20).map(x => ({ l: S(x && x.l, 200), t: S(x && x.t, 2000) })) } : null).filter(Boolean);
    return { id: String(id), te: S(d.te, 120), tu: S(d.tu, 200), ic: S(d.ic, 8) || "📘", intro: S(d.intro, 3000), blocks };
  }
  function mergeContent(kind, base) {
    const clean = kind === "kids" ? cleanKid : cleanLearn, rows = CONTENT[kind] || [], byId = {};
    rows.forEach(r => { if (r && r.id !== undefined) byId[String(r.id)] = r; });
    const out = [];
    (base || []).forEach(b => {
      const r = byId[String(b.id)];
      if (r && r.removed) return;
      if (r && r.data) { const c = clean(Object.assign({}, b, r.data), b.id); c._edited = true; out.push(c); } else out.push(b);
    });
    rows.forEach(r => { if (r && !r.removed && r.data && !(base || []).some(b => String(b.id) === String(r.id))) { const c = clean(r.data, r.id); c._custom = true; out.push(c); } });
    return out;
  }
  let contentBusy = null;
  function loadContent() {
    if (!cloudOn) return Promise.resolve();
    if (contentBusy) return contentBusy;
    contentBusy = (async () => {
      let changed = false;
      for (const kind of ["kids", "learn"]) {
        try { const l = await cloud.contentList(kind); if (Array.isArray(l) && JSON.stringify(l) !== JSON.stringify(CONTENT[kind])) { CONTENT[kind] = l; changed = true; } } catch (e) { /* offline or SQL not run yet: keep the saved copy */ }
      }
      if (changed) { try { storage.setItem(CKEY, JSON.stringify(CONTENT)); } catch (e) { /* ignore */ } }
      let adm = false; try { adm = cloud.isSignedIn() && (await cloud.tasbeehIsAdmin()) === true; } catch (e) { adm = false; }
      if (adm !== cAdmin) { cAdmin = adm; changed = true; paintHijriAdmin(); renderHijri(); }
      contentBusy = null; return changed;
    })();
    return contentBusy;
  }
  function refreshContentViews(force) {
    loadContent().then(ch => { if (ch || force) { if (!$("kidsSection").hidden) renderKids(); if (!$("learnSection").hidden) renderLearn(learnOpen); if (!$("tasbeehSection").hidden) renderTasbeeh(); } });
  }

  // ---------- Tasbeeh of the day + Instagram image maker (admin only) ----------
  let tdNow = null;
  function pickTd() {
    const pool = tlib.filter(t => t.ar && t.id.indexOf("asma-") !== 0 && (t.slot === "daily" || t.slot === "weekday" || t.slot.indexOf("after_") === 0));
    if (!pool.length) return null;
    return pool[Math.floor(Date.now() / 864e5 + 1) % pool.length];
  }
  function renderTd() {
    try { tasMerge(); } catch (e) { /* ignore */ }
    const t = pickTd(); tdNow = t; if (!$("tdCard")) return;
    $("tdCard").hidden = !t; ttGroupShow(); if (!t) return;
    try { tasRoll(); } catch (e) { /* ignore */ } const dn = (tcnt.counts[t.id] || 0) >= t.target; $("tdDone").hidden = !dn; $("tdCard").classList.toggle("done", dn);
    $("tdAr").textContent = t.ar; $("tdCard").classList.toggle("long", t.ar.length > 70);
    $("tdSrc").textContent = t.title + " · " + t.target + "x";
  }
  function openTd() {
    const t = tdNow; if (!t) return;
    $("tdLabel").textContent = "TASBEEH OF THE DAY · " + t.target + "x";
    $("tdFullAr").textContent = t.ar; $("tdUr").textContent = t.ur || ""; $("tdUr").hidden = !t.ur; $("tdEn").textContent = t.en || ""; $("tdEn").hidden = !t.en;
    $("tdModal").hidden = false;
  }
  onCard($("tdCard"), openTd);
  const closeTd = () => { $("tdModal").hidden = true; };
  $("tdClose").addEventListener("click", closeTd); $("tdClose2").addEventListener("click", closeTd);
  $("tdModal").addEventListener("click", e => { if (e.target === $("tdModal")) closeTd(); });
  $("tdOpen").addEventListener("click", () => { if (!tdNow) return; closeTd(); showView("tasbeeh"); openTasbih(tdNow.id); });

  const SH = { blob: null, name: "sirat.png", busy: false };
  const SHARE_HANDLE = "@app.siratemustaqeem", SHARE_NAME = "Sirat-e-Mustaqeem App";
  // logo, then the account name, with the username under it
  function shBrand(ctx, logo, cx, cy, lg, nameCol, userCol, ring, shadow) {
    ctx.save(); ctx.direction = "ltr"; ctx.textBaseline = "alphabetic";
    const n1 = Math.round(lg * .33), n2 = Math.round(lg * .26);
    ctx.font = '700 ' + n1 + 'px Georgia, serif'; const w1 = ctx.measureText(SHARE_NAME).width; ctx.font = n2 + 'px Georgia, serif'; const w2 = ctx.measureText(SHARE_HANDLE).width;
    const gap = Math.round(lg * .2), gx = cx - (lg + gap + Math.max(w1, w2)) / 2;
    if (logo) { ctx.save(); ctx.beginPath(); ctx.arc(gx + lg / 2, cy, lg / 2, 0, 7); ctx.clip(); ctx.drawImage(logo, gx, cy - lg / 2, lg, lg); ctx.restore(); ctx.strokeStyle = ring; ctx.lineWidth = Math.max(3, lg / 26); ctx.beginPath(); ctx.arc(gx + lg / 2, cy, lg / 2 + 1, 0, 7); ctx.stroke(); }
    ctx.textAlign = "left"; if (shadow) { ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 8; }
    ctx.fillStyle = nameCol; ctx.font = '700 ' + n1 + 'px Georgia, serif'; ctx.fillText(SHARE_NAME, gx + lg + gap, cy - 2);
    ctx.fillStyle = userCol; ctx.font = n2 + 'px Georgia, serif'; ctx.fillText(SHARE_HANDLE, gx + lg + gap, cy + n2 + 8);
    ctx.restore();
  }
  function isAdm() { return cAdmin || tAdmin; }
  function updateShareBtns() {
    paintHijriAdmin();
    const on = isAdm();
    ["aodShare", "hadShare", "tdShare", "hkShare"].forEach(i => { if ($(i)) $(i).hidden = !on; });
    if ($("tasShareRow")) $("tasShareRow").hidden = !(on && tOpen);
  }
  var admAt = 0;
  async function refreshAdmin() {
    if (isAdm() || Date.now() - admAt < 8000) return; admAt = Date.now();
    try { if (cloudOn && cloud.isSignedIn() && (await cloud.tasbeehIsAdmin()) === true) { cAdmin = true; updateShareBtns(); renderHijri(); } } catch (e) { /* not admin or offline */ }
  }
  ["aodModal", "hadModal", "tdModal", "hkModal", "tasbihModal"].forEach(i => new MutationObserver(() => { updateShareBtns(); if (!$(i).hidden) refreshAdmin(); }).observe($(i), { attributes: true, attributeFilter: ["hidden"] }));
  function shWrap(ctx, text, maxW) {
    const words = String(text || "").replace(/\s+/g, " ").trim().split(" "), lines = []; let cur = "";
    words.forEach(w => { const t = cur ? cur + " " + w : w; if (cur && ctx.measureText(t).width > maxW) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur); return lines;
  }
  const loadImg = src => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
  const SW = 1080, SHT = 1920;
  // the arch (mihrab) window shape; inset moves the outline inwards
  const ARCH_HALF = [0.0219,0,0.0308,0.0056,0.0428,0.0112,0.0605,0.0168,0.0814,0.0223,0.1054,0.0279,0.1356,0.0335,0.172,0.0391,0.2114,0.0447,0.2533,0.0503,0.2977,0.0559,0.342,0.0615,0.3821,0.067,0.4154,0.0726,0.4442,0.0782,0.4685,0.0838,0.4864,0.0894,0.5007,0.095,0.5373,0.1006,0.5855,0.1061,0.6411,0.1117,0.6828,0.1173,0.7078,0.1229,0.725,0.1285,0.7377,0.1341,0.7503,0.1397,0.7584,0.1453,0.7636,0.1508,0.7664,0.1564,0.7664,0.162,0.7681,0.1676,0.783,0.1732,0.8146,0.1788,0.8514,0.1844,0.8788,0.1899,0.891,0.1955,0.8965,0.2011,0.9074,0.2067,0.9283,0.2123,0.9579,0.2179,0.9822,0.2235,0.998,0.2291,1,0.2346,1,0.2402,1,0.2458,1,0.2514,1,0.257,1,0.2626,1,0.2682,1,0.2737,1,0.2793,1,0.2849,1,0.2905,1,0.2961,1,0.3017,1,0.3073,1,0.3128,1,0.3184,1,0.324,1,0.3296,1,0.3352,1,0.3408,1,0.3464,1,0.352,1,0.3575,1,0.3631,1,0.3687,1,0.3743,1,0.3799,1,0.3855,1,0.3911,1,0.3966,1,0.4022,1,0.4078,1,0.4134,1,0.419,1,0.4246,1,0.4302,1,0.4358,1,0.4413,1,0.4469,1,0.4525,1,0.4581,1,0.4637,1,0.4693,1,0.4749,1,0.4804,1,0.486,1,0.4916,1,0.4972,1,0.5];   // outline of the frame (half-width, height) as fractions
  let ARCH_P = null;
  function archPoints() {
    if (ARCH_P) return ARCH_P;
    const T = 40, Hh = 1840, HW = Hh * 0.505 / 2, cx = 540, q = [];
    for (let k = 0; k < ARCH_HALF.length; k += 2) q.push([ARCH_HALF[k], ARCH_HALF[k + 1]]);
    const left = q.map(p => [cx - p[0] * HW, T + p[1] * Hh]);                       // top -> middle, left side
    const leftB = q.slice(0, -1).reverse().map(p => [cx - p[0] * HW, T + (1 - p[1]) * Hh]);   // middle -> bottom
    const L = left.concat(leftB), Rr = L.slice().reverse().map(p => [2 * cx - p[0], p[1]]);
    ARCH_P = L.concat(Rr); return ARCH_P;
  }
  function shArch(ctx, inset) {
    const P = archPoints(), n = P.length; ctx.beginPath();
    P.forEach((p, k) => {
      let x = p[0], y = p[1];
      if (inset) { const a = P[(k + n - 1) % n], b = P[(k + 1) % n]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; let nx = ty, ny = -tx; if (nx * (540 - x) + ny * (960 - y) < 0) { nx = -nx; ny = -ny; } x += nx * inset; y += ny * inset; }
      if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    });
    ctx.closePath();
  }
  // static picture: grey outside, gold arch frame, splash-screen green inside, Bismillah, handle + logo
  async function shScene(ctx, logo, bgImg, vid) {
    const W = SW, H = SHT;
    const o = ctx.createLinearGradient(0, 0, 0, H); o.addColorStop(0, "#efede8"); o.addColorStop(1, "#dedbd3"); ctx.fillStyle = o; ctx.fillRect(0, 0, W, H);
    const gold = ctx.createLinearGradient(60, 0, 1020, H); gold.addColorStop(0, "#f3d98a"); gold.addColorStop(.3, "#c8922c"); gold.addColorStop(.6, "#f0d27a"); gold.addColorStop(1, "#8f5f17");
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,.28)"; ctx.shadowBlur = 26; ctx.shadowOffsetY = 8; shArch(ctx, 0); ctx.fillStyle = "#06260a"; ctx.fill(); ctx.restore();
    ctx.save(); shArch(ctx, 14); ctx.clip();
    ctx.fillStyle = "#031c06"; ctx.fillRect(0, 0, W, H);
    if (bgImg) { const bw = 980, bh = bw * bgImg.height / bgImg.width; ctx.drawImage(bgImg, 50, 285 - .525 * bh, bw, bh); }
    ctx.strokeStyle = "rgba(240,210,122,.07)"; ctx.lineWidth = 2;
    for (let r = 0, y = 90; y < H; y += 44, r++) for (let x = (r % 2 ? 0 : 44) - 88; x < W + 90; x += 88) { ctx.beginPath(); ctx.arc(x, y, 44, 0, Math.PI); ctx.stroke(); }
    const shade = ctx.createLinearGradient(0, 0, 0, H); shade.addColorStop(0, "rgba(0,20,4,.35)"); shade.addColorStop(.55, "rgba(0,20,4,0)"); shade.addColorStop(1, "rgba(0,20,4,.45)"); ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    ctx.strokeStyle = gold; ctx.lineWidth = 16; shArch(ctx, 8); ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.rect(0, 170, W, 1580); ctx.clip(); ctx.lineWidth = 3; ctx.strokeStyle = "rgba(240,210,122,.75)"; shArch(ctx, 28); ctx.stroke(); ctx.restore();
    ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.direction = "rtl";
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 8;
    ctx.fillStyle = "#f0d27a"; ctx.font = '700 62px AmiriLocal, serif'; ctx.fillText("بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ", W / 2, 440); ctx.restore();
    // footer: logo, account name, username
    if (!vid) { ctx.strokeStyle = gold; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(W / 2 - 170, 1518); ctx.lineTo(W / 2 + 170, 1518); ctx.stroke(); }
    shBrand(ctx, logo, W / 2, 1604, 136, "#f6e3a1", "#d9cf9f", gold, true);
  }
  async function shAssets() {
    try { await Promise.all([document.fonts.load('700 60px AmiriLocal'), document.fonts.load('400 40px AmiriLocal'), document.fonts.load('400 40px NastaliqLocal')]); } catch (e) { /* use fallbacks */ }
    let logo = null, bg = null; try { logo = await loadImg("icon-192.png"); } catch (e) { /* none */ } try { bg = await loadImg("splash-bg.jpg"); } catch (e) { /* none */ }
    return { logo, bg };
  }
  function shPlan(ctx, d) {
    const maxW = 720, top = 510, bottom = 1390, avail = bottom - top;
    let a = 84, plan;
    for (; a >= 24; a -= 2) {
      const u = Math.round(a * .56), e = Math.round(a * .5);
      ctx.direction = "rtl"; ctx.font = '700 ' + a + 'px AmiriLocal, serif'; const la = shWrap(ctx, d.ar, maxW);
      ctx.font = '400 ' + u + 'px NastaliqLocal, serif'; const lu = d.ur ? shWrap(ctx, d.ur, maxW) : [];
      ctx.direction = "ltr"; ctx.font = e + 'px Georgia, serif'; const le = d.en ? shWrap(ctx, d.en, maxW) : [];
      const ha = la.length * a * 1.75, hu = lu.length * u * 2.05, he = le.length * e * 1.4, gap = a * .7, tot = ha + (lu.length ? gap + hu : 0) + (le.length ? gap + he : 0);
      plan = { a, u, e, la, lu, le, ha, hu, he, gap, tot }; if (tot <= avail) break;
    }
    return plan;
  }
  function shDrawText(ctx, plan, d, alpha) {
    const W = SW, top = 510, avail = 880;
    let y = top + (avail - plan.tot) / 2;
    ctx.save(); ctx.globalAlpha = alpha; ctx.shadowColor = "rgba(0,0,0,.65)"; ctx.shadowBlur = 10; ctx.textAlign = "center";
    ctx.fillStyle = "#fff6d8"; ctx.direction = "rtl"; ctx.font = '700 ' + plan.a + 'px AmiriLocal, serif';
    plan.la.forEach((l, i) => ctx.fillText(l, W / 2, y + plan.a * 1.75 * (i + 1) - plan.a * .45)); y += plan.ha;
    if (plan.lu.length) { y += plan.gap; ctx.fillStyle = "#efe7cb"; ctx.font = '400 ' + plan.u + 'px NastaliqLocal, serif'; plan.lu.forEach((l, i) => ctx.fillText(l, W / 2, y + plan.u * 2.05 * (i + 1) - plan.u * .6)); y += plan.hu; }
    if (plan.le.length) { y += plan.gap; ctx.direction = "ltr"; ctx.fillStyle = "#dfe9d6"; ctx.font = plan.e + 'px Georgia, serif'; plan.le.forEach((l, i) => ctx.fillText(l, W / 2, y + plan.e * 1.4 * (i + 1) - plan.e * .3)); }
    ctx.direction = "ltr"; ctx.fillStyle = "#f0d27a"; ctx.font = '700 46px Georgia, serif'; ctx.fillText(d.ref, W / 2, 1470);
    ctx.restore();
  }
  // a theme's own background (animated scenery, no counter) behind the Ayat / Hadees post
  function shThemeBg(ctx, th, logo, el) {
    const W = SW, H = SHT, taps = []; for (let i = 0; i < 100; i++) taps.push(-1000);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    th.draw(ctx, W, H, { t: el, taps, target: 100, bgOnly: true, ar: "", tr: "", en: "", title: "", handle: "" });
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(0,0,0,.28)"); g.addColorStop(.5, "rgba(0,0,0,.4)"); g.addColorStop(1, "rgba(0,0,0,.52)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(6,10,18,.36)"; ctx.strokeStyle = "rgba(255,255,255,.2)"; ctx.lineWidth = 2; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(70, 450, 940, 1040, 44); else ctx.rect(70, 450, 940, 1040); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.direction = "rtl"; ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 8; ctx.fillStyle = "#f6e3a1"; ctx.font = '700 58px AmiriLocal, serif'; ctx.fillText("بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ", W / 2, 400); ctx.restore();
    shBrand(ctx, logo, W / 2, 1690, 136, "#ffffff", "#f1ecd8", "rgba(255,255,255,.7)", true);
  }
  async function renderShareImage(d, th) {
    const W = SW, H = SHT, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const ctx = cv.getContext("2d");
    const as = await shAssets();
    if (th) shThemeBg(ctx, th, as.logo, 3); else await shScene(ctx, as.logo, as.bg);
    shDrawText(ctx, shPlan(ctx, d), d, 1);
    return new Promise(res => cv.toBlob(b => res(b), "image/png"));
  }
  function shCaption(d) { return [d.tag ? d.tag + " \uD83C\uDF19" : "Assalamualaikum \uD83C\uDF19", "", d.ar, "", d.ur || "", "", d.en || "", "", "\u2014 " + d.ref, "", SHARE_NAME + " " + SHARE_HANDLE + "  #Quran #Islam #SiratEMustaqeem"].filter((x, i, a) => !(x === "" && (i === 0 || a[i - 1] === ""))).join("\n").replace(/\n{3,}/g, "\n\n"); }
  const SHC = { d: null, fname: "", th: null };
  function openShare(d, fname) { if (SH.busy) return; SHC.d = d; SHC.fname = fname; openThemePicker("bg", th => shareWith(d, fname, th)); }
  async function shareWith(d, fname, th) {
    if (SH.busy) return; SH.busy = true; SHC.th = th;
    try {
      const blob = await renderShareImage(d, th); SH.blob = blob; SH.name = fname;
      if ($("shareImg").src.indexOf("blob:") === 0) URL.revokeObjectURL($("shareImg").src);
      $("shareImg").src = URL.createObjectURL(blob); $("shareCap").value = shCaption(d); $("shareModal").hidden = false;
    } finally { SH.busy = false; }
  }
  $("shareTheme").addEventListener("click", () => { if (SHC.d) openThemePicker("bg", th => shareWith(SHC.d, SHC.fname, th)); });
  $("shareReel").addEventListener("click", () => { if (SHC.d && SHC.th) makeQuoteReel(SHC.d, SHC.th); });
  // ---- theme picker (38 pictures) ----
  const THUMB = {}; let themeCb = null;
  function themeThumb(mode, th) {
    const key = mode + th.id; if (THUMB[key]) return THUMB[key];
    const cv = document.createElement("canvas"); cv.width = 216; cv.height = 384; const ctx = cv.getContext("2d"), taps = [];
    for (let i = 0; i < (mode === "tas" ? 50 : 100); i++) taps.push(-1000);
    try { th.draw(ctx, 216, 384, { t: 3, taps, target: 100, bgOnly: mode !== "tas", ar: "سُبْحَانَ ٱللَّهِ وَبِحَمْدِهِ", tr: "Subhan Allahi wa bihamdihi", en: "", title: "", handle: "" }); } catch (e) { /* blank */ }
    return (THUMB[key] = cv.toDataURL("image/jpeg", .82));
  }
  function openThemePicker(mode, cb) {
    themeCb = cb; const grid = $("themeGrid"); grid.innerHTML = "";
    $("themeEyebrow").textContent = mode === "tas" ? "INSTAGRAM REEL" : "INSTAGRAM POST / REEL";
    $("themeTitle").textContent = mode === "tas" ? "Reel ke liye theme chuno" : "Background chuno";
    let fam = ""; const imgs = [];
    TasThemes.list.forEach(th => {
      if (th.fam !== fam) { fam = th.fam; const h = document.createElement("p"); h.className = "theme-fam"; h.textContent = fam; grid.appendChild(h); }
      const b = document.createElement("button"); b.type = "button"; b.className = "theme-card"; b.dataset.id = th.id; b.innerHTML = '<img alt="" width="108" height="192"><span>' + th.id + " \u00B7 " + th.label + "</span>"; grid.appendChild(b); imgs.push([b.firstChild, th]);
    });
    $("themeModal").hidden = false; $("themeModal").querySelector(".theme-sheet").scrollTop = 0;
    (async function fill() { try { await document.fonts.load("700 40px AmiriLocal"); } catch (e) { /* ignore */ } for (const [im, th] of imgs) { if ($("themeModal").hidden) return; im.src = themeThumb(mode, th); await new Promise(r => setTimeout(r, 0)); } })();
  }
  $("themeGrid").addEventListener("click", e => { const b = e.target.closest(".theme-card"); if (!b) return; const cb = themeCb; $("themeModal").hidden = true; if (cb) cb(TasThemes.get(b.dataset.id)); });
  $("themeClose").addEventListener("click", () => { $("themeModal").hidden = true; });
  // ---- 10-15 second Ayat / Hadees Reel on a theme background ----
  async function encodeQuoteVideo(dur, frame, mix, setP, cv) {
    await loadScript("mediabunny.min.js", "Mediabunny"); const MB = window.Mediabunny;
    let aacNative = false; try { aacNative = await MB.canEncodeAudio("aac"); } catch (e) { aacNative = false; }
    if (!aacNative) { await loadScript("mediabunny-aac-encoder.min.js", "MediabunnyAacEncoder"); window.MediabunnyAacEncoder.registerAacEncoder(); }
    if (!(await MB.canEncodeAudio("aac"))) throw new Error("no AAC");
    const FPS = 30, N = Math.round(dur * FPS); frame(0);
    const SR = 44100, off = new OfflineAudioContext(2, Math.ceil(SR * dur), SR); mix(off); const mixed = await off.startRendering();
    const target = new MB.BufferTarget(), out = new MB.Output({ format: new MB.Mp4OutputFormat({ fastStart: "in-memory" }), target });
    const vs = new MB.CanvasSource(cv, { codec: "avc", bitrate: 6e6, keyFrameInterval: 1 }); out.addVideoTrack(vs, { frameRate: FPS });
    const as = new MB.AudioBufferSource({ codec: "aac", bitrate: 128e3 }); out.addAudioTrack(as);
    await out.start(); await as.add(mixed); as.close();
    for (let i = 0; i < N; i++) {
      if (VID.stop) { try { await out.cancel(); } catch (e) { /* ignore */ } return null; }
      frame(Math.min(dur - .001, i / FPS)); await vs.add(i / FPS, 1 / FPS);
      if (i % 5 === 0) { setP(i / N); await new Promise(r => setTimeout(r, 0)); }
    }
    vs.close(); await out.finalize();
    return new Blob([target.buffer], { type: "video/mp4" });
  }
  async function makeQuoteReel(d, th) {
    if (VID.busy) return; if (!canFastVideo()) { toast("Is phone par Reel video nahi ban sakti"); return; }
    VID.busy = true; VID.stop = false; VID.blob = null;
    const len = (d.ar || "").length + (d.ur || "").length * .4 + (d.en || "").length * .5, dur = Math.round(Math.min(15, Math.max(10, 8 + len / 60)));
    $("vidTitle").textContent = d.tag || d.ref; $("vidStatus").textContent = "Video ban rahi hai\u2026 Screen on rakho aur app mat chhodo."; $("vidBar").style.width = "0"; $("vidBarWrap").hidden = false; $("vidPrev").hidden = true; $("vidSave").disabled = true;
    $("vidCap").value = shCaption(d); $("vidModal").hidden = false;
    let wl = null; try { if (navigator.wakeLock) wl = await navigator.wakeLock.request("screen"); } catch (e) { wl = null; }
    try {
      const as = await shAssets(); const cv = document.createElement("canvas"); cv.width = SW; cv.height = SHT; const ctx = cv.getContext("2d"), plan = shPlan(ctx, d);
      if (th.snd === "oasis") { try { await loadDrops(getAudio()); } catch (e) { /* ignore */ } }
      const frame = el => { shThemeBg(ctx, th, as.logo, el); const a = Math.max(0, Math.min(1, (el - .5) / 1.2)) * Math.max(0, Math.min(1, (dur - el) / .7)); if (a > 0) shDrawText(ctx, plan, d, a); };
      const mix = off => { if (th.snd === "tally") TasThemes.amb(off, off.destination, 0, dur, "wind", 1); else th.pad(off, off.destination, 0, dur, 1); };
      const blob = await encodeQuoteVideo(dur, frame, mix, p => { $("vidBar").style.width = (p * 100).toFixed(1) + "%"; $("vidStatus").textContent = "Video ban rahi hai\u2026 " + Math.round(p * 100) + "%"; }, cv);
      if (VID.stop || !blob) { $("vidModal").hidden = true; return; }
      VID.blob = blob; VID.name = "sirat-reel.mp4";
      if ($("vidPrev").src.indexOf("blob:") === 0) URL.revokeObjectURL($("vidPrev").src);
      $("vidPrev").src = URL.createObjectURL(blob); $("vidPrev").hidden = false; $("vidBarWrap").hidden = true; $("vidSave").disabled = false;
      $("vidStatus").textContent = "Video tayyar hai (" + dur + " second, 1080\u00D71920, awaaz ke sath). Save karo aur Instagram par Reel banao.";
    } catch (e) { $("vidStatus").textContent = "Video nahi ban saki: " + (e && e.message || e); }
    finally { VID.busy = false; try { wl && wl.release(); } catch (e) { /* ignore */ } }
  }
  const shAyah = () => aodNow ? { ar: aodNow.ar, ur: aodNow.ur, en: aodNow.en, ref: aodNow.n + " (" + aodNow.r + ")" } : null;
  const shHadith = () => hadNow ? { ar: hadNow.ar || "", ur: hadNow.ur, en: hadNow.en, ref: hadNow.src + " \u00B7 Hadith " + hadNow.num } : null;
  const shTas = () => tdNow ? { tag: "Tasbeeh of the day", ar: tdNow.ar, ur: tdNow.ur || "", en: tdNow.en || "", ref: tdNow.title + " \u00B7 " + tdNow.target + "x" } : null;
  $("aodShare").addEventListener("click", () => { const d = shAyah(); if (d) openShare(d, "sirat-ayat-" + aodNow.r.replace(":", "-") + ".png"); });
  $("hadShare").addEventListener("click", () => { const d = shHadith(); if (d) openShare(d, "sirat-hadees-" + hadNow.num + ".png"); });
  $("tdShare").addEventListener("click", () => { const d = shTas(); if (d) openShare(d, "sirat-tasbeeh.png"); });
  let hkNow = null;
  $("hkShare").addEventListener("click", () => { if (hkNow) openShare(hkNow, "sirat-hadees.png"); });
  $("tasImg").addEventListener("click", () => { const t = tasById(tOpen); if (t) openShare({ tag: "Tasbeeh of the day", ar: t.ar, ur: t.ur || "", en: t.en || "", ref: t.title + " \u00B7 " + t.target + "x" }, "sirat-tasbeeh.png"); });
  // ---- Tasbeeh reel video: the counter goes up by one every second (100 counts = about 100 seconds) ----
  const VID = { rec: null, stop: false, blob: null, name: "sirat-tasbeeh.mp4", busy: false };
  const vidMime = () => { const l = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"]; return (window.MediaRecorder && l.find(m => MediaRecorder.isTypeSupported(m))) || ""; };
  const VSTEP = .9, VLEAD = 1.15, VEND = 3.6;   // like the reference: one bead every 0.9 s, a short intro, a short ending
  const vidTimes = (t, th) => { const per = Math.max(1, Math.ceil(t.target / 100)), steps = Math.ceil(t.target / per), step = (th && th.step) || VSTEP; return { per, steps, step, dur: VLEAD + steps * step + VEND }; };
  // ---- sound: a little water-drop "bloop" when the drop lands in the pond ----
  const TSND_KEY = "qaza-salah-tas-sound";
  const TBG_KEY = "qaza-salah-tas-bg";
  let tasSndOn = true, tasBgOn = true, tasAudio = null; try { tasSndOn = storage.getItem(TSND_KEY) !== "0"; tasBgOn = storage.getItem(TBG_KEY) !== "0"; } catch (e) { /* ignore */ }
  function getAudio() {
    try { if (!tasAudio) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) tasAudio = new AC(); } if (tasAudio && tasAudio.state === "suspended") tasAudio.resume(); } catch (e) { /* no audio */ }
    return tasAudio;
  }
  function dropSound(ac, out, when, vol) {
    const mk = (f0, f1, t0, len, v) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = "sine"; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + len * .35);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + .012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len); o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + len + .02); };
    mk(480, 1500, when, .3, vol); mk(850, 2300, when + .075, .22, vol * .35); mk(300, 700, when, .18, vol * .25);
  }
  // real water-drop recordings (drop1-3.mp3); `on` = seconds from the start of the file to the moment the drop hits the water
  const DROPS = { bufs: null, loading: null, on: [0.036, 0.013, 0.035] };
  function loadDrops(ac) {
    if (DROPS.bufs) return Promise.resolve(DROPS.bufs);
    if (!ac) return Promise.resolve(null);
    if (!DROPS.loading) DROPS.loading = Promise.all(["drop1.mp3", "drop2.mp3", "drop3.mp3"].map(async f => { const r = await fetch(f); if (!r.ok) throw new Error(f); const ab = await r.arrayBuffer(); return await new Promise((res, rej) => { const p = ac.decodeAudioData(ab, res, rej); if (p && p.catch) p.catch(rej); }); })).then(b => (DROPS.bufs = b)).catch(() => { DROPS.loading = null; return null; });
    return DROPS.loading;
  }
  function playDropSample(ac, out, when, vol, k) {
    const b = DROPS.bufs; if (!b) { dropSound(ac, out, when, vol); return; }
    const i = k === undefined ? Math.floor(Math.random() * b.length) : k % b.length, s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = b[i]; if (k === undefined) s.playbackRate.value = .96 + Math.random() * .08; g.gain.value = vol; s.connect(g); g.connect(out); s.start(Math.max(0, when - (k === undefined ? 0 : DROPS.on[i])));
  }
  // called at the exact moment a bead hits the pond (so fast tapping = one drop sound per bead)
  function tasPlayDrop() { if (!tasSndOn) return; const ac = getAudio(); if (!ac) return; if (!DROPS.bufs) { loadDrops(ac); dropSound(ac, ac.destination, ac.currentTime, .32); return; } playDropSample(ac, ac.destination, ac.currentTime, .95); }

  // ---- Tasbeeh counter: a full-screen live canvas. One theme (of the in-app ones) is picked at random each time a tasbeeh opens. ----
  const SUN = { raf: 0, id: null, shown: 0, T: 100, ar: "", tr: "", en: "", title: "", taps: [], th: null, padStop: null, padT0: 0, t0: performance.now(), last: 0, off: null };
  const sunNow = () => (performance.now() - SUN.t0) / 1000;
  const SUN_DONE_AR = "تَقَبَّلَ ٱللَّهُ مِنَّا وَمِنكُمْ", SUN_DONE_EN = "May Allah accept it from us and from you";
  function sunPickTheme() { sunStopPad(); SUN.th = TasThemes.pickRandom(SUN.th && SUN.th.id); SUN.id = null; }
  function sunUpdate(t, c, shown, animate) {
    const ph = t.id === FATIMA && t.target === 100 ? fatimaPhase(shown) : null, now = sunNow();
    SUN.T = t.target; SUN.ar = ph ? ph.ar : t.ar || ""; SUN.tr = ph ? ph.tr : t.title || ""; SUN.en = ph ? ph.en : t.en || ""; SUN.title = t.title || "";
    if (!SUN.th) SUN.th = TasThemes.pickRandom();
    if (SUN.id !== t.id) { SUN.id = t.id; SUN.taps = []; }
    const len = SUN.taps.length;
    if (shown > len) { if (animate && shown === len + 1) SUN.taps.push(now); else while (SUN.taps.length < shown) SUN.taps.push(-1000 + SUN.taps.length * .001); }
    else if (shown < len) { if (animate && shown === 1 && len === SUN.T) SUN.taps = [now]; else SUN.taps.length = shown; }
    SUN.shown = shown;
    if (!SUN.fl) { SUN.fl = 1; try { document.fonts.load("700 40px AmiriLocal"); } catch (e) { /* ignore */ } }
    if (!SUN.raf) { SUN.raf = requestAnimationFrame(sunFrame); }
  }
  function sunFrame() {
    SUN.raf = 0; if ($("tasbihModal").hidden) return;
    SUN.raf = requestAnimationFrame(sunFrame);
    const now = sunNow(); if (now - SUN.last < .028) return; SUN.last = now;
    const cv = $("tasCv"), sc = $("tasScene"), cw = sc.clientWidth, ch = sc.clientHeight; if (!cw || !ch) return;
    if (sc.getBoundingClientRect().bottom < 0) return;   // scrolled away: don't draw
    const dpr = Math.min(2, window.devicePixelRatio || 1), VW = Math.min(1080, Math.round(cw * dpr)), VH = Math.round(VW * ch / cw);
    if (cv.width !== VW || cv.height !== VH) { cv.width = VW; cv.height = VH; }
    const OW = Math.min(720, Math.max(540, Math.round(Math.min(cw, ch * 9 / 16) * dpr))), OH = Math.round(OW * 16 / 9);
    if (!SUN.off) SUN.off = document.createElement("canvas"); if (SUN.off.width !== OW) { SUN.off.width = OW; SUN.off.height = OH; }
    const octx = SUN.off.getContext("2d"); octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, OW, OH);
    SUN.th.draw(octx, OW, OH, { t: now, taps: SUN.taps, target: SUN.T, ar: SUN.ar, tr: SUN.tr, en: SUN.en, title: SUN.title, handle: "", doneAr: SUN_DONE_AR, doneEn: SUN_DONE_EN });
    TasThemes.drawCover(cv, SUN.off, OW, OH);
  }
  function sunStopPad() { if (SUN.padStop) { try { SUN.padStop(); } catch (e) { /* ignore */ } SUN.padStop = null; } }
  // both sounds are kept gentle: the bead click at 70 % and the background bed at 55 % of their old loudness
  const BEAD_VOL = .7, BG_VOL = .55;
  function sunStartBg() {
    if (!tasBgOn || !SUN.th) return; const ac = getAudio(); if (!ac) return;
    try { if (!SUN.padStop || performance.now() - SUN.padT0 > 540000) { sunStopPad(); SUN.padT0 = performance.now(); SUN.padStop = TasThemes.startPad(SUN.th, ac, ac.destination, BG_VOL); } } catch (e) { /* ignore */ }
  }
  function sunTapSound() {
    if (!SUN.th) return; const ac = getAudio(); if (!ac) return;
    try {
      if (tasSndOn) { if (SUN.th.snd === "oasis" && !DROPS.bufs) loadDrops(ac); SUN.th.click(ac, ac.destination, ac.currentTime + .005 + (SUN.th.delay || 0), BEAD_VOL); }
      sunStartBg();
    } catch (e) { /* ignore */ }
  }
  TasThemes.hooks.drop = (ac, out, when, vol, k) => { if (!DROPS.bufs) { dropSound(ac, out, when, vol * .35); return; } playDropSample(ac, out, when, vol * .95, k); };
  document.addEventListener("visibilitychange", () => { if (document.hidden) sunStopPad(); });
  function renderSndBtn() {
    $("tasSnd").textContent = "\uD83D\uDD0A " + L("Bead") + ": " + (tasSndOn ? L("ON") : L("OFF"));
    $("tasBg").textContent = "\uD83C\uDFB5 " + L("Background") + ": " + (tasBgOn ? L("ON") : L("OFF"));
  }
  $("tasSnd").addEventListener("click", e => { e.stopPropagation(); tasSndOn = !tasSndOn; try { storage.setItem(TSND_KEY, tasSndOn ? "1" : "0"); } catch (e2) { /* ignore */ } renderSndBtn(); if (tasSndOn) sunTapSound(); });
  $("tasBg").addEventListener("click", e => { e.stopPropagation(); tasBgOn = !tasBgOn; try { storage.setItem(TBG_KEY, tasBgOn ? "1" : "0"); } catch (e2) { /* ignore */ } renderSndBtn(); if (tasBgOn) sunStartBg(); else sunStopPad(); });
  renderSndBtn();

  // ---- canvas copy of the tasbeeh garden scene (same drawing, used for the Reel video) ----
  const svgImg = txt => loadImg("data:image/svg+xml;charset=utf-8," + encodeURIComponent(txt));
  async function scSprites(noShadow) {
    if (!$("tasSvg").firstChild) scBuildAll();
    const defs = new XMLSerializer().serializeToString($("tasSvg").querySelector("defs"));
    const bg = await svgImg('<svg xmlns="' + NS + '" viewBox="0 0 360 460" width="720" height="920">' + defs + '<rect width="360" height="300" fill="url(#scSky)"/><path d="M0 290 Q60 262 130 282 T260 276 T360 284 V300 H0Z" fill="#dcc08c"/><rect y="285" width="360" height="175" fill="url(#scSand)"/></svg>');
    const trees = [];
    for (let k = 0; k < 3; k++) {
      const g = document.createElementNS(NS, "g"); scTree(g, k, noShadow);
      const w = document.createElementNS(NS, "svg"); w.setAttribute("xmlns", NS); w.setAttribute("viewBox", "-50 -100 100 112"); w.setAttribute("width", "300"); w.setAttribute("height", "336"); w.appendChild(g);
      trees.push(await svgImg(new XMLSerializer().serializeToString(w)));
    }
    const mkBall = (c0, c1) => { const c = document.createElement("canvas"); c.width = c.height = 48; const x = c.getContext("2d"), gr = x.createRadialGradient(17, 14, 1, 24, 24, 24); gr.addColorStop(0, c0); gr.addColorStop(1, c1); x.fillStyle = gr; x.beginPath(); x.arc(24, 24, 24, 0, 7); x.fill(); return c; };
    return { bg, trees, bead: mkBall("#9fe0cf", "#3f8f86"), gold: mkBall("#fff0a8", "#d49a1c") };
  }
  const eIO = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2, eBack = u => { const c1 = 1.1, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
  const clamp01 = x => Math.max(0, Math.min(1, x));
  function scModel(t) {
    const T = t.target, win = T > 100, N = Math.min(T, 100), P = win ? Math.min(T, 10000) : N;
    const pos = scPositions(P), order = pos.map((p, k) => k).sort((a, b) => pos[a][1] - pos[b][1]);
    const rr = Math.max(1.9, Math.min(7.2, (2 * Math.PI * SCR * (360 - GAPD) / 360 / Math.max(N - 1, 1)) * 0.42));
    const palms = T <= 100 ? 2 : Math.min(10, 2 + Math.round(8 * (Math.min(T, 1000) - 100) / 900));
    const M = P >= 100 ? 30 : Math.max(3, Math.round(P * 0.3)), base = P > 100 ? 0.5 * Math.pow(100 / P, 0.4) : 0.5;
    const st = c => { const cycle = c > 0 ? Math.floor((c - 1) / T) : 0, shown = c - cycle * T, units = (cycle * T + shown) * P / T, done = win ? shown : Math.floor(shown * N / T + 1e-9), total = Math.floor(units + 1e-9), prog = Math.min(1, total / P);
      const frac = win ? (cycle * T + shown) / T : prog; return { c, cycle, shown, units, done, total, prog, frac, gx: T > 100 ? 1 + 0.45 * Math.min(1, (T - 100) / 900) : 1 }; };
    return { T, win, N, P, pos, order, rr, palms, M, base, st };
  }
  function scDraw(ctx, S, m, c0, c1, f, el, ph) {
    // scene coordinates 0..360 x 0..460, scaled by S; c0 -> c1 happens at the start of the second, f = seconds since then
    const a = m.st(c0), b = m.st(c1), T = m.T, N = m.N, win = m.win;
    ctx.drawImage(S.bg, 0, 0, 360, 460);
    // grass
    const gs = x => (0.5 + 0.5 * x.prog) * x.gx, gsc = gs(a) + (gs(b) - gs(a)) * eIO(clamp01(f / 1.2));
    ctx.save(); ctx.translate(180, 378); ctx.scale(gsc, gsc); ctx.translate(-180, -378);
    ctx.fillStyle = "#6faa45"; ctx.beginPath(); ctx.ellipse(180, 378, 200, 82, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#7dbb4e"; ctx.beginPath(); ctx.ellipse(180, 384, 170, 62, 0, 0, 7); ctx.fill(); ctx.restore();
    // side palms
    for (let i = 0; i < m.palms; i++) {
      const p = SC_PALMS[i], th = i < 2 ? 0.2 : 0.2 + (i - 1) * 0.08, vis = x => (x.cycle > 0 || x.frac >= th) ? 1 : 0, o = vis(a) + (vis(b) - vis(a)) * clamp01(f / 1.5); if (o <= 0) continue;
      const sc = p[2] * 0.9, sx = p[0] > 180 ? -sc : sc; ctx.save(); ctx.globalAlpha = o; ctx.translate(p[0], p[1]); ctx.scale(sx, sc); ctx.drawImage(S.trees[1], -50, -100, 100, 112); ctx.restore();
    }
    // birds
    const bo = (b.frac >= 0.5 || b.cycle > 0) ? 1 : 0, bo0 = (a.frac >= 0.5 || a.cycle > 0) ? 1 : 0, bi = bo0 + (bo - bo0) * clamp01(f / 1.5);
    if (bi > 0) { ctx.save(); ctx.globalAlpha = bi; ctx.strokeStyle = "#4d5560"; ctx.lineWidth = 1.6; ctx.stroke(new Path2D("M60 70 q6 -7 12 0 q6 -7 12 0")); ctx.stroke(new Path2D("M290 48 q5 -6 10 0 q5 -6 10 0")); ctx.restore(); }
    // pond
    ctx.fillStyle = "#a07a4a"; ctx.beginPath(); ctx.ellipse(180, 380, 76, 22, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#58a9d3"; ctx.beginPath(); ctx.ellipse(180, 379, 70, 18, 0, 0, 7); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.28)"; ctx.beginPath(); ctx.ellipse(170, 376, 30, 6, 0, 0, 7); ctx.fill();
    // ripples + splashes of this and the last drop
    for (let d = 0; d < 2; d++) {
      const age = f + d - 0.8; if (age < 0 || age > 1.6) continue;
      if (d === 1 && !(m.dropAt(el - f - 1))) continue; if (d === 0 && !m.dropNow) continue;
      for (let i = 0; i < 2; i++) { const u = clamp01((age - i * .22) / 1.2); if (u <= 0 || u >= 1) continue; ctx.save(); ctx.globalAlpha = .85 * (1 - u); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(180, 379, 16 * (.3 + 3.1 * u), 4.6 * (.3 + 3.1 * u), 0, 0, 7); ctx.stroke(); ctx.restore(); }
      if (age < .7) { const u = age / .7; for (let i = 0; i < 3; i++) { const dx = (i - 1) * 9, yy = u < .6 ? -16 * (u / .6) : -16 + 18 * ((u - .6) / .4); ctx.save(); ctx.globalAlpha = 1 - u * u; ctx.fillStyle = "#9fd6ee"; ctx.beginPath(); ctx.arc(172 + i * 8 + dx * u, 372 + yy, 1.8, 0, 7); ctx.fill(); ctx.restore(); } }
    }
    // plants
    const sca = (x, k) => { const age = x.units - k; if (age <= 0) return 0; return (0.1 + 0.9 * Math.min(1, age / m.M)) * m.base; };
    m.order.forEach(k => {
      const p = m.pos[k], s0 = sca(a, k), s1 = sca(b, k), isNew = !win && k === b.total - 1 && b.total > a.total || (win && k === b.total - 1 && b.total > a.total), delay = isNew ? .8 : 0;
      const s = s0 + (s1 - s0) * eBack(clamp01((f - delay) / 1)); if (s < .004) return;
      ctx.drawImage(S.trees[k % 3], p[0] - 50 * s, p[1] - 100 * s, 100 * s, 112 * s);
    });
    // bead ring, falling drop
    ctx.strokeStyle = "rgba(60,70,80,.18)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(180, 120, 94, 0, 7); ctx.stroke();
    const rr = m.rr, ease = eIO(clamp01(f / .55)), ofd = clamp01(f / .3);
    for (let e = 0; e < N; e++) {
      let ang, op;
      if (win) {
        const sl = x => ((e - x.shown) % N + N) % N, s0 = sl(a), s1 = sl(b), v0 = a.shown + s0 < T ? 1 : 0, v1 = b.shown + s1 < T ? 1 : 0, jump = Math.abs(s1 - s0) > 1;
        ang = scAngle(jump ? s1 : s0 + (s1 - s0) * ease, N); op = jump ? v1 : v0 + (v1 - v0) * ofd;
      } else {
        const h0 = e < a.done, h1 = e < b.done; op = h0 ? 0 : h1 ? 1 - ofd : 1; ang = scAngle((e - (h1 ? b.done : b.done)) , N); const s0 = e - a.done, s1 = e - b.done; ang = scAngle(Math.max(0, s0 + (s1 - s0) * ease), N); if (h1) ang = scAngle(Math.max(0, s0), N);
      }
      if (op <= 0.01) continue; const r = ang * Math.PI / 180; ctx.globalAlpha = op; ctx.drawImage(S.bead, 180 + 100 * Math.cos(r) - rr, 120 + 100 * Math.sin(r) - rr, rr * 2, rr * 2); ctx.globalAlpha = 1;
    }
    if (m.dropNow && f < .8) {
      const a0 = scAngle(0, N) * Math.PI / 180, x0 = 180 + 100 * Math.cos(a0), y0 = 120 + 100 * Math.sin(a0), tm = f * 1000; let x, y;
      if (tm < 260) { const u = tm / 260; x = x0 + (180 - x0) * u; y = y0 + (228 - y0) * u; } else { const u = (tm - 260) / 540; x = 180; y = 228 + (372 - 228) * u * u; }
      ctx.drawImage(S.gold, x - rr - .9, y - rr - .9, (rr + .9) * 2, (rr + .9) * 2);
    }
    ctx.fillStyle = "#c9a24a"; ctx.fill(new Path2D("M180 218 q-6 8 0 16 q6 -8 0 -16z"));
    // the round counter button
    const cnt = b.c > 0 && b.c % T === 0 ? T : b.c % T, pu = 1 + .04 * Math.max(0, 1 - f * 5);
    ctx.save(); ctx.translate(180, 120); ctx.scale(pu, pu);
    const g = ctx.createRadialGradient(-28, -33, 4, 0, 0, 80); g.addColorStop(0, "rgba(70,104,108,.95)"); g.addColorStop(1, "rgba(30,52,56,.96)");
    ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 79, 0, 7); ctx.fill(); ctx.shadowColor = "transparent";
    ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 78, 0, 7); ctx.stroke();
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    if (ph) { ctx.direction = "rtl"; ctx.fillStyle = "#f6e3a1"; ctx.font = '25px AmiriLocal, serif'; ctx.fillText(ph.ar, 0, -22); ctx.direction = "ltr"; ctx.fillStyle = "#fff"; ctx.font = '700 34px Georgia, serif'; ctx.fillText(String(cnt), 0, 20); ctx.font = '12px Georgia, serif'; ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.fillText("of " + T, 0, 40); }
    else { ctx.direction = "ltr"; ctx.font = '700 38px Georgia, serif'; ctx.fillText(String(cnt), 0, 6); ctx.font = '12px Georgia, serif'; ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.fillText("of " + T, 0, 28); }
    ctx.restore();
  }
  function vidFrame(ctx, V, t, el, T, isF) {
    let n = 0; for (let i = 0; i < V.taps.length; i++) if (V.taps[i] <= el) n++;
    const ph = isF ? fatimaPhase(n) : null;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    V.th.draw(ctx, SW, SHT, { t: el, taps: V.taps, target: t.target, ar: ph ? ph.ar : t.ar, tr: ph ? ph.tr : t.title, en: ph ? ph.en : (t.en || ""), title: t.title, handle: SHARE_HANDLE, doneAr: SUN_DONE_AR, doneEn: SUN_DONE_EN });
  }
  const canFastVideo = () => !!(window.OfflineAudioContext && (window.VideoEncoder || true) && window.VideoFrame);
  const loadScript = (src, glob) => new Promise((res, rej) => { if (window[glob]) return res(); const s = document.createElement("script"); s.src = src; s.onload = () => (window[glob] ? res() : rej(new Error(src))); s.onerror = () => rej(new Error(src)); document.head.appendChild(s); });
  // Exact video: every frame is drawn at its own time (frame i = i/30 s) and the drop sounds are mixed at exact times
  // (a bead hits the water 0.8 s after the timer ticks), so picture and sound can never drift apart.
  // Mediabunny writes the .mp4; if the phone has no AAC encoder a small AAC encoder is downloaded, so the sound always works.
  async function encodeTasVideo(t, V, T, isF, ac, setP) {
    await loadScript("mediabunny.min.js", "Mediabunny"); const MB = window.Mediabunny;
    let aacNative = false; try { aacNative = await MB.canEncodeAudio("aac"); } catch (e) { aacNative = false; }
    if (!aacNative) { await loadScript("mediabunny-aac-encoder.min.js", "MediabunnyAacEncoder"); window.MediabunnyAacEncoder.registerAacEncoder(); }
    if (!(await MB.canEncodeAudio("aac"))) throw new Error("no AAC");
    const FPS = 30, N = Math.round(T.dur * FPS), cv = document.createElement("canvas"); cv.width = SW; cv.height = SHT; const ctx = cv.getContext("2d");
    vidFrame(ctx, V, t, 0, T, isF);
    const SR = 44100, off = new OfflineAudioContext(2, Math.ceil(SR * T.dur), SR);
    V.th.pad(off, off.destination, 0, T.dur, 1);
    for (let s = 0; s < T.steps; s++) V.th.click(off, off.destination, VLEAD + s * T.step + (V.th.delay || 0), 1, s % 3);
    const mixed = await off.startRendering();
    const target = new MB.BufferTarget(), out = new MB.Output({ format: new MB.Mp4OutputFormat({ fastStart: "in-memory" }), target });
    const vs = new MB.CanvasSource(cv, { codec: "avc", bitrate: 6e6, keyFrameInterval: 1 }); out.addVideoTrack(vs, { frameRate: FPS });
    const as = new MB.AudioBufferSource({ codec: "aac", bitrate: 128e3 }); out.addAudioTrack(as);
    await out.start(); await as.add(mixed); as.close();
    for (let i = 0; i < N; i++) {
      if (VID.stop) { try { await out.cancel(); } catch (e) { /* ignore */ } return null; }
      vidFrame(ctx, V, t, Math.min(T.dur - .001, i / FPS), T, isF);
      await vs.add(i / FPS, 1 / FPS);
      if (i % 5 === 0) { setP(i / N); await new Promise(r => setTimeout(r, 0)); }
    }
    vs.close(); await out.finalize();
    return new Blob([target.buffer], { type: "video/mp4" });
  }
  async function makeTasVideo(th) {
    const t = tasById(tOpen); if (!t || VID.busy) return; th = th || SUN.th || TasThemes.get("A1");
    const mime = vidMime(), fast = canFastVideo(); if (!mime && !fast) { toast("Is phone ka browser video record nahi kar sakta"); return; }
    const ac = getAudio();   // created inside the tap so the phone allows sound
    VID.busy = true; VID.stop = false; VID.blob = null;
    const T = vidTimes(t, th);
    $("vidTitle").textContent = t.title; $("vidStatus").textContent = "Video ban rahi hai… Screen on rakho aur app mat chhodo."; $("vidBar").style.width = "0"; $("vidBarWrap").hidden = false; $("vidPrev").hidden = true; $("vidSave").disabled = true;
    $("vidCap").value = ["Tasbeeh of the day \uD83C\uDF19", "", t.title + " \u00B7 " + t.target + "x", "", t.ar, "", t.ur || "", "", t.en || "", "", SHARE_NAME + " " + SHARE_HANDLE + "  #Tasbeeh #Zikr #Islam #SiratEMustaqeem"].join("\n").replace(/\n{3,}/g, "\n\n");
    $("vidModal").hidden = false;
    let wl = null; try { if (navigator.wakeLock) wl = await navigator.wakeLock.request("screen"); } catch (e) { wl = null; }
    try {
      try { await document.fonts.load("700 40px AmiriLocal"); } catch (e) { /* ignore */ }
      const isF = t.id === FATIMA && t.target === 100, taps = []; for (let k = 0; k < t.target; k++) taps.push(VLEAD + Math.floor(k / T.per) * T.step);
      const V = { taps, th };
      if (th.snd === "oasis" && ac) { try { await loadDrops(ac); } catch (e) { /* synthetic drops */ } }
      if (fast) {
        try {
          const blob = await encodeTasVideo(t, V, T, isF, ac, p => { $("vidBar").style.width = (p * 100).toFixed(1) + "%"; $("vidStatus").textContent = "Video ban rahi hai… " + Math.round(p * 100) + "% (AAC awaaz, timer ke sath sync)"; });
          if (VID.stop || !blob) { $("vidModal").hidden = true; return; }
          VID.blob = blob; VID.name = "sirat-tasbeeh.mp4";
          if ($("vidPrev").src.indexOf("blob:") === 0) URL.revokeObjectURL($("vidPrev").src);
          $("vidPrev").src = URL.createObjectURL(blob); $("vidPrev").hidden = false; $("vidBarWrap").hidden = true; $("vidSave").disabled = false;
          $("vidStatus").textContent = "Video tayyar hai (" + T.dur + " second, 1080\u00D71920, awaaz ke sath). Save karo aur Instagram par Reel banao."; return;
        } catch (e) { if (!mime) throw e; $("vidStatus").textContent = "Dusra tareeqa try ho raha hai…"; }
      }
      const cv = document.createElement("canvas"); cv.width = SW; cv.height = SHT; const ctx = cv.getContext("2d"), chunks = [];
      let stream = cv.captureStream(30), dest = null;
      if (ac && ac.createMediaStreamDestination) { try { dest = ac.createMediaStreamDestination(); stream = new MediaStream([...stream.getVideoTracks(), ...dest.stream.getAudioTracks()]); } catch (e) { dest = null; } }
      const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 5000000 }); VID.rec = rec;
      rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      const done = new Promise(res => { rec.onstop = res; });
      vidFrame(ctx, V, t, 0, T, isF); rec.start(500); const t0 = performance.now(); let lastSnd = -1; if (dest) th.pad(ac, dest, ac.currentTime, T.dur, 1);
      await new Promise(res => {
        const iv = setInterval(() => {
          const el = (performance.now() - t0) / 1000;
          if (VID.stop || el >= T.dur) { clearInterval(iv); res(); return; }
          const sec = Math.floor(el), stp = Math.floor((el - VLEAD) / T.step);
          if (dest && stp > lastSnd && stp < T.steps) { lastSnd = stp; th.click(ac, dest, ac.currentTime + (th.delay || 0), 1, stp % 3); }
          vidFrame(ctx, V, t, el, T, isF);
          $("vidBar").style.width = (100 * el / T.dur).toFixed(1) + "%"; $("vidStatus").textContent = "Video ban rahi hai… " + sec + " / " + T.dur + " second. Screen on rakho.";
        }, 1000 / 24);
      });
      if (!VID.stop) vidFrame(ctx, V, t, T.dur - .001, T, isF);
      await new Promise(r => setTimeout(r, 400)); rec.stop(); await done;
      if (VID.stop) { $("vidModal").hidden = true; return; }
      const blob = new Blob(chunks, { type: mime.split(";")[0] }); VID.blob = blob; VID.name = "sirat-tasbeeh" + (blob.type.indexOf("mp4") >= 0 ? ".mp4" : ".webm");
      if ($("vidPrev").src.indexOf("blob:") === 0) URL.revokeObjectURL($("vidPrev").src);
      $("vidPrev").src = URL.createObjectURL(blob); $("vidPrev").hidden = false; $("vidBarWrap").hidden = true; $("vidSave").disabled = false;
      $("vidStatus").textContent = "Video tayyar hai (" + T.dur + " second, 1080\u00D71920, awaaz ke sath). Save karo aur Instagram par Reel banao.";
    } catch (e) { $("vidStatus").textContent = "Video nahi ban saki: " + (e && e.message || e); }
    finally { VID.busy = false; VID.rec = null; try { wl && wl.release(); } catch (e) { /* ignore */ } }
  }
  $("tasVid").addEventListener("click", () => { if (VID.busy) return; openThemePicker("tas", th => makeTasVideo(th)); });
  const vidClose = () => { VID.stop = true; if (VID.rec && VID.rec.state !== "inactive") { try { VID.rec.stop(); } catch (e) { /* ignore */ } } $("vidModal").hidden = true; try { $("vidPrev").pause(); } catch (e) { /* ignore */ } };
  $("vidClose").addEventListener("click", vidClose);
  $("vidCopy").addEventListener("click", async () => { try { await navigator.clipboard.writeText($("vidCap").value); } catch (e) { $("vidCap").select(); try { document.execCommand("copy"); } catch (e2) { /* ignore */ } } $("vidCopy").textContent = "Copied \u2713"; setTimeout(() => { $("vidCopy").textContent = "Copy caption"; }, 1600); });
  $("vidSave").addEventListener("click", async () => {
    if (!VID.blob) return;
    const file = new File([VID.blob], VID.name, { type: VID.blob.type });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "Sirat-e-Mustaqeem" }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    const a = document.createElement("a"); a.href = $("vidPrev").src; a.download = VID.name; document.body.appendChild(a); a.click(); a.remove();
  });
  $("shareClose").addEventListener("click", () => { $("shareModal").hidden = true; });
  $("shareModal").addEventListener("click", e => { if (e.target === $("shareModal")) $("shareModal").hidden = true; });
  $("shareCopy").addEventListener("click", async () => {
    const t = $("shareCap").value;
    try { await navigator.clipboard.writeText(t); } catch (e) { $("shareCap").select(); try { document.execCommand("copy"); } catch (e2) { /* ignore */ } }
    $("shareCopy").textContent = "Copied \u2713"; setTimeout(() => { $("shareCopy").textContent = "Copy caption"; }, 1600);
  });
  $("shareSave").addEventListener("click", async () => {
    if (!SH.blob) return;
    const file = new File([SH.blob], SH.name, { type: "image/png" });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "Sirat-e-Mustaqeem" }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    const a = document.createElement("a"); a.href = $("shareImg").src; a.download = SH.name; document.body.appendChild(a); a.click(); a.remove();
  });
  // block text <-> blocks (so the guides can be edited as plain text)
  function blocksToText(blocks) {
    return (blocks || []).map(b => {
      const lines = ["# " + b.h];
      (b.items || []).forEach((it, n) => lines.push(b.t === "steps" ? (n + 1) + ". " + it : "- " + it));
      (b.ar || []).forEach(x => lines.push("@ " + x.l + " | " + x.t));
      return lines.join("\n");
    }).join("\n\n");
  }
  function textToBlocks(txt) {
    const blocks = []; let cur = null;
    String(txt || "").split("\n").map(l => l.trim()).filter(Boolean).forEach(l => {
      if (l.startsWith("# ")) { cur = { h: l.slice(2).trim(), t: "list", items: [], ar: [] }; blocks.push(cur); return; }
      if (!cur) { cur = { h: "", t: "list", items: [], ar: [] }; blocks.push(cur); }
      let m;
      if ((m = l.match(/^\d+\s*[.)]\s*(.*)$/))) { if (!cur.items.length) cur.t = "steps"; cur.items.push(m[1]); }
      else if (l.startsWith("@")) { const p = l.slice(1).split("|"); cur.ar.push({ l: (p.length > 1 ? p[0] : "").trim(), t: (p.length > 1 ? p.slice(1).join("|") : p[0]).trim() }); }
      else if (l.startsWith("- ")) cur.items.push(l.slice(2).trim());
      else cur.items.push(l);
    });
    return blocks;
  }
  // the editor window
  const CED = {
    kids: { label: "Dua", fields: [["te", "Title (English)", 1], ["tu", "عنوان (اردو)", 1, "ur"], ["ar", "Dua (عربی)", 3, "ar"], ["ur", "اردو ترجمہ", 3, "ur"], ["en", "English translation", 3], ["src", "Hawala (kitab / hadees number)", 2, "auto"]] },
    learn: { label: "Guide", fields: [["te", "Title (English)", 1], ["tu", "عنوان (اردو)", 1, "ur"], ["ic", "Icon (ek emoji, jaise 💧)", 1], ["intro", "Tamheed (shuruaat ki baat)", 4, "ur"], ["blocks", "Hissay: \"# heading\", phir \"1. qadam\" ya \"- nukta\", Arabic ke liye \"@ naam | arabic\". Hissay ke beech khali line.", 14, "ur"]] }
  };
  var cedKind = null, cedId = null, cedItem = null;
  function openCed(kind, item) {
    cedKind = kind; cedItem = item || null; cedId = item ? item.id : null;
    const cfg = CED[kind];
    $("cedTitle").textContent = (item ? "Edit " : "Add ") + cfg.label.toLowerCase();
    $("cedFields").innerHTML = cfg.fields.map(f => {
      const v = item ? (f[0] === "blocks" ? blocksToText(item.blocks) : item[f[0]] || "") : (f[0] === "ic" ? "📘" : "");
      const dir = f[3] === "ur" || f[3] === "ar" ? ' dir="rtl" lang="' + f[3] + '"' : ' dir="auto"';
      return '<label class="tas-label">' + esc(f[1]) + (f[2] === 1 ? '<input class="text-input" data-cf="' + f[0] + '" value="' + esc(v) + '"' + dir + ' autocomplete="off">' : '<textarea class="text-input tas-area" data-cf="' + f[0] + '" rows="' + f[2] + '"' + dir + '>' + esc(v) + '</textarea>') + '</label>';
    }).join("");
    const isBuiltIn = item && !item._custom;
    $("cedDelete").hidden = !item; $("cedReset").hidden = !(item && item._edited); $("cedError").hidden = true;
    $("cedSave").disabled = false; $("cedModal").hidden = false;
    void isBuiltIn;
  }
  const cedErr = m => { $("cedError").textContent = m; $("cedError").hidden = false; };
  const cedMsg = e => (e && e.kind ? e.message : "Server tak nahi pahunch saka. Internet check karo. (Agar naya Supabase SQL abhi nahi chalaya to pehle schema.sql chalao.)");
  async function cedSave() {
    const kind = cedKind, vals = {};
    document.querySelectorAll("#cedFields [data-cf]").forEach(el => { vals[el.dataset.cf] = el.value.trim(); });
    if (!vals.te && !vals.tu) return cedErr("Kam az kam ek title likho.");
    let data;
    if (kind === "kids") { if (!vals.ar && !vals.ur) return cedErr("Dua ya uska tarjuma likho."); data = cleanKid(vals, cedId || "x"); }
    else { vals.blocks = textToBlocks(vals.blocks); data = cleanLearn(vals, cedId || "x"); if (!data.blocks.length) return cedErr("Kam az kam ek hissa likho (\"# heading\" se shuru)."); }
    delete data.id;
    const id = cedId || ("c" + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36));
    $("cedSave").disabled = true;
    try { await cloud.contentSave(kind, id, data); $("cedModal").hidden = true; toast("Saved for everybody."); await afterEdit(kind, id); }
    catch (e) { cedErr(cedMsg(e)); }
    $("cedSave").disabled = false;
  }
  async function afterEdit(kind, id) {
    contentBusy = null; await loadContent();
    if (kind === "learn" && cedId === null) learnOpen = String(id);
    if (kind === "kids") renderKids(); else renderLearn(learnOpen);
  }
  $("cedClose").addEventListener("click", () => { $("cedModal").hidden = true; });
  $("cedSave").addEventListener("click", cedSave);
  $("cedDelete").addEventListener("click", async () => {
    if (!cedItem) return;
    const ok = await confirmDialog({ title: "Delete this?", message: "\"" + (cedItem.te || cedItem.tu) + "\" sab ke liye hat jayega.", ok: "Delete" }); if (!ok) return;
    try { if (cedItem._custom) await cloud.contentReset(cedKind, cedId); else await cloud.contentDelete(cedKind, cedId); $("cedModal").hidden = true; toast("Deleted."); if (cedKind === "learn") learnOpen = null; await afterEdit(cedKind, cedId); }
    catch (e) { cedErr(cedMsg(e)); }
  });
  $("cedReset").addEventListener("click", async () => {
    if (!cedItem) return;
    const ok = await confirmDialog({ title: "Original wapas?", message: "Aapki tabdeeliyan hat jayengi aur app wala asli text wapas aa jayega.", ok: "Wapas karo" }); if (!ok) return;
    try { await cloud.contentReset(cedKind, cedId); $("cedModal").hidden = true; toast("Original wapas aa gaya."); await afterEdit(cedKind, cedId); }
    catch (e) { cedErr(cedMsg(e)); }
  });

  // ---------- Kids duas ----------
  async function renderKids() {
    try { if (!KIDS) KIDS = await fetchJson("kids-duas.json"); } catch (e) { $("kidsList").innerHTML = '<p class="times-note">Could not load the duas. Check your internet and open this page again.</p>'; return; }
    $("kidsAddBtn").hidden = !cAdmin;
    $("kidsList").innerHTML = mergeContent("kids", KIDS).map(k =>
      '<section class="kid-card" data-kid="' + esc(k.id) + '">' + (cAdmin ? '<button class="edit-pen" data-kedit="' + esc(k.id) + '">✎ Edit</button>' : '') + '<p class="kid-title"><b>' + esc(k.te) + '</b><span lang="ur">' + esc(k.tu) + '</span></p>' +
      '<p class="kid-ar" lang="ar" dir="rtl">' + esc(k.ar) + '</p><p class="kid-ur" lang="ur" dir="rtl">' + esc(k.ur) + '</p><p class="kid-en">' + esc(k.en) + '</p><small>' + esc(k.src) + '</small></section>').join("");
  }
  $("kidsList").addEventListener("click", e => {
    const p = e.target.closest("[data-kedit]");
    if (p) { const it = mergeContent("kids", KIDS || []).find(k => String(k.id) === p.dataset.kedit); if (it) openCed("kids", it); return; }
    const c = e.target.closest("[data-kid]"); if (c) c.classList.toggle("big");
  });
  $("kidsAddBtn").addEventListener("click", () => openCed("kids", null));


  // ---------- Seerat: books -> pages -> reader ----------
  const SR = { idx: null, book: null, page: null, files: {}, fs: 19 };
  const SR_KEY = "qaza-salah-seerah-pos-v1";
  try { const j = JSON.parse(storage.getItem(SR_KEY) || "null"); if (j) { SR.book = j.b; SR.page = j.p; } } catch (e) { /* ignore */ }
  async function srFile(id) { if (!SR.files[id]) SR.files[id] = await fetchJson("seerah-" + id + ".json"); return SR.files[id]; }
  function srSave() { try { storage.setItem(SR_KEY, JSON.stringify({ b: SR.book, p: SR.page })); } catch (e) { /* ignore */ } }
  async function renderSeerah() {
    const body = $("seerahBody");
    try { if (!SR.idx) SR.idx = await fetchJson("seerah-index.json"); } catch (e) { body.innerHTML = '<p class="times-note">Seerat load nahi hui. Internet check karke dobara kholo.</p>'; return; }
    if (view !== "seerah") return;
    const book = SR.book !== null && SR.idx.find(b => b.id === SR.book);
    $("seerahNav").hidden = !book; $("srSearchBox").hidden = !!book;
    if (!book) {
      $("seerahTitle").textContent = "Seerat-un-Nabi ﷺ";
      const TINTS = ["g", "y", "p", "v", "b", "r"], q = hkNorm(SR.q || "").trim();
      const card = (b, i) => xcard("", b.g === "huzoor" ? "book" : "seerah", esc(b.te || b.tu), (b.te ? '<span lang="ur">' + esc(b.tu) + '</span>' : (b.n || "") + " safhat"), "Read", TINTS[i % 6]).replace('data-go=""', 'data-sbook="' + b.id + '"');
      const match = b => !q || q.split(/\s+/).every(w => hkNorm((b.te || "") + " " + (b.tu || "")).indexOf(w) >= 0);
      const hz = SR.idx.filter(b => b.g === "huzoor").filter(match), sh = SR.idx.filter(b => b.g === "sahaba").filter(match);
      body.innerHTML = (hz.length ? '<p class="az-count">Huzoor ﷺ ki seerat</p><div class="xgrid">' + hz.map(card).join("") + '</div>' : "") +
        (sh.length ? '<p class="az-count">Sahaba Karam رضی اللہ عنہم (' + sh.length + ')</p><div class="xgrid">' + sh.map(card).join("") + '</div>' : "") + (!hz.length && !sh.length ? '<p class="times-note">Kuch nahi mila.</p>' : "");
      return;
    }
    $("seerahTitle").textContent = book.te || book.tu;
    if (SR.page === null) {
      body.innerHTML = '<h3 class="learn-h1" lang="ur" dir="rtl">' + esc(book.tu) + '</h3>' + (book.au ? '<p class="az-count">' + esc(book.au) + '</p>' : "") +
        book.t.map((t, i) => '<button class="sr-row" data-spage="' + i + '"><span class="sr-n">' + (i + 1) + '</span><span lang="ur" dir="rtl">' + esc(t) + '</span></button>').join("");
      return;
    }
    body.innerHTML = '<p class="times-note">Load ho raha hai…</p>';
    let pages; try { pages = await srFile(book.id); } catch (e) { body.innerHTML = '<p class="times-note">Ye kitab load nahi hui. Internet check karke dobara koshish karo.</p>'; return; }
    if (view !== "seerah" || SR.page === null) return;
    const pg = pages[SR.page]; if (!pg) { SR.page = null; renderSeerah(); return; }
    body.innerHTML = '<div class="sr-fs"><button class="mini-btn" data-sfs="-1">A−</button><button class="mini-btn" data-sfs="1">A+</button><span>' + (SR.page + 1) + ' / ' + pages.length + '</span></div>' +
      '<article class="sr-read" lang="ur" dir="rtl" style="font-size:' + SR.fs + 'px"><h3>' + esc(pg.t) + '</h3>' + pg.p.map(x => '<p>' + esc(x) + '</p>').join("") + '</article>' +
      '<div class="sr-pn"><button class="secondary-btn" data-spn="1"' + (SR.page >= pages.length - 1 ? " disabled" : "") + '>‹ Agla</button><button class="secondary-btn" data-spn="-1"' + (SR.page <= 0 ? " disabled" : "") + '>Pichla ›</button></div>';
  }
  $("seerahBody").addEventListener("click", e => {
    const b = e.target.closest("[data-sbook]"); if (b) { SR.book = +b.dataset.sbook; SR.page = null; srSave(); renderSeerah(); window.scrollTo(0, 0); return; }
    const p = e.target.closest("[data-spage]"); if (p) { SR.page = +p.dataset.spage; srSave(); renderSeerah(); window.scrollTo(0, 0); return; }
    const f = e.target.closest("[data-sfs]"); if (f) { SR.fs = Math.max(15, Math.min(32, SR.fs + 2 * +f.dataset.sfs)); const r = $("seerahBody").querySelector(".sr-read"); if (r) r.style.fontSize = SR.fs + "px"; return; }
    const n = e.target.closest("[data-spn]"); if (n && !n.disabled) { SR.page += +n.dataset.spn; srSave(); renderSeerah(); window.scrollTo(0, 0); }
  });
  $("srSearch").addEventListener("input", e => { SR.q = e.target.value; renderSeerah(); });
  $("seerahBack").addEventListener("click", () => { if (SR.page !== null) SR.page = null; else SR.book = null; srSave(); renderSeerah(); window.scrollTo(0, 0); });

  // ---------- Learn Islam (cards) ----------
  async function renderLearn(open) {
    try { if (!LEARN) LEARN = await fetchJson("learn.json"); } catch (e) { $("learnList").innerHTML = '<p class="times-note">Could not load the guides. Check your internet and open this page again.</p>'; $("learnList").hidden = false; $("learnDetail").hidden = true; return; }
    const all = mergeContent("learn", LEARN);
    const item = open && all.find(c => String(c.id) === String(open));
    $("learnList").hidden = !!item; $("learnDetail").hidden = !item;
    $("learnAddBtn").hidden = !cAdmin || !!item;
    $("learnTitle").textContent = item ? item.te : "Islam seekhain";
    if (!item) {
      $("learnList").innerHTML = all.map(c => '<button class="learn-card" data-learn="' + esc(c.id) + '"><span class="learn-ic">' + esc(c.ic) + '</span><span class="learn-t"><b>' + esc(c.te) + '</b><span lang="ur">' + esc(c.tu) + '</span></span><span class="arrow">›</span></button>').join("") +
        '<p class="times-note">' + (ST.getFiqh() === "jafria" ? "Ye guides Hanafi fiqh ke mutabiq hain. Jafria ke masail ke liye apne marja ya mustanad aalim se zaroor poochein." : "Ye guides hanafi fiqh ke mutabiq hain. Kisi masle mein kisi mustanad aalim se zaroor poochein.") + '</p>';
      return;
    }
    $("learnDetail").innerHTML = '<div class="learn-top"><button class="secondary-btn learn-back" data-learn-back>‹ All guides</button>' + (cAdmin ? '<button class="mini-btn" data-learn-edit="' + esc(item.id) + '">✎ Edit this guide</button>' : '') + '</div><h3 class="learn-h1" lang="ur" dir="rtl">' + esc(item.tu) + '</h3><p class="learn-intro" lang="ur" dir="rtl">' + esc(item.intro) + '</p>' +
      item.blocks.map(b => {
        const list = b.t === "steps" ? "ol" : "ul";
        return '<section class="learn-block"><h4 lang="ur" dir="rtl">' + esc(b.h) + '</h4><' + list + ' lang="ur" dir="rtl">' + b.items.map(i => "<li>" + esc(i) + "</li>").join("") + '</' + list + '>' +
          (b.ar || []).map(a => '<div class="learn-ar"><small lang="ur" dir="rtl">' + esc(a.l) + '</small><p lang="ar" dir="rtl">' + esc(a.t) + '</p></div>').join("") + '</section>';
      }).join("");
  }
  $("learnList").addEventListener("click", e => { const b = e.target.closest("[data-learn]"); if (!b) return; learnOpen = b.dataset.learn; renderLearn(learnOpen); lockY = 0; window.scrollTo(0, 0); });
  $("learnDetail").addEventListener("click", e => {
    const ed = e.target.closest("[data-learn-edit]");
    if (ed) { const it = mergeContent("learn", LEARN || []).find(c => String(c.id) === ed.dataset.learnEdit); if (it) openCed("learn", it); return; }
    if (e.target.closest("[data-learn-back]")) { learnOpen = null; renderLearn(null); lockY = 0; window.scrollTo(0, 0); }
  });
  $("learnAddBtn").addEventListener("click", () => openCed("learn", null));
  onCard($("learnJump"), () => { learnOpen = null; showView("learn"); });
  $("qazaHowBtn").addEventListener("click", () => { learnOpen = "qaza"; showView("learn"); });

  // ---------- bulk Qaza ----------
  let bulkMode = "add";
  function bulkRender() {
    const q = store.qazaStats(), tot = Math.round(q.perPrayerTotal);
    $("bulkRows").innerHTML = NAMES.map((n, i) => `<div class="bulk-row" style="--dot:${COLORS[i]}"><b><i></i>${n}</b><button data-b="-" data-i="${i}" aria-label="Minus">−</button><input type="number" inputmode="numeric" min="0" max="100000" value="0" data-bi="${i}" aria-label="${n} count"><button data-b="+" data-i="${i}" aria-label="Plus">+</button><small>${fmtN(Math.max(0, tot - q.perPrayer[i]))} left</small></div>`).join("");
    $("bulkMsg").textContent = "";
  }
  function openBulk() { bulkMode = "add"; document.querySelectorAll("#bulkMode .seg-btn").forEach(b => b.classList.toggle("on", b.dataset.mode === "add")); bulkRender(); $("bulkModal").hidden = false; }
  $("qazaBulkBtn").addEventListener("click", openBulk);
  const closeBulk = () => { $("bulkModal").hidden = true; };
  $("bulkClose").addEventListener("click", closeBulk); $("bulkCancel").addEventListener("click", closeBulk);
  $("bulkModal").addEventListener("click", e => { if (e.target === $("bulkModal")) closeBulk(); });
  $("bulkMode").addEventListener("click", e => { const b = e.target.closest("[data-mode]"); if (!b) return; bulkMode = b.dataset.mode; document.querySelectorAll("#bulkMode .seg-btn").forEach(x => x.classList.toggle("on", x === b)); $("bulkSave").textContent = bulkMode === "add" ? "Save" : "Remove"; $("bulkMsg").textContent = ""; });
  $("bulkRows").addEventListener("click", e => {
    const b = e.target.closest("[data-b]"); if (!b) return;
    const inp = document.querySelector('#bulkRows [data-bi="' + b.dataset.i + '"]'), v = Math.max(0, (parseInt(inp.value, 10) || 0) + (b.dataset.b === "+" ? 1 : -1));
    inp.value = v;
  });
  $("bulkSave").addEventListener("click", () => {
    const counts = Array.from(document.querySelectorAll("#bulkRows [data-bi]")).map(i => Math.max(0, Math.min(100000, parseInt(i.value, 10) || 0)));
    if (!counts.some(n => n > 0)) { $("bulkMsg").textContent = "Kam az kam ek namaz ki ginti likho."; return; }
    const r = store.bulkQaza(counts, bulkMode);
    if (!r.ok) { $("bulkMsg").textContent = r.error; return; }
    refreshAll();
    const short = NAMES.map((n, i) => r.done[i] < r.asked[i] ? n + " " + (r.asked[i] - r.done[i]) : "").filter(Boolean);
    const total = r.done.reduce((x, y) => x + y, 0);
    closeBulk();
    toast((bulkMode === "add" ? "Added " : "Removed ") + total + " prayer" + (total === 1 ? "" : "s") + (short.length ? " (kuch nahi hue, kyunke itni baaqi nahi thin: " + short.join(", ") + ")" : ""));
  });

  // ---------- To-do ----------
  const TKEY = "qaza-salah-todo-v1";
  let todos = [];
  try { const r = JSON.parse(storage.getItem(TKEY) || "null"); if (Array.isArray(r)) todos = r.filter(x => x && typeof x.t === "string" && x.t.trim()).slice(0, 500).map(x => ({ id: String(x.id || Math.random()), t: x.t.slice(0, 120), done: x.done === true })); } catch (e) { /* start fresh */ }
  const todoSave = () => { try { storage.setItem(TKEY, JSON.stringify(todos)); } catch (e) { /* ignore */ } };
  function renderTodoSummary() { const o = todos.filter(x => !x.done).length; $("todoSummary").textContent = o; $("todoCaption").textContent = o === 1 ? "task open" : "tasks open"; }
  function renderTodo() {
    $("todoList").innerHTML = todos.length ? todos.map(x => '<div class="todo-row' + (x.done ? " done" : "") + '" data-id="' + esc(x.id) + '"><button class="todo-check" data-act="t" aria-label="Done">' + (x.done ? "✓" : "") + '</button><span class="todo-text" dir="auto">' + esc(x.t) + '</span><button class="todo-del" data-act="d" aria-label="Delete">×</button></div>').join("") : '<p class="circles-empty">No tasks yet. Write one above.</p>';
    $("todoClear").hidden = !todos.some(x => x.done); renderTodoSummary();
  }
  function addTodo() { const v = $("todoInput").value.trim(); if (!v) return; todos.unshift({ id: Date.now() + "" + Math.floor(Math.random() * 1000), t: v.slice(0, 120), done: false }); $("todoInput").value = ""; todoSave(); renderTodo(); }
  $("todoAddBtn").addEventListener("click", addTodo);
  $("todoInput").addEventListener("keydown", e => { if (e.key === "Enter") addTodo(); });
  $("todoList").addEventListener("click", e => {
    const b = e.target.closest("[data-act]"), row = e.target.closest(".todo-row"); if (!b || !row) return;
    const i = todos.findIndex(x => x.id === row.dataset.id); if (i < 0) return;
    if (b.dataset.act === "t") todos[i].done = !todos[i].done; else todos.splice(i, 1);
    todoSave(); renderTodo();
  });
  $("todoClear").addEventListener("click", () => { todos = todos.filter(x => !x.done); todoSave(); renderTodo(); });
  onCard($("todoJump"), () => showView("todo"));
  $("todoBack").addEventListener("click", () => showView("overview"));

  // ---------- logo (top left) ----------
  $("logoBtn").addEventListener("click", () => { $("logoModal").hidden = false; });
  $("logoModal").addEventListener("click", () => { $("logoModal").hidden = true; });

  // ---------- icons, Explore menu, Namaz page, bottom bar ----------
  const XIC = {"quran": "<rect x=\"9\" y=\"5\" width=\"46\" height=\"54\" rx=\"6\" fill=\"currentColor\"/><rect x=\"15\" y=\"11\" width=\"34\" height=\"42\" rx=\"3\" fill=\"none\" stroke=\"#e8c766\" stroke-width=\"2.2\"/><path d=\"M32 18l3.5 7.5 8 1-6 5.5 1.7 8L32 36l-7.2 4 1.7-8-6-5.5 8-1z\" fill=\"#e8c766\"/><rect x=\"9\" y=\"5\" width=\"6\" height=\"54\" rx=\"3\" fill=\"#000\" opacity=\".18\"/>", "hadith": "<path d=\"M10 20c8-4 16-3 22 2 6-5 14-6 22-2v30c-8-4-16-3-22 2-6-5-14-6-22-2z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linejoin=\"round\"/><path d=\"M32 22v30M17 29h9M17 36h9M38 29h9M38 36h9\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\"/>", "tasbeeh": "<circle cx=\"32.0\" cy=\"10.0\" r=\"4.2\" fill=\"#e8c766\"/><circle cx=\"43.0\" cy=\"12.7\" r=\"4.2\" fill=\"currentColor\"/><circle cx=\"51.1\" cy=\"20.0\" r=\"4.2\" fill=\"currentColor\"/><circle cx=\"54.0\" cy=\"30.0\" r=\"4.2\" fill=\"#e8c766\"/><circle cx=\"51.0\" cy=\"40.0\" r=\"4.2\" fill=\"currentColor\"/><circle cx=\"43.0\" cy=\"47.3\" r=\"4.2\" fill=\"currentColor\"/><circle cx=\"32.0\" cy=\"50.0\" r=\"4.2\" fill=\"#e8c766\"/><circle cx=\"21.0\" cy=\"47.3\" r=\"4.2\" fill=\"currentColor\"/><circle cx=\"12.9\" cy=\"40.0\" r=\"4.2\" fill=\"currentColor\"/><circle cx=\"10.0\" cy=\"30.0\" r=\"4.2\" fill=\"#e8c766\"/><circle cx=\"13.0\" cy=\"20.0\" r=\"4.2\" fill=\"currentColor\"/><circle cx=\"21.0\" cy=\"12.7\" r=\"4.2\" fill=\"currentColor\"/><path d=\"M32 50v8\" stroke=\"currentColor\" stroke-width=\"3\"/><circle cx=\"32\" cy=\"60\" r=\"3.5\" fill=\"#e8c766\"/>", "learn": "<path d=\"M8 26l24-12 24 12-24 12z\" fill=\"currentColor\"/><path d=\"M18 33v11c8 7 20 7 28 0V33\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\"/><path d=\"M54 27v16\" stroke=\"#e8c766\" stroke-width=\"3\" stroke-linecap=\"round\"/>", "seerah": "<path d=\"M8 50h48M14 50V30c0-10 8-14 18-22 10 8 18 12 18 22v20\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linejoin=\"round\"/><path d=\"M26 50V38a6 6 0 0112 0v12\" fill=\"currentColor\"/><circle cx=\"32\" cy=\"14\" r=\"2.6\" fill=\"#e8c766\"/>", "duas": "<path d=\"M20 42c-6-4-8-12-2-16 3-2 6 0 8 3l6 10c-2 4-8 6-12 3zM44 42c6-4 8-12 2-16-3-2-6 0-8 3l-6 10c2 4 8 6 12 3z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linejoin=\"round\"/><path d=\"M32 8v8M24 12l3 5M40 12l-3 5\" stroke=\"#e8c766\" stroke-width=\"3\" stroke-linecap=\"round\"/>", "kids": "<circle cx=\"32\" cy=\"26\" r=\"14\" fill=\"#f5c9a0\" stroke=\"currentColor\" stroke-width=\"3\"/><circle cx=\"26\" cy=\"24\" r=\"2\" fill=\"currentColor\"/><circle cx=\"38\" cy=\"24\" r=\"2\" fill=\"currentColor\"/><path d=\"M26 31c3 4 9 4 12 0\" stroke=\"currentColor\" stroke-width=\"2.4\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M14 56c2-10 10-14 18-14s16 4 18 14z\" fill=\"currentColor\"/>", "qaza": "<path d=\"M40 8a22 22 0 1 0 14 38A18 18 0 0 1 40 8z\" fill=\"currentColor\"/><path d=\"M50 14l2 5 5 .6-4 3.4 1.2 5-4.2-2.8-4.4 2.8 1.4-5-4-3.4 5-.6z\" fill=\"#e8c766\"/>", "current": "<circle cx=\"32\" cy=\"32\" r=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\"/><path d=\"M32 18v15l10 6\" stroke=\"currentColor\" stroke-width=\"3.5\" fill=\"none\" stroke-linecap=\"round\"/><circle cx=\"32\" cy=\"32\" r=\"2.5\" fill=\"#e8c766\"/>", "habits": "<rect x=\"10\" y=\"12\" width=\"44\" height=\"42\" rx=\"7\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\"/><path d=\"M10 24h44\" stroke=\"currentColor\" stroke-width=\"3\"/><path d=\"M20 38l6 6 14-14\" stroke=\"#e8a63a\" stroke-width=\"4\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>", "todo": "<rect x=\"14\" y=\"8\" width=\"36\" height=\"48\" rx=\"5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\"/><path d=\"M22 22h20M22 32h20M22 42h12\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\"/>", "circles": "<circle cx=\"24\" cy=\"24\" r=\"9\" fill=\"currentColor\"/><circle cx=\"42\" cy=\"26\" r=\"7\" fill=\"#e8c766\"/><path d=\"M8 52c1-10 8-14 16-14s15 4 16 14zM38 52c0-6 3-9 8-9s8 3 10 9z\" fill=\"currentColor\" opacity=\".9\"/>", "qibla": "<circle cx=\"32\" cy=\"32\" r=\"23\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\"/><path d=\"M32 12l7 20H25z\" fill=\"#d4584c\"/><path d=\"M32 52l-7-20h14z\" fill=\"currentColor\"/><circle cx=\"32\" cy=\"32\" r=\"3\" fill=\"#e8c766\"/>", "namaz": "<path d=\"M8 54h48M12 54V28l20-16 20 16v26\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linejoin=\"round\"/><path d=\"M24 54V38a8 8 0 0116 0v16\" fill=\"currentColor\"/>", "chat": "<path d=\"M10 14h44v30H30l-10 10v-10h-10z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linejoin=\"round\"/><path d=\"M20 24h24M20 33h14\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\"/>", "search": "<circle cx=\"28\" cy=\"28\" r=\"14\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"4\"/><path d=\"M39 39l14 14\" stroke=\"currentColor\" stroke-width=\"5\" stroke-linecap=\"round\"/>", "home": "<path d=\"M10 30L32 10l22 20M16 26v26h32V26\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/>", "grid": "<rect x=\"10\" y=\"10\" width=\"19\" height=\"19\" rx=\"5\" fill=\"currentColor\"/><rect x=\"35\" y=\"10\" width=\"19\" height=\"19\" rx=\"5\" fill=\"currentColor\"/><rect x=\"10\" y=\"35\" width=\"19\" height=\"19\" rx=\"5\" fill=\"currentColor\"/><rect x=\"35\" y=\"35\" width=\"19\" height=\"19\" rx=\"5\" fill=\"currentColor\"/>", "cog": "<circle cx=\"32\" cy=\"32\" r=\"9\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"5\"/><path d=\"M32 6v10M32 48v10M6 32h10M48 32h10M14 14l7 7M43 43l7 7M50 14l-7 7M21 43l-7 7\" stroke=\"currentColor\" stroke-width=\"5\" stroke-linecap=\"round\"/>", "book": "<rect x=\"12\" y=\"8\" width=\"40\" height=\"48\" rx=\"5\" fill=\"currentColor\"/><rect x=\"17\" y=\"13\" width=\"30\" height=\"38\" rx=\"3\" fill=\"none\" stroke=\"#e8c766\" stroke-width=\"2\"/><path d=\"M24 26h16M24 33h16M24 40h10\" stroke=\"#e8c766\" stroke-width=\"2.5\" stroke-linecap=\"round\"/>", "sun": "<circle cx=\"32\" cy=\"32\" r=\"11\" fill=\"#e8a63a\"/><path d=\"M32 6v9M32 49v9M6 32h9M49 32h9M14 14l6 6M44 44l6 6M50 14l-6 6M20 44l-6 6\" stroke=\"#e8a63a\" stroke-width=\"4\" stroke-linecap=\"round\"/>", "n_quran": "<path d=\"M8 14c8-4 16-3 24 3 8-6 16-7 24-3v36c-8-4-16-3-24 3-8-6-16-7-24-3z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"5\" stroke-linejoin=\"round\"/><path d=\"M32 17v36\" stroke=\"currentColor\" stroke-width=\"5\"/>", "n_namaz": "<path d=\"M8 54h48M12 54V30l20-16 20 16v24M24 54V40a8 8 0 0116 0v14\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"5\" stroke-linejoin=\"round\"/>", "n_qibla": "<circle cx=\"32\" cy=\"32\" r=\"23\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"5\"/><path d=\"M32 14l7 18H25z\" fill=\"currentColor\"/>", "goals": "<circle cx=\"32\" cy=\"32\" r=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"4\"/><circle cx=\"32\" cy=\"32\" r=\"13\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"4\"/><circle cx=\"32\" cy=\"32\" r=\"4.5\" fill=\"#e8a63a\"/><path d=\"M32 32L52 12\" stroke=\"#e8a63a\" stroke-width=\"4\" stroke-linecap=\"round\"/>"};
  const xsvg = k => '<svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">' + (XIC[k] || "") + '</svg>';
  { const nm = { quran: "n_quran", namaz: "n_namaz", qibla: "n_qibla" }; document.querySelectorAll("[data-ico]").forEach(el => { el.innerHTML = xsvg(nm[el.dataset.ico] || el.dataset.ico); }); }
  const xcard = (go, ico, t, sub, btn, tint) => '<button class="xcard t-' + tint + (go === "chats" || go === "circles" ? " wide" : "") + '" data-go="' + go + '"><span class="xi">' + xsvg(ico) + '</span><b>' + t + '</b><small>' + sub + '</small><i>' + btn + ' ›</i></button>';
  function renderExplore() {
    let h = xcard("quran", "quran", "Quran Majeed", "Parho aur suno", "Read", "g") + xcard("hadith", "hadith", "Ahadees", "Sihah Sitta", "Explore", "y") + xcard("tasbeeh", "tasbeeh", "Tasbeeh", "Aaj ki tasbeeh", "Open", "p") +
      xcard("learn", "learn", "Islam Seekhain", "Seekho aur parho", "Learn", "v") + xcard("seerah", "seerah", "Seerat", "Huzoor ﷺ aur Sahaba", "Read", "b") + xcard("duas", "duas", "Masnoon Duain", "Duain aur azkaar", "Open", "g") +
      xcard("kids", "kids", "Kids Section", "Bachon ki duain", "Open", "y") + xcard("goals", "goals", "Goals", "Quran ka hadaf", "Open", "p") + xcard("qaza", "qaza", "Qaza Tracker", "Qaza namazain", "Open", "v") +
      xcard("current", "current", "Current Namaz", "Aaj ki namazain", "Open", "b") + xcard("habits", "habits", "Daily Arc", "Rozana ki aadatein", "Open", "g") + xcard("todo", "todo", "To-do", "Kaam ki list", "Open", "y");
    if (cloudOn) h += xcard("chats", "chat", "Chat", "Dost aur messages", "Open", "p") + xcard("circles", "circles", "Circles", "Dostoon ke circles", "Open", "r");
    $("exploreGrid").innerHTML = h;
  }
  function renderNamazHub() { $("namazGrid").innerHTML = xcard("current", "current", "Current Namaz", "Aaj ki namazain", "Open", "b") + xcard("qaza", "qaza", "Qaza Tracker", "Qaza namazain", "Open", "v"); }
  ["exploreGrid", "namazGrid"].forEach(id => $(id).addEventListener("click", e => { const b = e.target.closest("[data-go]"); if (b) showView(b.dataset.go); }));
  $("urNameInput").addEventListener("input", e => { try { storage.setItem("qaza-salah-urdu-name", e.target.value.trim()); } catch (x) { /* ignore */ } applyName(); });

  // ---------- start ----------
  $("backBtn").addEventListener("click", goBack);
  { const mo = new MutationObserver(() => { syncLock(); if (!overlayOpen()) setTimeout(maybeAskUrduName, 700); }); overlays().forEach(m => mo.observe(m, { attributes: true, attributeFilter: ["hidden"] })); }
  try { history.replaceState({ v: "overview", d: 0 }, ""); } catch (e) { /* ignore */ }
  renderTodoSummary(); checkUnread();
  loadAyahOfDay(); loadHadithOfDay(); renderTasToday(); renderTasOverview();
  renderTimes(); renderHijri(); renderInsights();
  applyName(); updateNav(); loadAsmaLib(); renderTd();
  renderOverview();
  if (cloudOn && cloud.isSignedIn()) setTimeout(streakPushRecent, 1500);
  renderSyncStatus(syncer.getStatus());
  if (cloudOn && cloud.isSignedIn()) {
    if (needRanges()) pullRanges().then(ok => { if (ok) location.reload(); });
    else { let pushed = null; try { pushed = storage.getItem("qaza-salah-ranges-pushed"); } catch (e) { /* ignore */ } if (!pushed) pushRanges(); }
  }
  if (cloudOn && cloud.isSignedIn() && !accountSyncer.isConnected()) { syncer = accountSyncer; driveSyncer.pause(); accountSyncer.connectAccount(); }
  else if (syncer.isConnected()) syncer.syncNow();
  if (cloudOn && !cloud.isSignedIn()) { let skipped = false; try { skipped = storage.getItem(SKIP_KEY) === "1"; } catch (e) { /* ignore */ } if (!skipped) setTimeout(openAccount, 1600); }
  { let lv = null; try { lv = storage.getItem(LASTKEY); } catch (e) { /* ignore */ } if (lv && lv !== "overview" && VIEWS.indexOf(lv) >= 0) showView(lv); }   // reload keeps you on the same screen
  if (cloudOn && cloud.isSignedIn()) { setTimeout(maybeAskUrduName, 2200); setTimeout(syncFiqh, 3500); }
  setTimeout(() => { loadHijriAdj(); refreshAdmin(); }, 1200); setInterval(loadHijriAdj, 15 * 60 * 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) loadHijriAdj(); });
  // ---- tapping the "time for prayer" notification opens the app and plays the azaan ----
  function azanFromNotif() {
    if (!snd.azan) return;
    let bar = $("azanBar");
    if (!bar) {
      bar = document.createElement("div"); bar.id = "azanBar"; bar.className = "azan-bar"; bar.hidden = true;
      bar.innerHTML = '<span id="azanTxt"></span><button type="button" id="azanBtn"></button>'; document.body.appendChild(bar);
      const el = azanAudio(), paint = () => { const on = !el.paused; $("azanTxt").textContent = on ? "🔊 Azaan chal rahi hai" : "Namaz ka waqt ho gaya"; $("azanBtn").textContent = on ? "Band karo" : "▶ Azaan sunein"; };
      el.addEventListener("ended", () => { bar.hidden = true; }); el.addEventListener("play", paint); el.addEventListener("pause", paint);
      $("azanBtn").addEventListener("click", () => { if (el.paused) { el.currentTime = 0; const p = el.play(); if (p && p.catch) p.catch(() => {}); } else { stopAzan(); bar.hidden = true; } });
      paint();
    }
    bar.hidden = false;
    const el = azanAudio(); el.currentTime = 0; const pr = el.play(); if (pr && pr.catch) pr.catch(() => { $("azanTxt").textContent = "Namaz ka waqt ho gaya"; $("azanBtn").textContent = "▶ Azaan sunein"; });
  }
  try { if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", e => { if (e.data && e.data.type === "azan") azanFromNotif(); }); } catch (e) { /* ignore */ }
  try { if (/[?&]azan=1\b/.test(location.search)) { history.replaceState(null, "", location.pathname); setTimeout(azanFromNotif, 800); } } catch (e) { /* ignore */ }
  if (loadInfo.migrated) toast("Your earlier records were moved safely (" + loadInfo.moved + " days).");
  else if (loadInfo.error) toast(loadInfo.error);
  else if (!storageOk) toast("Storage is blocked in this browser. Records will not be saved.");

  const APP_VERSION = "7.14.2";
  if ($("appVer")) $("appVer").textContent = "Version " + APP_VERSION;
  if ($("updNowBtn")) $("updNowBtn").addEventListener("click", async () => {
    $("updNowBtn").disabled = true; toast("Updating...");
    try { const regs = await navigator.serviceWorker.getRegistrations(); await Promise.all(regs.map(r => r.unregister())); } catch (e) { /* ignore */ }
    try { const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); } catch (e) { /* ignore */ }
    location.replace(location.pathname + "?u=" + Date.now());
  });
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  window.__salah = { theme: () => SUN.th && SUN.th.id, setAdmin: v => { cAdmin = !!v; updateShareBtns(); }, shareImage: renderShareImage, applyPrev, openPrev, store, habits, showView, syncer, cloud, getSyncer: () => syncer, scene: (target, count) => scUpdate({ id: "t" + target, target }, count, false) };   // used by the automatic tests
})();
