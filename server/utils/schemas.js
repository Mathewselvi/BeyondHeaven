const Joi = require('joi');
const { toUtcDay } = require('./dates');
const { isValidObjectId } = require('./helpers');

/** A MongoDB id (24 hex characters). */
const objectId = Joi.string().trim().custom((value, helpers) => (
    isValidObjectId(value) ? value : helpers.message('{{#label}} is not a valid id')
), 'ObjectId');

/** A calendar day ("2026-12-01" or an ISO date), converted to a UTC-midnight Date. */
const calendarDay = Joi.any().custom((value, helpers) => {
    const day = toUtcDay(value);
    return day || helpers.message('{{#label}} must be a valid date');
}, 'calendar day');

/**
 * A link to an uploaded file or an external image. Blocks javascript: and data: URLs.
 * http:// is still accepted because some older records store absolute upload URLs.
 */
const mediaUrl = Joi.string().trim().max(500).pattern(/^(\/uploads\/(?!.*\.\.)[\w./-]+|https?:\/\/[^\s"'<>]+)$/)
    .messages({ 'string.pattern.base': '{{#label}} must be an uploaded file or a web URL' });

module.exports = { objectId, calendarDay, mediaUrl };
