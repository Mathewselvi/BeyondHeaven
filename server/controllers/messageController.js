const Message = require('../models/Message');
const asyncHandler = require('../middleware/asyncHandler');
const { queueEmail } = require('../utils/sendEmail');
const { isValidObjectId } = require('../utils/helpers');

// @desc    Get all messages
// @route   GET /api/messages
// @access  Private/Admin
exports.getMessages = asyncHandler(async (req, res) => {
    const messages = await Message.find().sort('-createdAt').lean();
    res.json({ success: true, count: messages.length, data: messages });
});

// @desc    Contact form submission
// @route   POST /api/messages
// @access  Public (rate limited)
exports.createMessage = asyncHandler(async (req, res) => {
    const { name, email, subject, message, phone } = req.body;
    const created = await Message.create({ name, email, subject, message, phone });

    queueEmail({
        email: process.env.ADMIN_EMAIL || process.env.SMTP_EMAIL,
        subject: `New Contact Request: ${subject}`,
        message: `You have received a new message from the website contact form.\n\nName: ${name}\nEmail: ${email}\nPhone: ${phone || 'Not provided'}\nSubject: ${subject}\n\nMessage:\n${message}`
    }, 'contact form notification');

    res.status(201).json({ success: true, data: { _id: created._id } });
});

// @desc    Mark a message as read / unread
// @route   PATCH /api/messages/:id
// @access  Private/Admin
exports.updateMessage = asyncHandler(async (req, res) => {
    if (!isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Message not found' });
    const updated = await Message.findByIdAndUpdate(req.params.id, { isRead: Boolean(req.body.isRead) }, { new: true }).lean();
    if (!updated) return res.status(404).json({ success: false, message: 'Message not found' });
    res.json({ success: true, data: updated });
});

// @desc    Delete message
// @route   DELETE /api/messages/:id
// @access  Private/Admin
exports.deleteMessage = asyncHandler(async (req, res) => {
    if (!isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Message not found' });
    const deleted = await Message.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Message not found' });
    res.json({ success: true, data: {} });
});
