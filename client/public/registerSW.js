// Old copies of the site that a browser kept in its cache still load this file.
// It used to install a service worker that served outdated pages. Now it removes
// any service worker, refreshes the cached page and reloads once so the visitor
// sees the current site. Current pages do not load this file at all.
(function () {
    var KEY = 'bh-legacy-cleanup';
    try {
        if (sessionStorage.getItem(KEY)) return;
        sessionStorage.setItem(KEY, '1');
    } catch {
        return;
    }

    var tasks = [];
    if ('serviceWorker' in navigator) {
        tasks.push(navigator.serviceWorker.getRegistrations().then(function (regs) {
            return Promise.all(regs.map(function (r) { return r.unregister(); }));
        }));
    }
    if (window.caches) {
        tasks.push(caches.keys().then(function (keys) {
            return Promise.all(keys.map(function (k) { return caches.delete(k); }));
        }));
    }
    tasks.push(fetch(location.href, { cache: 'reload', credentials: 'same-origin' }));

    Promise.all(tasks.map(function (t) { return t.catch(function () {}); })).then(function () {
        location.reload();
    });
})();
