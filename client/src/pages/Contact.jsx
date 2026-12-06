import { useState } from 'react';
import { motion } from 'framer-motion';
import { useMutation } from '@tanstack/react-query';
import { MapPin, Phone, Mail, Send, Loader2, MessageCircle, ExternalLink } from 'lucide-react';
import SEO from '../components/SEO';
import ResponsiveImage from '../components/ResponsiveImage';
import api, { getErrorMessage } from '../utils/api';
import { useSettings } from '../lib/queries';
import { MAPS_EMBED_URL, MAPS_LINK, telHref, whatsappHref } from '../utils/site';

const EMPTY_FORM = { name: '', email: '', phone: '', subject: '', message: '' };
const inputClass = 'w-full rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 outline-none transition-all focus:border-primary focus:ring-1 focus:ring-primary';

const ContactItem = ({ icon: Icon, title, tone = 'primary', children }) => (
    <div className="flex items-start space-x-4">
        <div className={`rounded-full p-3 ${tone === 'green' ? 'bg-green-100 text-green-600' : 'bg-primary/10 text-primary'}`}>
            <Icon size={24} aria-hidden="true" />
        </div>
        <div>
            <h3 className="mb-1 text-lg font-medium text-secondary">{title}</h3>
            {children}
        </div>
    </div>
);

