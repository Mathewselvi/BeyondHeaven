const express = require('express');
const Joi = require('joi');
const { protect, authorize } = require('../middleware/auth');
const { messageLimiter } = require('../middleware/rateLimiters');
const validate = require('../middleware/validate');
const { getMessages, createMessage, updateMessage, deleteMessage } = require('../controllers/messageController');

const messageSchema = Joi.object({
    name: Joi.string().trim().min(2).max(100).required(),
    email: Joi.string().trim().lowercase().email().max(254).required(),
    subject: Joi.string().trim().min(2).max(200).required(),
    message: Joi.string().trim().min(5).max(5000).required(),
    phone: Joi.string().trim().max(30).pattern(/^[+0-9()\-\s.]*$/).allow('')
        .messages({ 'string.pattern.base': 'Please enter a valid phone number' })
});

const router = express.Router();

router.route('/')
    .get(protect, authorize('admin'), getMessages)
    .post(messageLimiter, validate(messageSchema), createMessage);

router.route('/:id')
    .patch(protect, authorize('admin'), validate(Joi.object({ isRead: Joi.boolean().required() })), updateMessage)
    .delete(protect, authorize('admin'), deleteMessage);

module.exports = router;
