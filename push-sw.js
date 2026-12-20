// PowerNest pop-up alerts (web push). Separate from sw.js so the app cache is untouched.
var PUSH_URL = "https://powernest-push.fmburu744.workers.dev";

self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

var MESSAGES = {
  low:  { title: 'PowerNest: Low KPLC Units', body: 'Your units are running low. Top up soon.', tag: 'pn-low' },
  crit: { title: 'PowerNest: Units almost finished!', body: 'Less than 1 unit left. Top up now.', tag: 'pn-crit' },
  test: { title: 'PowerNest test', body: 'Pop-up alerts are working.', tag: 'pn-test' }
};

function pickLevel() {
  return self.registration.pushManager.getSubscription().then(function (sub) {
    if (!sub) return 'low';
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(sub.endpoint)).then(function (d) {
      var id = 's:' + Array.from(new Uint8Array(d)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('').slice(0, 40);
      return fetch(PUSH_URL + '/which?id=' + id).then(function (r) { return r.json(); }).then(function (j) { return j.level || 'low'; });
    });
  }).catch(function () { return 'low'; });
}

self.addEventListener('push', function (e) {
  e.waitUntil(pickLevel().then(function (level) {
    var m = MESSAGES[level] || MESSAGES.low;
    return self.registration.showNotification(m.title, {
      body: m.body, tag: m.tag, renotify: true,
      vibrate: level === 'crit' ? [300, 150, 300, 150, 300] : [200, 100, 200],
      requireInteraction: level === 'crit',
      icon: 'icon-192.png', badge: 'icon-192.png'
    });
  }));
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var home = new URL('./', self.location.href).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) { if ('focus' in list[i]) return list[i].focus(); }
    return self.clients.openWindow(home);
  }));
});
