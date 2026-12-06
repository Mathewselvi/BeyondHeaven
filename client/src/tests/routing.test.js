import { describe, it, expect } from 'vitest';
import { ROUTE_PATTERNS, isKnownRoute, NOT_FOUND_PATH } from '../routes';
import { PRERENDER_ROUTES, NOT_FOUND_ROUTE } from '../entry-server';
import htaccess from '../../public/.htaccess?raw';

// public/.htaccess decides which addresses answer 200 on the live server; every
// other address answers 404. These tests keep it in step with the app's routes.

function ruleFor(target) {
    const line = htaccess.split('\n').find((l) => l.trim().startsWith('RewriteRule') && l.includes(` ${target}`));
    if (!line) throw new Error(`no RewriteRule to ${target} in public/.htaccess`);
    return new RegExp(line.trim().split(/\s+/)[1]);
}

const spaRule = ruleFor('spa.html');
const roomRule = ruleFor('/_rooms/');
const prerendered = new Set(PRERENDER_ROUTES.map((route) => route.path));
const ROOM_ID = '69cbb8813f216033545e73a4';

/** Does .htaccess serve a page (200) at `pathname`? (Room files exist only for real rooms.) */
const servesPage = (pathname) => {
    const rel = pathname.replace(/^\//, '');
    return prerendered.has(pathname) || roomRule.test(rel) || spaRule.test(rel);
};

const sample = (pattern) => pattern.replace(':id', ROOM_ID).replace('*', 'bookings');

describe('server routing (public/.htaccess)', () => {
    it('serves every page of the app', () => {
        for (const pattern of ROUTE_PATTERNS) {
            expect(servesPage(sample(pattern)), sample(pattern)).toBe(true);
        }
    });

    it('serves search, checkout and all of /admin from the app shell', () => {
        for (const pathname of ['/search', '/checkout', '/admin', '/admin/login', '/admin/rooms/edit/abc']) {
            expect(spaRule.test(pathname.slice(1)), pathname).toBe(true);
        }
    });

    it('answers 404 for anything else', () => {
        for (const pathname of ['/does-not-exist', '/search/x', '/checkout/x', '/administrator', '/rooms/not-a-room', NOT_FOUND_PATH, '/spa']) {
            expect(servesPage(pathname), pathname).toBe(false);
        }
        expect(htaccess).toMatch(new RegExp(`^ErrorDocument 404 /${NOT_FOUND_ROUTE.file}$`, 'm'));
    });

    it('redirects www to the main domain', () => {
        expect(htaccess).toMatch(/RewriteCond %\{HTTP_HOST\} \^www\\\.thebeyondheaven\\\.com/);
        expect(htaccess).toMatch(/RewriteRule \^\(\.\*\)\$ https:\/\/thebeyondheaven\.com\/\$1 \[R=301,L\]/);
    });
});

describe('isKnownRoute', () => {
    it('knows the app pages and nothing else', () => {
        expect(isKnownRoute('/')).toBe(true);
        expect(isKnownRoute(`/rooms/${ROOM_ID}`)).toBe(true);
        expect(isKnownRoute('/admin/bookings')).toBe(true);
        expect(isKnownRoute('/does-not-exist')).toBe(false);
        expect(isKnownRoute(NOT_FOUND_PATH)).toBe(false);
    });
});
