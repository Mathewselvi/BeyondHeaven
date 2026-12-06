import { describe, it, expect } from 'vitest';
import { isIsoDay, nightsBetween, addDaysIso, formatInr, formatDay, toIsoDay } from '../utils/format';
import { toMediaPath, getImageUrl, getUploadVariant, getUploadSrcSet } from '../utils/images';
import { SERVER_URL } from '../utils/api';
import { buildSeo, safeJson, renderSeoHtml, canonicalPath, siteJsonLd } from '../seo/meta';

describe('date helpers', () => {
    it('validates real calendar days only', () => {
        expect(isIsoDay('2026-12-01')).toBe(true);
        expect(isIsoDay('2026-02-30')).toBe(false);
        expect(isIsoDay('null')).toBe(false);
        expect(isIsoDay(undefined)).toBe(false);
    });

    it('counts nights and never goes negative', () => {
        expect(nightsBetween('2026-12-30', '2027-01-02')).toBe(3);
        expect(nightsBetween('2026-12-05', '2026-12-01')).toBe(0);
        expect(nightsBetween('', '2026-12-01')).toBe(0);
    });

    it('adds days across month ends', () => {
        expect(addDaysIso('2026-01-31', 1)).toBe('2026-02-01');
    });

    it('formats stored UTC dates as the same calendar day', () => {
        expect(toIsoDay('2026-12-01T00:00:00.000Z')).toBe('2026-12-01');
        expect(formatDay('2026-12-01', { day: 'numeric', month: 'short', year: 'numeric' })).toBe('1 Dec 2026');
    });

    it('formats rupees with Indian grouping', () => {
        expect(formatInr(150000)).toBe('₹1,50,000');
        expect(formatInr(undefined)).toBe('₹0');
    });
});

describe('image helpers', () => {
    it('rewrites old absolute http upload links to https on the configured server', () => {
        const old = 'http://server.thebeyondheaven.com/uploads/images-1790654293123-1.jpg';
        expect(toMediaPath(old)).toBe('/uploads/images-1790654293123-1.jpg');
        expect(getImageUrl(old)).toBe(`${SERVER_URL}/uploads/images-1790654293123-1.jpg`);
    });

    it('leaves external images alone', () => {
        const external = 'https://images.unsplash.com/photo-1';
        expect(getImageUrl(external)).toBe(external);
        expect(getUploadVariant(external, 800)).toBeNull();
    });

    it('builds resized variant URLs and a srcset for uploads', () => {
        expect(getUploadVariant('/uploads/a-1.jpg', 800)).toBe(`${SERVER_URL}/uploads/_v/800/a-1.jpg.webp`);
        expect(getUploadSrcSet('/uploads/a-1.jpg')).toContain('/uploads/_v/2400/a-1.jpg.webp 2400w');
        expect(getUploadSrcSet('/uploads/clip.mp4')).toBe('');
    });
});

describe('SEO', () => {
    it('adds the site suffix, canonical URL and robots', () => {
        const seo = buildSeo({ title: 'Gallery', path: '/gallery/?x=1' });
        expect(seo.title).toBe('Gallery | Beyond Heaven Resort, Munnar');
        expect(seo.url.endsWith('/gallery')).toBe(true);
        expect(seo.robots).toContain('index');
        expect(buildSeo({ noindex: true }).robots).toBe('noindex, nofollow');
    });

    it('keeps descriptions within 160 characters', () => {
        expect(buildSeo({ description: 'word '.repeat(100) }).description.length).toBeLessThanOrEqual(160);
    });

    it('normalises canonical paths', () => {
        expect(canonicalPath('/')).toBe('/');
        expect(canonicalPath('/about/')).toBe('/about');
        expect(canonicalPath('/rooms?checkIn=x')).toBe('/rooms');
    });

    it('cannot be broken out of with HTML in CMS text', () => {
        expect(safeJson({ name: '</script><script>alert(1)</script>' })).not.toContain('</script>');
        const html = renderSeoHtml(buildSeo({ title: '"><script>alert(1)</script>', path: '/' }));
        expect(html).not.toContain('<script>alert');
        expect(html).toContain('&lt;script&gt;');
    });

    it('describes the resort with address, geo and price range', () => {
        const [resort, website] = siteJsonLd({ rooms: [{ _id: 'a', name: 'Hut', price: 3500, priceEP: 3000, priceMAP: 4000, maxGuests: 4, images: [] }] });
        expect(resort['@type']).toBe('Resort');
        expect(resort.address.addressLocality).toBe('Munnar');
        expect(resort.geo.latitude).toBeCloseTo(10.0355, 3);
        expect(resort.priceRange).toBe('₹3,000 - ₹4,000');
        expect(website['@type']).toBe('WebSite');
    });
});
