/* Offline support. Tries the network first (so updates arrive), falls back to the saved copy when offline. */
const CACHE = "qaza-salah-v7-14-2";
const FILES = ["./", "index.html", "styles.css", "core.js", "habits.js", "prayertimes.js", "i18n.js", "i18n-data.js", "insights.js", "quran.js", "sync.js", "config.js", "cloud.js", "app.js", "sunrise.js", "th-base.js", "th-oasis.js", "th-masbaha.js", "th-shore.js", "th-flat.js", "th-registry.js", "manifest.webmanifest",
  "icon-192.png", "icon-512.png", "splash-bg.jpg", "apple-touch-icon.png", "splash-1290x2796.png", "quran-meta.json", "ayah-of-day.json", "hadith.json", "kids-duas.json", "azkaar.json", "asma.json", "kaaba-circle.webp", "drop1.mp3", "drop2.mp3", "drop3.mp3", "allahu-akbar.mp3", "seerah-index.json", "learn.json", "cover-surah.svg", "cover-para.svg", "amiri-arabic-400.woff2", "noto-nastaliq-urdu-400.woff2", "amiri-arabic-700.woff2"];
self.addEventListener("install", e => {
  // each file on its own: if one is missing, the others are still saved
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request, { cache: "no-cache" }).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then(r => r || caches.match("index.html")))
  );
});

// Prayer-time notifications sent by the Supabase function
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (err) { d = {}; }
  e.waitUntil(self.registration.showNotification(d.title || "Sirat-e-Mustaqeem", { body: d.body || "", tag: d.tag || "salah", icon: "icon-192.png", badge: "icon-192.png", renotify: true, vibrate: [300, 150, 300], data: { azan: !!d.azan } }));
});
self.addEventListener("notificationclick", e => {
  const azan = !!(e.notification.data && e.notification.data.azan);
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    for (const c of list) { if ("focus" in c) { if (azan) c.postMessage({ type: "azan" }); return c.focus(); } }
    return self.clients.openWindow(azan ? "./index.html?azan=1" : "./index.html");
  }));
});
