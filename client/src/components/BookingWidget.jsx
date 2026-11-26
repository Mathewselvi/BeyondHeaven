import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Users, Search } from 'lucide-react';
import useHydrated from '../hooks/useHydrated';
import { todayIso, addDaysIso, isIsoDay } from '../utils/format';

// Up to 18: the whole-property booking sleeps 18 guests.
const ADULT_OPTIONS = Array.from({ length: 18 }, (_, i) => i + 1);

const fieldClass ='w-full bg-transparent border-b border-gray-300 py-3 pl-8 focus:outline-none focus:border-primary transition-colors text-secondary font-medium tracking-wide';
const labelClass = 'text-xs uppercase tracking-widest font-bold text-gray-500';

const BookingWidget = () => {
    const navigate = useNavigate();
    const hydrated = useHydrated();
    const today = hydrated ? todayIso() : undefined;

    const [checkIn, setCheckIn] = useState('');
    const [checkOut, setCheckOut] = useState('');
    const [adults, setAdults] = useState(2);
    const [children, setChildren] = useState(0);
    const [error, setError] = useState('');

    const onCheckInChange = (value) => {
        setCheckIn(value);
        setError('');
        // Keep check-out after check-in.
        if (isIsoDay(value) && (!checkOut || checkOut <= value)) setCheckOut(addDaysIso(value, 1));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!isIsoDay(checkIn) || !isIsoDay(checkOut)) {
            setError('Please choose your check-in and check-out dates.');
            return;
        }
        if (checkOut <= checkIn) {
            setError('Check-out must be after check-in.');
            return;
        }
        const params = new URLSearchParams({ checkIn, checkOut, adults: String(adults), children: String(children) });
        navigate(`/search?${params}`);
    };

    return (
        <div className="relative z-30 mx-auto -mt-16 w-full max-w-5xl px-4">
            <form onSubmit={handleSubmit} noValidate className="flex flex-col items-end gap-6 rounded-sm bg-white p-6 shadow-2xl md:flex-row md:p-8" aria-label="Check availability">
                <div className="w-full flex-1 space-y-2">
                    <label htmlFor="bw-check-in" className={labelClass}>Check In</label>
                    <div className="group relative">
                        <Calendar className="absolute left-0 top-1/2 -translate-y-1/2 text-primary" size={20} aria-hidden="true" />
                        <input id="bw-check-in" type="date" min={today} className={fieldClass} value={checkIn} onChange={(e) => onCheckInChange(e.target.value)} required />
                    </div>
                </div>

                <div className="w-full flex-1 space-y-2">
                    <label htmlFor="bw-check-out" className={labelClass}>Check Out</label>
                    <div className="group relative">
                        <Calendar className="absolute left-0 top-1/2 -translate-y-1/2 text-primary" size={20} aria-hidden="true" />
                        <input
                            id="bw-check-out"
                            type="date"
                            min={isIsoDay(checkIn) ? addDaysIso(checkIn, 1) : today}
                            className={fieldClass}
                            value={checkOut}
                            onChange={(e) => { setCheckOut(e.target.value); setError(''); }}
                            required
                        />
                    </div>
                </div>

                <div className="w-full flex-1 space-y-2">
                    <label htmlFor="bw-adults" className={labelClass}>Adults</label>
                    <div className="group relative">
                        <Users className="absolute left-0 top-1/2 -translate-y-1/2 text-primary" size={20} aria-hidden="true" />
                        <select id="bw-adults" className={`${fieldClass} appearance-none`} value={adults} onChange={(e) => setAdults(Number(e.target.value))}>
                            {ADULT_OPTIONS.map((n) => (
                                <option key={n} value={n}>{n} Adult{n > 1 ? 's' : ''}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="w-full flex-1 space-y-2">
                    <label htmlFor="bw-children" className={labelClass}>Children</label>
                    <div className="group relative">
                        <Users className="absolute left-0 top-1/2 -translate-y-1/2 text-primary" size={20} aria-hidden="true" />
                        <select id="bw-children" className={`${fieldClass} appearance-none`} value={children} onChange={(e) => setChildren(Number(e.target.value))}>
                            {[0, 1, 2, 3, 4, 5, 6].map((n) => (
                                <option key={n} value={n}>{n} {n === 1 ? 'Child' : 'Children'}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="w-full md:w-auto">
                    <button type="submit" className="btn-primary w-full px-8 py-3 shadow-xl">
                        <Search size={18} aria-hidden="true" />
                        <span>Check Availability</span>
                    </button>
                </div>
            </form>
            {error && (
                <p role="alert" className="mt-3 rounded-sm bg-red-50 px-4 py-2 text-center text-sm text-red-700">{error}</p>
            )}
        </div>
    );
};

export default BookingWidget;
