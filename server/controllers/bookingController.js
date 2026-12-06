const Booking = require('../models/Booking');
const Room = require('../models/Room');
const asyncHandler = require('../middleware/asyncHandler');
const { isAdmin } = require('../middleware/auth');
const { queueEmail } = require('../utils/sendEmail');
const { quoteStay } = require('../utils/pricing');
const { nightsBetween, addDays, todayUtc, isBlocked } = require('../utils/dates');
const { escapeRegex, isValidObjectId, HttpError } = require('../utils/helpers');

const MAX_NIGHTS = 30;
const MAX_DAYS_AHEAD = 730;
const ACTIVE_STATUSES = ['pending', 'confirmed'];

const formatDay = (date) => new Date(date).toLocaleDateString('en-IN', {
    timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
});
const formatInr = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN')}`;
const adminInbox = () => process.env.ADMIN_EMAIL || process.env.SMTP_EMAIL;

function countOverlapping(roomId, checkIn, checkOut, excludeId) {
    const query = {
        room: roomId,
        status: { $in: ACTIVE_STATUSES },
        'dates.checkIn': { $lt: checkOut },
        'dates.checkOut': { $gt: checkIn }
    };
    if (excludeId) query._id = { $ne: excludeId };
    return Booking.countDocuments(query);
}

function assertStayDates(checkIn, checkOut, { forGuest }) {
    const nights = nightsBetween(checkIn, checkOut);
    if (nights < 1) throw new HttpError(400, 'Check-out date must be after the check-in date.');
    if (!forGuest) return nights;

    // One day of slack so guests in time zones behind UTC can still book "today".
    if (checkIn < addDays(todayUtc(), -1)) throw new HttpError(400, 'Check-in date cannot be in the past.');
    if (checkIn > addDays(todayUtc(), MAX_DAYS_AHEAD)) throw new HttpError(400, 'Bookings can be made up to two years in advance.');
    if (nights > MAX_NIGHTS) throw new HttpError(400, `Online bookings are limited to ${MAX_NIGHTS} nights. Please contact us for longer stays.`);
    return nights;
}

// @desc    Check if a room is free for a stay and return the price
// @route   POST /api/bookings/check-availability
// @access  Public
exports.checkAvailability = asyncHandler(async (req, res) => {
    const { roomId, checkIn, checkOut, mealPlan, extraBeds } = req.body;
    assertStayDates(checkIn, checkOut, { forGuest: true });

    const room = await Room.findById(roomId).lean();
    if (!room) return res.status(404).json({ success: false, message: 'Room not found' });

    if (isBlocked(room, checkIn, checkOut)) {
        return res.json({ success: true, available: false, message: 'This room is not available for these dates.' });
    }

    const overlapping = await countOverlapping(room._id, checkIn, checkOut);
    if (overlapping >= (room.quantity || 1)) {
        return res.json({ success: true, available: false, message: 'This room is fully booked for these dates.' });
    }

    const quote = quoteStay({ room, checkIn, checkOut, mealPlan, extraBeds });
    return res.json({ success: true, available: true, message: 'Room is available', quote });
});

