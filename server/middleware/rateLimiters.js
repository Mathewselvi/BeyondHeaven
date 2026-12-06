const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const common = {
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests. Please wait a few minutes and try again.' }
};

// All API traffic. Images under /uploads are not counted.
exports.apiLimiter = rateLimit({
    ...common,
    windowMs: 15 * 60 * 1000,
    limit: Number(process.env.RATE_LIMIT_API) || 1000
});

// Brute-force protection for the admin login: only failed attempts count,
// tracked per IP and email so one account cannot be guessed at.
exports.loginLimiter = rateLimit({
    ...common,
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${String(req.body?.email || '').toLowerCase()}`,
    message: { success: false, message: 'Too many failed login attempts. Please try again in 15 minutes.' }
});

// Public booking requests.
exports.bookingLimiter = rateLimit({
    ...common,
    windowMs: 60 * 60 * 1000,
    limit: 15,
    // Logged-in admins entering walk-in / phone reservations are not limited.
    skip: (req) => req.user?.role === 'admin',
    message: { success: false, message: 'Too many booking requests from this network. Please call or WhatsApp us instead.' }
});

// Availability checks happen as guests change dates.
exports.availabilityLimiter = rateLimit({
    ...common,
    windowMs: 15 * 60 * 1000,
    limit: 300
});

// Contact form.
exports.messageLimiter = rateLimit({
    ...common,
    windowMs: 60 * 60 * 1000,
    limit: 8,
    message: { success: false, message: 'Too many messages from this network. Please try again later or call us.' }
});
