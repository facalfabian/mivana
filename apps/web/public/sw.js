// Service Worker für Web Push (Mivana)
// Zeigt nur neutrale Texte – keine Trinkmengen/Gewichte.

self.addEventListener('push', (event) => {
  let payload = { title: 'Mivana', body: 'Zeit für die nächste Mahlzeit.' };
  try {
    if (event.data) payload = { ...payload, ...event.data.json() };
  } catch {
    // Fallback auf Standardtext
  }
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: (payload.data && payload.data.type) || 'feeding_reminder',
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) return client.focus();
      }
      return self.clients.openWindow('/uebersicht');
    }),
  );
});
