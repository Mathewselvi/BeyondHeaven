require('dotenv').config({ quiet: true });

const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const multer = require('multer');

const { buildAllowedOrigins, createOriginChecker } = require('./utils/origins');
const { apiLimiter } = require('./middleware/rateLimiters');
const { UPLOADS_DIR, getVariant } = require('./utils/images');

const isProduction = process.env.NODE_ENV === 'production';

for (const key of ['MONGO_URI', 'JWT_SECRET']) {
    if (!process.env[key]) {
        console.error(`[config] Missing required environment variable ${key}. See server/.env.`);
        process.exit(1);
    }
}
if (process.env.JWT_SECRET.length < 32) {
    console.warn('[config] JWT_SECRET should be at least 32 random characters.');
}

const app = express();

// Requests reach Node through Hostinger's CDN / proxy. Set TRUST_PROXY to the number
// of proxies in front of the app so rate limiting sees the visitor's real IP.
app.set('trust proxy', Number(process.env.TRUST_PROXY ?? 1));
app.disable('x-powered-by');

// ---------------------------------------------------------------------------
// CORS. CLIENT_URL may be a comma-separated list; www / non-www twins are
// allowed automatically.
// ---------------------------------------------------------------------------
const allowedOrigins = buildAllowedOrigins(process.env.CLIENT_URL || 'http://localhost:5173');
const isAllowedOrigin = createOriginChecker(allowedOrigins, {
    allowLocalhost: !isProduction && /localhost|127\.0\.0\.1/.test(process.env.CLIENT_URL || 'localhost')
});

app.use((req, res, next) => {
    const origin = req.headers.origin;
    res.vary('Origin');
    if (origin && isAllowedOrigin(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
        res.setHeader('Access-Control-Max-Age', '600');
    }
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    return next();
});

// Security headers. Images and videos are embedded by the website on another
// origin, so they must be loadable cross-origin.
app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'none'"],
            imgSrc: ["'self'", 'data:'],
            mediaSrc: ["'self'"],
            frameAncestors: ["'none'"]
        }
    }
}));

app.use(compression());
app.use(morgan(isProduction ? 'tiny' : 'dev', {
    // Image requests would drown out the useful log lines.
    skip: (req) => req.path.startsWith('/uploads/')
}));

// ---------------------------------------------------------------------------
// Uploaded media
// ---------------------------------------------------------------------------

// Resized WebP copies for responsive images: /uploads/_v/<width>/<file>.webp
app.get('/uploads/_v/:width/:file', async (req, res, next) => {
    try {
        const { file } = req.params;
        if (!file.endsWith('.webp')) return res.sendStatus(404);
        const result = await getVariant(file.slice(0, -'.webp'.length), Number(req.params.width));
        if (!result) return res.sendStatus(404);
        return res.sendFile(result, {
            maxAge: '365d',
            immutable: true,
            headers: { 'Cross-Origin-Resource-Policy': 'cross-origin' }
        });
    } catch (err) {
        return next(err);
    }
});

// Upload file names are unique, so they can be cached for a long time.
app.use('/uploads', express.static(UPLOADS_DIR, {
    maxAge: '30d',
    index: false,
    dotfiles: 'ignore',
    fallthrough: false
}));

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------
app.use('/api', (req, res, next) => {
    // API data must always be fresh: never let the browser, Hostinger's CDN or
    // any proxy serve a stored copy.
    res.setHeader('Cache-Control', 'no-store');
    next();
});
app.use('/api', apiLimiter);
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(mongoSanitize()); // strips $-operators from input (NoSQL injection)
app.use(hpp());

app.use('/api/rooms', require('./routes/rooms'));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/properties', require('./routes/properties'));
app.use('/api/content', require('./routes/content'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/settings', require('./routes/settings'));
app.use('/api/upload', require('./routes/upload'));

app.get('/api/health', (req, res) => {
    res.json({ success: true, status: 'ok', db: mongoose.connection.readyState === 1 ? 'up' : 'down' });
});

app.get('/', (req, res) => {
    res.type('text').send('Beyond Heaven API is running.');
});

app.use('/api', (req, res) => {
    res.status(404).json({ success: false, message: 'Not found' });
});

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
    let status = err.status || err.statusCode || 500;
    let message = err.message || 'Something went wrong';

    if (err instanceof multer.MulterError) {
        status = 400;
        message = err.code === 'LIMIT_FILE_SIZE' ? 'That file is too large (max 60 MB).'
            : err.code === 'LIMIT_FILE_COUNT' ? 'Too many files (max 20 at a time).'
                : 'Upload failed.';
    } else if (err.name === 'CastError') {
        status = 400;
        message = `Invalid ${err.path}`;
    } else if (err.name === 'ValidationError') {
        status = 400;
        message = Object.values(err.errors).map((e) => e.message).join(', ');
    } else if (err.code === 11000) {
        status = 409;
        message = 'A record with that value already exists.';
    } else if (err.type === 'entity.too.large') {
        status = 413;
        message = 'Request is too large.';
    } else if (err.type === 'entity.parse.failed') {
        status = 400;
        message = 'Invalid JSON.';
    }

    if (status >= 500) {
        console.error(`[error] ${req.method} ${req.originalUrl}`, err);
        message = 'Something went wrong. Please try again.'; // never leak internals
    }

    if (req.path.startsWith('/uploads/')) return res.sendStatus(status);
    return res.status(status).json({ success: false, message });
});

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------
const PORT = Number(process.env.PORT) || 5000;

async function start() {
    try {
        await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 15000 });
        console.log('MongoDB connected');
    } catch (err) {
        console.error('MongoDB connection error:', err.message);
        process.exit(1);
    }

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT} (${isProduction ? 'production' : 'development'})`);
        console.log(`Allowed origins: ${[...allowedOrigins].join(', ')}`);
    });
}

// Start when run directly (node server.js) and also when Hostinger's Passenger
// loads this file as a module. The test runner imports the app without starting it.
if (require.main === module || !process.env.NODE_TEST_CONTEXT) {
    start();
}

module.exports = app;
