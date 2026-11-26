const test = require('node:test');
const assert = require('node:assert/strict');
const { buildAllowedOrigins, createOriginChecker } = require('../utils/origins');
const { escapeRegex, pick, isValidObjectId } = require('../utils/helpers');
const { mediaUrl, calendarDay } = require('../utils/schemas');

test('CORS allows the www and non-www versions of the site', () => {
    const allowed = buildAllowedOrigins('https://thebeyondheaven.com');
    const check = createOriginChecker(allowed);
    assert.equal(check('https://thebeyondheaven.com'), true);
    assert.equal(check('https://www.thebeyondheaven.com'), true);
    assert.equal(check('https://WWW.thebeyondheaven.com/'), true);
    assert.equal(check('https://evil.com'), false);
    assert.equal(check('https://thebeyondheaven.com.evil.com'), false);
    assert.equal(check('http://localhost:5173'), false);
    assert.equal(check(undefined), false);
});

test('CORS accepts a comma separated list and localhost only when enabled', () => {
    const allowed = buildAllowedOrigins('https://a.example, http://localhost:5173');
    assert.equal(createOriginChecker(allowed)('https://www.a.example'), true);
    assert.equal(createOriginChecker(allowed)('http://localhost:5174'), false);
    assert.equal(createOriginChecker(allowed, { allowLocalhost: true })('http://localhost:5174'), true);
});

test('escapeRegex neutralises regex syntax from search boxes', () => {
    const pattern = new RegExp(escapeRegex('(a+)+$'), 'i');
    assert.equal(pattern.test('x(a+)+$y'), true);
    assert.equal(pattern.test('aaaa'), false);
});

test('pick only copies allowed keys', () => {
    assert.deepEqual(pick({ name: 'x', role: 'admin', __proto__: { y: 1 } }, ['name']), { name: 'x' });
    assert.deepEqual(pick(null, ['name']), {});
});

test('isValidObjectId rejects objects and junk', () => {
    assert.equal(isValidObjectId('65f1c2a9b4d3e2f1a0b9c8d7'), true);
    assert.equal(isValidObjectId('not-an-id'), false);
    assert.equal(isValidObjectId({ $gt: '' }), false);
    assert.equal(isValidObjectId('aaaaaaaaaaaa'), false); // 12-char strings are not accepted as ids
});

test('media URLs cannot be javascript: or data: links', () => {
    assert.equal(mediaUrl.validate('/uploads/images-1.webp').error, undefined);
    assert.equal(mediaUrl.validate('https://images.unsplash.com/photo-1').error, undefined);
    assert.ok(mediaUrl.validate('javascript:alert(1)').error);
    assert.ok(mediaUrl.validate('data:text/html;base64,xx').error);
    assert.ok(mediaUrl.validate('/uploads/../.env').error);
    assert.ok(mediaUrl.validate('/uploads/a/../../server.js').error);
});

test('calendarDay converts valid days and rejects "null"', () => {
    assert.equal(calendarDay.validate('2026-12-01').value.toISOString(), '2026-12-01T00:00:00.000Z');
    assert.ok(calendarDay.validate('null').error);
});
