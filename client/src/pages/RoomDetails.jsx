import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Check, MapPin, X, Calendar, Users, AlertCircle, Images, Loader2 } from 'lucide-react';
import SEO from '../components/SEO';
import ResponsiveImage from '../components/ResponsiveImage';
import Lightbox from '../components/Lightbox';
import RoomCard from '../components/RoomCard';
import useHydrated from '../hooks/useHydrated';
import { roomQuery, availabilityQuery, roomsQuery } from '../lib/queries';
import { getErrorMessage } from '../utils/api';
import { isIsoDay, todayIso, addDaysIso, nightsBetween, formatDay, formatInr } from '../utils/format';
import { roomJsonLd } from '../seo/meta';

const isObjectId = (value) => /^[a-f\d]{24}$/i.test(value || '');
const toInt = (value, fallback) => {
    const n = Number.parseInt(value, 10);
    return Number.isFinite(n) && n >= 0 ? n : fallback;
};

const MEAL_PLANS = [
    { id: 'EP', label: 'EP (Room only)', price: (room) => room.priceEP || room.price },
    { id: 'CP', label: 'CP (Breakfast)', price: (room) => room.price },
    { id: 'MAP', label: 'MAP (Breakfast + Dinner)', price: (room) => room.priceMAP || room.price }
];

const inputClass = 'w-full rounded border border-gray-200 bg-gray-50 p-3 pl-9 text-sm focus:border-primary focus:outline-none';

