const express = require('express');
const Joi = require('joi');
const { getSettings, updateSettings } = require('../controllers/settingsController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

const phone = Joi.string().trim().max(30).pattern(/^[+0-9()\-\s.]*$/).allow('')
    .messages({ 'string.pattern.base': '{{#label}} may only contain digits, spaces and + - ( )' });
const email = Joi.string().trim().lowercase().email().max(254).allow('');
const httpsUrl = Joi.string().trim().max(300).uri({ scheme: ['https'] }).allow('');

const settingsSchema = Joi.object({
    location: Joi.string().trim().max(300),
    phone1: phone,
    phone2: phone,
    email1: email,
    email2: email,
    whatsapp: phone,
    instagram: httpsUrl,
    facebook: httpsUrl
});

const router = express.Router();

router.route('/')
    .get(getSettings)
    .put(protect, authorize('admin'), validate(settingsSchema), updateSettings);

module.exports = router;
