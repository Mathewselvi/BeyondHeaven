const express = require('express');
const Joi = require('joi');
const { register, login, getMe, changePassword } = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');
const { loginLimiter } = require('../middleware/rateLimiters');
const validate = require('../middleware/validate');

const router = express.Router();

const email = Joi.string().trim().lowercase().email().max(254);
const strongPassword = Joi.string().min(8).max(128)
    .pattern(/[A-Za-z]/, 'a letter')
    .pattern(/[0-9]/, 'a number')
    .messages({ 'string.pattern.name': 'Password must contain {#name}' });

const loginSchema = Joi.object({
    email: email.required(),
    password: Joi.string().max(128).required()
});

const registerSchema = Joi.object({
    name: Joi.string().trim().min(1).max(100).required(),
    email: email.required(),
    password: strongPassword.required(),
    role: Joi.string().valid('user', 'admin').default('user')
});

const changePasswordSchema = Joi.object({
    currentPassword: Joi.string().max(128).required(),
    newPassword: strongPassword.required()
});

// Public sign-up used to accept `role: "admin"` from anyone. Accounts can now
// only be created by a logged-in admin.
router.post('/register', protect, authorize('admin'), validate(registerSchema), register);
router.post('/login', loginLimiter, validate(loginSchema), login);
router.get('/me', protect, getMe);
router.put('/password', protect, validate(changePasswordSchema), changePassword);

module.exports = router;
