// Runs after `vite build` (see "build" in package.json).
//
// 1. Renders each public page to real HTML with its own title, description,
//    canonical URL, social-sharing tags and structured data, plus the data it
//    showed (so the browser can pick up exactly where the HTML left off).
//    Each room gets its own page too: _rooms/<id>.html, which public/.htaccess
//    serves at /rooms/<id>.
// 2. Writes spa.html: the empty shell for pages rendered only in the browser
//    (search, checkout, admin).
// 3. Writes 404.html: the "page not found" page, marked noindex. public/.htaccess
//    serves it, with status 404, for every address that is not a page.
// 4. Writes sitemap.xml and robots.txt.
//
// If the API can't be reached the pages are still rendered (with built-in
// defaults) and the build succeeds; if a page fails to render it is simply
// left to the browser.

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const ssrDir = path.join(root, 'dist-ssr');

const ssrEntry = (await fs.readdir(ssrDir)).find((f) => /^entry-server\.(m?js)$/.test(f));
const server = await import(pathToFileURL(path.join(ssrDir, ssrEntry)).href);
const { PRERENDER_ROUTES, NOT_FOUND_ROUTE, roomRoute, renderPage, loadSiteData, renderSeoHtml, siteJsonLd, buildSeo, safeJson, SITE_URL, getImageUrl } = server;

const template = await fs.readFile(path.join(dist, 'index.html'), 'utf8');
const SEO_BLOCK = /<!--seo:start-->[\s\S]*?<!--seo:end-->/;
for (const marker of [SEO_BLOCK, '<!--site-jsonld-->', '<div id="root"></div>', '<!--app-state-->']) {
    if (!(typeof marker === 'string' ? template.includes(marker) : marker.test(template))) {
        throw new Error(`index.html is missing the placeholder ${marker}`);
    }
}

const log = (msg) => console.log(`[prerender] ${msg}`);

const site = await loadSiteData();
log(site.reachable ? `API reachable: ${site.rooms.length} rooms` : 'API not reachable: using built-in defaults (pages are still rendered)');

const siteData = siteJsonLd({ settings: site.settings, rooms: site.rooms })
    .map((data) => `<script type="application/ld+json">${safeJson(data)}</script>`)
    .join('\n    ');

function fillTemplate({ seoHtml, bodyHtml = '', route, state }) {
    let html = template
        .replace(SEO_BLOCK, seoHtml)
        .replace('<!--site-jsonld-->', siteData)
        .replace('<!--app-state-->', state ? `<script type="application/json" id="__RQ_STATE__">${safeJson(state)}</script>` : '');
    html = route
        ? html.replace('<div id="root"></div>', `<div id="root" data-route="${route}">${bodyHtml}</div>`)
        : html;
    return html;
}

// Shell for browser-rendered pages: default tags, no page content.
await fs.writeFile(path.join(dist, 'spa.html'), fillTemplate({ seoHtml: renderSeoHtml(buildSeo({})) }));
log('spa.html');

/**
 * Render one route to dist/<route.file>. Throws (and writes nothing) if the page
 * has no <SEO> component or if any query listed in `required` failed.
 */
async function prerenderRoute(route, { required = [] } = {}) {
    const { html, seo, state, failedQueries } = await renderPage(route);
    if (!seo) throw new Error('the page did not render an <SEO> component');
    const missing = failedQueries.filter((key) => required.includes(key));
    if (missing.length) throw new Error(`live data missing: ${missing.join(', ')}`);
    const file = path.join(dist, route.file);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, fillTemplate({ seoHtml: renderSeoHtml(seo), bodyHtml: html, route: route.path, state }));
    return { failedQueries };
}

let rendered = 0;
for (const route of PRERENDER_ROUTES) {
    try {
        const { failedQueries } = await prerenderRoute(route);
        rendered += 1;
        log(`${route.path.padEnd(9)} -> ${route.file}${failedQueries.length ? ` (without live data: ${failedQueries.join(', ')})` : ''}`);
    } catch (err) {
        if (route.path === '/') {
            // The home page must exist: fall back to the shell so the site still works.
            await fs.writeFile(path.join(dist, 'index.html'), fillTemplate({ seoHtml: renderSeoHtml(buildSeo({})) }));
        }
        console.warn(`[prerender] ${route.path} could not be prerendered and will render in the browser: ${err.message}`);
    }
}

// 404.html must always exist: public/.htaccess names it as the error page. If
// rendering fails, write a noindex shell and let the browser show the page.
try {
    await prerenderRoute(NOT_FOUND_ROUTE);
    log(`${NOT_FOUND_ROUTE.path.padEnd(9)} -> ${NOT_FOUND_ROUTE.file}`);
} catch (err) {
    const seo = buildSeo({ title: 'Page not found', path: NOT_FOUND_ROUTE.path, noindex: true });
    await fs.writeFile(path.join(dist, NOT_FOUND_ROUTE.file), fillTemplate({ seoHtml: renderSeoHtml(seo) }));
    console.warn(`[prerender] ${NOT_FOUND_ROUTE.file} could not be prerendered; wrote an empty shell that renders in the browser: ${err.message}`);
}

// Each room's own page, so /rooms/<id> answers 200 with the room's title,
// description, canonical, heading and HotelRoom structured data. A room added
// after this build has no page yet: /rooms/<id> then answers 404 (the browser
// still shows the room) until the site is rebuilt and uploaded.
const roomPages = [];
for (const room of site.rooms) {
    if (!/^[a-f\d]{24}$/i.test(String(room._id || ''))) continue; // must match the rule in public/.htaccess
    const route = roomRoute(room);
    try {
        await prerenderRoute(route, { required: [`room/${room._id}`] });
        roomPages.push(room);
        log(`${route.path} -> ${route.file}`);
    } catch (err) {
        console.warn(`[prerender] ${route.path} could not be prerendered (it will answer 404 until the next build): ${err.message}`);
    }
}

// sitemap.xml: public pages plus every room that has its own page, with its photos.
const today = new Date().toISOString().slice(0, 10);
const isoDay = (value) => (value && !Number.isNaN(Date.parse(value)) ? new Date(value).toISOString().slice(0, 10) : today);
const xmlEscape = (value) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const urls = [
    ...PRERENDER_ROUTES.map((route) => ({ loc: `${SITE_URL}${route.path}`, lastmod: today, images: [] })),
    ...roomPages.map((room) => ({
        loc: `${SITE_URL}/rooms/${room._id}`,
        lastmod: isoDay(room.updatedAt),
        images: (room.images || []).slice(0, 10).map(getImageUrl).filter(Boolean)
    }))
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.map(({ loc, lastmod, images }) => `  <url>
    <loc>${xmlEscape(loc)}</loc>
    <lastmod>${lastmod}</lastmod>${images.map((src) => `
    <image:image><image:loc>${xmlEscape(src)}</image:loc></image:image>`).join('')}
  </url>`).join('\n')}
</urlset>
`;
await fs.writeFile(path.join(dist, 'sitemap.xml'), sitemap);
log(`sitemap.xml (${urls.length} URLs)`);

await fs.writeFile(path.join(dist, 'robots.txt'), `User-agent: *
Allow: /
Disallow: /admin
Disallow: /checkout
Disallow: /search

Sitemap: ${SITE_URL}/sitemap.xml
`);
log('robots.txt');

await fs.rm(ssrDir, { recursive: true, force: true });
log(`done: ${rendered}/${PRERENDER_ROUTES.length} pages and ${roomPages.length}/${site.rooms.length} room pages prerendered`);

// Don't let an open connection or timer in a library keep the build waiting.
process.exit(0);
