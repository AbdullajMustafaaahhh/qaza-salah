/* Streaks, last-7-days report and Hijri date. Reads Current records only (Qaza is never touched). */
(function (root) {
  "use strict";
  let START = "2026-10-29";
  const setStart = k => { if (/^\d{4}-\d{2}-\d{2}$/.test(k)) START = k; };
  const pad = n => String(n).padStart(2, "0");
  const keyOf = t => t.getUTCFullYear() + "-" + pad(t.getUTCMonth() + 1) + "-" + pad(t.getUTCDate());
  const add = (key, n) => { const p = key.split("-").map(Number); return keyOf(new Date(Date.UTC(p[0], p[1] - 1, p[2] + n))); };
  const full = r => !!r && r.length === 5 && r.every(Boolean);
  // getRec(key) -> array of 5 booleans. today = "YYYY-MM-DD"
  function streaks(getRec, today) {
    let cur = 0, k = full(getRec(today)) ? today : add(today, -1);      // an unfinished today does not break the streak
    while (k >= START && full(getRec(k))) { cur++; k = add(k, -1); }
    let best = 0, run = 0;
    for (let d = START; d <= today; d = add(d, 1)) { if (full(getRec(d))) { run++; if (run > best) best = run; } else run = 0; }
    return { current: cur, best };
  }
  // last 7 days ending today (only days from START on)
  function week(getRec, today) {
    const days = []; for (let i = 6; i >= 0; i--) { const k = add(today, -i); if (k >= START) days.push(k); }
    const per = [0, 0, 0, 0, 0]; let done = 0;
    days.forEach(k => { const r = getRec(k); for (let i = 0; i < 5; i++) if (r[i]) { per[i]++; done++; } });
    const n = days.length;
    return { days: n, done, total: n * 5, pct: n ? done / (n * 5) * 100 : 0, per, perPct: per.map(x => n ? x / n * 100 : 0), strongest: n ? per.indexOf(Math.max.apply(null, per)) : -1, weakest: n ? per.indexOf(Math.min.apply(null, per)) : -1 };
  }
  // Hijri date (Umm al-Qura calendar). Pakistan often differs by a day, so the user can adjust by -1/0/+1.
  // afterMaghrib: the Islamic day starts at sunset, so after Maghrib we show the next Hijri day.
  function hijri(dateKey, adjust, afterMaghrib) {
    const p = dateKey.split("-").map(Number), d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + (adjust || 0) + (afterMaghrib ? 1 : 0), 12));
    try {
      const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).formatToParts(d);
      const g = t => (parts.find(x => x.type === t) || {}).value;
      const mn = Number(new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { month: "numeric", timeZone: "UTC" }).formatToParts(d).find(x => x.type === "month").value);
      return { day: Number(g("day")), m: mn, month: g("month"), year: parseInt(g("year"), 10), text: g("day") + " " + g("month") + " " + parseInt(g("year"), 10) + " AH" };
    } catch (e) { return null; }
  }
  const api = { get START() { return START; }, setStart, streaks, week, hijri, add };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.SalahInsights = api;
})(typeof window !== "undefined" ? window : globalThis);