// @desc    Create a booking. Guests create "pending" requests that an admin approves;
//          admins can record walk-in / phone bookings with their own price.
// @route   POST /api/bookings
// @access  Public (admins get extra options)
exports.createBooking = asyncHandler(async (req, res) => {
    const admin = isAdmin(req);
    const { roomId, checkIn, checkOut, guests, guest, mealPlan } = req.body;
    const nights = assertStayDates(checkIn, checkOut, { forGuest: !admin });

    const room = await Room.findById(roomId).lean();
    if (!room) return res.status(404).json({ success: false, message: 'Room not found' });

    const guestCount = guests.adults + (guests.children || 0);
    const capacity = (room.maxGuests || 1) + (guests.extraBeds || 0);
    if (guestCount > capacity) {
        return res.status(400).json({
            success: false,
            message: `${room.name} sleeps up to ${room.maxGuests} guests${room.priceExtraBed ? ' (plus one per extra bed)' : ''}.`
        });
    }

    if (isBlocked(room, checkIn, checkOut)) {
        return res.status(409).json({ success: false, message: 'This room is not available for these dates.' });
    }
    const overlapping = await countOverlapping(room._id, checkIn, checkOut);
    if (overlapping >= (room.quantity || 1)) {
        return res.status(409).json({ success: false, message: 'Sorry, this room was just booked for these dates. Please choose other dates.' });
    }

    const quote = quoteStay({ room, checkIn, checkOut, mealPlan, extraBeds: guests.extraBeds });
    // Price, source and status are only trusted from a logged-in admin.
    const source = admin ? (req.body.source || 'walk-in') : 'site';
    const totalPrice = admin && req.body.totalAmount !== undefined ? req.body.totalAmount : quote.total;

    const booking = await Booking.create({
        guest,
        room: room._id,
        dates: { checkIn, checkOut },
        guests,
        mealPlan,
        totalPrice,
        advanceAmount: admin ? (req.body.advanceAmount || 0) : 0,
        source,
        status: admin && source !== 'site' ? 'confirmed' : 'pending'
    });

    const stay = `${formatDay(checkIn)} to ${formatDay(checkOut)} (${nights} night${nights > 1 ? 's' : ''})`;

    if (source === 'site') {
        queueEmail({
            email: guest.email,
            subject: 'Beyond Heaven - Booking Request Received',
            message: `Dear ${guest.name},\n\nWe have received your booking request for ${room.name}, ${stay}.\n\nStatus: PENDING APPROVAL\n\nOur team will review your request and you will receive a separate confirmation email once your booking is approved.\n\nEstimated total: ${formatInr(totalPrice)}\n\nWarm regards,\nBeyond Heaven Team`
        }, 'guest booking receipt');

        const extraBedLine = guests.extraBeds > 0 ? `\nExtra beds: ${guests.extraBeds} (${formatInr(room.priceExtraBed)}/night each)` : '';
        queueEmail({
            email: adminInbox(),
            subject: `New Booking Request - ${guest.name}`,
            message: `New booking request\n\nGuest\nName: ${guest.name}\nEmail: ${guest.email}\nPhone: ${guest.phone}\n\nStay\nRoom: ${room.name}\nDates: ${stay}\nGuests: ${guestCount} (Adults: ${guests.adults}, Children: ${guests.children || 0})\nMeal plan: ${mealPlan}${extraBedLine}\n\nTotal: ${formatInr(totalPrice)}\n\nLog in to the dashboard to approve or reject this request.`
        }, 'admin booking alert');
    } else {
        queueEmail({
            email: guest.email,
            subject: 'Beyond Heaven - Booking Confirmed',
            message: `Dear ${guest.name},\n\nYour booking at ${room.name} has been CONFIRMED.\n\nDates: ${stay}\nTotal: ${formatInr(totalPrice)}\n\nWe look forward to welcoming you.\n\nWarm regards,\nBeyond Heaven Team`
        }, 'manual booking confirmation');
    }

    res.status(201).json({ success: true, data: booking });
});

