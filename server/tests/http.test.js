// End-to-end checks of the HTTP layer that need no database: the security fixes
// must reject requests before any data is touched.
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-that-is-at-least-32-characters-long';
process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:1/unused';
process.env.CLIENT_URL = 'https://thebeyondheaven.com';
process.env.NODE_ENV = 'production';
// Keep test files out of the real uploads folder.
process.env.UPLOADS_DIR = require('node:fs').mkdtempSync(require('node:path').join(require('node:os').tmpdir(), 'bh-uploads-'));

const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');

let server;
let base;

test.before(async () => {
    await new Promise((resolve) => {
        server = app.listen(0, resolve);
    });
    base = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => new Promise((resolve) => server.close(resolve)));

test('anyone can no longer create an admin account', async () => {
    const res = await fetch(`${base}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'x', email: 'x@x.com', password: 'password123', role: 'admin' })
    });
    assert.equal(res.status, 401);
});

test('file uploads require an admin login', async () => {
    const form = new FormData();
    form.append('images', new Blob(['not really an image'], { type: 'image/jpeg' }), 'a.jpg');
    const res = await fetch(`${base}/api/upload`, { method: 'POST', body: form });
    assert.equal(res.status, 401);
});

test('admin-only routes reject forged tokens', async () => {
    const res = await fetch(`${base}/api/bookings`, { headers: { Authorization: 'Bearer forged.token.value' } });
    assert.equal(res.status, 401);
});

test('www visitors pass CORS, other sites do not', async () => {
    const www = await fetch(`${base}/api/health`, { headers: { Origin: 'https://www.thebeyondheaven.com' } });
    assert.equal(www.headers.get('access-control-allow-origin'), 'https://www.thebeyondheaven.com');

    const evil = await fetch(`${base}/api/health`, { headers: { Origin: 'https://evil.example' } });
    assert.equal(evil.headers.get('access-control-allow-origin'), null);
});

test('API responses are never cached', async () => {
    const res = await fetch(`${base}/api/health`);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.equal(res.headers.get('x-powered-by'), null);
});

test('malformed input gets a 400, not a crash', async () => {
    const res = await fetch(`${base}/api/bookings/check-availability`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomId: { $gt: '' }, checkIn: 'null', checkOut: 'null' })
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.success, false);
});

test('image variants only accept known widths and safe file names', async () => {
    assert.equal((await fetch(`${base}/uploads/_v/999/a.jpg.webp`)).status, 404);
    assert.equal((await fetch(`${base}/uploads/_v/800/..%2F..%2Fserver.js.webp`)).status, 404);
    assert.equal((await fetch(`${base}/uploads/_v/800/missing-file.jpg.webp`)).status, 404);
});

test('unknown API routes return JSON 404', async () => {
    const res = await fetch(`${base}/api/does-not-exist`);
    assert.equal(res.status, 404);
    assert.equal((await res.json()).success, false);
});