const Contact = () => {
    const { settings } = useSettings();
    const { location, phone1, phone2, email1, email2, whatsapp } = settings;
    const [form, setForm] = useState(EMPTY_FORM);

    const send = useMutation({
        mutationFn: (payload) => api.post('/messages', payload),
        onSuccess: () => setForm(EMPTY_FORM)
    });

    const handleChange = (e) => {
        if (send.isSuccess || send.isError) send.reset();
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (send.isPending) return;
        send.mutate(Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()])));
    };

    return (
        <div className="min-h-screen bg-slate-50">
            <SEO
                title="Contact & Directions"
                description={`Contact Beyond Heaven, Munnar: call ${phone1}, WhatsApp us or send a message. Find us on Bison Valley Road, Ottamaram, Munnar, Kerala 685565.`}
                path="/contact"
                breadcrumbs={[{ name: 'Contact', path: '/contact' }]}
            />

            <section className="relative h-[60vh] min-h-[420px] w-full overflow-hidden bg-secondary">
                <div className="absolute inset-0">
                    <ResponsiveImage photo="royal-villa" alt="" sizes="100vw" priority blur className="h-full w-full object-cover object-center opacity-60" />
                    <div className="absolute inset-0 bg-black/40" />
                </div>
                <div className="container-custom relative flex h-full flex-col items-center justify-center pt-20 text-center text-white">
                    <h1 className="mb-4 animate-fade-up font-serif text-5xl font-medium md:text-7xl">Contact Us</h1>
                    <p className="max-w-2xl animate-fade-up text-lg font-light text-gray-200 [animation-delay:200ms] md:text-xl">
                        We are here to help. Reach out with any question or to plan your perfect stay.
                    </p>
                </div>
            </section>

            <div className="container-custom py-20">
                <div className="grid grid-cols-1 gap-16 lg:grid-cols-2">
                    <motion.div initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}>
                        <h2 className="mb-8 font-serif text-3xl text-secondary">Get in Touch</h2>

                        <address className="mb-12 space-y-8 not-italic">
                            {location && (
                                <ContactItem icon={MapPin} title="Our Location">
                                    <p className="whitespace-pre-line leading-relaxed text-gray-600">{location}</p>
                                    <a href={MAPS_LINK} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-sm text-primary hover:underline">
                                        Get directions <ExternalLink size={12} aria-hidden="true" />
                                    </a>
                                </ContactItem>
                            )}
                            {(phone1 || phone2) && (
                                <ContactItem icon={Phone} title="Phone">
                                    {phone1 && <p className="text-gray-600"><a href={telHref(phone1)} className="transition-colors hover:text-primary">{phone1}</a></p>}
                                    {phone2 && <p className="text-gray-600"><a href={telHref(phone2)} className="transition-colors hover:text-primary">{phone2}</a></p>}
                                </ContactItem>
                            )}
                            {(email1 || email2) && (
                                <ContactItem icon={Mail} title="Email">
                                    {email1 && <p className="text-gray-600"><a href={`mailto:${email1}`} className="break-all transition-colors hover:text-primary">{email1}</a></p>}
                                    {email2 && <p className="text-gray-600"><a href={`mailto:${email2}`} className="break-all transition-colors hover:text-primary">{email2}</a></p>}
                                </ContactItem>
                            )}
                            {whatsapp && (
                                <ContactItem icon={MessageCircle} title="WhatsApp" tone="green">
                                    <p className="text-gray-600">
                                        <a href={whatsappHref(whatsapp)} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-green-600">{whatsapp}</a>
                                    </p>
                                </ContactItem>
                            )}
                        </address>

                        <div className="h-80 w-full overflow-hidden rounded-lg bg-gray-200 shadow-md">
                            <iframe
                                src={MAPS_EMBED_URL}
                                width="100%"
                                height="100%"
                                style={{ border: 0 }}
                                allowFullScreen
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                                title="Map showing Beyond Heaven, Munnar"
                            />
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, x: 30 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6, delay: 0.15 }}
                        className="rounded-2xl border border-gray-100 bg-white p-8 shadow-xl transition-shadow duration-300 hover:shadow-2xl md:p-10"
                    >
                        <h2 className="mb-6 font-serif text-2xl text-secondary">Send us a Message</h2>

                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                                <div>
                                    <label htmlFor="name" className="mb-2 block text-sm font-medium text-gray-700">Your Name</label>
                                    <input type="text" id="name" name="name" value={form.name} onChange={handleChange} required minLength={2} maxLength={100} autoComplete="name" className={inputClass} placeholder="Your full name" />
                                </div>
                                <div>
                                    <label htmlFor="phone" className="mb-2 block text-sm font-medium text-gray-700">Phone <span className="font-normal text-gray-400">(optional)</span></label>
                                    <input type="tel" id="phone" name="phone" value={form.phone} onChange={handleChange} maxLength={30} autoComplete="tel" className={inputClass} placeholder="+91 98765 43210" />
                                </div>
                            </div>

                            <div>
                                <label htmlFor="email" className="mb-2 block text-sm font-medium text-gray-700">Email Address</label>
                                <input type="email" id="email" name="email" value={form.email} onChange={handleChange} required maxLength={254} autoComplete="email" className={inputClass} placeholder="you@example.com" />
                            </div>

                            <div>
                                <label htmlFor="subject" className="mb-2 block text-sm font-medium text-gray-700">Subject</label>
                                <input type="text" id="subject" name="subject" value={form.subject} onChange={handleChange} required minLength={2} maxLength={200} className={inputClass} placeholder="Inquiry about…" />
                            </div>

                            <div>
                                <label htmlFor="message" className="mb-2 block text-sm font-medium text-gray-700">Message</label>
                                <textarea id="message" name="message" value={form.message} onChange={handleChange} required minLength={5} maxLength={5000} rows="5" className={`${inputClass} resize-none`} placeholder="How can we help you?" />
                            </div>

                            <button
                                type="submit"
                                disabled={send.isPending}
                                className="flex w-full items-center justify-center rounded-lg bg-primary py-3 font-medium text-white shadow-lg shadow-primary/30 transition-colors hover:bg-primary-dark disabled:opacity-60"
                            >
                                {send.isPending ? (
                                    <><Loader2 className="mr-2 animate-spin" size={20} aria-hidden="true" /> Sending…</>
                                ) : (
                                    <><Send className="mr-2" size={20} aria-hidden="true" /> Send Message</>
                                )}
                            </button>

                            <div aria-live="polite">
                                {send.isSuccess && (
                                    <p className="animate-fade-in rounded-lg border border-green-200 bg-green-50 p-4 text-center text-sm font-medium text-green-700">
                                        Message sent! We will get back to you soon.
                                    </p>
                                )}
                                {send.isError && (
                                    <p className="animate-fade-in rounded-lg border border-red-200 bg-red-50 p-4 text-center text-sm font-medium text-red-700" role="alert">
                                        {getErrorMessage(send.error, 'Failed to send your message. Please try again.')}
                                    </p>
                                )}
                            </div>
                        </form>
                    </motion.div>
                </div>
            </div>
        </div>
    );
};

export default Contact;