// @desc    Update a booking (status, guest details, dates, price, room)
// @route   PUT /api/bookings/:id
// @access  Private/Admin
exports.updateBooking = asyncHandler(async (req, res) => {
    if (!isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Booking not found' });

    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    const body = req.body;
    const previousStatus = booking.status;

    if (body.status) booking.status = body.status;
    if (body.advanceAmount !== undefined) booking.advanceAmount = body.advanceAmount;
    // The register form sends `totalAmount`; older clients send `totalPrice`.
    const total = body.totalPrice ?? body.totalAmount;
    if (total !== undefined) booking.totalPrice = total;
    if (body.source) booking.source = body.source;
    if (body.mealPlan) booking.mealPlan = body.mealPlan;

    for (const key of ['name', 'email', 'phone']) {
        if (body.guest?.[key] !== undefined) booking.set(`guest.${key}`, body.guest[key]);
    }
    for (const key of ['adults', 'children', 'extraBeds']) {
        if (body.guests?.[key] !== undefined) booking.set(`guests.${key}`, body.guests[key]);
    }

    // Accept both { dates: { checkIn, checkOut } } and top-level checkIn / checkOut.
    const checkIn = body.dates?.checkIn ?? body.checkIn;
    const checkOut = body.dates?.checkOut ?? body.checkOut;
    if (checkIn) booking.set('dates.checkIn', checkIn);
    if (checkOut) booking.set('dates.checkOut', checkOut);
    if (nightsBetween(booking.dates.checkIn, booking.dates.checkOut) < 1) {
        return res.status(400).json({ success: false, message: 'Check-out date must be after the check-in date.' });
    }

    if (body.roomId) {
        const room = await Room.findById(body.roomId).select('_id');
        if (!room) return res.status(404).json({ success: false, message: 'Room not found' });
        booking.room = room._id;
    }

    await booking.save();
    await booking.populate({ path: 'room', select: 'name type propertyId', populate: { path: 'propertyId', select: 'name' } });

    const statusChanged = body.status && body.status !== previousStatus;
    if (statusChanged && booking.guest?.email) {
        const roomName = booking.room?.name || 'Beyond Heaven';
        const dates = `${formatDay(booking.dates.checkIn)} - ${formatDay(booking.dates.checkOut)}`;
        if (booking.status === 'confirmed') {
            queueEmail({
                email: booking.guest.email,
                subject: 'Beyond Heaven - Booking Confirmed',
                message: `Dear ${booking.guest.name},\n\nGreat news! Your stay at ${roomName} has been CONFIRMED.\n\nDates: ${dates}\nTotal: ${formatInr(booking.totalPrice)}\n\nWe look forward to welcoming you.\n\nWarm regards,\nBeyond Heaven Team`
            }, 'booking confirmation');
        } else if (booking.status === 'cancelled') {
            queueEmail({
                email: booking.guest.email,
                subject: 'Beyond Heaven - Booking Cancelled',
                message: `Dear ${booking.guest.name},\n\nYour booking at ${roomName} for ${dates} has been CANCELLED.\n\nIf you did not request this cancellation or have any questions, please contact us.\n\nWarm regards,\nBeyond Heaven Team`
            }, 'booking cancellation');
        }
    }

    res.json({ success: true, data: booking });
});

// @desc    Delete a booking
// @route   DELETE /api/bookings/:id
// @access  Private/Admin
exports.deleteBooking = asyncHandler(async (req, res) => {
    if (!isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Booking not found' });

    const booking = await Booking.findById(req.params.id).populate('room', 'name');
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    await booking.deleteOne();

    // Only tell the guest if this was a live, upcoming booking.
    const upcoming = new Date(booking.dates.checkOut) >= todayUtc();
    if (ACTIVE_STATUSES.includes(booking.status) && upcoming && booking.guest?.email) {
        queueEmail({
            email: booking.guest.email,
            subject: 'Beyond Heaven - Booking Cancelled',
            message: `Dear ${booking.guest.name},\n\nYour booking at ${booking.room?.name || 'Beyond Heaven'} for ${formatDay(booking.dates.checkIn)} - ${formatDay(booking.dates.checkOut)} has been CANCELLED.\n\nIf you have any questions, please contact us.\n\nWarm regards,\nBeyond Heaven Team`
        }, 'booking deletion notice');
    }

    res.json({ success: true, data: {} });
});

// @desc    List bookings with optional filters
// @route   GET /api/bookings
// @access  Private/Admin
exports.getBookings = asyncHandler(async (req, res) => {
    const { startDate, endDate, source, search, propertyId, status } = req.validatedQuery || {};
    const query = {};

    if (startDate || endDate) {
        query['dates.checkIn'] = {};
        if (startDate) query['dates.checkIn'].$gte = startDate;
        if (endDate) query['dates.checkIn'].$lt = addDays(endDate, 1);
    }
    if (source) query.source = source;
    if (status) query.status = status;
    if (search) {
        const pattern = new RegExp(escapeRegex(search), 'i');
        query.$or = [{ 'guest.name': pattern }, { 'guest.email': pattern }, { 'guest.phone': pattern }];
    }
    if (propertyId) {
        const rooms = await Room.find({ propertyId }).select('_id').lean();
        query.room = { $in: rooms.map((r) => r._id) };
    }

    const bookings = await Booking.find(query)
        .populate({ path: 'room', select: 'name type quantity propertyId', populate: { path: 'propertyId', select: 'name' } })
        .sort('-createdAt')
        .lean();

    res.json({ success: true, count: bookings.length, data: bookings });
});
