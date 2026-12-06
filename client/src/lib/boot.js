// Start-up housekeeping that runs before the app renders.

/**
 * Reload the page once per browser tab session for a given reason. Returns false
 * if that already happened, so a persistent problem can never cause a reload loop.
 */
export function reloadOnce(reason) {
    const key = `bh-reloaded:${reason}`;
    try {
        if (sessionStorage.getItem(key)) return false;
        sessionStorage.setItem(key, String(Date.now()));
    } catch {
        return false;
    }
    window.location.reload();
    return true;
}

/**
 * The previous version of the site installed a service worker (PWA) that kept
 * serving an old copy of the site after every update; data only appeared after a
 * hard refresh. Remove it and its caches. (public/sw.js does the same for visitors
 * whose old service worker is still in charge of the page.)
 */
export function removeLegacyServiceWorker() {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.getRegistrations()
        .then((registrations) => Promise.all(registrations.map((r) => r.unregister())))
        .catch(() => {});
    // The site no longer uses Cache Storage at all, so anything there is left over.
    if (typeof caches !== 'undefined') {
        caches.keys()
            .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
            .catch(() => {});
    }
}

/** If a deploy removed a code file this page needs, load the new version once. */
export function reloadOnStaleChunks() {
    window.addEventListener('vite:preloadError', (event) => {
        if (reloadOnce('preload-error')) event.preventDefault();
    });
}
