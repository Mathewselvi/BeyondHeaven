const jwt = require('jsonwebtoken');
const User = require('../models/User');

function readBearerToken(req) {
    const header = req.headers.authorization;
    if (typeof header === 'string' && header.startsWith('Bearer ')) {
        return header.slice(7).trim();
    }
    return null;
}

async function resolveUser(token) {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    // Always load the user: a deleted account or a changed role takes effect immediately.
    const user = await User.findById(decoded.id).lean();
    if (!user) return null;
    // Tokens issued before the last password change are no longer valid.
    if (user.passwordChangedAt && decoded.iat * 1000 < new Date(user.passwordChangedAt).getTime() - 1000) {
        return null;
    }
    return { id: String(user._id), _id: user._id, name: user.name, email: user.email, role: user.role };
}

// Require a valid login.
exports.protect = async (req, res, next) => {
    const token = readBearerToken(req);
    if (!token) {
        return res.status(401).json({ success: false, message: 'Not authorized to access this route' });
    }
    try {
        const user = await resolveUser(token);
        if (!user) {
            return res.status(401).json({ success: false, message: 'Your session has expired. Please log in again.' });
        }
        req.user = user;
        return next();
    } catch {
        return res.status(401).json({ success: false, message: 'Your session has expired. Please log in again.' });
    }
};

// Attach the user when a valid token is present, but never reject the request.
// Used on public routes that show extra detail to admins.
exports.optionalAuth = async (req, res, next) => {
    const token = readBearerToken(req);
    if (!token) return next();
    try {
        const user = await resolveUser(token);
        if (user) req.user = user;
    } catch {
        // Invalid or expired token: treat as an anonymous visitor.
    }
    return next();
};

// Grant access to specific roles. Must run after `protect`.
exports.authorize = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
        return res.status(403).json({ success: false, message: 'You do not have permission to do this' });
    }
    return next();
};

exports.isAdmin = (req) => req.user?.role === 'admin';
