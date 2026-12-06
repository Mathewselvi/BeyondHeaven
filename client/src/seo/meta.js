import staticImages from '../generated/static-images';
import {
    SITE_URL, SITE_NAME, TITLE_SUFFIX, DEFAULT_TITLE, DEFAULT_DESCRIPTION,
    ADDRESS, GEO, MAPS_LINK, DEFAULT_SETTINGS, absoluteUrl
} from '../utils/site';
import { getImageUrl } from '../utils/images';

const RESORT_ID = `${SITE_URL}/#resort`;
const WEBSITE_ID = `${SITE_URL}/#website`;

const clip = (text, max) => {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (clean.length <= max) return clean;
    return `${clean.slice(0, max - 1).replace(/[\s,.;:-]+\S*$/, '')}…`;
};

/** Canonical path: no query string, no trailing slash (except the home page). */
export const canonicalPath = (path = '/') => {
    const clean = String(path).split(/[?#]/)[0].replace(/\/+$/, '');
    return clean || '/';
};

/**
 * Normalise a page's SEO settings.
 * @param {object} options
 * @param {string} [options.title]       Page title; " | Beyond Heaven Resort, Munnar" is appended.
 * @param {string} [options.fullTitle]   Use this exact title instead.
 * @param {string} [options.description]
 * @param {string} [options.path]        Path for the canonical URL.
 * @param {string} [options.image]       Share image (site path, upload path or URL).
 * @param {boolean} [options.noindex]    Keep the page out of search results.
 * @param {Array<{name: string, path: string}>} [options.breadcrumbs]
 * @param {object|object[]} [options.jsonLd] Extra structured data.
 */
export function buildSeo({
    title, fullTitle, description, path = '/', image, imageAlt, type = 'website',
    noindex = false, breadcrumbs, jsonLd
} = {}) {
    const url = absoluteUrl(canonicalPath(path));
    const finalTitle = fullTitle || (title ? `${title} | ${TITLE_SUFFIX}` : DEFAULT_TITLE);
    const imageUrl = image ? (image.startsWith('/') && !image.startsWith('/uploads/') ? absoluteUrl(image) : getImageUrl(image)) : absoluteUrl(staticImages.og.src);

    const structured = [];
    if (breadcrumbs?.length) structured.push(breadcrumbJsonLd(breadcrumbs));
    if (jsonLd) structured.push(...(Array.isArray(jsonLd) ? jsonLd : [jsonLd]));

    return {
        title: finalTitle,
        description: clip(description || DEFAULT_DESCRIPTION, 160),
        url,
        robots: noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large',
        type,
        image: imageUrl,
        imageAlt: imageAlt || `${SITE_NAME} resort in Munnar, Kerala`,
        isDefaultImage: !image,
        jsonLd: structured
    };
}

/** <meta>/<link> definitions shared by the React component and the prerenderer. */
export function seoTagList(seo) {
    const tags = [
        { tag: 'meta', attrs: { name: 'description', content: seo.description } },
        { tag: 'meta', attrs: { name: 'robots', content: seo.robots } },
        { tag: 'link', attrs: { rel: 'canonical', href: seo.url } },
        { tag: 'meta', attrs: { property: 'og:type', content: seo.type } },
        { tag: 'meta', attrs: { property: 'og:site_name', content: SITE_NAME } },
        { tag: 'meta', attrs: { property: 'og:locale', content: 'en_IN' } },
        { tag: 'meta', attrs: { property: 'og:title', content: seo.title } },
        { tag: 'meta', attrs: { property: 'og:description', content: seo.description } },
        { tag: 'meta', attrs: { property: 'og:url', content: seo.url } },
        { tag: 'meta', attrs: { property: 'og:image', content: seo.image } },
        { tag: 'meta', attrs: { property: 'og:image:alt', content: seo.imageAlt } },
        { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
        { tag: 'meta', attrs: { name: 'twitter:title', content: seo.title } },
        { tag: 'meta', attrs: { name: 'twitter:description', content: seo.description } },
        { tag: 'meta', attrs: { name: 'twitter:image', content: seo.image } }
    ];
    if (seo.isDefaultImage) {
        tags.push(
            { tag: 'meta', attrs: { property: 'og:image:width', content: String(staticImages.og.width) } },
            { tag: 'meta', attrs: { property: 'og:image:height', content: String(staticImages.og.height) } }
        );
    }
    return tags;
}

// U+2028 / U+2029 are valid in JSON but end a line in JavaScript; escape them too.
const LINE_SEPARATOR = new RegExp(String.fromCharCode(0x2028), 'g');
const PARAGRAPH_SEPARATOR = new RegExp(String.fromCharCode(0x2029), 'g');

/** JSON for a <script type="application/ld+json"> that can't break out of the tag. */
export function safeJson(value) {
    return JSON.stringify(value)
        .replace(/</g, '\\u003c')
        .replace(/>/g, '\\u003e')
        .replace(/&/g, '\\u0026')
        .replace(LINE_SEPARATOR, '\\u2028')
        .replace(PARAGRAPH_SEPARATOR, '\\u2029');
}

const escapeHtml = (value) => String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** The same tags as an HTML string, for prerendered pages. */
export function renderSeoHtml(seo) {
    const lines = [`<title data-seo>${escapeHtml(seo.title)}</title>`];
    for (const { tag, attrs } of seoTagList(seo)) {
        const attrText = Object.entries(attrs).map(([k, v]) => `${k}="${escapeHtml(v)}"`).join(' ');
        lines.push(`<${tag} data-seo ${attrText} />`);
    }
    for (const data of seo.jsonLd) {
        lines.push(`<script type="application/ld+json" data-seo>${safeJson(data)}</script>`);
    }
    return lines.join('\n    ');
}

// ---------------------------------------------------------------------------
// Structured data (schema.org)
// ---------------------------------------------------------------------------

export function breadcrumbJsonLd(items) {
    return {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [{ name: 'Home', path: '/' }, ...items].map((item, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: item.name,
            item: absoluteUrl(canonicalPath(item.path))
        }))
    };
}

/** The resort itself, included on every page. */
export function siteJsonLd({ settings = DEFAULT_SETTINGS, rooms = [] } = {}) {
    const prices = rooms.flatMap((r) => [r.priceEP, r.price, r.priceMAP]).map(Number).filter((n) => n > 0);
    const sameAs = [settings.instagram, settings.facebook].filter(Boolean);
    const telephone = settings.phone1 || DEFAULT_SETTINGS.phone1;

    const resort = {
        '@context': 'https://schema.org',
        '@type': 'Resort',
        '@id': RESORT_ID,
        name: SITE_NAME,
        alternateName: 'Beyond Heaven Resort Munnar',
        description: DEFAULT_DESCRIPTION,
        url: `${SITE_URL}/`,
        logo: absoluteUrl('/icons/icon-512.png'),
        image: [absoluteUrl(staticImages.og.src), ...rooms.slice(0, 5).map((r) => getImageUrl(r.images?.[0])).filter(Boolean)],
        telephone,
        email: settings.email1 || undefined,
        address: { '@type': 'PostalAddress', ...ADDRESS },
        geo: { '@type': 'GeoCoordinates', ...GEO },
        hasMap: MAPS_LINK,
        priceRange: prices.length ? `₹${Math.min(...prices).toLocaleString('en-IN')} - ₹${Math.max(...prices).toLocaleString('en-IN')}` : undefined,
        currenciesAccepted: 'INR',
        paymentAccepted: 'Cash, UPI',
        petsAllowed: false,
        amenityFeature: ['Infinity swimming pool', 'Free Wi-Fi', 'Mountain and valley views', 'Room service', 'Daily housekeeping', 'Power backup']
            .map((name) => ({ '@type': 'LocationFeatureSpecification', name, value: true })),
        containsPlace: rooms.map((room) => ({
            '@type': 'HotelRoom',
            name: room.name,
            url: absoluteUrl(`/rooms/${room._id}`),
            occupancy: { '@type': 'QuantitativeValue', maxValue: room.maxGuests }
        })),
        sameAs: sameAs.length ? sameAs : undefined
    };

    const website = {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        name: SITE_NAME,
        url: `${SITE_URL}/`,
        inLanguage: 'en-IN',
        publisher: { '@id': RESORT_ID }
    };

    return [resort, website];
}

/** Structured data for a room page. */
export function roomJsonLd(room) {
    return {
        '@context': 'https://schema.org',
        '@type': 'HotelRoom',
        name: room.name,
        description: clip(room.description, 500) || undefined,
        url: absoluteUrl(`/rooms/${room._id}`),
        image: (room.images || []).slice(0, 6).map(getImageUrl).filter(Boolean),
        occupancy: { '@type': 'QuantitativeValue', maxValue: room.maxGuests },
        amenityFeature: (room.features || []).slice(0, 20).map((name) => ({
            '@type': 'LocationFeatureSpecification', name, value: true
        })),
        containedInPlace: { '@id': RESORT_ID },
        offers: room.price ? {
            '@type': 'Offer',
            price: room.price,
            priceCurrency: 'INR',
            url: absoluteUrl(`/rooms/${room._id}`),
            availability: 'https://schema.org/InStock',
            priceSpecification: {
                '@type': 'UnitPriceSpecification', price: room.price, priceCurrency: 'INR', unitText: 'night'
            }
        } : undefined
    };
}

export { DEFAULT_TITLE, DEFAULT_DESCRIPTION };
