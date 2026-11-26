// Facts about the resort used across the site and in search-engine data.

export const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://thebeyondheaven.com').replace(/\/+$/, '');
export const SITE_NAME = 'Beyond Heaven';
export const TITLE_SUFFIX = 'Beyond Heaven Resort, Munnar';
export const DEFAULT_TITLE = 'Beyond Heaven Munnar | Luxury Resort with Infinity Pool & Valley Views';
export const DEFAULT_DESCRIPTION =
    'Beyond Heaven is a boutique resort on Bison Valley Road, Munnar, Kerala, with an infinity pool, mountain-view huts, superior rooms and private villas. Book direct for the best rates.';

// Shown until the live settings load, and used if they can't be loaded.
export const DEFAULT_SETTINGS = {
    location: 'Beyond Heaven, Ottamaram, Munnar - Bison Valley Road, Munnar, Kerala 685565',
    phone1: '+91 9633035175',
    phone2: '+91 62820 97720',
    email1: 'thebeyondheaven@gmail.com',
    email2: '',
    whatsapp: '+91 99461 82774',
    instagram: 'https://www.instagram.com/__beyond.heaven__/',
    facebook: ''
};

export const ADDRESS = {
    streetAddress: 'Ottamaram, Bison Valley Road',
    addressLocality: 'Munnar',
    addressRegion: 'Kerala',
    postalCode: '685565',
    addressCountry: 'IN'
};

export const GEO = { latitude: 10.0355144, longitude: 77.0744762 };

export const MAPS_EMBED_URL =
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2221.837815236457!2d77.07447621881154!3d10.035514395651774!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3b079900362b165f%3A0x30e057c298947197!2sBEYOND%20HEAVEN!5e1!3m2!1sen!2sin!4v1770604499926!5m2!1sen!2sin';
export const MAPS_LINK = 'https://maps.google.com/?cid=3521911401898865047';

/** Absolute URL for a site path. */
export const absoluteUrl = (path = '/') => (/^https?:\/\//.test(path) ? path : `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`);

export const telHref = (phone) => `tel:${String(phone || '').replace(/[^0-9+]/g, '')}`;
export const whatsappHref = (phone) => `https://wa.me/${String(phone || '').replace(/[^0-9]/g, '')}`;
