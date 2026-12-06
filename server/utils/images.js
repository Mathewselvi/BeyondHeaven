const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const { HttpError } = require('./helpers');

// sharp is an optional dependency. If it cannot be installed on the host, uploads
// still work: files are stored as-is and served without resizing.
let sharp = null;
try {
    sharp = require('sharp');
    sharp.cache(false); // predictable memory use on shared hosting
    sharp.concurrency(1);
} catch {
    console.warn('[images] sharp is not available; images will be stored without optimisation.');
}

// Uploaded files live in server/uploads unless UPLOADS_DIR points somewhere else.
const UPLOADS_DIR = process.env.UPLOADS_DIR ? path.resolve(process.env.UPLOADS_DIR) : path.join(__dirname, '..', 'uploads');
const VARIANTS_DIR = path.join(UPLOADS_DIR, '_v');
const TMP_DIR = path.join(UPLOADS_DIR, '.tmp');

// Widths the browser may request through srcset. Keep in sync with client/src/utils/images.js.
const VARIANT_WIDTHS = [480, 800, 1200, 1600, 2400];
// Longest side of a stored upload. Phone and camera photos (often 8000px+, 40 MB+) are scaled down to this.
const MAX_DIMENSION = 2560;
const SOURCE_NAME = /^[\w-]+\.(jpe?g|png|webp|gif|avif)$/i;
const SUPPORTED_FORMATS = new Set(['jpeg', 'png', 'webp', 'gif', 'avif', 'tiff', 'heif']);
const VIDEO_EXTENSIONS = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' };
const FALLBACK_IMAGE_EXTENSIONS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' };

for (const dir of [UPLOADS_DIR, VARIANTS_DIR, TMP_DIR]) {
    fs.mkdirSync(dir, { recursive: true });
}

function uniqueName(prefix, ext) {
    return `${prefix}-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
}

async function exists(file) {
    try {
        await fsp.access(file);
        return true;
    } catch {
        return false;
    }
}

// Decoding a 50-megapixel photo needs a lot of memory; never do more than two at once.
const MAX_PARALLEL = 2;
let running = 0;
const waiting = [];
function withImageSlot(task) {
    return new Promise((resolve, reject) => {
        const start = () => {
            running += 1;
            Promise.resolve()
                .then(task)
                .then(resolve, reject)
                .finally(() => {
                    running -= 1;
                    const next = waiting.shift();
                    if (next) next();
                });
        };
        if (running < MAX_PARALLEL) start();
        else waiting.push(start);
    });
}

async function removeQuietly(file) {
    if (file) await fsp.unlink(file).catch(() => {});
}

/**
 * Turn an uploaded image (a temp file written by multer) into an optimised WebP
 * in /uploads. Returns the public path, e.g. "/uploads/images-123-ab12cd.webp".
 */
async function storeImage(file, prefix = 'images') {
    try {
        if (!sharp) {
            const ext = FALLBACK_IMAGE_EXTENSIONS[file.mimetype];
            if (!ext) throw new HttpError(400, 'Unsupported image type.');
            const name = uniqueName(prefix, ext);
            await fsp.rename(file.path, path.join(UPLOADS_DIR, name));
            return `/uploads/${name}`;
        }

        return await withImageSlot(async () => {
            let meta;
            try {
                meta = await sharp(file.path).metadata();
            } catch {
                throw new HttpError(400, `"${file.originalname}" is not a valid image.`);
            }
            if (!SUPPORTED_FORMATS.has(meta.format)) {
                throw new HttpError(400, `"${file.originalname}" is not a supported image format.`);
            }

            const name = uniqueName(prefix, 'webp');
            const target = path.join(UPLOADS_DIR, name);
            try {
                await sharp(file.path, { animated: (meta.pages || 1) > 1 })
                    .rotate() // apply the camera's EXIF orientation; metadata (incl. GPS) is stripped
                    .resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: 'inside', withoutEnlargement: true })
                    .webp({ quality: 82, effort: 4 })
                    .toFile(target);
            } catch {
                await removeQuietly(target);
                throw new HttpError(400, `"${file.originalname}" could not be processed. Please upload a JPG, PNG or WebP.`);
            }
            return `/uploads/${name}`;
        });
    } finally {
        await removeQuietly(file.path);
    }
}

/** Move an uploaded video into /uploads. */
async function storeVideo(file, prefix = 'video') {
    const ext = VIDEO_EXTENSIONS[file.mimetype];
    if (!ext) {
        await removeQuietly(file.path);
        throw new HttpError(400, 'Videos must be MP4, WebM or MOV.');
    }
    const name = uniqueName(prefix, ext);
    await fsp.rename(file.path, path.join(UPLOADS_DIR, name));
    return `/uploads/${name}`;
}

async function cleanupTempFiles(files = []) {
    await Promise.all(files.map((f) => removeQuietly(f.path)));
}

const inflight = new Map();

/**
 * Path of a resized WebP copy of an upload, generating and caching it on first use.
 * Returns null for unknown files or widths.
 */
async function getVariant(sourceName, width) {
    if (!SOURCE_NAME.test(sourceName) || !VARIANT_WIDTHS.includes(width)) return null;

    const sourcePath = path.join(UPLOADS_DIR, sourceName);
    const variantPath = path.join(VARIANTS_DIR, String(width), `${sourceName}.webp`);

    if (await exists(variantPath)) return variantPath;
    if (!(await exists(sourcePath))) return null;
    if (!sharp) return sourcePath; // serve the original when resizing is unavailable

    if (!inflight.has(variantPath)) {
        const job = withImageSlot(async () => {
            if (await exists(variantPath)) return variantPath;
            await fsp.mkdir(path.dirname(variantPath), { recursive: true });
            const tmp = `${variantPath}.${process.pid}.${Date.now()}.tmp`;
            try {
                await sharp(sourcePath)
                    .rotate()
                    .resize({ width, withoutEnlargement: true })
                    .webp({ quality: 78, effort: 4 })
                    .toFile(tmp);
                await fsp.rename(tmp, variantPath); // atomic: never serve a half-written file
            } catch (err) {
                await removeQuietly(tmp);
                throw err;
            }
            return variantPath;
        }).finally(() => inflight.delete(variantPath));
        inflight.set(variantPath, job);
    }
    return inflight.get(variantPath);
}

module.exports = {
    sharp,
    UPLOADS_DIR,
    VARIANTS_DIR,
    TMP_DIR,
    VARIANT_WIDTHS,
    MAX_DIMENSION,
    SOURCE_NAME,
    storeImage,
    storeVideo,
    cleanupTempFiles,
    getVariant,
    withImageSlot
};
