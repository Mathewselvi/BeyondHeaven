import { Link } from 'react-router-dom';
import { ArrowRight, Users } from 'lucide-react';
import ResponsiveImage from './ResponsiveImage';
import { formatInr } from '../utils/format';

/** A room in a list. `query` (e.g. "?checkIn=...") carries the visitor's dates to the room page. */
export default function RoomCard({ room, query = '', headingLevel: Heading = 'h3' }) {
    const href = `/rooms/${room._id}${query}`;
    const image = room.images?.[0];

    return (
        <article className="group flex flex-col border border-gray-100 bg-white transition-all duration-300 hover:shadow-2xl">
            <Link to={href} className="relative block h-64 overflow-hidden bg-gray-200" tabIndex={-1} aria-hidden="true">
                {image ? (
                    <ResponsiveImage
                        src={image}
                        alt={room.name}
                        sizes="(min-width: 1024px) 400px, (min-width: 768px) 50vw, 100vw"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                ) : (
                    <span className="flex h-full w-full items-center justify-center text-gray-400">Photos coming soon</span>
                )}
                {room.type && (
                    <span className="absolute right-4 top-4 bg-white/90 px-3 py-1 text-xs font-bold uppercase tracking-widest text-secondary backdrop-blur">
                        {room.type}
                    </span>
                )}
            </Link>

            <div className="flex flex-grow flex-col p-6">
                <Heading className="mb-1 text-xl text-secondary">
                    <Link to={href} className="hover:text-primary">{room.name}</Link>
                </Heading>
                <p className="mb-4 flex items-center gap-1 text-xs font-medium uppercase tracking-wide text-gray-400">
                    <Users size={12} aria-hidden="true" /> Up to {room.maxGuests} guest{room.maxGuests === 1 ? '' : 's'}
                </p>
                <p className="mb-6 line-clamp-2 text-sm font-light text-gray-500">
                    {room.description || 'Experience comfort and calm in the hills of Munnar.'}
                </p>

                <div className="mt-auto flex items-end justify-between border-t border-gray-50 pt-6">
                    <p>
                        <span className="font-serif text-2xl text-primary">{formatInr(room.price)}</span>
                        <span className="ml-1 text-xs text-gray-400">/ night</span>
                    </p>
                    <Link to={href} className="flex items-center gap-1 text-sm font-medium text-secondary transition-transform hover:text-primary group-hover:translate-x-1">
                        View Details <ArrowRight size={16} aria-hidden="true" />
                        <span className="sr-only">for {room.name}</span>
                    </Link>
                </div>
            </div>
        </article>
    );
}
