import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { Leaf, Compass, Heart, MapPin, X, ExternalLink } from 'lucide-react';
import SEO from '../components/SEO';
import ResponsiveImage from '../components/ResponsiveImage';
import MultilineText from '../components/MultilineText';
import useDialog from '../hooks/useDialog';
import { pageContentQuery, useSettings } from '../lib/queries';
import { MAPS_EMBED_URL, MAPS_LINK } from '../utils/site';

const VALUES = [
    { icon: Leaf, title: 'Sustainability', text: 'We coexist with the land, using renewable energy and locally sourced materials to leave a lighter footprint.' },
    { icon: Compass, title: 'Seclusion', text: 'Privacy is our highest promise. Each residence is a standalone world, shielded from prying eyes.' },
    { icon: Heart, title: 'Mindfulness', text: 'Every corner is curated to slow you down, inviting you to breathe deeply and reconnect with yourself.' }
];

const fadeInUp = {
    hidden: { opacity: 0, y: 60 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: 'easeOut' } }
};

/**
 * An image from the admin panel, or a built-in photo if none is set. While the
 * content loads, a placeholder is shown instead of downloading a photo that might
 * be replaced a moment later.
 */
function SectionImage({ content, section, index = 0, photo, placeholderClass = 'bg-gray-200', className = '', ...props }) {
    if (content.isPending) return <div className={`${className} ${placeholderClass}`} aria-hidden="true" />;
    const src = content.data?.[section]?.images?.[index];
    return src
        ? <ResponsiveImage src={src} className={className} {...props} />
        : <ResponsiveImage photo={photo} blur className={className} {...props} />;
}

function MapDialog({ open, onClose }) {
    const dialogRef = useDialog(open, onClose);
    if (!open) return null;
    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fade-in" onClick={onClose} data-lenis-prevent>
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-label="Map to Beyond Heaven"
                tabIndex={-1}
                className="relative w-full max-w-4xl overflow-hidden rounded-lg bg-white shadow-2xl outline-none"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
                    <a href={MAPS_LINK} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm font-medium text-primary hover:underline">
                        Open in Google Maps <ExternalLink size={14} aria-hidden="true" />
                    </a>
                    <button type="button" onClick={onClose} aria-label="Close map" className="rounded-full p-2 text-black transition-colors hover:bg-gray-100">
                        <X size={22} />
                    </button>
                </div>
                <iframe
                    title="Map showing Beyond Heaven, Munnar"
                    src={MAPS_EMBED_URL}
                    width="100%"
                    height="500"
                    style={{ border: 0 }}
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                />
            </div>
        </div>
    );
}

