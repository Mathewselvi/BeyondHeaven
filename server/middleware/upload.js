const multer = require('multer');
const { TMP_DIR } = require('../utils/images');
const { HttpError } = require('../utils/helpers');

const IMAGE_TYPES = /^image\/(jpeg|png|webp|gif|avif|heic|heif)$/;
const VIDEO_TYPES = /^video\/(mp4|webm|quicktime)$/;
const MAX_FILE_SIZE = 60 * 1024 * 1024; // camera originals can be ~45 MB; they are shrunk after upload

// Files land in a private temp folder first; they are only published to /uploads
// after they have been verified and optimised.
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, TMP_DIR),
    filename: (req, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}.upload`)
});

const uploadImages = multer({
    storage,
    limits: { fileSize: MAX_FILE_SIZE, files: 20 },
    fileFilter: (req, file, cb) => {
        if (IMAGE_TYPES.test(file.mimetype)) return cb(null, true);
        return cb(new HttpError(400, 'Only JPG, PNG, WebP, GIF or AVIF images can be uploaded.'));
    }
});

const uploadMedia = multer({
    storage,
    limits: { fileSize: MAX_FILE_SIZE, files: 20 },
    fileFilter: (req, file, cb) => {
        if (IMAGE_TYPES.test(file.mimetype) || VIDEO_TYPES.test(file.mimetype)) return cb(null, true);
        return cb(new HttpError(400, 'Only images (JPG, PNG, WebP) or videos (MP4, WebM, MOV) can be uploaded.'));
    }
});

module.exports = { uploadImages, uploadMedia, VIDEO_TYPES };
