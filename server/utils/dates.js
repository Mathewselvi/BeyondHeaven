// Booking dates are calendar days. They are stored as UTC midnight so that the
// server's own time zone can never shift a stay by a day.

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Normalise a date-like value ("2026-12-01", an ISO string or a Date) to UTC
 * midnight of that calendar day. Returns null when the value is not a valid date.
 */
function toUtcDay(value) {
    if (value === null || value === undefined || value === '') return null;

    if (typeof value === 'string') {
        const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
        if (match) {
            const [, y, m, d] = match.map(Number);
            const date = new Date(Date.UTC(y, m - 1, d));
            // Reject impossible dates such as 2026-02-31 which Date would roll over.
            if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
            return date;
        }
    }

    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/** Number of nights between two UTC days (check-out day is not a night). */
function nightsBetween(start, end) {
    if (!start || !end) return 0;
    return Math.round((end.getTime() - start.getTime()) / MS_PER_DAY);
}

function addDays(date, days) {
    return new Date(date.getTime() + days * MS_PER_DAY);
}

/** "YYYY-MM-DD" for a UTC day. */
function toIsoDay(date) {
    return date ? date.toISOString().slice(0, 10) : '';
}

/** Today's date as a UTC day. */
function todayUtc(now = new Date()) {
    return toUtcDay(now);
}

/**
 * Does a stay [checkIn, checkOut) overlap an admin block that covers the nights
 * from `block.from` to `block.to` inclusive?
 */
function overlapsBlock(checkIn, checkOut, block) {
    const blockStart = toUtcDay(block?.from);
    const blockEnd = toUtcDay(block?.to);
    if (!blockStart || !blockEnd) return false;
    const blockEndExclusive = addDays(blockEnd, 1);
    return checkIn < blockEndExclusive && checkOut > blockStart;
}

function isBlocked(room, checkIn, checkOut) {
    return (room?.unavailableDates || []).some((block) => overlapsBlock(checkIn, checkOut, block));
}

module.exports = {
    MS_PER_DAY,
    toUtcDay,
    nightsBetween,
    addDays,
    toIsoDay,
    todayUtc,
    overlapsBlock,
    isBlocked
};
