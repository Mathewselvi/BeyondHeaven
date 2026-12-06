const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const { uploadImages } = require('../middleware/upload');
const asyncHandler = require('../middleware/asyncHandler');
const { storeImage, cleanupTempFiles } = require('../utils/images');

const router = express.Router();

// @route   POST /api/upload
// @desc    Upload room images. Each file is checked, resized and converted to WebP.
// @access  Private/Admin (this was previously open to anyone, with no size limit)
router.post(
    '/',
    protect,
    authorize('admin'),
    uploadImages.array('images', 20),
    asyncHandler(async (req, res) => {
        const files = req.files || [];
        try {
            if (files.length === 0) {
                return res.status(400).json({ success: false, message: 'No files uploaded.' });
            }
            const urls = [];
            for (const file of files) {
                urls.push(await storeImage(file, 'images'));
            }
            return res.json({ success: true, data: urls });
        } finally {
            await cleanupTempFiles(files);
        }
    })
);

module.exports = router;
