const express = require('express');
const Joi = require('joi');
const {
    getProperties,
    getProperty,
    createProperty,
    updateProperty,
    deleteProperty
} = require('../controllers/propertyController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { mediaUrl } = require('../utils/schemas');

const fields = {
    name: Joi.string().trim().min(1).max(50),
    description: Joi.string().trim().max(500).allow(''),
    location: Joi.string().trim().min(1).max(300),
    amenities: Joi.array().items(Joi.string().trim().max(60)).max(60),
    images: Joi.array().items(mediaUrl).max(20),
    phone: Joi.string().trim().max(30).allow(''),
    email: Joi.string().trim().lowercase().email().max(254).allow('')
};

const createSchema = Joi.object(fields).fork(['name', 'description', 'location'], (s) => s.required());
const updateSchema = Joi.object(fields).min(1);

const router = express.Router();

router.route('/')
    .get(getProperties)
    .post(protect, authorize('admin'), validate(createSchema), createProperty);

router.route('/:id')
    .get(getProperty)
    .put(protect, authorize('admin'), validate(updateSchema), updateProperty)
    .delete(protect, authorize('admin'), deleteProperty);

module.exports = router;
