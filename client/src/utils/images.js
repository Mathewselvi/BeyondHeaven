import { SERVER_URL } from './api';

// Widths the API can resize uploads to. Keep in sync with server/utils/images.js.
export const UPLOAD_WIDTHS = [480, 800, 1200, 1600, 2400];

// Older records store absolute links to our own server, sometimes over plain http
// (blocked as "mixed content" on an https page). Treat them as "/uploads/..." so they
// are always loaded over https from the configured server and get resized copies.
const OWN_UPLOAD = /^https?:\/\/(?:[\w-]+\.)*(?:thebeyondheaven\.com|localhost|127\.0\.0\.1)(?::\d+)?(\/uploads\/.+)$/i;
const VARIANT_SOURCE = /^\/uploads\/([\w-]+\.(?:jpe?g|png|webp|gif|avif))$/i;

/** Normalise any stored image/video reference to "/uploads/..." or an external URL. */
export function toMediaPath(src) {
    if (!src || typeof src !== 'string') return '';
    const own = OWN_UPLOAD.exec(src.trim());
    return own ? own[1] : src.trim();
}

/** Full URL for an uploaded file or external image. */
export function getImageUrl(src) {
    const path = toMediaPath(src);
    if (!path) return '';
    if (/^https?:\/\//i.test(path) || path.startsWith('data:')) return path;
    return `${SERVER_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

/** URL of a resized WebP copy of an upload, or null if the file can't be resized. */
export function getUploadVariant(src, width) {
    const match = VARIANT_SOURCE.exec(toMediaPath(src));
    return match ? `${SERVER_URL}/uploads/_v/${width}/${match[1]}.webp` : null;
}

/** srcset for an upload, or '' when only the original can be served. */
export function getUploadSrcSet(src, widths = UPLOAD_WIDTHS) {
    if (!getUploadVariant(src, widths[0])) return '';
    return widths.map((w) => `${getUploadVariant(src, w)} ${w}w`).join(', ');
}
