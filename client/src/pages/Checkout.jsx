import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle, Loader2 } from 'lucide-react';
import SEO from '../components/SEO';
import api, { getErrorMessage } from '../utils/api';
import { roomQuery, availabilityQuery } from '../lib/queries';
import { isIsoDay, nightsBetween, formatDay, formatInr } from '../utils/format';

const toInt = (value, fallback, min, max) => {
    const n = Number.parseInt(value, 10);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

const inputClass = 'w-full border border-gray-200 bg-gray-50 p-3 transition-colors focus:border-primary focus:outline-none';
const labelClass = 'mb-2 block text-xs font-bold uppercase tracking-widest text-gray-500';

function readStay(params) {
    const roomId = params.get('roomId') || '';
    const checkIn = params.get('checkIn') || '';
    const checkOut = params.get('checkOut') || '';
    const stay = {
        roomId,
        checkIn,
        checkOut,
        adults: toInt(params.get('adults') ?? params.get('guests'), 1, 1, 50),
        children: toInt(params.get('children'), 0, 0, 50),
        extraBeds: toInt(params.get('extraBeds'), 0, 0, 5),
        mealPlan: ['EP', 'CP', 'MAP'].includes(params.get('mealPlan')) ? params.get('mealPlan') : 'CP'
    };
    stay.valid = /^[a-f\d]{24}$/i.test(roomId) && isIsoDay(checkIn) && isIsoDay(checkOut) && nightsBetween(checkIn, checkOut) > 0;
    return stay;
}

const Checkout = () => {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [params] = useSearchParams();
    const stay = readStay(params);

    const [form, setForm] = useState({ name: '', email: '', phone: '' });
    const [termsAccepted, setTermsAccepted] = useState(false);

    const roomResult = useQuery({ ...roomQuery(stay.roomId), enabled: stay.valid });
    const room = roomResult.data;
    const availability = useQuery({
        ...availabilityQuery({ roomId: stay.roomId, checkIn: stay.checkIn, checkOut: stay.checkOut, mealPlan: stay.mealPlan, extraBeds: stay.extraBeds }),
        enabled: stay.valid
    });
    const quote = availability.data?.quote;
    const unavailable = availability.data?.available === false;

    const booking = useMutation({
        mutationFn: async () => (await api.post('/bookings', {
            roomId: stay.roomId,
            checkIn: stay.checkIn,
            checkOut: stay.checkOut,
            guests: { adults: stay.adults, children: stay.children, extraBeds: stay.extraBeds },
            guest: { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() },
            mealPlan: stay.mealPlan
        })).data.data,
        onSuccess: () => {
            // Availability has changed; don't show stale results anywhere.
            queryClient.invalidateQueries({ queryKey: ['availability'] });
            queryClient.invalidateQueries({ queryKey: ['rooms'] });
        }
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!termsAccepted || booking.isPending) return;
        booking.mutate();
    };

    if (!stay.valid) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-50 px-4 pt-24 text-center">
                <SEO title="Checkout" path="/checkout" noindex />
                <h1 className="font-serif text-3xl text-secondary">Your booking details are incomplete</h1>
                <p className="max-w-md text-gray-500">Please choose a room and your dates first.</p>
                <Link to="/rooms" className="btn-primary">Browse rooms</Link>
            </div>
        );
    }

    if (booking.isSuccess) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 pt-24">
                <SEO title="Booking request received" path="/checkout" noindex />
                <div className="max-w-lg border-t-4 border-primary bg-white p-8 text-center shadow-2xl md:p-12" role="status">
                    <div className="mb-6 flex justify-center">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600">
                            <CheckCircle size={32} aria-hidden="true" />
                        </div>
                    </div>
                    <h1 className="mb-4 text-3xl text-secondary">Request received</h1>
                    <p className="mb-8 leading-relaxed text-gray-500">
                        Thank you, {form.name.trim()}. We have received your booking request for <strong>{room?.name || 'your room'}</strong>,
                        {' '}{formatDay(stay.checkIn)} – {formatDay(stay.checkOut)}.
                        <br /><br />
                        Your booking is <strong>pending</strong>. Our team will confirm it by email at <strong>{form.email.trim()}</strong> shortly.
                    </p>
                    <button type="button" onClick={() => navigate('/')} className="btn-outline border-secondary text-secondary hover:bg-secondary hover:text-white">
                        Return Home
                    </button>
                </div>
            </div>
        );
    }

    const nights = nightsBetween(stay.checkIn, stay.checkOut);
    const blockReason = unavailable ? (availability.data?.message || 'This room is no longer available for these dates.') : '';

    return (
        <div className="min-h-screen bg-slate-50 pb-20 pt-32">
            <SEO title="Confirm your stay" path="/checkout" noindex />
            <div className="container-custom mx-auto max-w-4xl">
                <h1 className="mb-8 text-3xl text-secondary">Confirm Your Stay</h1>

                <div className="grid grid-cols-1 gap-8 md:grid-cols-5">
                    <div className="border border-gray-100 bg-white p-8 shadow-sm md:col-span-3">
                        <h2 className="mb-6 text-xl">Guest Information</h2>

                        {(booking.isError || blockReason) && (
                            <div className="mb-6 bg-red-50 p-4 text-sm text-red-600" role="alert">
                                {booking.isError ? getErrorMessage(booking.error, 'Booking failed. Please try again.') : blockReason}
                                {unavailable && <> <Link to={`/rooms/${stay.roomId}`} className="underline">Choose other dates</Link></>}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div>
                                <label htmlFor="co-name" className={labelClass}>Full Name</label>
                                <input id="co-name" type="text" required minLength={2} maxLength={100} autoComplete="name" className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                            </div>
                            <div>
                                <label htmlFor="co-email" className={labelClass}>Email Address</label>
                                <input id="co-email" type="email" required maxLength={254} autoComplete="email" className={inputClass} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                            </div>
                            <div>
                                <label htmlFor="co-phone" className={labelClass}>Phone Number</label>
                                <input id="co-phone" type="tel" required pattern="[\+0-9\(\)\-\s\.]{6,25}" title="Digits, spaces and + - ( ) only" autoComplete="tel" className={inputClass} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98765 43210" />
                            </div>

                            <div className="flex items-start gap-3 rounded-lg border border-gray-100 bg-gray-50 p-4">
                                <input type="checkbox" id="terms" required className="mt-1 h-4 w-4 accent-primary" checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} />
                                <label htmlFor="terms" className="text-sm leading-relaxed text-gray-600">
                                    I agree to the <a href="/terms" target="_blank" rel="noopener" className="text-primary underline hover:text-secondary">Terms &amp; Conditions</a>, Cancellation Policy and Important Notes.
                                </label>
                            </div>

                            <button
                                type="submit"
                                disabled={booking.isPending || !termsAccepted || unavailable}
                                className="btn-primary mt-4 w-full py-4 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {booking.isPending ? <><Loader2 size={18} className="animate-spin" aria-hidden="true" /> Sending request…</> : 'Submit Request'}
                            </button>
                        </form>
                    </div>

                    <div className="md:col-span-2">
                        <div className="sticky top-32 bg-secondary p-8 text-white">
                            <h2 className="mb-6 text-xl text-primary">Booking Summary</h2>
                            {roomResult.isPending ? (
                                <p className="text-sm text-gray-400">Loading…</p>
                            ) : !room ? (
                                <p className="text-sm text-gray-400">This room could not be loaded. <Link to="/rooms" className="underline">See all rooms</Link></p>
                            ) : (
                                <dl>
                                    <div className="mb-4">
                                        <dt className="mb-1 text-xs uppercase tracking-widest text-gray-400">Room</dt>
                                        <dd className="text-lg font-medium">{room.name}</dd>
                                    </div>
                                    <div className="mb-4 flex flex-col gap-2 border-t border-white/10 pt-4 text-sm">
                                        <div className="flex justify-between"><dt className="text-gray-400">Check in</dt><dd>{formatDay(stay.checkIn)}</dd></div>
                                        <div className="flex justify-between"><dt className="text-gray-400">Check out</dt><dd>{formatDay(stay.checkOut)}</dd></div>
                                        <div className="flex justify-between"><dt className="text-gray-400">Nights</dt><dd>{nights}</dd></div>
                                        <div className="flex justify-between">
                                            <dt className="text-gray-400">Guests</dt>
                                            <dd>{stay.adults} adult{stay.adults > 1 ? 's' : ''}{stay.children ? `, ${stay.children} child${stay.children > 1 ? 'ren' : ''}` : ''}</dd>
                                        </div>
                                        <div className="flex justify-between"><dt className="text-gray-400">Meal plan</dt><dd>{stay.mealPlan}</dd></div>
                                        {stay.extraBeds > 0 && (
                                            <div className="flex justify-between"><dt className="text-gray-400">Extra bed</dt><dd>{stay.extraBeds} × {formatInr(room.priceExtraBed)}/night</dd></div>
                                        )}
                                    </div>
                                    <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-4">
                                        <dt className="text-sm text-gray-400">Total</dt>
                                        <dd className="font-serif text-2xl text-primary">
                                            {availability.isPending ? '…' : quote ? formatInr(quote.total) : '—'}
                                        </dd>
                                    </div>
                                    <p className="mt-2 text-xs text-gray-400">No payment is taken online. Our team will contact you about payment (cash or UPI).</p>
                                </dl>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Checkout;
