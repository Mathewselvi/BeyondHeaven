// Small date and money helpers. Stay dates are calendar days written as "YYYY-MM-DD".

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Is `value` a real calendar day in YYYY-MM-DD form? */
export function isIsoDay(value) {
    if (typeof value !== 'string' || !ISO_DAY.test(value)) return false;
    const [y, m, d] = value.split('-').map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

const toUtc = (iso) => {
    const [y, m, d] = iso.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
};

/** Today in the visitor's own time zone, as YYYY-MM-DD. */
export function todayIso(now = new Date()) {
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export function addDaysIso(iso, days) {
    if (!isIsoDay(iso)) return '';
    return new Date(toUtc(iso) + days * MS_PER_DAY).toISOString().slice(0, 10);
}

/** Nights between two YYYY-MM-DD days, 0 if either is missing or invalid. */
export function nightsBetween(checkIn, checkOut) {
    if (!isIsoDay(checkIn) || !isIsoDay(checkOut)) return 0;
    return Math.max(0, Math.round((toUtc(checkOut) - toUtc(checkIn)) / MS_PER_DAY));
}

/** "Tue, 1 Dec 2026" for a YYYY-MM-DD day or a stored booking date. */
export function formatDay(value, options = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) {
    if (!value) return '';
    const date = isIsoDay(value) ? new Date(toUtc(value)) : new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('en-IN', { ...options, timeZone: 'UTC' });
}

/** YYYY-MM-DD of a stored booking date (stored as UTC midnight). */
export function toIsoDay(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

export function formatInr(amount) {
    const value = Number(amount);
    if (!Number.isFinite(value)) return '₹0';
    return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}
