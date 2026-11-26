const express = require('express');
const Joi = require('joi');
const {
    getRooms,
    getRoom,
    createRoom,
    updateRoom,
    deleteRoom
} = require('../controllers/roomController');
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { objectId, calendarDay, mediaUrl } = require('../utils/schemas');

const price = Joi.number().min(0).max(10000000);

const blockedRange = Joi.object({
    _id: Joi.any().strip(),
    from: calendarDay.required(),
    to: calendarDay.required(),
    notes: Joi.string().trim().max(200).allow('')
});

const roomFields = {
    name: Joi.string().trim().min(1).max(100),
    propertyId: objectId,
    type: Joi.string().trim().min(1).max(50),
    price,
    priceEP: price,
    priceMAP: price,
    priceExtraBed: price.allow(null, ''),
    description: Joi.string().trim().max(5000).allow(''),
    images: Joi.array().items(mediaUrl).max(40),
    quantity: Joi.number().integer().min(1).max(500),
    maxGuests: Joi.number().integer().min(1).max(50),
    features: Joi.array().items(Joi.string().trim().max(60)).max(60),
    unavailableDates: Joi.array().items(blockedRange).max(500)
};

const createSchema = Joi.object(roomFields).fork(['name', 'propertyId', 'type', 'price', 'priceEP', 'priceMAP', 'maxGuests'], (s) => s.required());
const updateSchema = Joi.object(roomFields).min(1);

const listQuerySchema = Joi.object({
    checkIn: calendarDay,
    checkOut: calendarDay,
    guests: Joi.number().integer().min(0).max(50),
    adults: Joi.number().integer().min(0).max(50),
    children: Joi.number().integer().min(0).max(50)
});

const router = express.Router();

router.route('/')
    .get(optionalAuth, validate(listQuerySchema, 'query'), getRooms)
    .post(protect, authorize('admin'), validate(createSchema), createRoom);

router.route('/:id')
    .get(optionalAuth, getRoom)
    .put(protect, authorize('admin'), validate(updateSchema), updateRoom)
    .delete(protect, authorize('admin'), deleteRoom);

module.exports = router;
