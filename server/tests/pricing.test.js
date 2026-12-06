const test = require('node:test');
const assert = require('node:assert/strict');
const { quoteStay } = require('../utils/pricing');
const { toUtcDay, nightsBetween, overlapsBlock, isBlocked } = require('../utils/dates');

const room = { price: 5000, priceEP: 4000, priceMAP: 6500, priceExtraBed: 1200 };

test('toUtcDay parses calendar days at UTC midnight and rejects impossible dates', () => {
    assert.equal(toUtcDay('2026-12-01').toISOString(), '2026-12-01T00:00:00.000Z');
    assert.equal(toUtcDay('2026-02-31'), null);
    assert.equal(toUtcDay('null'), null);
    assert.equal(toUtcDay(''), null);
    assert.equal(toUtcDay('2026-12-01T18:30:00.000Z').toISOString(), '2026-12-01T00:00:00.000Z');
});

test('nightsBetween counts nights, not days', () => {
    assert.equal(nightsBetween(toUtcDay('2026-12-01'), toUtcDay('2026-12-04')), 3);
    assert.equal(nightsBetween(toUtcDay('2026-12-01'), toUtcDay('2026-12-01')), 0);
    // Across a month and a year boundary.
    assert.equal(nightsBetween(toUtcDay('2026-12-30'), toUtcDay('2027-01-02')), 3);
});

test('quoteStay prices each meal plan per night', () => {
    const args = { room, checkIn: '2026-12-01', checkOut: '2026-12-03' };
    assert.equal(quoteStay({ ...args, mealPlan: 'CP' }).total, 10000);
    assert.equal(quoteStay({ ...args, mealPlan: 'EP' }).total, 8000);
    assert.equal(quoteStay({ ...args, mealPlan: 'MAP' }).total, 13000);
    assert.equal(quoteStay({ ...args, mealPlan: 'bogus' }).total, 10000);
});

test('quoteStay adds extra beds for every night', () => {
    const quote = quoteStay({ room, checkIn: '2026-12-01', checkOut: '2026-12-04', mealPlan: 'CP', extraBeds: 1 });
    assert.equal(quote.nights, 3);
    assert.equal(quote.total, 3 * (5000 + 1200));
});

test('quoteStay falls back to the CP price when a meal-plan price is missing', () => {
    const quote = quoteStay({ room: { price: 3000 }, checkIn: '2026-12-01', checkOut: '2026-12-02', mealPlan: 'MAP' });
    assert.equal(quote.total, 3000);
});

test('special rates apply only to their own meal plan and dates', () => {
    const seasonal = {
        ...room,
        specialPrices: [{ startDate: '2026-12-24', endDate: '2026-12-25', price: 9000, priceMAP: 11000 }]
    };
    // 23rd normal, 24th + 25th special.
    const cp = quoteStay({ room: seasonal, checkIn: '2026-12-23', checkOut: '2026-12-26', mealPlan: 'CP' });
    assert.equal(cp.total, 5000 + 9000 + 9000);
    // EP has no special price, so it must NOT pick up the CP special price.
    const ep = quoteStay({ room: seasonal, checkIn: '2026-12-23', checkOut: '2026-12-26', mealPlan: 'EP' });
    assert.equal(ep.total, 3 * 4000);
});

test('a stay ending on the first blocked night is not blocked', () => {
    const block = { from: '2026-12-10', to: '2026-12-12' };
    assert.equal(overlapsBlock(toUtcDay('2026-12-08'), toUtcDay('2026-12-10'), block), false);
    assert.equal(overlapsBlock(toUtcDay('2026-12-09'), toUtcDay('2026-12-11'), block), true);
    // The last blocked night (12th) is blocked; checking in on the 13th is fine.
    assert.equal(overlapsBlock(toUtcDay('2026-12-12'), toUtcDay('2026-12-13'), block), true);
    assert.equal(overlapsBlock(toUtcDay('2026-12-13'), toUtcDay('2026-12-15'), block), false);
    assert.equal(isBlocked({ unavailableDates: [block] }, toUtcDay('2026-12-11'), toUtcDay('2026-12-12')), true);
    assert.equal(isBlocked({}, toUtcDay('2026-12-11'), toUtcDay('2026-12-12')), false);
});
