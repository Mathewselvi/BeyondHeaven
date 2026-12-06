import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ZoomIn } from 'lucide-react';
import SEO from '../components/SEO';
import ResponsiveImage from '../components/ResponsiveImage';
import Lightbox from '../components/Lightbox';
import { pageContentQuery } from '../lib/queries';
import { getImageUrl } from '../utils/images';

const Gallery = () => {
    const { data, isPending, isError, refetch } = useQuery(pageContentQuery('gallery'));
    const images = (data?.main?.images || []).filter(Boolean);
    const [openIndex, setOpenIndex] = useState(null);

    return (
        <div className="min-h-screen bg-white">
            <SEO
                title="Photo Gallery"
                description="Photos of Beyond Heaven, Munnar: the infinity pool, mountain and valley views, our rooms, huts and villas, and the misty hills of Kerala."
                path="/gallery"
                image={images[0]}
                breadcrumbs={[{ name: 'Gallery', path: '/gallery' }]}
                jsonLd={images.length ? {
                    '@context': 'https://schema.org',
                    '@type': 'ImageGallery',
                    name: 'Beyond Heaven photo gallery',
                    image: images.slice(0, 20).map(getImageUrl)
                } : undefined}
            />

            <section className="relative mb-12 flex h-[60vh] min-h-[420px] items-center justify-center overflow-hidden">
                <div className="absolute inset-0">
                    <ResponsiveImage photo="about-nature" alt="" sizes="100vw" priority blur className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-black/40" />
                </div>
                <div className="relative z-10 mx-auto max-w-4xl px-4 text-center text-white">
                    <Link to="/about" className="mb-6 inline-flex items-center rounded-full bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-white/80 backdrop-blur-sm transition-colors hover:bg-white/20 hover:text-white">
                        <ArrowLeft size={14} className="mr-2" aria-hidden="true" /> Back to About
                    </Link>
                    <h1 className="mb-4 animate-fade-up font-serif text-5xl md:text-7xl">Visual Journey</h1>
                    <p className="mx-auto max-w-2xl animate-fade-up text-lg font-light leading-relaxed text-white/90 [animation-delay:250ms] md:text-xl">
                        Explore the intricate details and sweeping vistas that make Beyond Heaven a sanctuary for the senses.
                    </p>
                </div>
            </section>

            <div className="container-custom pb-20">
                {isPending ? (
                    <div className="columns-1 gap-8 space-y-8 md:columns-2 lg:columns-3" aria-busy="true" aria-label="Loading photos">
                        {[0, 1, 2, 3, 4, 5].map((i) => (
                            <div key={i} className={`animate-pulse rounded-lg bg-gray-200 ${i % 2 ? 'h-80' : 'h-60'}`} />
                        ))}
                    </div>
                ) : isError ? (
                    <div className="py-20 text-center" role="alert">
                        <p className="mb-6 text-gray-500">The gallery could not be loaded.</p>
                        <button type="button" onClick={() => refetch()} className="btn-primary mx-auto">Try Again</button>
                    </div>
                ) : images.length === 0 ? (
                    <p className="py-20 text-center text-gray-400">New photos are coming soon.</p>
                ) : (
                    <ul className="columns-1 gap-8 space-y-8 md:columns-2 lg:columns-3">
                        {images.map((img, idx) => (
                            <motion.li
                                key={img}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                transition={{ delay: Math.min(idx % 3, 2) * 0.08, duration: 0.5 }}
                                viewport={{ once: true, margin: '0px 0px -40px 0px' }}
                                className="break-inside-avoid"
                            >
                                <button
                                    type="button"
                                    onClick={() => setOpenIndex(idx)}
                                    className="group relative block w-full cursor-zoom-in overflow-hidden rounded-lg"
                                    aria-label={`Open photo ${idx + 1} of ${images.length}`}
                                >
                                    <ResponsiveImage
                                        src={img}
                                        alt={`Beyond Heaven, Munnar – photo ${idx + 1}`}
                                        sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                                        className="h-auto w-full object-cover transition-transform duration-700 group-hover:scale-105"
                                    />
                                    <span className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all group-hover:bg-black/20 group-hover:opacity-100">
                                        <ZoomIn className="text-white drop-shadow-lg" size={32} aria-hidden="true" />
                                    </span>
                                </button>
                            </motion.li>
                        ))}
                    </ul>
                )}
            </div>

            <Lightbox images={images} index={openIndex} onIndexChange={setOpenIndex} label="Beyond Heaven photo" />
        </div>
    );
};

export default Gallery;
