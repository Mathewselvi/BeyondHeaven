// Beyond Heaven no longer uses a service worker.
//
// An earlier version of the site installed one (a "PWA") that kept serving an
// outdated copy of the site after every update, so new content only appeared
// after a hard refresh. Browsers check this file for updates, so replacing it
// with this version removes the old worker from every visitor's browser:
// it deletes its caches, refreshes the cached pages, unregisters itself and
// reloads open tabs once so they show the live site.

let replacingOldWorker = false;

self.addEventListener('install', (event) => {
    // An existing active worker means this is the upgrade from the old PWA.
    replacingOldWorker = Boolean(self.registration.active);
    event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));

        const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        const urls = new Set([new URL('/', self.location.origin).href, ...windows.map((w) => w.url)]);

        // Replace stale copies in the browser's HTTP cache with the live pages.
        await Promise.all([...urls].map((url) => fetch(url, { cache: 'reload', credentials: 'same-origin' }).catch(() => null)));

        await self.registration.unregister();

        // Reload tabs the old worker was controlling, exactly once.
        if (replacingOldWorker) {
            await Promise.all(windows.map((client) => client.navigate(client.url).catch(() => null)));
        }
    })());
});
