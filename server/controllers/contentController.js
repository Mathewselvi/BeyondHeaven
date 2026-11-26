const SiteContent = require('../models/SiteContent');
const asyncHandler = require('../middleware/asyncHandler');
const { VIDEO_TYPES } = require('../middleware/upload');
const { storeImage, storeVideo, cleanupTempFiles } = require('../utils/images');
const { mediaUrl } = require('../utils/schemas');

const MAX_SLIDESHOW_IMAGES = 60;

function parseExistingImages(raw) {
    if (raw === undefined) return undefined;
    let list = raw;
    if (typeof raw === 'string') {
        try {
            list = JSON.parse(raw);
        } catch {
            return [];
        }
    }
    if (!Array.isArray(list)) return [];
    // Only keep values that look like real image links.
    return list.filter((url) => typeof url === 'string' && !mediaUrl.validate(url).error);
}

// @desc    Get all sections of a page
// @route   GET /api/content/:page
// @access  Public
exports.getPageContent = asyncHandler(async (req, res) => {
    const content = await SiteContent.find({ page: req.params.page }).lean();
    res.json({ success: true, data: content });
});

// @desc    Create or update one section of a page
// @route   PUT /api/content/:page/:section
// @access  Private/Admin
exports.updateSectionContent = asyncHandler(async (req, res) => {
    const { page, section } = req.params;
    const files = req.files || [];

    try {
        const { type, videoUrl, title, subtitle, description } = req.body;
        const existingImages = parseExistingImages(req.body.existingImages);

        // Optimise uploads one at a time to keep memory use low.
        const newImages = [];
        let newVideo = null;
        for (const file of files) {
            if (VIDEO_TYPES.test(file.mimetype)) {
                newVideo = await storeVideo(file, 'video');
            } else {
                newImages.push(await storeImage(file, 'content'));
            }
        }

        let config = await SiteContent.findOne({ page, section });
        if (!config) config = new SiteContent({ page, section });

        if (type) config.type = type;
        if (title !== undefined) config.title = title;
        if (subtitle !== undefined) config.subtitle = subtitle;
        if (description !== undefined) config.description = description;
        if (videoUrl !== undefined) config.videoUrl = videoUrl;

        const kept = existingImages ?? config.images ?? [];
        if (config.type === 'image') {
            // A single-image section: a new upload replaces the current picture.
            config.images = newImages.length ? [newImages[0]] : kept.slice(0, 1);
        } else if (config.type === 'slideshow') {
            config.images = [...kept, ...newImages].slice(0, MAX_SLIDESHOW_IMAGES);
        } else if (existingImages !== undefined || newImages.length) {
            config.images = [...kept, ...newImages].slice(0, MAX_SLIDESHOW_IMAGES);
        }

        if (newVideo) {
            config.videoUrl = newVideo;
            config.type = 'video';
        }

        config.updatedAt = Date.now();
        await config.save();

        res.json({ success: true, data: config });
    } finally {
        await cleanupTempFiles(files);
    }
});
