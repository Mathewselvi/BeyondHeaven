const Settings = require('../models/Settings');
const asyncHandler = require('../middleware/asyncHandler');

const FIELDS = ['location', 'phone1', 'phone2', 'email1', 'email2', 'whatsapp', 'instagram', 'facebook'];

function toPublic(doc) {
    const out = {};
    for (const key of FIELDS) out[key] = doc[key] ?? '';
    out.updatedAt = doc.updatedAt;
    return out;
}

// @desc    Get site contact settings
// @route   GET /api/settings
// @access  Public
exports.getSettings = asyncHandler(async (req, res) => {
    const settings = await Settings.findOne().lean();
    // Before the first save, fall back to the schema defaults without writing to the database.
    res.json({ success: true, data: toPublic(settings || new Settings().toObject()) });
});

// @desc    Update site contact settings
// @route   PUT /api/settings
// @access  Private/Admin
exports.updateSettings = asyncHandler(async (req, res) => {
    const update = { updatedAt: new Date() };
    for (const key of FIELDS) {
        if (req.body[key] !== undefined) update[key] = req.body[key];
    }

    const settings = await Settings.findOneAndUpdate({}, { $set: update }, {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
    }).lean();

    res.json({ success: true, data: toPublic(settings) });
});