function RoomView({ id }) {
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const hydrated = useHydrated();
    const today = hydrated ? todayIso() : '';

    const { data: room, isPending, isError, error, refetch } = useQuery({ ...roomQuery(id), enabled: isObjectId(id) });

    const [checkIn, setCheckIn] = useState(() => (isIsoDay(params.get('checkIn')) ? params.get('checkIn') : ''));
    const [checkOut, setCheckOut] = useState(() => (isIsoDay(params.get('checkOut')) ? params.get('checkOut') : ''));
    const [adults, setAdults] = useState(() => Math.max(1, toInt(params.get('adults'), toInt(params.get('guests'), 2))));
    const [children, setChildren] = useState(() => toInt(params.get('children'), 0));
    const [mealPlan, setMealPlan] = useState('CP');
    const [wantsExtraBed, setWantsExtraBed] = useState(false);
    const [photoIndex, setPhotoIndex] = useState(null);

    const guests = adults + children;
    const offersExtraBed = Number(room?.priceExtraBed) > 0;
    const capacity = room ? room.maxGuests + (offersExtraBed ? 1 : 0) : 20;
    const needsExtraBed = Boolean(room) && guests > room.maxGuests;
    const extraBeds = needsExtraBed || wantsExtraBed ? 1 : 0;
    const overCapacity = Boolean(room) && guests > capacity;

    const nights = nightsBetween(checkIn, checkOut);
    const datesChosen = Boolean(checkIn && checkOut);
    const datesValid = nights > 0 && (!today || checkIn >= today);

    const availability = useQuery({
        ...availabilityQuery({ roomId: id, checkIn, checkOut, mealPlan, extraBeds }),
        enabled: Boolean(room) && datesValid && !overCapacity
    });
    const isAvailable = availability.data?.available;
    const quote = availability.data?.quote;

    const alternatives = useQuery({
        ...roomsQuery({ checkIn, checkOut, adults, children }),
        enabled: isAvailable === false
    });
    const recommendations = (alternatives.data || []).filter((r) => r._id !== id).slice(0, 3);

    if (!isObjectId(id) || (isError && error?.response?.status === 404)) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-4 pt-24 text-center">
                <SEO title="Room not found" path={`/rooms/${id}`} noindex />
                <h1 className="font-serif text-3xl text-secondary">Room not found</h1>
                <p className="text-gray-500">This room may have been renamed or removed.</p>
                <Link to="/rooms" className="btn-primary">See all rooms</Link>
            </div>
        );
    }

    if (isPending) {
        return (
            <div className="flex h-screen items-center justify-center font-serif text-xl italic text-primary" role="status">
                {/* Keeps a tab title while the room loads. */}
                <SEO title="Rooms & Suites" path={`/rooms/${id}`} />
                Loading experience…
            </div>
        );
    }

    // Only when there is nothing to show: a failed background refresh keeps the
    // room (e.g. the prerendered one) on screen.
    if (isError && !room) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-4 pt-24 text-center" role="alert">
                <h1 className="font-serif text-3xl text-secondary">We couldn&apos;t load this room</h1>
                <p className="text-gray-500">{getErrorMessage(error)}</p>
                <button type="button" onClick={() => refetch()} className="btn-primary">Try again</button>
            </div>
        );
    }

    const images = room.images || [];
    const plan = MEAL_PLANS.find((p) => p.id === mealPlan);
    const stayQuery = new URLSearchParams({
        roomId: id, checkIn, checkOut, adults: String(adults), children: String(children), mealPlan, extraBeds: String(extraBeds)
    });
    const canBook = datesValid && isAvailable === true && !overCapacity && !availability.isFetching;
    const backQuery = datesChosen ? `?${new URLSearchParams({ checkIn, checkOut, adults: String(adults), children: String(children) })}` : '';

    const onCheckIn = (value) => {
        setCheckIn(value);
        if (isIsoDay(value) && (!checkOut || checkOut <= value)) setCheckOut(addDaysIso(value, 1));
    };

    let buttonLabel = 'Book Now';
    if (!datesChosen) buttonLabel = 'Select Dates';
    else if (!datesValid) buttonLabel = 'Check Your Dates';
    else if (overCapacity) buttonLabel = 'Too Many Guests';
    else if (availability.isFetching) buttonLabel = 'Checking…';
    else if (isAvailable === false) buttonLabel = 'Unavailable';

    return (
        <div className="min-h-screen pb-20 pt-24">
            <SEO
                title={room.name}
                description={room.description || `${room.name} at Beyond Heaven, Munnar. Sleeps up to ${room.maxGuests} guests, from ${formatInr(room.priceEP || room.price)} per night.`}
                path={`/rooms/${id}`}
                image={images[0]}
                imageAlt={room.name}
                breadcrumbs={[{ name: 'Rooms & Suites', path: '/rooms' }, { name: room.name, path: `/rooms/${id}` }]}
                jsonLd={roomJsonLd(room)}
            />

            {/* Photo grid */}
            <div className="container-custom grid h-[60vh] w-full grid-cols-1 gap-1 pt-8 md:grid-cols-4 md:grid-rows-2">
                <button
                    type="button"
                    onClick={() => images.length && setPhotoIndex(0)}
                    className="group relative cursor-zoom-in overflow-hidden rounded-l-xl text-left md:col-span-2 md:row-span-2"
                    aria-label={images.length ? `Open photos of ${room.name}` : undefined}
                >
                    {images[0] ? (
                        <ResponsiveImage src={images[0]} alt={room.name} sizes="(min-width: 768px) 50vw, 100vw" priority className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    ) : (
                        <div className="h-full w-full bg-gray-300" />
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80" />
                    {images.length > 1 && (
                        <span className="absolute right-4 top-4 z-10 flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-xs font-bold text-black shadow-lg md:hidden">
                            <Images size={14} aria-hidden="true" /> {images.length} photos
                        </span>
                    )}
                </button>

                {images.slice(1, 5).map((img, idx) => (
                    <button
                        key={img}
                        type="button"
                        onClick={() => setPhotoIndex(idx + 1)}
                        className="group relative hidden cursor-zoom-in overflow-hidden md:block"
                        aria-label={`Open photo ${idx + 2} of ${room.name}`}
                    >
                        <ResponsiveImage src={img} alt={`${room.name}, photo ${idx + 2}`} sizes="25vw" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
                        <span className="absolute inset-0 bg-black/10 transition-colors group-hover:bg-transparent" />
                        {idx === 3 && images.length > 5 && (
                            <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-lg font-medium text-white">+{images.length - 5} more</span>
                        )}
                    </button>
                ))}
            </div>

            <div className="container-custom -mt-28 relative z-10 pointer-events-none md:-mt-32">
                <div className="pointer-events-auto max-w-2xl p-6 text-white">
                    <Link to={`/rooms${backQuery}`} className="mb-3 flex w-fit items-center gap-2 rounded-full bg-black/30 px-3 py-1 text-xs uppercase tracking-widest text-white/90 backdrop-blur-md hover:text-white">
                        <ArrowLeft size={12} aria-hidden="true" /> All rooms
                    </Link>
                    <h1 className="text-3xl leading-tight drop-shadow md:text-5xl">{room.name}</h1>
                    <p className="mt-2 flex items-center gap-2 text-sm text-white/90 drop-shadow"><MapPin size={14} aria-hidden="true" /> {room.propertyId?.location || 'Munnar, Kerala'}</p>
                </div>
            </div>

            <Lightbox images={images} index={photoIndex} onIndexChange={setPhotoIndex} label={room.name} />

            <div className="container-custom grid grid-cols-1 gap-12 py-12 lg:grid-cols-3">
                <div className="space-y-12 lg:col-span-2">
                    <section>
                        <h2 className="mb-6 text-2xl text-secondary">About this stay</h2>
                        <p className="whitespace-pre-line text-lg font-light leading-loose text-gray-500">
                            {room.description || 'Details for this stay are coming soon. Contact us and we will be happy to help.'}
                        </p>
                        <p className="mt-6 flex items-center gap-2 text-sm text-gray-600">
                            <Users size={16} className="text-primary" aria-hidden="true" />
                            Sleeps up to {room.maxGuests} guest{room.maxGuests === 1 ? '' : 's'}{offersExtraBed ? ` (+1 with an extra bed at ${formatInr(room.priceExtraBed)}/night)` : ''}
                        </p>
                    </section>

                    {room.features?.length > 0 && (
                        <section>
                            <h2 className="mb-6 text-2xl text-secondary">Amenities</h2>
                            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                                {room.features.map((feature) => (
                                    <li key={feature} className="flex items-center gap-3 rounded-sm bg-gray-50 p-4 text-gray-600">
                                        <Check size={18} className="shrink-0 text-primary" aria-hidden="true" />
                                        <span className="text-sm capitalize tracking-wide">{feature}</span>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}

                    {isAvailable === false && (
                        <section className="animate-fade-in rounded-xl border border-red-100 bg-red-50 p-8">
                            <div className="mb-4 flex items-center gap-3 text-red-700">
                                <AlertCircle aria-hidden="true" />
                                <h2 className="text-xl font-medium">This room is unavailable for your dates</h2>
                            </div>
                            {recommendations.length > 0 ? (
                                <>
                                    <p className="mb-6 text-gray-600">
                                        These stays are free for <strong>{formatDay(checkIn)} – {formatDay(checkOut)}</strong>:
                                    </p>
                                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                                        {recommendations.map((rec) => (
                                            <RoomCard key={rec._id} room={rec} query={backQuery} />
                                        ))}
                                    </div>
                                </>
                            ) : (
                                <p className="text-gray-600">Please try different dates, or contact us and we&apos;ll help you find a stay.</p>
                            )}
                        </section>
                    )}
                </div>

                {/* Booking card */}
                <aside className="lg:col-span-1" aria-label="Book this room">
                    <div className="glass sticky top-32 border-t-4 border-primary p-8 shadow-2xl">
                        <div className="mb-6 border-b border-gray-100 pb-6">
                            <span className="mb-1 block text-xs uppercase tracking-widest text-gray-500">Price per night ({mealPlan})</span>
                            <span className="font-serif text-3xl text-primary">{formatInr(plan.price(room))}</span>
                        </div>

                        <fieldset className="mb-6 space-y-2">
                            <legend className="mb-2 block text-xs uppercase tracking-wider text-gray-500">Meal plan</legend>
                            {MEAL_PLANS.map((option) => (
                                <label key={option.id} className={`flex cursor-pointer items-center justify-between rounded border p-3 transition-colors ${mealPlan === option.id ? 'border-primary bg-primary/5' : 'border-gray-200 hover:border-primary/50'}`}>
                                    <span className="flex items-center gap-2">
                                        <input type="radio" name="mealPlan" value={option.id} checked={mealPlan === option.id} onChange={() => setMealPlan(option.id)} className="accent-primary" />
                                        <span className="text-sm font-medium">{option.label}</span>
                                    </span>
                                    <span className="text-xs font-bold text-gray-600">{formatInr(option.price(room))}</span>
                                </label>
                            ))}
                        </fieldset>

                        <div className="mb-6 space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="rd-check-in" className="mb-2 block text-xs uppercase tracking-wider text-gray-500">Check in</label>
                                    <div className="relative">
                                        <input id="rd-check-in" type="date" min={today || undefined} value={checkIn} onChange={(e) => onCheckIn(e.target.value)} className={inputClass} />
                                        <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
                                    </div>
                                </div>
                                <div>
                                    <label htmlFor="rd-check-out" className="mb-2 block text-xs uppercase tracking-wider text-gray-500">Check out</label>
                                    <div className="relative">
                                        <input id="rd-check-out" type="date" min={isIsoDay(checkIn) ? addDaysIso(checkIn, 1) : today || undefined} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className={inputClass} />
                                        <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="rd-adults" className="mb-2 block text-xs uppercase tracking-wider text-gray-500">Adults</label>
                                    <div className="relative">
                                        <select id="rd-adults" value={adults} onChange={(e) => setAdults(Number(e.target.value))} className={`${inputClass} appearance-none`}>
                                            {Array.from({ length: Math.max(capacity, adults) }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
                                        </select>
                                        <Users size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
                                    </div>
                                </div>
                                <div>
                                    <label htmlFor="rd-children" className="mb-2 block text-xs uppercase tracking-wider text-gray-500">Children</label>
                                    <div className="relative">
                                        <select id="rd-children" value={children} onChange={(e) => setChildren(Number(e.target.value))} className={`${inputClass} appearance-none`}>
                                            {Array.from({ length: Math.max(capacity, children + 1) }, (_, i) => i).map((n) => <option key={n} value={n}>{n}</option>)}
                                        </select>
                                        <Users size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {offersExtraBed && (
                            <label className="mb-6 flex cursor-pointer items-center justify-between rounded border border-gray-200 p-3 transition-colors hover:border-primary/50">
                                <span className="flex items-center gap-3">
                                    <input type="checkbox" checked={extraBeds > 0} disabled={needsExtraBed} onChange={(e) => setWantsExtraBed(e.target.checked)} className="h-4 w-4 accent-primary" />
                                    <span className="text-sm">
                                        <span className="block font-medium">Extra bed</span>
                                        <span className="text-xs text-gray-500">{needsExtraBed ? 'Included for your group size' : 'For an additional guest'}</span>
                                    </span>
                                </span>
                                <span className="text-xs font-bold text-gray-600">+{formatInr(room.priceExtraBed)}/night</span>
                            </label>
                        )}

                        <div className="mb-6 min-h-[1.5rem] text-sm" aria-live="polite">
                            {overCapacity ? (
                                <p className="flex items-center gap-2 rounded bg-red-50 p-3 text-red-600"><X size={16} aria-hidden="true" /> This room sleeps up to {capacity} guests.</p>
                            ) : datesChosen && !datesValid ? (
                                <p className="flex items-center gap-2 rounded bg-red-50 p-3 text-red-600"><X size={16} aria-hidden="true" /> Please choose a future check-in and a later check-out.</p>
                            ) : availability.isFetching ? (
                                <p className="flex items-center gap-2 text-gray-500"><Loader2 size={16} className="animate-spin" aria-hidden="true" /> Checking availability…</p>
                            ) : availability.isError ? (
                                <p className="rounded bg-red-50 p-3 text-red-600">{getErrorMessage(availability.error)}</p>
                            ) : isAvailable === true ? (
                                <p className="flex items-center gap-2 rounded bg-green-50 p-3 text-green-700"><Check size={16} aria-hidden="true" /> Available for your dates</p>
                            ) : isAvailable === false ? (
                                <p className="flex items-center gap-2 rounded bg-red-50 p-3 text-red-600"><X size={16} aria-hidden="true" /> {availability.data?.message || 'Unavailable for these dates'}</p>
                            ) : null}
                        </div>

                        {isAvailable === true && quote && !availability.isFetching && (
                            <div className="mb-6 space-y-1 border-t border-gray-100 pt-4">
                                <div className="flex justify-between font-serif text-lg font-bold text-secondary">
                                    <span>Total</span>
                                    <span>{formatInr(quote.total)}</span>
                                </div>
                                <p className="text-right text-xs text-gray-400">
                                    {quote.nights} night{quote.nights > 1 ? 's' : ''}{extraBeds ? ' · incl. extra bed' : ''}
                                </p>
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={() => navigate(`/checkout?${stayQuery}`)}
                            disabled={!canBook}
                            className={`block w-full rounded py-4 text-center transition-all duration-300 ${canBook ? 'btn-primary shadow-lg hover:shadow-xl' : 'cursor-not-allowed bg-gray-300 text-gray-500'}`}
                        >
                            {buttonLabel}
                        </button>
                        <p className="mt-4 text-center text-xs text-gray-400">
                            {isAvailable === false ? 'Try other dates or see the suggestions' : "You won't be charged yet"}
                        </p>
                    </div>
                </aside>
            </div>
        </div>
    );
}

const RoomDetails = () => {
    const { id } = useParams();
    // A new room starts with fresh state (photos, availability, choices).
    return <RoomView key={id} id={id} />;
};

export default RoomDetails;
