const Property = require('../models/Property');
const Room = require('../models/Room');
const Booking = require('../models/Booking');
const asyncHandler = require('../middleware/asyncHandler');
const { isValidObjectId } = require('../utils/helpers');

// The admin form sends phone/email at the top level; the schema keeps them in contactInfo.
function toDocument(body) {
    const { phone, email, ...rest } = body;
    const doc = { ...rest };
    if (phone !== undefined || email !== undefined) {
        doc.contactInfo = { phone: phone ?? '', email: email ?? '' };
    }
    return doc;
}

const notFound = (res) => res.status(404).json({ success: false, message: 'Property not found' });

// @route   GET /api/properties
exports.getProperties = asyncHandler(async (req, res) => {
    const properties = await Property.find().lean();
    res.json({ success: true, count: properties.length, data: properties });
});

// @route   GET /api/properties/:id
exports.getProperty = asyncHandler(async (req, res) => {
    if (!isValidObjectId(req.params.id)) return notFound(res);
    const property = await Property.findById(req.params.id).lean();
    if (!property) return notFound(res);
    res.json({ success: true, data: property });
});

// @route   POST /api/properties (admin)
exports.createProperty = asyncHandler(async (req, res) => {
    const property = await Property.create(toDocument(req.body));
    res.status(201).json({ success: true, data: property });
});

// @route   PUT /api/properties/:id (admin)
exports.updateProperty = asyncHandler(async (req, res) => {
    if (!isValidObjectId(req.params.id)) return notFound(res);
    const property = await Property.findByIdAndUpdate(req.params.id, toDocument(req.body), {
        new: true,
        runValidators: true
    });
    if (!property) return notFound(res);
    res.json({ success: true, data: property });
});

// @route   DELETE /api/properties/:id (admin) — also removes its rooms and their bookings
exports.deleteProperty = asyncHandler(async (req, res) => {
    if (!isValidObjectId(req.params.id)) return notFound(res);
    const property = await Property.findById(req.params.id);
    if (!property) return notFound(res);

    const rooms = await Room.find({ propertyId: property._id }).select('_id').lean();
    await Booking.deleteMany({ room: { $in: rooms.map((r) => r._id) } });
    await Room.deleteMany({ propertyId: property._id });
    await property.deleteOne();

    res.json({ success: true, data: {} });
});
