self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let payload = {
    title: 'Helpdesk TI',
    body: 'Há uma nova atualização no seu chamado.',
    url: '/',
    tag: 'helpdesk-ti-update',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = {
        title: parsed.title || payload.title,
        body: parsed.body || payload.body,
        url: parsed.url || payload.url,
        tag: parsed.tag || payload.tag,
      };
    } catch {
      const text = event.data.text();
      if (text) {
        payload.body = text;
      }
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/icon-192x192.png',
      badge: '/icon-192x192.png',
      tag: payload.tag,
      renotify: true,
      data: {
        url: payload.url,
      },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const relativeUrl =
    (event.notification.data && event.notification.data.url) || '/';
  const targetUrl = new URL(relativeUrl, self.location.origin).href;

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url.startsWith(self.location.origin)) {
            if ('navigate' in client) {
              return client.navigate(targetUrl).then((navigated) => {
                if (navigated && 'focus' in navigated) {
                  return navigated.focus();
                }
                return client.focus();
              });
            }
            if ('focus' in client) {
              return client.focus();
            }
          }
        }
        return self.clients.openWindow(targetUrl);
      })
  );
});
