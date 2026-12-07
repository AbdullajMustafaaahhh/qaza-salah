/* Qaza Salah Tracker - Google Drive sync (talks to google-drive-sync/Code.gs).
   Works in the browser (window.SalahSync) and in Node (for the tests). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SalahSync = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const CONFIG_KEY = "qaza-salah-sync-v2";
  const CODE_PREFIX = "QSC1.";
  const OLD_SERVER = "Your Google server (Code.gs) is the old version. Prayer records are saving, but habits are NOT. Update Code.gs (README, step U1).";

  function b64encode(str) {
    if (typeof btoa === "function") return btoa(unescape(encodeURIComponent(str)));
    return Buffer.from(str, "utf8").toString("base64");
  }
  function b64decode(str) {
    if (typeof atob === "function") return decodeURIComponent(escape(atob(str)));
    return Buffer.from(str, "base64").toString("utf8");
  }

  // Accepts a connection code ("QSC1....") or a web app link plus a secret.
  function parseConnection(linkOrCode, secret) {
    const v = String(linkOrCode || "").trim();
    if (v.indexOf(CODE_PREFIX) === 0) {
      try {
        const o = JSON.parse(b64decode(v.slice(CODE_PREFIX.length)));
        if (o && typeof o.u === "string" && typeof o.s === "string") return parseConnection(o.u, o.s);
      } catch (e) { /* fall through */ }
      return { ok: false, error: "That connection code is not valid. Copy it again from your other phone." };
    }
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[^\s]+\/exec$/.test(v))
      return { ok: false, error: "The link must start with https://script.google.com/macros/s/ and end with /exec" };
    const s = String(secret || "").trim();
    if (!s) return { ok: false, error: "Please type your secret code." };
    return { ok: true, url: v, secret: s };
  }

  function createSync(opts) {
    const store = opts.store, storage = opts.storage, fetchFn = opts.fetchFn;
    const habits = opts.habits || null;      // the Daily Arc Challenge data (optional)
    const nowMs = opts.nowMs || (() => Date.now());
    const onStatus = opts.onStatus || function () {};
    const onDataChanged = opts.onDataChanged || function () {};
    const setTimer = opts.setTimer || setTimeout, clearTimer = opts.clearTimer || clearTimeout;
    const debounceMs = opts.debounceMs === undefined ? 2000 : opts.debounceMs;
    const timeoutMs = opts.timeoutMs || 30000;
    const staleMs = opts.staleMs || (timeoutMs + 15000);   // a run older than this is treated as lost (e.g. the phone slept in the middle)

    const transport = opts.transport || null;               // set = online account (Supabase) instead of Google Drive
    const cfgKey = opts.configKey || CONFIG_KEY;
    let paused = false;
    let cfg = null, running = false, again = false, timer = null, runId = 0, runStarted = 0;
    let lastError = null;                                   // { message, at } - kept so you can see what went wrong
    let status = { state: "off", message: "Not connected", lastSync: 0 };

    function setStatus(state, message) {
      if (state === "error" || state === "offline") lastError = { message: message || "", at: nowMs() };
      if (state === "synced") lastError = null;
      status = { state, message: message || "", lastSync: cfg ? cfg.lastSync || 0 : 0, since: runStarted, lastError };
      try { onStatus(status); } catch (e) { /* a screen problem must never stop the sync */ }
    }
    function loadCfg() {
      try {
        const o = JSON.parse(storage.getItem(cfgKey));
        if (o && typeof o.url === "string" && typeof o.secret === "string") cfg = { url: o.url, secret: o.secret, rev: Number(o.rev) || 0, lastSync: Number(o.lastSync) || 0 };
      } catch (e) { cfg = null; }
      setStatus(cfg ? "idle" : "off", cfg ? "Connected" : "Not connected");
    }
    function saveCfg() { try { storage.setItem(cfgKey, JSON.stringify(cfg)); return true; } catch (e) { return false; } }

    async function post(body) {
      let ctl = null, to = null, hard = null;
      if (typeof AbortController !== "undefined") { ctl = new AbortController(); to = setTimeout(() => ctl.abort(), timeoutMs); }
      // second, independent timer: gives up even if the phone never answers or never cancels the request
      const gaveUp = new Promise((_, reject) => { hard = setTimeout(() => reject(new TypeError("The request took too long (no answer from Google).")), timeoutMs + 1000); });
      try {
        // Plain text body: avoids the browser "preflight" check that Google Apps Script does not support.
        const work = transport ? transport(body) : (async () => {
          const res = await fetchFn(cfg.url, { method: "POST", body: JSON.stringify(Object.assign({ token: cfg.secret }, body)), redirect: "follow", signal: ctl ? ctl.signal : undefined });
          const text = await res.text();
          let json;
          try { json = JSON.parse(text); } catch (e) { throw Object.assign(new Error("The server did not answer correctly. Check the link and that the deployment access is 'Anyone'."), { kind: "server" }); }
          return json;
        })();
        work.catch(() => {});                                // a late failure of an abandoned request is ignored
        return await Promise.race([work, gaveUp]);
      } finally { if (to) clearTimeout(to); if (hard) clearTimeout(hard); }
    }
    const isNetworkError = e => !e.kind;

    // Online account: no link/secret. Everything on this phone is sent once, then it syncs by itself.
    async function connectAccount() {
      if (!transport) return { ok: false, error: "No online account in this build." };
      const prev = cfg;
      cfg = { url: "account", secret: "", rev: 0, lastSync: 0 };
      store.makeSnapshot("before connecting the online account");
      store.markAllDirty();
      if (habits) habits.markAllDirty();
      if (!saveCfg()) { cfg = prev; return { ok: false, error: "Could not save on this device." }; }
      return syncNow(true);
    }

    async function connect(linkOrCode, secret) {
      const p = parseConnection(linkOrCode, secret);
      if (!p.ok) return p;
      const prev = cfg;
      cfg = { url: p.url, secret: p.secret, rev: 0, lastSync: 0 };
      try {
        const r = await post({ action: "ping" });
        if (!r.ok) { cfg = prev; return { ok: false, error: r.error === "unauthorized" ? "Wrong secret code." : "The server refused: " + r.error }; }
      } catch (e) {
        cfg = prev;
        return { ok: false, error: isNetworkError(e) ? "Could not reach Google. Check your internet and the link." : e.message };
      }
      store.makeSnapshot("before connecting to Drive");
      store.markAllDirty();
      if (habits) habits.markAllDirty();
      if (!saveCfg()) { cfg = prev; return { ok: false, error: "Could not save the connection on this device." }; }
      const res = await syncNow();
      return res.ok ? { ok: true } : res;
    }

    async function syncNow(force) {
      if (!cfg) return { ok: false, error: "Not connected" };
      if (paused) return { ok: false, error: "Paused (another sync is in use)", paused: true };
      if (running && !force && nowMs() - runStarted < staleMs) { again = true; return { ok: true, queued: true }; }
      const myRun = ++runId;                               // any older run that is still waiting is now ignored
      running = true; runStarted = nowMs(); clearTimer(timer); timer = null;
      setStatus("syncing", "Syncing...");
      let result = { ok: true };
      try {
        const changes = store.getChanges();
        if (habits) changes.habits = habits.getChanges();
        const r = await post({ action: "sync", since: cfg.rev, changes });
        if (myRun !== runId) return { ok: false, error: "Replaced by a newer sync", superseded: true };
        if (!r.ok) {
          result = { ok: false, error: r.error === "unauthorized" ? "Wrong secret code." : "Server error: " + r.error };
          setStatus("error", result.error);
        } else {
          store.clearDirty(changes);                       // the server has saved everything we sent
          // An OLD Code.gs does not know habits: it answers without a "habits" part. Then habits must stay "waiting", never "sent".
          const habitsOk = !habits || (r.records && typeof r.records.habits === "object" && r.records.habits !== null);
          if (habits && habitsOk) habits.clearDirty(changes.habits);
          if (r.reset) { store.markAllDirty(); if (habits) habits.markAllDirty(); again = true; }   // the server was rebuilt: send it everything again
          let applied = store.applyRemote(r.records);      // may mark a combined result as "still to send"
          if (applied.ok && habits && habitsOk) {
            const h = habits.applyRemote(r.records.habits);
            if (!h.ok) applied = h; else applied = { ok: true, changed: applied.changed + h.changed };
          }
          if (!applied.ok) { result = { ok: false, error: applied.error }; setStatus("error", applied.error); }
          else {
            if (pendingCount() > 0 && habitsOk) again = true;   // edits made during the request, or a combined result
            cfg.rev = r.rev; cfg.lastSync = nowMs(); saveCfg();
            if (habitsOk) setStatus("synced", "Synced");
            else { result = { ok: false, error: OLD_SERVER }; setStatus("error", OLD_SERVER); }
            if (applied.changed) { try { onDataChanged(applied.changed); } catch (e) { /* screen refresh problem: data is already saved */ } }
          }
        }
      } catch (e) {
        if (myRun !== runId) return { ok: false, error: "Replaced by a newer sync", superseded: true };
        result = { ok: false, error: e.message };
        setStatus(isNetworkError(e) ? "offline" : "error", isNetworkError(e) ? "No answer from " + (transport ? "the server" : "Google") + " (" + e.message + "). It will try again. Settings > Check connection shows the cause." : e.message);
      } finally {
        if (myRun === runId) running = false;              // ALWAYS release, whatever happened above
      }
      if (again) { again = false; if (result.ok) schedule(0); }
      return result;
    }

    const pendingCount = () => store.dirtyCount() + (habits ? habits.dirtyCount() : 0);
    // Step-by-step check of the connection. Returns { ok, steps:[{ok,title,detail}] } in plain words.
    async function diagnose() {
      const steps = [];
      const add = (ok, title, detail) => steps.push({ ok, title, detail });
      if (!cfg) { add(false, "Connection", "This phone is not connected yet."); return { ok: false, steps }; }
      if (transport) {                                    // online account
        try { await post({ action: "ping" }); add(true, "1. Signed in", "OK, you are signed in."); }
        catch (e) { add(false, "1. Signed in", e.message + " Open Settings and sign in again."); return { ok: false, steps }; }
        try {
          const r = await post({ action: "sync", since: 2147483647, changes: {} });
          if (r.ok) add(true, "2. Online database", "OK, the online database answered and your records can be saved.");
          else { add(false, "2. Online database", "Server error: " + r.error); return { ok: false, steps }; }
        } catch (e) { add(false, "2. Online database", (e.kind ? e.message : "No answer (" + e.message + "). Check your internet, then try again.") + (/function .*sync|schema cache|Could not find/i.test(e.message) ? " The database setup (schema.sql) was not run." : "")); return { ok: false, steps }; }
        return { ok: true, steps };
      }
      const limit = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("no answer in " + Math.round(ms / 1000) + " seconds")), ms))]);
      // 1. can the phone reach Google at all? (no-cors: we are not allowed to read the answer, only to see that one came)
      try { await limit(fetchFn(cfg.url, { method: "GET", mode: "no-cors", redirect: "follow" }), 15000); add(true, "1. Reach Google", "OK, the phone can reach your Google server."); }
      catch (e) { add(false, "1. Reach Google", "The phone could not reach Google (" + e.message + "). Check mobile data / Wi-Fi, switch off any VPN or ad-blocker, then try again."); return { ok: false, steps }; }
      // 2. can the app READ the answer?
      let hello = null;
      try {
        const res = await limit(fetchFn(cfg.url, { method: "GET", redirect: "follow" }), 20000);
        const text = await res.text();
        try { hello = JSON.parse(text); } catch (e) { hello = null; }
        if (hello && hello.ok && hello.app === "qaza-salah-tracker-server") add(true, "2. Server answers", "OK, your Qaza Salah server answered.");
        else { add(false, "2. Server answers", "Google answered with a page, not with the server reply. Usually the deployment is not set to 'Who has access: Anyone', or the link is not the latest /exec link. Open Apps Script > Deploy > Manage deployments and check."); return { ok: false, steps }; }
      } catch (e) {
        add(false, "2. Server answers", "Google is reachable, but it did not allow the app to read the answer (" + e.message + "). This happens when Who has access is not 'Anyone', or Google is asking you to sign in or to give permission again. Open your Web app link in Safari: if it asks to sign in or authorise, do that, then deploy again as 'Anyone'.");
        return { ok: false, steps };
      }
      // 3. secret
      try {
        const r = await limit(post({ action: "ping" }), 25000);
        if (r.ok) add(true, "3. Secret code", "OK, the secret code is correct.");
        else { add(false, "3. Secret code", r.error === "unauthorized" ? "Wrong secret code. It must be exactly the SECRET line inside Code.gs (capital and small letters matter)." : "The server refused: " + r.error); return { ok: false, steps }; }
      } catch (e) { add(false, "3. Secret code", "No proper answer (" + e.message + ")."); return { ok: false, steps }; }
      // 4. a real sync round-trip that sends nothing and receives nothing
      try {
        const r = await limit(post({ action: "sync", since: 2147483647, changes: {} }), 40000);
        if (!r.ok) { add(false, "4. Saving to Drive", "Server error: " + r.error + (r.error === "busy" ? " (another sync was running. Wait a minute and try again)" : "")); return { ok: false, steps }; }
        add(true, "4. Saving to Drive", "OK, the server can read and write your Drive file.");
        const hab = r.records && typeof r.records.habits === "object" && r.records.habits !== null;
        if (hab) add(true, "5. Habits support", "OK, the server is the new version and saves habits.");
        else { add(false, "5. Habits support", OLD_SERVER); return { ok: false, steps }; }
      } catch (e) { add(false, "4. Saving to Drive", "No proper answer (" + e.message + "). The Drive file may be damaged or Google is slow. Try again in a minute."); return { ok: false, steps }; }
      return { ok: true, steps };
    }

    function schedule(ms) {
      if (!cfg || paused) return;
      clearTimer(timer);
      timer = setTimer(() => { timer = null; syncNow(); }, ms === undefined ? debounceMs : ms);
    }
    function disconnect() {
      cfg = null; clearTimer(timer); timer = null;
      try { storage.removeItem(cfgKey); } catch (e) { /* ignore */ }
      setStatus("off", "Not connected");
    }
    function makeCode() { return cfg ? CODE_PREFIX + b64encode(JSON.stringify({ u: cfg.url, s: cfg.secret })) : ""; }

    loadCfg();
    return {
      pause: () => { paused = true; clearTimer(timer); timer = null; }, resume: () => { paused = false; },
      connect, connectAccount, syncNow, schedule, disconnect, makeCode, diagnose,
      isConnected: () => !!cfg, getStatus: () => status, isRunning: () => running && nowMs() - runStarted < staleMs,
      pending: () => pendingCount()
    };
  }

  return { createSync, parseConnection, CONFIG_KEY, CODE_PREFIX, OLD_SERVER };
});
