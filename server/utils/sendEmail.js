const nodemailer = require('nodemailer');

let transporterPromise = null;

function createTransporter() {
    if (process.env.SMTP_HOST) {
        const port = Number(process.env.SMTP_PORT) || 587;
        return Promise.resolve(nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port,
            secure: port === 465,
            pool: true, // reuse one SMTP connection instead of a new handshake per email
            maxConnections: 2,
            auth: {
                user: process.env.SMTP_EMAIL,
                pass: process.env.SMTP_PASSWORD
            },
            tls: {
                // Certificates are verified by default. Only set
                // SMTP_TLS_REJECT_UNAUTHORIZED=false for a server with a self-signed certificate.
                rejectUnauthorized: process.env.SMTP_TLS_REJECT_UNAUTHORIZED !== 'false'
            }
        }));
    }

    if (process.env.NODE_ENV === 'production') {
        return Promise.reject(new Error('SMTP_HOST is not configured; email is disabled.'));
    }

    // Local development without SMTP settings: use a throwaway Ethereal inbox.
    return nodemailer.createTestAccount().then((account) => {
        console.log('[email] Using Ethereal test inbox (no SMTP_HOST set).');
        return nodemailer.createTransport({
            host: 'smtp.ethereal.email',
            port: 587,
            secure: false,
            auth: { user: account.user, pass: account.pass }
        });
    });
}

function getTransporter() {
    if (!transporterPromise) {
        transporterPromise = createTransporter().catch((err) => {
            transporterPromise = null; // allow a retry on the next email
            throw err;
        });
    }
    return transporterPromise;
}

/**
 * Send an email and wait for the result.
 * @param {{ email: string, subject: string, message: string, html?: string }} options
 */
async function sendEmail(options) {
    const transporter = await getTransporter();
    const info = await transporter.sendMail({
        from: `${process.env.FROM_NAME || 'Beyond Heaven'} <${process.env.FROM_EMAIL || process.env.SMTP_EMAIL || 'thebeyondheaven@gmail.com'}>`,
        to: options.email,
        subject: options.subject,
        text: options.message,
        html: options.html
    });

    if (!process.env.SMTP_HOST) {
        console.log('[email] Preview URL: %s', nodemailer.getTestMessageUrl(info));
    }
    return info;
}

/**
 * Send an email in the background so the HTTP response is not held up by SMTP.
 * Failures are logged, never thrown.
 */
function queueEmail(options, label = 'email') {
    sendEmail(options).catch((err) => {
        console.error(`[email] ${label} failed:`, err.message);
    });
}

module.exports = sendEmail;
module.exports.sendEmail = sendEmail;
module.exports.queueEmail = queueEmail;
