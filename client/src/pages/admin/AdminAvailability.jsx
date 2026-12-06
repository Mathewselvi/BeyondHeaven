import { useState, useEffect } from 'react';
import api, { getErrorMessage } from '../../utils/api';
import { todayIso, toIsoDay, formatDay, isIsoDay } from '../../utils/format';

const AdminAvailability = () => {
    const [selectedDate, setSelectedDate] = useState(todayIso());
    const [error, setError] = useState('');
    const [rooms, setRooms] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [properties, setProperties] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [roomsRes, bookingsRes, propsRes] = await Promise.all([
                    api.get('/rooms'),
                    api.get('/bookings'),
                    api.get('/properties')
                ]);

                setRooms(roomsRes.data.data);
                setBookings(bookingsRes.data.data);
                setProperties(propsRes.data.data);
            } catch (err) {
                setError(getErrorMessage(err, 'Could not load availability.'));
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    // Dates are compared as calendar days (YYYY-MM-DD), so time zones can't shift them.
    const target = isIsoDay(selectedDate) ? selectedDate : todayIso();

    // 1. A booking occupies the nights from check-in up to, but not including,
    //    check-out: a guest leaving today does not occupy tonight.
    const todaysBookings = bookings.filter(b => {
        if (b.status === 'cancelled') return false;
        return toIsoDay(b.dates.checkIn) <= target && target < toIsoDay(b.dates.checkOut);
    });
    const departures = bookings.filter(b => b.status !== 'cancelled' && toIsoDay(b.dates.checkOut) === target);

    // 2. Group Rooms by Property and Calculate Stats
    const availabilityData = properties.map(property => {
        const propertyRooms = rooms.filter(r => r.propertyId?._id === property._id || r.propertyId === property._id);

        const roomStats = propertyRooms.map(room => {
            // Count active bookings for this room type on this date
            const bookedCount = todaysBookings.filter(b => b.room?._id === room._id).length;
            
            // Blocked ranges cover the nights from `from` to `to`, inclusive.
            const isBlocked = room.unavailableDates?.some(block => toIsoDay(block.from) <= target && target <= toIsoDay(block.to));

            const total = room.quantity || 1;
            // If blocked, available is automatically zero.
            const available = isBlocked ? 0 : Math.max(0, total - bookedCount);

            return {
                ...room,
                total,
                booked: bookedCount,
                blocked: Boolean(isBlocked),
                available
            };
        });

        return {
            ...property,
            stats: roomStats
        };
    });

    if (loading) return <div className="p-8">Loading Availability...</div>;
    if (error) return <div className="p-8 text-red-600" role="alert">{error}</div>;

    return (
        <div className="min-h-screen">
            <h1 className="text-3xl font-bold text-gray-900 tracking-tight mb-8">Availability Calendar</h1>

            {/* Date Picker Section */}
            <div className="card mb-8 flex items-center gap-4">
                <label htmlFor="availability-date" className="text-xs font-bold text-gray-700 uppercase tracking-wide">Check availability for the night of:</label>
                <input
                    id="availability-date"
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="input-field w-auto py-2"
                />
                <button type="button" onClick={() => setSelectedDate(todayIso())} className="text-sm font-medium text-gray-500 underline hover:text-black">Today</button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">

                {/* Room Availability Tables (Left Col) */}
                <div className="lg:col-span-2 space-y-6">
                    <h2 className="text-lg font-bold text-gray-900">Room Availability</h2>

                    {availabilityData.map(property => (
                        <div key={property._id} className="card p-0 overflow-hidden border border-gray-100">
                            <div className="px-6 py-4 bg-gray-50 border-b border-gray-100 font-bold text-gray-900">
                                {property.name}
                            </div>
                            <table className="w-full text-left text-sm">
                                <thead className="text-xs text-gray-400 uppercase font-semibold bg-white border-b border-gray-100">
                                    <tr>
                                        <th className="px-6 py-4">Room Type</th>
                                        <th className="px-6 py-4 text-center">Total</th>
                                        <th className="px-6 py-4 text-center text-gray-900">Booked</th>
                                        <th className="px-6 py-4 text-center text-black">Available</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {property.stats.map(stat => (
                                        <tr key={stat._id} className="hover:bg-gray-50 transition-colors">
                                            <td className="px-6 py-4 font-medium text-gray-700">{stat.name}</td>
                                            <td className="px-6 py-4 text-center text-gray-400">{stat.total}</td>
                                            <td className="px-6 py-4 text-center text-red-600 font-bold">{stat.booked}</td>
                                            <td className="px-6 py-4 text-center text-black font-bold text-lg">{stat.available}{stat.blocked && <span className="ml-2 align-middle text-[10px] font-bold uppercase text-orange-600">Blocked</span>}</td>
                                        </tr>
                                    ))}
                                    {property.stats.length === 0 && (
                                        <tr><td colSpan="4" className="text-center p-8 text-gray-400">No rooms configured.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    ))}
                </div>

                {/* Bookings List (Right Col) */}
                <div>
                    <h2 className="text-lg font-bold text-gray-900 mb-6">Staying on {formatDay(target)}</h2>
                    <div className="card p-0 overflow-hidden border border-gray-100 min-h-[200px]">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 text-xs text-gray-400 uppercase font-semibold border-b border-gray-100">
                                <tr>
                                    <th className="px-5 py-4">Customer</th>
                                    <th className="px-5 py-4">Room</th>
                                    <th className="px-5 py-4 text-right">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {todaysBookings.map(b => (
                                    <tr key={b._id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-5 py-3 font-bold text-gray-900">{b.guest.name}</td>
                                        <td className="px-5 py-3 text-gray-500 text-xs">{b.room?.name}</td>
                                        <td className="px-5 py-3 text-right">
                                            <span className={`text-[10px] uppercase font-bold px-2 py-1 rounded-full border ${b.status === 'confirmed' ? 'bg-black text-white border-black' : 'bg-white text-gray-500 border-gray-200'
                                                }`}>
                                                {b.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                                {todaysBookings.length === 0 && (
                                    <tr>
                                        <td colSpan="3" className="p-8 text-center text-gray-400">
                                            No bookings for this date.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    {departures.length > 0 && (
                        <p className="mt-4 text-sm text-gray-500">
                            Checking out this morning: {departures.map(b => `${b.guest.name} (${b.room?.name || 'room'})`).join(', ')}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AdminAvailability;
