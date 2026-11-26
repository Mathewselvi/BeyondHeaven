import { useState, useEffect } from 'react';
import api, { getErrorMessage } from '../../utils/api';
import { Check, X, Calendar, Eye, Printer } from 'lucide-react';
import { format } from 'date-fns';
import { formatDay, nightsBetween, toIsoDay } from '../../utils/format';

const nightsOf = (b) => nightsBetween(toIsoDay(b.dates.checkIn), toIsoDay(b.dates.checkOut));
const day = (value) => formatDay(value, { day: '2-digit', month: 'short', year: 'numeric' });

const AdminBookings = () => {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all'); // 'all', 'pending', 'confirmed'
    const [search, setSearch] = useState('');
    const [selectedBooking, setSelectedBooking] = useState(null);

    const [error, setError] = useState('');
    const [updatingId, setUpdatingId] = useState(null);

    useEffect(() => {
        let active = true;
        api.get('/bookings')
            .then((res) => {
                if (!active) return;
                setBookings(res.data.data || []);
                setError('');
            })
            .catch((err) => active && setError(getErrorMessage(err, 'Could not load bookings.')))
            .finally(() => active && setLoading(false));
        return () => { active = false; };
    }, []);

    const handleUpdateStatus = async (id, status) => {
        const verb = status === 'confirmed' ? 'approve' : 'cancel';
        if (!window.confirm(`Are you sure you want to ${verb} this booking? The guest will be emailed.`)) return;

        setUpdatingId(id);
        try {
            const res = await api.put(`/bookings/${id}`, { status });
            setBookings((list) => list.map((b) => (b._id === id ? { ...b, ...res.data.data } : b)));
        } catch (err) {
            alert(getErrorMessage(err, 'Failed to update booking'));
        } finally {
            setUpdatingId(null);
        }
    };

    const filteredBookings = bookings.filter(b => {
        const matchesStatus = filter === 'all' ? b.status !== 'cancelled' : b.status === filter;
        const matchesSearch = search === '' || 
            (b.guest?.name && b.guest.name.toLowerCase().includes(search.toLowerCase())) || 
            (b._id && b._id.toLowerCase().includes(search.toLowerCase())) ||
            (b.guest?.email && b.guest.email.toLowerCase().includes(search.toLowerCase()));
        return matchesStatus && matchesSearch;
    });

    if (loading) return <div className="p-8">Loading Bookings...</div>;
    if (error) return <div className="p-8 text-red-600" role="alert">{error}</div>;

    return (
        <div>
            <div className="print:hidden">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                    <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Bookings</h1>
                    <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
                        {/* Search Bar */}
                        <div className="relative flex-1 sm:min-w-[250px]">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                            </div>
                            <input
                                type="text"
                                placeholder="Search Name, Email, or ID..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-black transition-colors"
                            />
                        </div>
                        
                        {/* Status Filters */}
                        <div className="flex gap-2 bg-white p-1 rounded-lg border border-gray-200 overflow-x-auto">
                            {['all', 'pending', 'confirmed', 'cancelled'].map(f => (
                                <button
                                    key={f}
                                    onClick={() => setFilter(f)}
                                    className={`px-4 py-2 rounded-md text-sm font-medium transition-all whitespace-nowrap ${filter === f ? 'bg-black text-white shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
                                >
                                    {f.charAt(0).toUpperCase() + f.slice(1)}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="card p-0 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-gray-50 border-b border-gray-100">
                                    <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Guest</th>
                                    <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Room Details</th>
                                    <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Total</th>
                                    <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider text-center">Status</th>
                                    <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 text-sm">
                                {filteredBookings.map((booking) => (
                                    <tr key={booking._id} className="hover:bg-gray-50 transition-colors bg-white">
                                        <td className="px-6 py-5">
                                            <div className="font-bold text-gray-900">{booking.guest.name}</div>
                                            <div className="text-xs text-gray-400 mt-0.5">{booking.guest.email}</div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="font-medium text-gray-700">{booking.room?.name || 'Unknown Room'}</div>
                                            <div className="flex items-center gap-2 mt-1">
                                                <div className="text-xs text-gray-400 flex items-center gap-1">
                                                    <Calendar size={12} />
                                                    {day(booking.dates.checkIn)} - {day(booking.dates.checkOut)}
                                                </div>
                                                <span className={`px-1.5 py-0.5 rounded-[4px] text-[10px] uppercase font-bold ${booking.source === 'site' || !booking.source ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600'}`}>
                                                    {booking.source || 'site'}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-5 font-mono font-medium text-gray-900">₹{(booking.totalPrice || 0).toLocaleString('en-IN')}</td>
                                        <td className="px-6 py-5 text-center">
                                            <span className={`inline-flex px-3 py-1 text-xs font-bold rounded-full border
                                                ${booking.status === 'confirmed' ? 'bg-black text-white border-black' :
                                                    booking.status === 'pending' ? 'bg-white text-gray-900 border-gray-200' : 'bg-gray-100 text-gray-400 border-transparent'}
                                            `}>
                                                {booking.status.toUpperCase()}
                                            </span>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="flex justify-end flex-wrap gap-2">
                                                <button
                                                    onClick={() => setSelectedBooking(booking)}
                                                    className="border border-gray-200 text-gray-600 px-3 py-1.5 rounded text-xs font-semibold hover:bg-gray-50 transition-colors flex items-center gap-1"
                                                    title="View & Print"
                                                >
                                                    <Eye size={14} /> View
                                                </button>
                                                {booking.status === 'pending' && (
                                                    <button
                                                        onClick={() => handleUpdateStatus(booking._id, 'confirmed')}
                                                        disabled={updatingId === booking._id}
                                                        className="disabled:opacity-50 bg-black text-white px-3 py-1.5 rounded text-xs font-semibold hover:opacity-80 transition-opacity flex items-center gap-1"
                                                    >
                                                        <Check size={14} /> Approve
                                                    </button>
                                                )}
                                                {booking.status !== 'cancelled' && (
                                                    <button
                                                        onClick={() => handleUpdateStatus(booking._id, 'cancelled')}
                                                        disabled={updatingId === booking._id}
                                                        className="disabled:opacity-50 flex items-center gap-1 border border-red-200 text-red-600 px-3 py-1.5 rounded text-xs font-semibold hover:bg-red-50 transition-colors"
                                                        title="Cancel"
                                                    >
                                                        <X size={14} /> Cancel
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {filteredBookings.length === 0 && (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-12 text-center text-gray-400">
                                            No bookings found.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* View & Print Modal */}
            {selectedBooking && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 print:hidden" onClick={() => setSelectedBooking(null)}>
                    <div role="dialog" aria-modal="true" aria-label="Booking details" className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto relative" onClick={(e) => e.stopPropagation()}>
                        {/* Header */}
                        <div className="sticky top-0 bg-white px-6 py-4 border-b border-gray-100 flex justify-between items-center z-10">
                            <div>
                                <h2 className="text-xl font-bold">Booking Details</h2>
                                <p className="text-xs text-gray-500 font-mono mt-1">ID: {selectedBooking._id}</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => window.print()}
                                    className="flex items-center gap-2 px-4 py-2 bg-black text-white rounded-lg hover:bg-gray-800 text-sm font-medium transition-colors whitespace-nowrap"
                                >
                                    <Printer size={16} /> Print Voucher
                                </button>
                                <button
                                    onClick={() => setSelectedBooking(null)}
                                    aria-label="Close"
                                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500"
                                >
                                    <X size={20} />
                                </button>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="p-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                {/* Guest Details */}
                                <div>
                                    <h3 className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-4 border-b pb-2">Guest Information</h3>
                                    <div className="space-y-3">
                                        <div>
                                            <p className="text-xs text-gray-500">Name</p>
                                            <p className="font-semibold text-gray-900">{selectedBooking.guest.name}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500">Email</p>
                                            <p className="font-medium text-gray-900">{selectedBooking.guest.email}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500">Phone</p>
                                            <p className="font-medium text-gray-900">{selectedBooking.guest.phone || 'N/A'}</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Stay Details */}
                                <div>
                                    <h3 className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-4 border-b pb-2">Stay Details</h3>
                                    <div className="space-y-3">
                                        <div>
                                            <p className="text-xs text-gray-500">Dates</p>
                                            <p className="font-semibold text-gray-900">
                                                {day(selectedBooking.dates.checkIn)} - {day(selectedBooking.dates.checkOut)}
                                            </p>
                                            <p className="text-xs text-gray-500 mt-0.5">
                                                ({nightsOf(selectedBooking)} Nights)
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-gray-500">Guests</p>
                                            <p className="font-medium text-gray-900">
                                                {selectedBooking.guests.adults} Adults
                                                {selectedBooking.guests.children > 0 && `, ${selectedBooking.guests.children} Children`}
                                                {selectedBooking.guests.extraBeds > 0 && ` (+${selectedBooking.guests.extraBeds} Extra Beds)`}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Room & Financials */}
                                <div className="md:col-span-2">
                                    <h3 className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-4 border-b pb-2">Room & Payment</h3>
                                    <div className="bg-gray-50 rounded-xl p-4 flex flex-col md:flex-row justify-between items-center gap-4 border border-gray-100">
                                        <div>
                                            <p className="text-xs text-gray-500">Accommodation</p>
                                            <p className="font-bold text-gray-900 text-lg">{selectedBooking.room?.name || 'Unknown Room'}</p>
                                            <p className="text-sm text-gray-600">{selectedBooking.room?.propertyId?.name || ''}</p>
                                            {selectedBooking.mealPlan && (
                                                <span className="inline-block mt-2 px-2 py-0.5 bg-white border border-gray-200 rounded text-xs font-bold text-gray-600 uppercase tracking-wide">
                                                    Plan: {selectedBooking.mealPlan}
                                                </span>
                                            )}
                                        </div>
                                        <div className="text-right border-t md:border-t-0 md:border-l border-gray-200 pt-4 md:pt-0 md:pl-6 w-full md:w-auto">
                                            <p className="text-xs text-gray-500">Total Payable</p>
                                            <p className="font-black text-3xl text-gray-900 font-mono tracking-tighter">
                                                ₹{selectedBooking.totalPrice?.toLocaleString('en-IN') || 0}
                                            </p>
                                            <div className="flex gap-4 justify-end mt-2">
                                                <div className="text-right">
                                                    <p className="text-[10px] uppercase text-gray-500 font-bold">Advance</p>
                                                    <p className="font-mono text-sm text-gray-600">₹{(selectedBooking.advanceAmount || 0).toLocaleString('en-IN')}</p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-[10px] uppercase text-gray-500 font-bold">Balance</p>
                                                    <p className="font-mono font-bold text-sm text-red-600">₹{((selectedBooking.totalPrice || 0) - (selectedBooking.advanceAmount || 0)).toLocaleString('en-IN')}</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Print View Envelope - OPEN SANS AND B&W */}
            {selectedBooking && (
                <div 
                    className="hidden print:block text-black p-0 m-0 w-full" 
                    style={{ fontFamily: '"Open Sans", sans-serif' }}
                >
                    {/* Header */}
                    <div className="text-center mb-8 pb-4 border-b-2 border-black">
                        <h1 className="text-4xl font-bold uppercase tracking-widest mb-1">Beyond Heaven</h1>
                        <p className="text-sm uppercase tracking-widest text-black">Luxury Resort & Stays</p>
                        <h2 className="text-2xl font-bold uppercase mt-6 tracking-wide">Booking Voucher</h2>
                        <p className="text-xs mt-1 text-black font-semibold">Booking ID: {selectedBooking._id}  |  Date: {format(new Date(), 'dd MMM yyyy, HH:mm')}</p>
                    </div>

                    {/* Content Grid */}
                    <div className="grid grid-cols-2 gap-12 mb-10">
                        {/* Left Col */}
                        <div>
                            <h3 className="text-xs font-bold uppercase tracking-widest text-black mb-3 border-b border-black pb-1">Guest Information</h3>
                            <p className="font-bold text-lg mb-1">{selectedBooking.guest.name}</p>
                            <p className="text-black">{selectedBooking.guest.phone || 'N/A'}</p>
                            <p className="text-black">{selectedBooking.guest.email}</p>
                            
                            <h3 className="text-xs font-bold uppercase tracking-widest text-black mb-3 mt-6 border-b border-black pb-1">Booking Status</h3>
                            <p className="font-bold uppercase tracking-wider text-base">
                                {selectedBooking.status}
                            </p>
                            <p className="text-sm text-black uppercase mt-1">
                                Source: {selectedBooking.source || 'Website'}
                            </p>
                        </div>
                        
                        {/* Right Col */}
                        <div>
                            <h3 className="text-xs font-bold uppercase tracking-widest text-black mb-3 border-b border-black pb-1">Stay Details</h3>
                            <div className="space-y-3">
                                <div>
                                    <p className="text-xs text-black uppercase font-bold">Check In</p>
                                    <p className="font-bold text-base">{day(selectedBooking.dates.checkIn)}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-black uppercase font-bold">Check Out</p>
                                    <p className="font-bold text-base">{day(selectedBooking.dates.checkOut)}</p>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-xs text-black uppercase font-bold">Duration</p>
                                        <p className="font-bold text-base">{nightsOf(selectedBooking)} Nights</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-black uppercase font-bold">Guests</p>
                                        <p className="font-bold text-base">
                                            {selectedBooking.guests.adults} Adults
                                            {selectedBooking.guests.children > 0 && `, ${selectedBooking.guests.children} Children`}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Financial Room Block */}
                    <div className="border-t border-b border-black py-4 mb-16">
                        <table className="w-full text-left">
                            <thead>
                                <tr>
                                    <th className="font-bold uppercase tracking-wider text-xs text-black pb-2 border-b border-black">Accommodation Description</th>
                                    <th className="font-bold uppercase tracking-wider text-xs text-black pb-2 border-b border-black text-center">Meal Plan</th>
                                    <th className="font-bold uppercase tracking-wider text-xs text-black pb-2 border-b border-black text-right">Total Payable</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td className="pt-3">
                                        <p className="font-bold text-lg">{selectedBooking.room?.name || 'Unknown Room'}</p>
                                        <p className="text-black text-sm">{selectedBooking.room?.propertyId?.name || ''}</p>
                                        {selectedBooking.guests.extraBeds > 0 && (
                                            <p className="text-xs text-black mt-1 italic">Includes {selectedBooking.guests.extraBeds} Extra Bed(s)</p>
                                        )}
                                    </td>
                                    <td className="pt-3 text-center align-top font-bold text-base">
                                        {selectedBooking.mealPlan || 'CP'}
                                    </td>
                                    <td className="pt-3 text-right align-top">
                                        <p className="font-bold text-xl">₹{selectedBooking.totalPrice?.toLocaleString('en-IN') || 0}</p>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                        
                        <div className="flex justify-end mt-4 pt-3 border-t border-black">
                            <div className="w-64 space-y-1">
                                <div className="flex justify-between text-base font-bold text-black border-b border-black leading-relaxed">
                                    <span>Advance Paid:</span>
                                    <span>₹{(selectedBooking.advanceAmount || 0).toLocaleString('en-IN')}</span>
                                </div>
                                <div className="flex justify-between font-bold text-lg pt-1 text-black leading-relaxed border-b border-black">
                                    <span>Balance Due:</span>
                                    <span>₹{((selectedBooking.totalPrice || 0) - (selectedBooking.advanceAmount || 0)).toLocaleString('en-IN')}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Signatures */}
                    <div className="flex justify-between pt-10 mt-auto">
                        <div className="w-64 text-center">
                            <div className="border-t-2 border-dashed border-black pt-2">
                                <p className="text-sm font-bold uppercase tracking-widest text-black">Guest Signature</p>
                            </div>
                        </div>
                        <div className="w-64 text-center">
                            <div className="border-t-2 border-dashed border-black pt-2">
                                <p className="text-sm font-bold uppercase tracking-widest text-black">Authorized Signatory</p>
                                <p className="text-xs text-black font-bold mt-1 uppercase tracking-widest">Beyond Heaven</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                @media print {
                    @page { margin: 0.5cm; size: A4 portrait; }
                    body { background: white; margin: 0; padding: 0; }
                    /* Let standard Tailwind 'print:hidden' classes handle hiding */
                }
            `}</style>
        </div>
    );
};

export default AdminBookings;
