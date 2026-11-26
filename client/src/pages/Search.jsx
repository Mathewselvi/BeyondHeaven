import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Calendar, Users } from 'lucide-react';
import SEO from '../components/SEO';
import RoomCard from '../components/RoomCard';
import ResponsiveImage from '../components/ResponsiveImage';
import { roomsQuery, pageContentQuery, useSettings } from '../lib/queries';
import { isIsoDay, formatDay, formatInr } from '../utils/format';
import { telHref, absoluteUrl } from '../utils/site';

const toInt = (value, min, max) => {
    const n = Number.parseInt(value, 10);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : undefined;
};

/** Reads and validates the search from the URL. */
function useStaySearch() {
    const [params] = useSearchParams();
    const checkIn = isIsoDay(params.get('checkIn')) ? params.get('checkIn') : '';
    const checkOut = isIsoDay(params.get('checkOut')) ? params.get('checkOut') : '';
    const hasDates = Boolean(checkIn && checkOut && checkOut > checkIn);
    const adults = toInt(params.get('adults'), 1, 50) ?? toInt(params.get('guests'), 1, 50) ?? 2;
    const children = toInt(params.get('children'), 0, 50) ?? 0;
    return { checkIn, checkOut, hasDates, adults, children };
}

const Search = () => {
    const { pathname } = useLocation();
    const isSearch = pathname === '/search';
    const { checkIn, checkOut, hasDates, adults, children } = useStaySearch();
    const { settings } = useSettings();

    const filter = isSearch && hasDates ? { checkIn, checkOut, adults, children } : {};
    const { data: rooms = [], isPending, isError, refetch, isFetching } = useQuery(roomsQuery(filter));
    const { data: content } = useQuery(pageContentQuery('rooms'));

    const linkQuery = hasDates ? `?${new URLSearchParams({ checkIn, checkOut, adults: String(adults), children: String(children) })}` : '';
    const minPrice = rooms.reduce((min, r) => (r.priceEP || r.price ? Math.min(min, r.priceEP || r.price) : min), Infinity);
    const heroImage = content?.hero?.images?.[0];

    return (
        <div className="min-h-screen bg-slate-50">
            {isSearch ? (
                <SEO title="Available Rooms" path="/search" noindex description="Rooms available for your dates at Beyond Heaven, Munnar." />
            ) : (
                <SEO
                    title="Rooms, Suites & Villas"
                    path="/rooms"
                    description={`Superior rooms, deluxe rooms with kitchens, mountain-view huts and private villas at Beyond Heaven, Munnar.${Number.isFinite(minPrice) ? ` From ${formatInr(minPrice)} per night.` : ''} Book direct.`}
                    breadcrumbs={[{ name: 'Rooms & Suites', path: '/rooms' }]}
                    jsonLd={rooms.length ? {
                        '@context': 'https://schema.org',
                        '@type': 'ItemList',
                        itemListElement: rooms.map((room, index) => ({
                            '@type': 'ListItem', position: index + 1, name: room.name, url: absoluteUrl(`/rooms/${room._id}`)
                        }))
                    } : undefined}
                />
            )}

            <section className="relative flex h-[60vh] min-h-[420px] items-center justify-center overflow-hidden">
                <div className="absolute inset-0">
                    {heroImage ? (
                        <ResponsiveImage src={heroImage} alt="" sizes="100vw" priority className="h-full w-full object-cover" />
                    ) : (
                        <ResponsiveImage photo="royal-villa" alt="" sizes="100vw" priority blur className="h-full w-full object-cover" />
                    )}
                    <div className="absolute inset-0 bg-black/40" />
                </div>
                <div className="relative z-10 mx-auto max-w-4xl px-4 text-center text-white">
                    <p className="mb-4 block animate-fade-in text-xs font-bold uppercase tracking-[0.5em] text-primary md:text-sm">Accommodations</p>
                    <h1 className="mb-6 animate-fade-up font-serif text-5xl [animation-delay:200ms] md:text-7xl">Sanctuaries of Silence</h1>
                    <p className="mx-auto max-w-2xl animate-fade-up text-lg font-light leading-relaxed text-white/90 [animation-delay:350ms] md:text-xl">
                        Find your perfect escape among our curated collection of rooms, huts and private villas in Munnar.
                    </p>
                </div>
            </section>

            <div className="container-custom py-20">
                <div className="glass mb-12 flex flex-col items-center justify-between rounded-sm p-6 text-secondary md:flex-row">
                    <div>
                        {isSearch && hasDates ? (
                            <>
                                <h2 className="mb-2 text-3xl">Available Stays</h2>
                                <p className="flex flex-wrap gap-4 text-sm font-medium uppercase tracking-wide text-gray-500">
                                    <span className="flex items-center gap-1"><Calendar size={14} aria-hidden="true" /> {formatDay(checkIn)} – {formatDay(checkOut)}</span>
                                    <span className="flex items-center gap-1"><Users size={14} aria-hidden="true" /> {adults} Adult{adults > 1 ? 's' : ''}, {children} Child{children === 1 ? '' : 'ren'}</span>
                                </p>
                            </>
                        ) : (
                            <>
                                <h2 className="mb-2 text-3xl">Our Collection</h2>
                                <p className="text-sm font-medium uppercase tracking-wide text-gray-500">
                                    {isSearch ? 'Choose your dates on the home page to see what is available' : 'Browse our exclusive suites and villas'}
                                </p>
                            </>
                        )}
                    </div>
                    {isSearch && (
                        <Link to="/" className="mt-4 text-sm font-medium text-primary underline hover:text-primary-dark md:mt-0">
                            {hasDates ? 'Modify Search' : 'Choose Dates'}
                        </Link>
                    )}
                </div>

                {isPending ? (
                    <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading rooms">
                        {[0, 1, 2].map((i) => (
                            <div key={i} className="h-[30rem] animate-pulse border border-gray-100 bg-white">
                                <div className="h-64 bg-gray-200" />
                            </div>
                        ))}
                    </div>
                ) : isError ? (
                    <div className="py-20 text-center" role="alert">
                        <h2 className="mb-4 font-serif text-2xl">We couldn&apos;t load our rooms</h2>
                        <p className="mb-8 text-gray-500">
                            Please try again, or call us on <a href={telHref(settings.phone1)} className="text-primary underline">{settings.phone1}</a>.
                        </p>
                        <button type="button" onClick={() => refetch()} disabled={isFetching} className="btn-primary mx-auto">
                            {isFetching ? 'Trying…' : 'Try Again'}
                        </button>
                    </div>
                ) : rooms.length === 0 ? (
                    <div className="py-20 text-center">
                        <h2 className="mb-4 font-serif text-2xl">No rooms available</h2>
                        <p className="mb-8 text-gray-500">
                            {hasDates ? 'All our suites are booked for these dates. Please try other dates.' : 'Please check back soon.'}
                        </p>
                        <Link to="/" className="btn-primary mx-auto w-fit">Search Again</Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
                        {rooms.map((room) => (
                            <RoomCard key={room._id} room={room} query={linkQuery} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Search;
