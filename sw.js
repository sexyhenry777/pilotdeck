/* PilotDeck Web Push Service Worker */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

function parsePayload(event) {
  try {
    return event.data ? event.data.json() : {};
  } catch {
    return {};
  }
}

function safePath(value) {
  if (typeof value !== 'string' || value.length > 200) return '/approvals';
  if (!/^\/(?!\/)[A-Za-z0-9\-._~/?=&%#]*$/.test(value)) return '/approvals';
  return value;
}

self.addEventListener('push', (event) => {
  const payload = parsePayload(event);
  const title = typeof payload.title === 'string' && payload.title ? payload.title : 'PilotDeck';
  const options = {
    body: typeof payload.body === 'string' ? payload.body : '',
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png',
    tag: typeof payload.type === 'string' ? payload.type : 'pilotdeck-alert',
    renotify: true,
    data: { url: safePath(payload.url) },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const path = safePath(event.notification.data && event.notification.data.url);
  const scopeUrl = self.registration.scope;
  const target = new URL(path.replace(/^\//, ''), scopeUrl).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if (client.url.startsWith(scopeUrl) && 'focus' in client) {
          return client.focus().then(() => ('navigate' in client ? client.navigate(target) : undefined));
        }
      }
      return self.clients.openWindow(target);
    }),
  );
});
