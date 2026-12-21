/* Prayer times + Qibla. No internet needed: everything is calculated on the phone.
   Default: Lahore, Pakistan. Two fiqh choices:
   - Hanafi : University of Islamic Sciences, Karachi (Fajr 18, Isha 18), Asr when shadow = 2 x object, Maghrib at sunset.
   - Jafria : Fajr 16, Isha 14, Maghrib when the sun is 4 degrees under the horizon (redness gone), Asr when shadow = 1 x object. */
(function (root) {
  "use strict";
  const PLACE = { name: "Lahore", lat: 31.5204, lng: 74.3587, tz: 5 };   // tz = hours ahead of UTC (Pakistan has no daylight saving)
  const KAABA = { lat: 21.4225, lng: 39.8262 };
  const RAD = Math.PI / 180, DEG = 180 / Math.PI;
  const sin = d => Math.sin(d * RAD), cos = d => Math.cos(d * RAD), tan = d => Math.tan(d * RAD);
  const fix = (x, n) => x - n * Math.floor(x / n);

  function julian(y, m, d) { if (m <= 2) { y -= 1; m += 12; } const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5; }
  function sunPosition(jd) {
    const D = jd - 2451545.0, g = fix(357.529 + 0.98560028 * D, 360), q = fix(280.459 + 0.98564736 * D, 360);
    const L = fix(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360), e = 23.439 - 0.00000036 * D;
    const RA = Math.atan2(cos(e) * sin(L), cos(L)) * DEG / 15;
    return { decl: Math.asin(sin(e) * sin(L)) * DEG, eqt: q / 15 - fix(RA, 24) };
  }
  const METHODS = {
    hanafi: { fajr: 18, isha: 18, asr: 2, maghrib: 0.833 },
    jafria: { fajr: 16, isha: 14, asr: 1, maghrib: 4 }
  };
  let FIQH = "hanafi";
  function setFiqh(f) { if (METHODS[f]) FIQH = f; return FIQH; }
  function getFiqh() { return FIQH; }
  // hours (0-24) for one day; y, m (1-12), d; fiqh is optional (default = the one chosen with setFiqh)
  function times(y, m, d, place, fiqh) {
    place = place || PLACE;
    const M = METHODS[fiqh] || METHODS[FIQH];
    const jd = julian(y, m, d) - place.lng / (15 * 24);
    const noon = () => 12 + place.tz - place.lng / 15 - sunPosition(jd + 0.5).eqt;   // solar noon
    const Z = noon();
    const hourAngle = (angle, dh) => {
      const dec = sunPosition(jd + dh / 24).decl;
      const v = (-sin(angle) - sin(dec) * sin(place.lat)) / (cos(dec) * cos(place.lat));
      return Math.acos(Math.max(-1, Math.min(1, v))) * DEG / 15;
    };
    const asrHA = (() => { const dec = sunPosition(jd + 15 / 24).decl, a = Math.atan(1 / (M.asr + tan(Math.abs(place.lat - dec)))) * DEG;   // shadow = N x object + noon shadow
      const v = (sin(a) - sin(dec) * sin(place.lat)) / (cos(dec) * cos(place.lat)); return Math.acos(Math.max(-1, Math.min(1, v))) * DEG / 15; })();
    const r = {
      fajr: Z - hourAngle(M.fajr, 5), sunrise: Z - hourAngle(0.833, 6), zuhr: Z + 2 / 60,   // +2 min after noon, so Zuhr starts safely after the sun has passed noon
      asr: Z + asrHA, maghrib: Z + hourAngle(M.maghrib, 18), isha: Z + hourAngle(M.isha, 19)
    };
    return r;
  }
  function hm(h) { let t = Math.round(fix(h, 24) * 60); const H = Math.floor(t / 60) % 24, M = t % 60; return { h: H, m: M }; }
  function fmt(h) { const o = hm(h); const ap = o.h >= 12 ? "PM" : "AM"; const h12 = o.h % 12 === 0 ? 12 : o.h % 12; return h12 + ":" + String(o.m).padStart(2, "0") + " " + ap; }
  function ymd(key) { const p = key.split("-").map(Number); return { y: p[0], m: p[1], d: p[2] }; }
  // current time in Pakistan, whatever the phone's own time zone is
  function nowPlace(place, now) { place = place || PLACE; const t = new Date((now === undefined ? Date.now() : now) + place.tz * 3600000);
    return { key: t.getUTCFullYear() + "-" + String(t.getUTCMonth() + 1).padStart(2, "0") + "-" + String(t.getUTCDate()).padStart(2, "0"),
      hours: t.getUTCHours() + t.getUTCMinutes() / 60 + t.getUTCSeconds() / 3600 }; }
  function addDays(key, n) { const p = ymd(key), t = new Date(Date.UTC(p.y, p.m - 1, p.d + n)); return t.getUTCFullYear() + "-" + String(t.getUTCMonth() + 1).padStart(2, "0") + "-" + String(t.getUTCDate()).padStart(2, "0"); }
  const ORDER = ["fajr", "sunrise", "zuhr", "asr", "maghrib", "isha"];
  const FARD = ["fajr", "zuhr", "asr", "maghrib", "isha"];
  // what is the next prayer, and how long until it
  function next(now, place) {
    const n = nowPlace(place, now), p = ymd(n.key), t = times(p.y, p.m, p.d, place);
    for (const k of FARD) if (t[k] > n.hours) return { name: k, at: t[k], left: (t[k] - n.hours) * 3600, today: t, day: n.key, tomorrow: false };
    const q = ymd(addDays(n.key, 1)), t2 = times(q.y, q.m, q.d, place);
    return { name: "fajr", at: t2.fajr, left: (24 - n.hours + t2.fajr) * 3600, today: t, day: n.key, tomorrow: true };
  }
  // which prayer's time is running now (null before Fajr)
  function current(now, place) {
    const n = nowPlace(place, now), p = ymd(n.key), t = times(p.y, p.m, p.d, place); let c = null;
    for (const k of FARD) if (t[k] <= n.hours) c = k;
    if (c === "fajr" && n.hours >= t.sunrise) c = null;     // Fajr time is over at sunrise
    return c;
  }
  function countdown(sec) { sec = Math.max(0, Math.floor(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    return (h ? h + "h " : "") + String(m).padStart(h ? 2 : 1, "0") + "m " + String(s).padStart(2, "0") + "s"; }
  function qibla(place) { place = place || PLACE;
    const dl = (KAABA.lng - place.lng) * RAD, f1 = place.lat * RAD, f2 = KAABA.lat * RAD;
    return fix(Math.atan2(Math.sin(dl) * Math.cos(f2), Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl)) * DEG, 360); }
  const api = { PLACE, METHODS, setFiqh, getFiqh, ORDER, FARD, times, fmt, next, current, countdown, qibla, nowPlace, addDays, ymd };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.SalahTimes = api;
})(typeof window !== "undefined" ? window : globalThis);
