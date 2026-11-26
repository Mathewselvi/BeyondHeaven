// Runs after `vite build` (see "build" in package.json).
//
// 1. Renders each public page to real HTML with its own title, description,
//    canonical URL, social-sharing tags and structured data, plus the data it
//    showed (so the browser can pick up exactly where the HTML left off).
// 2. Writes spa.html: the empty shell for pages rendered only in the browser
//    (rooms/<id>, search, checkout, admin, unknown URLs).
// 3. Writes sitemap.xml and robots.txt.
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
const { PRERENDER_ROUTES, renderPage, loadSiteData, renderSeoHtml, siteJsonLd, buildSeo, safeJson, SITE_URL, getImageUrl } = server;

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

let rendered = 0;
for (const route of PRERENDER_ROUTES) {
    try {
        const { html, seo, state, failedQueries } = await renderPage(route);
        if (!seo) throw new Error('the page did not render an <SEO> component');
        await fs.writeFile(path.join(dist, route.file), fillTemplate({ seoHtml: renderSeoHtml(seo), bodyHtml: html, route: route.path, state }));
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

// sitemap.xml: public pages plus every room, with their photos.
const today = new Date().toISOString().slice(0, 10);
const xmlEscape = (value) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const urls = [
    ...PRERENDER_ROUTES.map((route) => ({ loc: `${SITE_URL}${route.path}`, images: [] })),
    ...site.rooms.map((room) => ({
        loc: `${SITE_URL}/rooms/${room._id}`,
        images: (room.images || []).slice(0, 10).map(getImageUrl).filter(Boolean)
    }))
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.map(({ loc, images }) => `  <url>
    <loc>${xmlEscape(loc)}</loc>
    <lastmod>${today}</lastmod>${images.map((src) => `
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
log(`done: ${rendered}/${PRERENDER_ROUTES.length} pages prerendered`);

// Don't let an open connection or timer in a library keep the build waiting.
process.exit(0);
