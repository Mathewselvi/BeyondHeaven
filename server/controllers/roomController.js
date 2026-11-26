const Room = require('../models/Room');
const Booking = require('../models/Booking');
const asyncHandler = require('../middleware/asyncHandler');
const { isAdmin } = require('../middleware/auth');
const { isBlocked, nightsBetween } = require('../utils/dates');
const { isValidObjectId } = require('../utils/helpers');

const ACTIVE_STATUSES = ['pending', 'confirmed'];

// Internal notes on blocked dates (e.g. "owner's family visit") are for staff only.
function publicRoom(room) {
    return {
        ...room,
        unavailableDates: (room.unavailableDates || []).map(({ from, to, _id }) => ({ _id, from, to }))
    };
}

function present(rooms, req) {
    return isAdmin(req) ? rooms : rooms.map(publicRoom);
}

// @desc    List rooms, optionally only those free for a stay and a party size
// @route   GET /api/rooms
// @access  Public
exports.getRooms = asyncHandler(async (req, res) => {
    const { checkIn, checkOut, guests, adults, children } = req.validatedQuery || {};

    const partySize = adults !== undefined ? adults + (children || 0) : (guests || 0);
    const query = {};
    if (partySize > 0) {
        // A room fits the party, or fits it with one extra bed when the room offers extra beds.
        query.$or = [
            { maxGuests: { $gte: partySize } },
            { maxGuests: { $gte: partySize - 1 }, priceExtraBed: { $gt: 0 } }
        ];
    }

    let rooms = await Room.find(query).populate('propertyId', 'name location').sort('price').lean();

    if (checkIn && checkOut && nightsBetween(checkIn, checkOut) > 0) {
        const overlapping = await Booking.find({
            room: { $in: rooms.map((r) => r._id) },
            status: { $in: ACTIVE_STATUSES },
            'dates.checkIn': { $lt: checkOut },
            'dates.checkOut': { $gt: checkIn }
        }).select('room').lean();

        const bookedCount = new Map();
        for (const b of overlapping) {
            const key = String(b.room);
            bookedCount.set(key, (bookedCount.get(key) || 0) + 1);
        }

        rooms = rooms.filter((room) => (
            (bookedCount.get(String(room._id)) || 0) < (room.quantity || 1) && !isBlocked(room, checkIn, checkOut)
        ));
    }

    res.json({ success: true, count: rooms.length, data: present(rooms, req) });
});

// @desc    Get a single room
// @route   GET /api/rooms/:id
// @access  Public
exports.getRoom = asyncHandler(async (req, res) => {
    if (!isValidObjectId(req.params.id)) {
        return res.status(404).json({ success: false, message: 'Room not found' });
    }
    const room = await Room.findById(req.params.id).populate('propertyId', 'name location description amenities').lean();
    if (!room) return res.status(404).json({ success: false, message: 'Room not found' });

    res.json({ success: true, data: isAdmin(req) ? room : publicRoom(room) });
});

// @desc    Create a room
// @route   POST /api/rooms
// @access  Private/Admin
exports.createRoom = asyncHandler(async (req, res) => {
    const room = await Room.create(req.body);
    res.status(201).json({ success: true, data: room });
});

// @desc    Update a room
// @route   PUT /api/rooms/:id
// @access  Private/Admin
exports.updateRoom = asyncHandler(async (req, res) => {
    if (!isValidObjectId(req.params.id)) {
        return res.status(404).json({ success: false, message: 'Room not found' });
    }
    const room = await Room.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    });
    if (!room) return res.status(404).json({ success: false, message: 'Room not found' });
    res.json({ success: true, data: room });
});

// @desc    Delete a room and its bookings
// @route   DELETE /api/rooms/:id
// @access  Private/Admin
exports.deleteRoom = asyncHandler(async (req, res) => {
    if (!isValidObjectId(req.params.id)) {
        return res.status(404).json({ success: false, message: 'Room not found' });
    }
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ success: false, message: 'Room not found' });

    await Booking.deleteMany({ room: room._id });
    await room.deleteOne();
    res.json({ success: true, data: {} });
});
