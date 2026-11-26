const express = require('express');
const Joi = require('joi');
const { getPageContent, updateSectionContent } = require('../controllers/contentController');
const { protect, authorize } = require('../middleware/auth');
const { uploadMedia } = require('../middleware/upload');
const validate = require('../middleware/validate');

// Pages and the sections the admin panel can edit on each.
const SECTIONS = {
    home: ['hero'],
    about: ['hero', 'story', 'gallery', 'cta'],
    rooms: ['hero'],
    gallery: ['main'],
    contact: ['hero']
};

const pageParams = Joi.object({
    page: Joi.string().valid(...Object.keys(SECTIONS)).required()
});

const sectionParams = Joi.object({
    page: Joi.string().valid(...Object.keys(SECTIONS)).required(),
    section: Joi.string().required()
}).custom((value, helpers) => (
    SECTIONS[value.page].includes(value.section) ? value : helpers.message(`Unknown section "${value.section}" for page "${value.page}"`)
));

const sectionBody = Joi.object({
    type: Joi.string().valid('image', 'slideshow', 'video', 'text'),
    title: Joi.string().trim().max(300).allow(''),
    subtitle: Joi.string().trim().max(300).allow(''),
    description: Joi.string().trim().max(5000).allow(''),
    videoUrl: Joi.string().trim().max(500).allow('').pattern(/^(\/uploads\/(?!.*\.\.)[\w./-]+|https:\/\/[^\s"'<>]+)?$/),
    existingImages: Joi.alternatives(Joi.string().max(50000), Joi.array().items(Joi.string().max(500)).max(100))
});

const router = express.Router();

router.get('/:page', validate(pageParams, 'params'), getPageContent);
router.put(
    '/:page/:section',
    protect,
    authorize('admin'),
    validate(sectionParams, 'params'),
    uploadMedia.array('files', 20),
    validate(sectionBody),
    updateSectionContent
);

module.exports = router;
