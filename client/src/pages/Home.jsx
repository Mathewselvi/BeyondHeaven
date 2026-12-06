import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import Hero from '../components/Hero';
import BookingWidget from '../components/BookingWidget';
import SEO from '../components/SEO';
import ResponsiveImage from '../components/ResponsiveImage';
import { FEATURES } from '../utils/constants';
import { DEFAULT_TITLE, DEFAULT_DESCRIPTION } from '../utils/site';

const FeatureCard = ({ icon: Icon, title, description }) => (
    <article className="group h-full border border-gray-100 bg-white p-8 transition-all duration-300 hover:border-primary/30 hover:shadow-xl">
        <Icon className="mb-6 text-primary transition-transform duration-300 group-hover:scale-110" size={40} aria-hidden="true" />
        <h3 className="mb-4 text-2xl text-secondary">{title}</h3>
        <p className="font-light leading-relaxed text-gray-500">{description}</p>
    </article>
);

const Home = () => {
    const [plugins] = useState(() => [Autoplay({ delay: 3500, stopOnInteraction: false, stopOnMouseEnter: true })]);
    const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true, align: 'start' }, plugins);

    useEffect(() => {
        if (emblaApi && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            emblaApi.plugins().autoplay?.stop();
        }
    }, [emblaApi]);

    return (
        <div className="pb-20">
            <SEO fullTitle={DEFAULT_TITLE} description={DEFAULT_DESCRIPTION} path="/" />
            <Hero />
            <BookingWidget />

            <section className="container-custom overflow-hidden py-24" aria-labelledby="experience-heading">
                <div className="mx-auto mb-16 max-w-3xl text-center">
                    <span className="mb-2 block text-xs font-bold uppercase tracking-widest text-primary">The Experience</span>
                    <h2 id="experience-heading" className="mb-6 text-4xl text-secondary md:text-5xl">Where the Mountains Meet the Mist</h2>
                    <p className="text-lg font-light leading-relaxed text-gray-500">
                        Beyond Heaven is not just a resort; it is a viewpoint to the infinite. Perched above the misty valleys of Munnar, our villas offer an uninterrupted dialogue with nature.
                    </p>
                </div>

                <div className="no-scrollbar -mx-4 overflow-hidden px-4 md:mx-0 md:px-0" ref={emblaRef}>
                    <div className="flex gap-8 pb-8">
                        {FEATURES.map((feature) => (
                            <div key={feature.title} className="min-w-0 flex-[0_0_85vw] md:flex-[0_0_400px]">
                                <FeatureCard icon={feature.icon} title={feature.title} description={feature.description} />
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="relative flex h-[60vh] items-center justify-center overflow-hidden" aria-labelledby="philosophy-heading">
                <div className="absolute inset-0">
                    <ResponsiveImage
                        photo="royal-villa"
                        alt="Infinity pool and lawns overlooking the valley at Beyond Heaven, Munnar"
                        sizes="100vw"
                        blur
                        className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/40" />
                </div>
                <div className="relative z-10 mx-4 max-w-2xl border border-white/30 p-8 text-center text-white backdrop-blur-sm">
                    <h2 id="philosophy-heading" className="mb-6 text-3xl md:text-5xl">Our Philosophy</h2>
                    <p className="mb-8 text-lg font-light">Discover the story behind Beyond Heaven—an escape designed for the soul, where luxury meets the infinite.</p>
                    <Link to="/about" className="btn-outline">About Us</Link>
                </div>
            </section>
        </div>
    );
};

export default Home;