const About = () => {
    const content = useQuery(pageContentQuery('about'));
    const { settings } = useSettings();
    const [showMap, setShowMap] = useState(false);

    const text = (section, field, fallback) => content.data?.[section]?.[field] || fallback;

    return (
        <div className="min-h-screen bg-white">
            <SEO
                title="About Us – Our Story"
                description="The story of Beyond Heaven, a boutique hillside resort near Bison Valley Road in Munnar, Kerala: sustainable design, complete seclusion and mindful luxury."
                path="/about"
                breadcrumbs={[{ name: 'About', path: '/about' }]}
            />

            {/* Hero */}
            <section className="relative flex h-[80vh] min-h-[480px] items-center justify-center overflow-hidden">
                <div className="absolute inset-0">
                    <SectionImage content={content} section="hero" photo="royal-villa" alt="" sizes="100vw" priority placeholderClass="bg-secondary" className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-black/40" />
                </div>
                <div className="relative z-10 mx-auto max-w-4xl px-4 text-center text-white">
                    <p className="mb-4 block animate-fade-in text-xs font-bold uppercase tracking-[0.5em] md:text-sm">
                        {text('hero', 'subtitle', 'Welcome to')}
                    </p>
                    <h1 className="mb-6 animate-fade-up font-serif text-5xl [animation-delay:200ms] md:text-8xl">
                        <MultilineText text={text('hero', 'title', 'Beyond Heaven')} />
                    </h1>
                    <p className="mx-auto max-w-2xl animate-fade-up text-lg font-light leading-relaxed text-white/90 [animation-delay:400ms] md:text-2xl">
                        {text('hero', 'description', 'A sanctuary for the soul, where the horizon has no end and time stands still.')}
                    </p>
                </div>
            </section>

            {/* Origin story */}
            <section className="container-custom py-24 md:py-32">
                <div className="grid grid-cols-1 items-center gap-16 md:grid-cols-2">
                    <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeInUp} className="space-y-8">
                        <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-secondary">
                            <span className="h-px w-12 bg-secondary" /> Our Story
                        </span>
                        <h2 className="font-serif text-4xl leading-tight text-secondary md:text-6xl">
                            {content.data?.story?.title
                                ? <MultilineText text={content.data.story.title} />
                                : <>Born from the <span className="italic text-primary">Silence</span> of Nature.</>}
                        </h2>
                        <p className="text-lg font-light leading-loose text-gray-500">
                            {text('story', 'description', 'Beyond Heaven began not as a resort, but as a discovery: a hidden peak overlooking the rolling hills of Munnar, where the wind whispers ancient stories and the sun paints a new masterpiece every evening.')}
                        </p>
                    </motion.div>

                    <motion.div initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} transition={{ duration: 1 }} viewport={{ once: true }} className="relative">
                        <div className="absolute -left-8 -top-8 z-0 h-full w-full rounded-full rounded-br-none border-2 border-primary/20" />
                        <SectionImage
                            content={content}
                            section="story"
                            photo="about-story"
                            alt="The grounds of Beyond Heaven in Munnar"
                            sizes="(min-width: 768px) 50vw, 100vw"
                            className="relative z-10 aspect-[4/3] w-full rounded-tr-[100px] object-cover shadow-2xl"
                        />
                    </motion.div>
                </div>
            </section>

            {/* Values */}
            <section className="bg-secondary py-24 text-white">
                <div className="container-custom">
                    <div className="mx-auto mb-20 max-w-3xl text-center">
                        <span className="mb-4 block text-xs font-bold uppercase tracking-widest text-primary/80">Our Values</span>
                        <h2 className="mb-6 font-serif text-4xl md:text-5xl">Designed for the Soul</h2>
                        <p className="text-lg font-light text-white/60">We believe true luxury lies in the absence of excess and the presence of meaning.</p>
                    </div>
                    <div className="grid grid-cols-1 gap-12 md:grid-cols-3">
                        {VALUES.map((item, idx) => (
                            <motion.div
                                key={item.title}
                                initial={{ opacity: 0, y: 30 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.15, duration: 0.8 }}
                                viewport={{ once: true }}
                                className="rounded-sm border border-white/10 bg-white/5 p-8 text-center transition-colors duration-500 hover:border-primary/50"
                            >
                                <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-white/10 text-primary">
                                    <item.icon size={28} aria-hidden="true" />
                                </div>
                                <h3 className="mb-4 font-serif text-2xl">{item.title}</h3>
                                <p className="font-light leading-relaxed text-white/60">{item.text}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Visual journey */}
            <section className="container-custom py-24">
                <div className="mb-12 flex flex-col items-end justify-between md:flex-row">
                    <div className="max-w-xl self-start">
                        <span className="mb-2 block text-xs font-bold uppercase tracking-widest text-primary">Visual Journey</span>
                        <h2 className="font-serif text-4xl text-secondary md:text-5xl">{text('gallery', 'title', 'Glimpses of Paradise')}</h2>
                    </div>
                    <div className="mt-4 flex flex-col items-end gap-4 md:mt-0">
                        <p className="max-w-sm text-right text-sm text-gray-400">
                            {text('gallery', 'description', 'From sunrise to starlight, Beyond Heaven transforms with the hours.')}
                        </p>
                        <Link to="/gallery" className="btn-outline border-secondary px-4 py-2 text-xs text-secondary shadow-none hover:bg-secondary hover:text-white">
                            View Full Gallery
                        </Link>
                    </div>
                </div>

                <div className="grid h-auto grid-cols-1 gap-4 md:h-[600px] md:grid-cols-12">
                    <div className="group relative h-72 overflow-hidden rounded-lg md:col-span-8 md:row-span-2 md:h-auto">
                        <SectionImage content={content} section="gallery" index={0} photo="about-nature" alt="Misty valley view from Beyond Heaven" sizes="(min-width: 768px) 66vw, 100vw" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                        <div className="absolute inset-0 bg-black/20 transition-colors group-hover:bg-transparent" />
                    </div>
                    <div className="group relative h-64 overflow-hidden rounded-lg md:col-span-4 md:h-auto">
                        <SectionImage content={content} section="gallery" index={1} photo="about-gallery-1" alt="Inside a room at Beyond Heaven" sizes="(min-width: 768px) 33vw, 100vw" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    </div>
                    <div className="group relative h-64 overflow-hidden rounded-lg md:col-span-4 md:h-auto">
                        <SectionImage content={content} section="gallery" index={2} photo="about-gallery-2" alt="The infinity pool at Beyond Heaven" sizes="(min-width: 768px) 33vw, 100vw" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
                    <div className="group h-48 overflow-hidden rounded-lg">
                        <SectionImage content={content} section="gallery" index={3} photo="about-gallery-3" alt="Details at Beyond Heaven" sizes="(min-width: 768px) 25vw, 50vw" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                    </div>
                    <div className="group h-48 overflow-hidden rounded-lg">
                        <SectionImage content={content} section="gallery" index={4} photo="royal-villa" alt="Lawns and pool deck at Beyond Heaven" sizes="(min-width: 768px) 25vw, 50vw" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                    </div>
                    <div className="flex h-48 items-center justify-center bg-gray-100 font-serif italic text-secondary/30">Serenity</div>
                    <div className="flex h-48 items-center justify-center bg-primary/10 font-serif italic text-primary">Luxury</div>
                </div>
            </section>

            {/* Location */}
            <section className="relative flex items-center justify-center overflow-hidden py-32">
                <div className="absolute inset-0">
                    <SectionImage content={content} section="cta" photo="about-nature" alt="" sizes="100vw" placeholderClass="bg-secondary" className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-black/60" />
                </div>
                <div className="relative z-10 px-4 text-center text-white">
                    <MapPin className="mx-auto mb-6 animate-bounce text-primary motion-reduce:animate-none" size={40} aria-hidden="true" />
                    <h2 className="mb-8 font-serif text-4xl md:text-6xl">Find Your Way Home</h2>
                    <p className="mx-auto mb-12 max-w-2xl whitespace-pre-line text-xl font-light opacity-90">
                        Located at {settings.location}.
                    </p>
                    <button type="button" onClick={() => setShowMap(true)} className="btn-primary mx-auto w-fit transition-transform hover:scale-105">
                        Get Directions
                    </button>
                </div>
            </section>

            <MapDialog open={showMap} onClose={() => setShowMap(false)} />
        </div>
    );
};

export default About;
