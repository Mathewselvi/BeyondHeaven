import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { pageContentQuery } from '../lib/queries';
import useHydrated from '../hooks/useHydrated';
import { getImageUrl, getUploadVariant } from '../utils/images';
import ResponsiveImage from './ResponsiveImage';
import MultilineText from './MultilineText';

const SLIDE_MS = 6000;

function prefersLightweightMedia() {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    return Boolean(media || navigator.connection?.saveData);
}

const Hero = () => {
    const { data } = useQuery(pageContentQuery('home'));
    const hero = data?.hero;
    const hydrated = useHydrated();

    const slides = (hero?.images || []).filter(Boolean);
    const isSlideshow = hero?.type === 'slideshow' && slides.length > 1;
    const videoUrl = hero?.type === 'video' && hero.videoUrl ? getImageUrl(hero.videoUrl) : '';

    const [{ slide, previous }, setSlides] = useState({ slide: 0, previous: null });
    const [videoReady, setVideoReady] = useState(false);
    // Reduced motion / data saver: keep the still image (read only in the browser).
    const lightweight = hydrated && prefersLightweightMedia();

    useEffect(() => {
        if (!isSlideshow || lightweight) return undefined;
        const timer = setInterval(() => {
            setSlides((state) => ({ previous: state.slide, slide: (state.slide + 1) % slides.length }));
        }, SLIDE_MS);
        return () => clearInterval(timer);
    }, [isSlideshow, lightweight, slides.length]);

    // Only the current, outgoing and next slide are in the page: the rest load later.
    const visible = new Set([slide, previous, isSlideshow ? (slide + 1) % slides.length : null]);
    const showVideo = hydrated && videoUrl && !lightweight;

    return (
        <section className="h-hero relative min-h-[560px] w-full overflow-hidden bg-secondary" aria-label="Welcome to Beyond Heaven">
            <div className="absolute inset-0">
                {slides.length > 0 ? (
                    slides.map((image, index) => (visible.has(index) ? (
                        <ResponsiveImage
                            key={image}
                            src={image}
                            alt={index === 0 ? 'Beyond Heaven resort in the hills of Munnar' : ''}
                            sizes="100vw"
                            priority={index === 0}
                            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-[1500ms] ${index === slide ? 'opacity-70' : 'opacity-0'}`}
                        />
                    ) : null))
                ) : (
                    <ResponsiveImage
                        photo="royal-villa"
                        alt="Infinity pool overlooking the misty valleys of Munnar"
                        sizes="100vw"
                        priority
                        blur
                        className="absolute inset-0 h-full w-full object-cover opacity-70"
                    />
                )}

                {showVideo && (
                    <video
                        src={videoUrl}
                        poster={slides[0] ? getUploadVariant(slides[0], 1600) || getImageUrl(slides[0]) : undefined}
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="auto"
                        aria-hidden="true"
                        onCanPlay={() => setVideoReady(true)}
                        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${videoReady ? 'opacity-70' : 'opacity-0'}`}
                    />
                )}
                <div className="absolute inset-0 bg-black/30" />
            </div>

            <div className="container-custom relative flex h-full flex-col items-center justify-center pt-20 text-center text-white">
                <p className="mb-4 animate-fade-up text-sm font-bold uppercase tracking-[0.2em] text-primary md:text-base">
                    {hero?.subtitle || 'Luxury Resort · Munnar, Kerala'}
                </p>
                <h1 className="mb-6 animate-fade-up font-serif text-5xl font-medium leading-tight [animation-delay:150ms] md:text-7xl lg:text-8xl">
                    {hero?.title ? <MultilineText text={hero.title} /> : <>Experience <br /> <span className="italic">Ethereal</span> Luxury</>}
                </h1>
                <p className="mb-10 max-w-xl animate-fade-up text-lg font-light leading-relaxed text-gray-200 [animation-delay:300ms] md:text-xl">
                    {hero?.description || 'Discover a sanctuary where nature meets architecture. Unwind in our exclusive villas designed for the seeking soul.'}
                </p>

                <div className="absolute bottom-10 animate-bounce motion-reduce:animate-none" aria-hidden="true">
                    <div className="mx-auto h-16 w-px bg-gradient-to-b from-transparent to-white/50" />
                </div>
            </div>
        </section>
    );
};

export default Hero;
