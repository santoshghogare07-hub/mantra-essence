self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(clients.claim()));

self.addEventListener('push', event => {
    if (!event.data) return;
    var d = {};
    try { d = event.data.json(); } catch (e) {}
    var title = (d.notification && d.notification.title) || (d.data && d.data.title) || 'New Notification';
    var body = (d.notification && d.notification.body) || (d.data && d.data.body) || '';
    event.waitUntil(
        self.registration.showNotification(title, { body: body, icon: '/pwa-192x192.png' })
    );
});
