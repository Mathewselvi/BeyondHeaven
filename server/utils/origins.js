// Works out which browser origins may call the API.
//
// CLIENT_URL may hold one URL or a comma-separated list. The www / non-www twin
// of every entry is allowed automatically, so a visitor who types
// www.thebeyondheaven.com is not silently blocked by CORS.

const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

function normalise(origin) {
    return String(origin || '').trim().replace(/\/+$/, '').toLowerCase();
}

function buildAllowedOrigins(clientUrl = '') {
    const allowed = new Set();
    for (const entry of String(clientUrl).split(',').map(normalise).filter(Boolean)) {
        allowed.add(entry);
        try {
            const url = new URL(entry);
            if (LOCAL_ORIGIN.test(entry) || /^\d+\.\d+\.\d+\.\d+$/.test(url.hostname)) continue;
            const twinHost = url.hostname.startsWith('www.') ? url.hostname.slice(4) : `www.${url.hostname}`;
            allowed.add(`${url.protocol}//${twinHost}${url.port ? `:${url.port}` : ''}`);
        } catch {
            // Ignore malformed entries rather than crash on boot.
        }
    }
    return allowed;
}

/**
 * @param {Set<string>} allowed
 * @param {{ allowLocalhost?: boolean }} options
 */
function createOriginChecker(allowed, { allowLocalhost = false } = {}) {
    return (origin) => {
        if (!origin) return false;
        const value = normalise(origin);
        if (allowed.has(value)) return true;
        return allowLocalhost && LOCAL_ORIGIN.test(value);
    };
}

module.exports = { buildAllowedOrigins, createOriginChecker };
