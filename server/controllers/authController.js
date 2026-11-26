const User = require('../models/User');
const asyncHandler = require('../middleware/asyncHandler');

function sendTokenResponse(user, statusCode, res) {
    const token = user.getSignedJwtToken();
    res.status(statusCode).json({
        success: true,
        token,
        user: { id: user._id, name: user.name, email: user.email, role: user.role }
    });
}

// @desc    Create a user (only an existing admin can do this)
// @route   POST /api/auth/register
// @access  Private/Admin
exports.register = asyncHandler(async (req, res) => {
    const { name, email, password, role } = req.body;
    const user = await User.create({ name, email, password, role });
    res.status(201).json({
        success: true,
        user: { id: user._id, name: user.name, email: user.email, role: user.role }
    });
});

// @desc    Login
// @route   POST /api/auth/login
// @access  Public (rate limited)
exports.login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    // Same response for unknown email and wrong password, so accounts can't be discovered.
    if (!user || !(await user.matchPassword(password))) {
        return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    if (user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'This account does not have admin access' });
    }

    sendTokenResponse(user, 200, res);
});

// @desc    Current user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = asyncHandler(async (req, res) => {
    res.status(200).json({ success: true, data: req.user });
});

// @desc    Change own password
// @route   PUT /api/auth/password
// @access  Private
exports.changePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user.id).select('+password');
    if (!user || !(await user.matchPassword(currentPassword))) {
        return res.status(400).json({ success: false, message: 'Your current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    // Other sessions are now invalid (see passwordChangedAt); give this one a fresh token.
    sendTokenResponse(user, 200, res);
});
