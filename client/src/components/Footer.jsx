import { Facebook, Instagram, MessageCircle, Mail, Phone, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSettings } from '../lib/queries';
import { telHref, whatsappHref } from '../utils/site';

const EXPLORE = [
    { name: 'Home', path: '/' },
    { name: 'Suites & Villas', path: '/rooms' },
    { name: 'The Experience', path: '/about' },
    { name: 'Gallery', path: '/gallery' },
    { name: 'Contact Us', path: '/contact' }
];

const socialClass = 'flex h-10 w-10 items-center justify-center rounded-full border border-white/20 transition-all';

const Footer = () => {
    const { settings } = useSettings();
    const { location, phone1, phone2, email1, email2, whatsapp, instagram, facebook } = settings;

    return (
        <footer className="bg-secondary pt-16 pb-8 text-white">
            <div className="container-custom mb-12 grid grid-cols-1 gap-8 md:grid-cols-4">
                <div>
                    <p className="mb-4 font-serif text-2xl font-bold tracking-widest text-primary">
                        BEYOND<span className="text-white">HEAVEN</span>
                    </p>
                    <p className="text-sm leading-relaxed text-gray-400">
                        A boutique hillside retreat in Munnar, Kerala. Your perfect escape awaits.
                    </p>
                </div>

                <nav aria-label="Footer">
                    <h2 className="mb-4 font-serif text-lg font-bold text-primary">Explore</h2>
                    <ul className="space-y-2 text-sm text-gray-400">
                        {EXPLORE.map((link) => (
                            <li key={link.path}>
                                <Link to={link.path} className="transition-colors hover:text-white">{link.name}</Link>
                            </li>
                        ))}
                    </ul>
                </nav>

                <div>
                    <h2 className="mb-4 font-serif text-lg font-bold text-primary">Contact</h2>
                    <address className="space-y-3 text-sm not-italic text-gray-400">
                        {location && (
                            <p className="flex items-start gap-2">
                                <MapPin size={16} className="mt-1 shrink-0 text-primary" aria-hidden="true" />
                                <span className="whitespace-pre-line">{location}</span>
                            </p>
                        )}
                        {phone1 && (
                            <p className="flex items-center gap-2">
                                <Phone size={16} className="shrink-0 text-primary" aria-hidden="true" />
                                <a href={telHref(phone1)} className="transition-colors hover:text-white">{phone1}</a>
                            </p>
                        )}
                        {phone2 && (
                            <p className="ml-6">
                                <a href={telHref(phone2)} className="transition-colors hover:text-white">{phone2}</a>
                            </p>
                        )}
                        {email1 && (
                            <p className="flex items-center gap-2">
                                <Mail size={16} className="shrink-0 text-primary" aria-hidden="true" />
                                <a href={`mailto:${email1}`} className="break-all transition-colors hover:text-white">{email1}</a>
                            </p>
                        )}
                        {email2 && (
                            <p className="ml-6">
                                <a href={`mailto:${email2}`} className="break-all transition-colors hover:text-white">{email2}</a>
                            </p>
                        )}
                    </address>
                </div>

                <div>
                    <h2 className="mb-4 font-serif text-lg font-bold text-primary">Follow Us</h2>
                    <div className="flex space-x-4">
                        {instagram && (
                            <a href={instagram} target="_blank" rel="noopener noreferrer" aria-label="Beyond Heaven on Instagram" className={`${socialClass} hover:border-primary hover:bg-primary`}>
                                <Instagram size={18} aria-hidden="true" />
                            </a>
                        )}
                        {whatsapp && (
                            <a href={whatsappHref(whatsapp)} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp" className={`${socialClass} hover:border-green-600 hover:bg-green-600`}>
                                <MessageCircle size={18} aria-hidden="true" />
                            </a>
                        )}
                        {facebook && (
                            <a href={facebook} target="_blank" rel="noopener noreferrer" aria-label="Beyond Heaven on Facebook" className={`${socialClass} hover:border-primary hover:bg-primary`}>
                                <Facebook size={18} aria-hidden="true" />
                            </a>
                        )}
                    </div>
                </div>
            </div>

            <div className="container-custom flex flex-col items-center justify-between border-t border-white/10 pt-8 text-xs text-gray-500 md:flex-row">
                <p>
                    &copy; <span suppressHydrationWarning>{new Date().getFullYear()}</span> Beyond Heaven Resort, Munnar. All rights reserved.
                </p>
                <div className="mt-4 flex gap-6 md:mt-0">
                    <Link to="/terms" className="hover:text-white">Terms &amp; Cancellation Policy</Link>
                    <Link to="/privacy-policy" className="hover:text-white">Privacy Policy</Link>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
