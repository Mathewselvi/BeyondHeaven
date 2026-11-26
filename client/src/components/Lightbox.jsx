import { useCallback } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import ResponsiveImage from './ResponsiveImage';
import useDialog from '../hooks/useDialog';

/**
 * Full-screen photo viewer. Keyboard: ← → to browse, Esc to close.
 * @param {{ images: string[], index: number|null, onIndexChange: (i: number|null) => void, label?: string }} props
 */
export default function Lightbox({ images, index, onIndexChange, label = 'Photo' }) {
    const open = index !== null && index !== undefined && images.length > 0;
    const count = images.length;

    const close = useCallback(() => onIndexChange(null), [onIndexChange]);
    const next = useCallback(() => onIndexChange((index + 1) % count), [index, count, onIndexChange]);
    const prev = useCallback(() => onIndexChange((index - 1 + count) % count), [index, count, onIndexChange]);

    const dialogRef = useDialog(open, close, count > 1 ? { ArrowRight: next, ArrowLeft: prev } : {});

    if (!open) return null;

    return (
        <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={`${label} ${index + 1} of ${count}`}
            tabIndex={-1}
            data-lenis-prevent
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/95 p-4 outline-none select-none animate-fade-in"
            onClick={close}
        >
            <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="absolute top-5 right-5 z-10 rounded-full p-2 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
                <X size={30} />
            </button>

            {count > 1 && (
                <>
                    <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); prev(); }}
                        aria-label="Previous photo"
                        className="absolute left-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/30 p-2 text-white/80 transition-colors hover:bg-black/60 hover:text-white md:left-6"
                    >
                        <ChevronLeft size={36} />
                    </button>
                    <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); next(); }}
                        aria-label="Next photo"
                        className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/30 p-2 text-white/80 transition-colors hover:bg-black/60 hover:text-white md:right-6"
                    >
                        <ChevronRight size={36} />
                    </button>
                </>
            )}

            <ResponsiveImage
                key={images[index]}
                src={images[index]}
                alt={`${label} ${index + 1} of ${count}`}
                sizes="90vw"
                priority
                className="max-h-[85vh] max-w-[92vw] rounded-md object-contain shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            />

            <p className="absolute bottom-6 font-mono text-sm tracking-widest text-white/60">
                {index + 1} / {count}
            </p>
        </div>
    );
}
