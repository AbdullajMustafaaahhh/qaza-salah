/* Qaza Salah Tracker - online account (Supabase): sign in, profile, sync transport, circles.
   Plain fetch calls, no extra library. Works in the browser (window.SalahCloud) and in Node (for the tests). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SalahCloud = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const SESSION_KEY = "qaza-salah-cloud-session-v1";

  // Turn the technical messages of Supabase into plain words.
  function friendly(msg) {
    const m = String(msg || "");
    if (/invalid login credentials/i.test(m)) return "Email or password is wrong.";
    if (/already registered|already been registered/i.test(m)) return "This email already has an account. Use Sign in instead.";
    if (/email not confirmed/i.test(m)) return "Please open the email Supabase sent you and press the confirm link, then sign in.";
    if (/password should be at least|weak password/i.test(m)) return "The password is too short. Use at least 6 characters.";
    if (/valid email|invalid email|unable to validate email/i.test(m)) return "That email address does not look right.";
    if (/rate limit|too many/i.test(m)) return "Too many tries. Wait a few minutes and try again.";
    if (/No circle found/i.test(m)) return "No circle found with that code. Check the 6 letters.";
    if (/Only the circle admin/i.test(m)) return "Only the circle admin can do this.";
    if (/not signed in|jwt expired|invalid jwt/i.test(m)) return "Please sign in again.";
    return m;
  }

  function createCloud(opts) {
    const url = String(opts.url || "").replace(/\/+$/, ""), anonKey = String(opts.anonKey || "");
    const storage = opts.storage, fetchFn = opts.fetchFn, nowMs = opts.nowMs || (() => Date.now());
    const timeoutMs = opts.timeoutMs || 25000;
    const configured = /^https:\/\/[a-z0-9-]+\.supabase\.(co|in)$/i.test(url) && anonKey.length > 20;

    let session = null;            // { access_token, refresh_token, expires_at (seconds), user:{id,email}, profile:{name,share_current} }
    let refreshing = null;
    function load() { try { const o = JSON.parse(storage.getItem(SESSION_KEY)); if (o && o.access_token && o.refresh_token && o.user && o.user.id) session = o; } catch (e) { session = null; } }
    function save() { try { if (session) storage.setItem(SESSION_KEY, JSON.stringify(session)); else storage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ } }

    // One request with a hard time limit. Network problems are plain errors (retry later); server answers carry a kind.
    async function raw(path, o) {
      o = o || {};
      let ctl = null, to = null, hard = null;
      if (typeof AbortController !== "undefined") { ctl = new AbortController(); to = setTimeout(() => ctl.abort(), timeoutMs); }
      const gaveUp = new Promise((_, rej) => { hard = setTimeout(() => rej(new TypeError("The request took too long (no answer from the server).")), timeoutMs + 1000); });
      try {
        const headers = Object.assign({ apikey: anonKey, "Content-Type": "application/json" }, o.headers || {});
        const work = (async () => {
          const res = await fetchFn(url + path, { method: o.method || "GET", headers, body: o.body === undefined ? undefined : JSON.stringify(o.body), signal: ctl ? ctl.signal : undefined });
          const text = await res.text();
          let json = null; try { json = text ? JSON.parse(text) : null; } catch (e) { json = null; }
          return { status: res.status, ok: res.ok !== false && res.status >= 200 && res.status < 300, json, text };
        })();
        work.catch(() => {});
        return await Promise.race([work, gaveUp]);
      } finally { if (to) clearTimeout(to); if (hard) clearTimeout(hard); }
    }
    const errText = r => (r.json && (r.json.msg || r.json.message || r.json.error_description || r.json.error)) || ("Server error " + r.status);
    const fail = (message, kind) => Object.assign(new Error(friendly(message)), { kind: kind || "server" });

    function setSession(tok, extra) {
      const user = tok.user || (session && session.user) || {};
      session = {
        access_token: tok.access_token, refresh_token: tok.refresh_token,
        expires_at: tok.expires_at || (Math.floor(nowMs() / 1000) + (tok.expires_in || 3600)),
        user: { id: user.id, email: user.email },
        profile: (extra && extra.profile) || (session && session.profile) || { name: "", share_current: true }
      };
      save();
    }
    async function refresh() {
      if (!session) throw fail("not signed in", "auth");
      if (refreshing) return refreshing;
      refreshing = (async () => {
        try {
          const r = await raw("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: { refresh_token: session.refresh_token } });
          if (!r.ok || !r.json || !r.json.access_token) {
            if (r.status >= 500) throw new TypeError("The server is busy, try again.");
            session = null; save();                      // the saved login is no longer valid: ask for a new sign in
            throw fail("not signed in", "auth");
          }
          setSession(r.json);
        } finally { refreshing = null; }
      })();
      return refreshing;
    }
    // Request with the user's token; renews the token when it is (nearly) expired or rejected once.
    async function authed(path, o) {
      if (!session) throw fail("not signed in", "auth");
      if (session.expires_at - Math.floor(nowMs() / 1000) < 60) await refresh();
      let r = await raw(path, Object.assign({}, o, { headers: Object.assign({}, o && o.headers, { Authorization: "Bearer " + session.access_token }) }));
      if (r.status === 401) {
        await refresh();
        r = await raw(path, Object.assign({}, o, { headers: Object.assign({}, o && o.headers, { Authorization: "Bearer " + session.access_token }) }));
      }
      return r;
    }
    async function rpc(name, args) {
      const r = await authed("/rest/v1/rpc/" + name, { method: "POST", body: args || {} });
      if (!r.ok) throw fail(errText(r), r.status === 401 ? "auth" : "server");
      return r.json;
    }

    async function loadProfile() {
      const r = await authed("/rest/v1/profiles?select=name,share_current&id=eq." + encodeURIComponent(session.user.id), { method: "GET" });
      if (!r.ok) throw fail(errText(r));
      const row = Array.isArray(r.json) && r.json[0];
      if (row) { session.profile = { name: row.name || "", share_current: row.share_current !== false }; save(); }
      return row ? session.profile : null;
    }
    async function saveProfile(p) {
      const body = { id: session.user.id, name: String(p.name === undefined ? session.profile.name : p.name).trim().slice(0, 40), share_current: p.share_current === undefined ? session.profile.share_current : !!p.share_current };
      const r = await authed("/rest/v1/profiles?on_conflict=id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body });
      if (!r.ok) throw fail(errText(r));
      session.profile = { name: body.name, share_current: body.share_current }; save();
      return session.profile;
    }

    async function signUp(name, email, password) {
      name = String(name || "").trim();
      if (!name) return { ok: false, error: "Please type your name." };
      try {
        const r = await raw("/auth/v1/signup", { method: "POST", body: { email: String(email || "").trim(), password: String(password || ""), data: { name } } });
        if (!r.ok) return { ok: false, error: friendly(errText(r)) };
        if (!r.json || !r.json.access_token) return { ok: false, needsEmail: true, error: "Account created. Open the email Supabase sent you and press the confirm link, then come back and Sign in." };
        setSession(r.json, { profile: { name, share_current: true } });
        try { await saveProfile({ name }); } catch (e) { /* the name is also kept on this phone; saved again at the next sign in */ }
        return { ok: true };
      } catch (e) { return { ok: false, error: e.kind ? e.message : "Could not reach the server. Check your internet." }; }
    }
    async function signIn(email, password) {
      try {
        const r = await raw("/auth/v1/token?grant_type=password", { method: "POST", body: { email: String(email || "").trim(), password: String(password || "") } });
        if (!r.ok || !r.json || !r.json.access_token) return { ok: false, error: friendly(errText(r)) };
        session = null; setSession(r.json);
        let p = null; try { p = await loadProfile(); } catch (e) { /* offline profile: keep going */ }
        if (!p) {                                          // first sign in on an account without a profile row: use the name given at sign up
          const nm = (r.json.user && r.json.user.user_metadata && r.json.user.user_metadata.name) || "";
          try { await saveProfile({ name: nm }); } catch (e) { session.profile = { name: nm, share_current: true }; save(); }
        }
        return { ok: true };
      } catch (e) { return { ok: false, error: e.kind ? e.message : "Could not reach the server. Check your internet." }; }
    }
    function signOut() { session = null; save(); }

    // ---- the sync "transport": same question/answer shape as the Google Drive server, so sync.js can use it unchanged ----
    function toRows(changes) {
      const rows = [];
      ["qaza", "current"].forEach(k => Object.keys((changes && changes[k]) || {}).forEach(d => { const c = changes[k][d]; rows.push({ kind: k, key: d, value: { m: c.m }, t: c.t }); }));
      const h = (changes && changes.habits) || {};
      Object.keys(h.days || {}).forEach(d => { const c = h.days[d]; rows.push({ kind: "hday", key: d, value: { c: c.c }, t: c.t }); });
      Object.keys(h.defs || {}).forEach(id => { const c = h.defs[id]; rows.push({ kind: "hdef", key: id, value: c, t: c.t }); });
      return rows;
    }
    function fromRows(rows) {
      const rec = { qaza: {}, current: {}, habits: { days: {}, defs: {} } };
      (rows || []).forEach(r => {
        if (r.kind === "qaza" || r.kind === "current") rec[r.kind][r.key] = { m: r.value && r.value.m, t: r.t };
        else if (r.kind === "hday") rec.habits.days[r.key] = { c: (r.value && r.value.c) || [], t: r.t };
        else if (r.kind === "hdef") rec.habits.defs[r.key] = Object.assign({}, r.value, { t: r.t });
      });
      return rec;
    }
    async function transport(body) {
      if (body.action === "ping") { if (!session) throw fail("not signed in", "auth"); return { ok: true }; }
      const out = await rpc("sync", { p_since: Number(body.since) || 0, p_rows: toRows(body.changes) });
      return { ok: true, rev: out.rev, records: fromRows(out.rows), reset: !!out.reset, rejected: 0 };
    }

    // ---- circles ----
    const createCircle = name => rpc("create_circle", { p_name: name });
    const joinCircle = code => rpc("join_circle", { p_code: code });
    const leaveCircle = id => rpc("leave_circle", { p_id: id });
    const myCircles = () => rpc("my_circles");
    const circleRename = (id, name) => rpc("circle_rename", { p_id: id, p_name: name });
    const circleRemoveMember = (id, user) => rpc("circle_remove_member", { p_id: id, p_user: user });
    const circleDelete = id => rpc("circle_delete", { p_id: id });
    const pushSave = (sub, enabled, lead, prayers) => rpc("push_save", { p_endpoint: sub ? sub.endpoint : null, p_p256dh: sub ? sub.p256dh : null, p_auth: sub ? sub.auth : null, p_enabled: !!enabled, p_lead: lead, p_prayers: prayers });
    const pushGet = () => rpc("push_get");
    const pushFiqh = f => rpc("push_set_fiqh", { p_fiqh: f });
    const pushRemove = endpoint => rpc("push_remove", { p_endpoint: endpoint });
    // asks the Supabase function to send a test notification to this account's phones
    async function pushTest() {
      const r = await authed("/functions/v1/prayer-alerts", { method: "POST", body: { test: true } });
      if (r.status === 404) throw fail("The notification function is not set up in Supabase yet (README, Hissa 2).");
      if (!r.ok) throw fail(errText(r));
      return r.json;
    }
    const chatSend = (circle, body) => rpc("chat_send", { p_circle: circle, p_body: body });
    const chatList = circle => rpc("chat_list", { p_circle: circle });
    const chatDelete = id => rpc("chat_delete", { p_id: id });
    const chatLatest = () => rpc("chat_latest");
    const setUsername = u => rpc("set_username", { p: u });
    const friendsOverview = () => rpc("friends_overview");
    const friendRequest = (u, label) => rpc("friend_request", { p_username: u, p_label: label });
    const friendRespond = (id, accept, label) => rpc("friend_respond", { p_id: id, p_accept: accept, p_label: label });
    const friendRemove = id => rpc("friend_remove", { p_id: id });
    const friendLabel = (id, label) => rpc("friend_label", { p_id: id, p_label: label });
    const dmSend = (to, body) => rpc("dm_send", { p_to: to, p_body: body });
    const dmList = who => rpc("dm_list", { p_with: who });
    const dmDelete = id => rpc("dm_delete", { p_id: id });
    const dmLatest = () => rpc("dm_latest");
    const dmLast = () => rpc("dm_last");
    const streakSync = (day, bits) => rpc("streak_sync", { p_day: day, p_bits: bits });
    const streakOverview = () => rpc("streak_overview");
    const pushFriends = on => rpc("push_friends", { p_on: !!on });
    const circleStatus = day => rpc("circle_status", { p_day: day });
    // Tasbeeh library: the same list for everybody (readable even when signed out); only the admin can change it.
    async function tasbeehList() {
      if (session) return rpc("tasbeeh_list");
      const r = await raw("/rest/v1/rpc/tasbeeh_list", { method: "POST", body: {} });
      if (!r.ok) throw fail(errText(r));
      return r.json;
    }
    const tasbeehIsAdmin = async () => session ? (await rpc("tasbeeh_is_admin")) === true : false;
    async function contentList(kind) {
      if (session) return rpc("content_list", { p_kind: kind });
      const r = await raw("/rest/v1/rpc/content_list", { method: "POST", body: { p_kind: kind } });
      if (!r.ok) throw fail(errText(r));
      return r.json;
    }
    const contentSave = (kind, id, data) => rpc("content_save", { p_kind: kind, p_id: id, p: data });
    const contentDelete = (kind, id) => rpc("content_delete", { p_kind: kind, p_id: id });
    const contentReset = (kind, id) => rpc("content_reset", { p_kind: kind, p_id: id });
    const tasbeehSave = item => rpc("tasbeeh_save", { p: item });
    const tasbeehDelete = id => rpc("tasbeeh_delete", { p_id: id });
    const quranGet = () => rpc("quran_get");
    const quranSave = p => rpc("quran_save", { p });
    const settingsGet = () => rpc("settings_get");
    const settingsSave = p => rpc("settings_save", { p });

    load();
    return {
      configured, friendly, signUp, signIn, signOut, refresh, loadProfile, saveProfile, transport,
      createCircle, joinCircle, leaveCircle, myCircles, circleRename, circleRemoveMember, circleDelete, pushSave, pushGet, pushFiqh, pushRemove, pushTest, circleStatus, dmLast, streakSync, streakOverview, pushFriends, contentList, contentSave, contentDelete, contentReset, chatSend, chatList, chatDelete, chatLatest, setUsername, friendsOverview, friendRequest, friendRespond, friendRemove, friendLabel, dmSend, dmList, dmDelete, dmLatest, tasbeehList, tasbeehIsAdmin, tasbeehSave, tasbeehDelete, quranGet, quranSave, settingsGet, settingsSave,
      isSignedIn: () => !!session, getUser: () => (session ? session.user : null), getProfile: () => (session ? session.profile : null)
    };
  }

  return { createCloud, SESSION_KEY, friendly };
});
