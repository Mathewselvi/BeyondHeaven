const express = require('express');
const Joi = require('joi');
const {
    checkAvailability,
    createBooking,
    getBookings,
    updateBooking,
    deleteBooking
} = require('../controllers/bookingController');
const { protect, authorize, optionalAuth, isAdmin } = require('../middleware/auth');
const { bookingLimiter, availabilityLimiter } = require('../middleware/rateLimiters');
const validate = require('../middleware/validate');
const { objectId, calendarDay } = require('../utils/schemas');

const mealPlan = Joi.string().valid('EP', 'CP', 'MAP');
const money = Joi.number().min(0).max(100000000);

const guestDetails = Joi.object({
    name: Joi.string().trim().min(2).max(100),
    email: Joi.string().trim().lowercase().email().max(254),
    phone: Joi.string().trim().pattern(/^[+0-9()\-\s.]{6,25}$/).messages({ 'string.pattern.base': 'Please enter a valid phone number' })
});

const guestCounts = Joi.object({
    adults: Joi.number().integer().min(1).max(20),
    children: Joi.number().integer().min(0).max(20),
    extraBeds: Joi.number().integer().min(0).max(5)
});

const availabilitySchema = Joi.object({
    roomId: objectId.required(),
    checkIn: calendarDay.required(),
    checkOut: calendarDay.required(),
    mealPlan: mealPlan.default('CP'),
    extraBeds: Joi.number().integer().min(0).max(5).default(0)
});

// What a website visitor may send. Anything else (price, source, status) is dropped.
const guestBookingSchema = Joi.object({
    roomId: objectId.required(),
    checkIn: calendarDay.required(),
    checkOut: calendarDay.required(),
    guests: guestCounts.keys({
        adults: Joi.number().integer().min(1).max(20).required(),
        children: Joi.number().integer().min(0).max(20).default(0),
        extraBeds: Joi.number().integer().min(0).max(5).default(0)
    }).required(),
    guest: guestDetails.fork(['name', 'email', 'phone'], (s) => s.required()).required(),
    mealPlan: mealPlan.default('CP')
});

// Admins recording walk-in / phone bookings can also set the price and source.
const adminBookingSchema = guestBookingSchema.keys({
    totalAmount: money,
    advanceAmount: money.default(0),
    source: Joi.string().trim().max(40).default('walk-in')
});

const updateSchema = Joi.object({
    status: Joi.string().valid('pending', 'confirmed', 'cancelled', 'completed'),
    advanceAmount: money,
    totalPrice: money,
    totalAmount: money,
    guest: guestDetails,
    guests: guestCounts,
    dates: Joi.object({ checkIn: calendarDay, checkOut: calendarDay }),
    checkIn: calendarDay,
    checkOut: calendarDay,
    source: Joi.string().trim().max(40),
    mealPlan,
    roomId: objectId
});

const listQuerySchema = Joi.object({
    startDate: calendarDay,
    endDate: calendarDay,
    source: Joi.string().trim().max(40).allow(''),
    search: Joi.string().trim().max(100).allow(''),
    propertyId: objectId.allow(''),
    status: Joi.string().valid('pending', 'confirmed', 'cancelled', 'completed').allow('')
});

const router = express.Router();

router.post('/check-availability', availabilityLimiter, validate(availabilitySchema), checkAvailability);
router.post('/', optionalAuth, bookingLimiter, validate((req) => (isAdmin(req) ? adminBookingSchema : guestBookingSchema)), createBooking);
router.get('/', protect, authorize('admin'), validate(listQuerySchema, 'query'), getBookings);
router.put('/:id', protect, authorize('admin'), validate(updateSchema), updateBooking);
router.delete('/:id', protect, authorize('admin'), deleteBooking);

module.exports = router;
