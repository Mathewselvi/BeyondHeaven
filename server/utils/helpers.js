const mongoose = require('mongoose');

/** Escape user input before using it inside a RegExp (prevents ReDoS / regex injection). */
function escapeRegex(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Copy only the listed keys that are actually present on `source`. */
function pick(source, keys) {
    const out = {};
    if (!source || typeof source !== 'object') return out;
    for (const key of keys) {
        if (Object.prototype.hasOwnProperty.call(source, key) && source[key] !== undefined) {
            out[key] = source[key];
        }
    }
    return out;
}

function isValidObjectId(id) {
    return typeof id === 'string' && mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === id;
}

/** Error with an HTTP status, understood by the central error handler. */
class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

module.exports = { escapeRegex, pick, isValidObjectId, HttpError };
