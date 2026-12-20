/* Language of the app's menus and labels: English / Roman Urdu / Urdu.
   Only the interface is translated. Ayat, hadith, duas, tasbeeh text and everything the app shows as "content" is never touched:
   a text is changed only when it is EXACTLY one of the known interface phrases in i18n-data.js (rows of [English, Roman Urdu, Urdu, ...other spellings]). */
(function (root) {
  "use strict";
  var KEY = "qaza-salah-lang-v1", LANGS = ["en", "ru", "ur"], lang = "en";
  try { var v = root.localStorage.getItem(KEY); if (LANGS.indexOf(v) >= 0) lang = v; } catch (e) { /* English */ }
  var norm = function (s) { return String(s).replace(/\s+/g, " ").trim(); };
  var ROWS = [], IDX = Object.create(null), PATS = [];
  function esc(s) { return s.replace(/[.*+?^$()|[\]\\]/g, "\\$&"); }
  var NUM = "(\\d[\\d,.:]*[a-zA-Z%]*(?: \\d+[a-z]+)*)";   // {#0}: a number or a time like 8h 42m 05s
  function addRow(r) {
    var i = ROWS.length; ROWS.push(r);
    for (var k = 0; k < r.length; k++) {
      var s = r[k]; if (!s || k === 2) continue; s = norm(s).toLowerCase();   // the Urdu column is only an output, never a phrase to look for
      if (/\{#?\d\}/.test(s)) {
        var names = [], re = "^" + esc(s).replace(/\\?\{(#?)(\d)\\?\}/g, function (m, h, d) { names.push(+d); return h ? NUM : "(.+?)"; }) + "$";
        PATS.push({ re: new RegExp(re, "i"), names: names, row: i });
      } else if (!(s in IDX)) IDX[s] = i;
    }
  }
  function load(rows) { for (var i = 0; i < rows.length; i++) addRow(rows[i]); }
  var col = function () { return lang === "en" ? 0 : lang === "ru" ? 1 : 2; };
  // translate one phrase (keeps spaces at both ends); unknown text is returned unchanged
  function t(src) {
    if (src == null) return src; var s = String(src), n = norm(s); if (!n) return s;
    var low = n.toLowerCase(), i = IDX[low], row, args;
    if (i === undefined) {
      for (var p = 0; p < PATS.length; p++) { var m = PATS[p].re.exec(n); if (m) { row = ROWS[PATS[p].row]; args = []; for (var q = 0; q < PATS[p].names.length; q++) args[PATS[p].names[q]] = m[q + 1]; break; } }
      if (!row) return s;
    } else row = ROWS[i];
    var out = row[col()] || row[0]; if (!out) return s;
    if (args) out = out.replace(/\{#?(\d)\}/g, function (m, d) { return args[+d] === undefined ? m : t(args[+d]); });
    // a phrase written in CAPITALS stays in capitals (the small headings)
    if (lang !== "ur" && n.length > 2 && n === n.toUpperCase() && /[A-Z]/.test(n)) out = out.toUpperCase();
    var lead = /^\s*/.exec(s)[0], trail = /\s*$/.exec(s)[0]; return lead + out + trail;
  }
  // ---- DOM ----
  var ORIG = new WeakMap(), SET = new WeakMap(), ATTRS = ["placeholder", "aria-label", "title"];
  function skip(el) { return !el || !el.closest || !!el.closest('[data-nt],[lang="ar"],script,style,textarea,input[type=text],.nt'); }
  function fixText(node) {
    var cur = node.nodeValue, o = ORIG.get(node);
    if (o === undefined || SET.get(node) !== cur) { o = cur; ORIG.set(node, o); }
    if (skip(node.parentElement)) { if (cur !== o) { node.nodeValue = o; } SET.set(node, o); return; }
    var tr = t(o); SET.set(node, tr); if (tr !== cur) node.nodeValue = tr;
  }
  function fixEl(el) {
    if (!el.getAttribute) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i], v = el.getAttribute(a); if (v === null) continue;
      var k = "data-i18n-o-" + a, o = el.getAttribute(k), last = el.__i18nLast ? el.__i18nLast[a] : undefined;
      if (o === null || last !== v) { o = v; el.setAttribute(k, o); }
      var tr = skip(el) ? o : t(o); if (!el.__i18nLast) el.__i18nLast = {}; el.__i18nLast[a] = tr; if (tr !== v) el.setAttribute(a, tr);
    }
  }
  function walk(rootNode) {
    if (rootNode.nodeType === 3) { fixText(rootNode); return; }
    if (rootNode.nodeType !== 1) return;
    if (rootNode.tagName === "SCRIPT" || rootNode.tagName === "STYLE") return;
    fixEl(rootNode);
    var w = document.createTreeWalker(rootNode, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null), n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) { if (n.parentElement && (n.parentElement.tagName === "SCRIPT" || n.parentElement.tagName === "STYLE")) continue; fixText(n); } else fixEl(n); }
  }
  var pending = [], timer = 0, listeners = [];
  function flush() { timer = 0; var list = pending; pending = []; busy = true; try { for (var i = 0; i < list.length; i++) { var n = list[i]; if (n.isConnected !== false) walk(n); } } finally { busy = false; } }
  var busy = false;
  function queue(n) { pending.push(n); if (!timer) timer = root.requestAnimationFrame ? root.requestAnimationFrame(flush) : root.setTimeout(flush, 16); }
  function start() {
    document.documentElement.setAttribute("data-lang", lang);
    walk(document.body);
    new MutationObserver(function (ms) {
      if (busy) return;
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i];
        if (m.type === "childList") { for (var j = 0; j < m.addedNodes.length; j++) queue(m.addedNodes[j]); }
        else if (m.type === "characterData") queue(m.target);
        else if (m.type === "attributes") { if (ATTRS.indexOf(m.attributeName) >= 0) queue(m.target); }
      }
    }).observe(document.body, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ATTRS });
  }
  function setLang(l) {
    if (LANGS.indexOf(l) < 0 || l === lang) return; lang = l;
    try { root.localStorage.setItem(KEY, l); } catch (e) { /* ignore */ }
    document.documentElement.setAttribute("data-lang", lang);
    walk(document.body); listeners.forEach(function (f) { try { f(lang); } catch (e) { /* ignore */ } });
  }
  var api = { t: t, load: load, getLang: function () { return lang; }, setLang: setLang, onChange: function (f) { listeners.push(f); }, start: start, _rows: ROWS };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.I18N = api;
})(typeof window !== "undefined" ? window : globalThis);
