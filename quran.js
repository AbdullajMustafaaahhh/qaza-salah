/* Quran reading progress, bookmarks and "ayah of the day" helpers (no screen code here, so they can be tested).
   State:  read:  { "2": { a: 150, t: ms } }        ayaat 1..a of surah 2 are marked as read
           bm:    { "2:255": { on: true, t: ms } }  bookmarks (on:false = removed; kept so removal also syncs)
           last:  { s: 2, a: 150, t: ms }            where the person stopped reading
   Merging two copies (phone + online): the newer change of each item wins. */
(function (root) {
  "use strict";
  const TOTAL = 6236;
  const num = v => { v = Math.floor(Number(v)); return Number.isFinite(v) ? v : NaN; };
  const empty = () => ({ read: {}, bm: {}, last: null });
  function clean(raw) {
    const st = empty();
    if (!raw || typeof raw !== "object") return st;
    if (raw.read && typeof raw.read === "object") Object.keys(raw.read).forEach(k => {
      const s = num(k), r = raw.read[k], a = r && num(r.a), t = r && Number(r.t);
      if (s >= 1 && s <= 114 && a >= 0 && a <= 286 && Number.isFinite(t)) st.read[s] = { a, t };
    });
    if (raw.bm && typeof raw.bm === "object") Object.keys(raw.bm).forEach(k => {
      const m = /^(\d{1,3}):(\d{1,3})$/.exec(k), r = raw.bm[k], t = r && Number(r.t);
      if (m && num(m[1]) >= 1 && num(m[1]) <= 114 && num(m[2]) >= 1 && num(m[2]) <= 286 && Number.isFinite(t)) st.bm[k] = { on: !!r.on, t };
    });
    const l = raw.last;
    if (l && num(l.s) >= 1 && num(l.s) <= 114 && num(l.a) >= 1 && num(l.a) <= 286 && Number.isFinite(Number(l.t))) st.last = { s: num(l.s), a: num(l.a), t: Number(l.t) };
    return st;
  }
  function merge(a, b) {
    a = clean(a); b = clean(b); const out = empty();
    [a.read, b.read].forEach(m => Object.keys(m).forEach(k => { if (!out.read[k] || m[k].t > out.read[k].t) out.read[k] = m[k]; }));
    [a.bm, b.bm].forEach(m => Object.keys(m).forEach(k => { if (!out.bm[k] || m[k].t > out.bm[k].t) out.bm[k] = m[k]; }));
    out.last = a.last && b.last ? (b.last.t > a.last.t ? b.last : a.last) : (a.last || b.last);
    return out;
  }
  const same = (a, b) => JSON.stringify(clean(a)) === JSON.stringify(clean(b));
  function setRead(st, s, a, t) { st.read[s] = { a: Math.max(0, a), t }; return st; }
  function toggleBookmark(st, s, a, t) { const k = s + ":" + a, on = !(st.bm[k] && st.bm[k].on); st.bm[k] = { on, t }; return on; }
  const isBookmarked = (st, s, a) => !!(st.bm[s + ":" + a] && st.bm[s + ":" + a].on);
  function bookmarks(st) {
    return Object.keys(st.bm).filter(k => st.bm[k].on).map(k => { const p = k.split(":"); return { s: Number(p[0]), a: Number(p[1]) }; }).sort((x, y) => x.s - y.s || x.a - y.a);
  }
  // counts = number of ayaat in each surah (114 numbers)
  function readCount(st, counts, s) { const r = st.read[s]; return r ? Math.min(r.a, counts[s - 1]) : 0; }
  function progress(st, counts) {
    let done = 0; for (let s = 1; s <= 114; s++) done += readCount(st, counts, s);
    return { done, total: TOTAL, pct: done / TOTAL * 100 };
  }
  const dayNumber = key => { const p = key.split("-").map(Number); return Math.floor(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000); };
  function ayahOfDay(list, key) { if (!list || !list.length) return null; const n = dayNumber(key); return list[((n % list.length) + list.length) % list.length]; }
  const api = { TOTAL, empty, clean, merge, same, setRead, toggleBookmark, isBookmarked, bookmarks, readCount, progress, ayahOfDay, dayNumber };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.SalahQuran = api;
})(typeof window !== "undefined" ? window : globalThis);
