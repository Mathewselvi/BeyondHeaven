// Used only at build time by scripts/prerender.mjs to turn the public pages into
// real HTML, so search engines, social networks and visitors get content
// immediately instead of an empty page waiting for JavaScript.

import { prerenderToNodeStream } from 'react-dom/static';
import { StaticRouter } from 'react-router-dom';
import { dehydrate } from '@tanstack/react-query';
import App from './App';
import AppProviders from './AppProviders';
import { SeoCollectorContext } from './seo/collector';
import { createQueryClient } from './lib/queryClient';
import { settingsQuery, pageContentQuery, roomsQuery, roomQuery } from './lib/queries';
import { preloadRoute, NOT_FOUND_PATH } from './routes';

export { renderSeoHtml, siteJsonLd, buildSeo, safeJson } from './seo/meta';
export { SITE_URL } from './utils/site';
export { getImageUrl } from './utils/images';

/** Pages written to static HTML, and the data each one needs. */
export const PRERENDER_ROUTES = [
    { path: '/', file: 'index.html', queries: () => [settingsQuery(), pageContentQuery('home')] },
    { path: '/rooms', file: 'rooms.html', queries: () => [settingsQuery(), pageContentQuery('rooms'), roomsQuery()] },
    { path: '/about', file: 'about.html', queries: () => [settingsQuery(), pageContentQuery('about')] },
    { path: '/gallery', file: 'gallery.html', queries: () => [settingsQuery(), pageContentQuery('gallery')] },
    { path: '/contact', file: 'contact.html', queries: () => [settingsQuery()] },
    { path: '/terms', file: 'terms.html', queries: () => [settingsQuery()] },
    { path: '/privacy-policy', file: 'privacy-policy.html', queries: () => [settingsQuery()] }
];

/**
 * The "page not found" page. public/.htaccess serves 404.html, with status 404,
 * for every address that is not a page (no route matches NOT_FOUND_PATH, so the
 * app renders NotFound, which is marked noindex).
 */
export const NOT_FOUND_ROUTE = { path: NOT_FOUND_PATH, file: '404.html', queries: () => [settingsQuery()] };

/** Room page files live in their own folder so no `rooms/` folder clashes with rooms.html. */
export const ROOM_PAGES_DIR = '_rooms';

/** A room's own page. public/.htaccess serves /rooms/<id> from _rooms/<id>.html. */
export const roomRoute = (room) => ({
    path: `/rooms/${room._id}`,
    file: `${ROOM_PAGES_DIR}/${room._id}.html`,
    queries: () => [settingsQuery(), roomQuery(room._id)]
});

async function streamToString(stream) {
    const chunks = [];
    for await (const chunk of stream) chunks.push(Buffer.from(chunk));
    return Buffer.concat(chunks).toString('utf8');
}

export async function renderPage(route) {
    const queryClient = createQueryClient({ prerender: true });
    await Promise.allSettled(route.queries().map((query) => queryClient.prefetchQuery(query)));
    await preloadRoute(route.path);

    let seo = null;
    const collect = (value) => { seo = value; };
    const { prelude } = await prerenderToNodeStream(
        <SeoCollectorContext value={collect}>
            <AppProviders queryClient={queryClient}>
                <StaticRouter location={route.path}>
                    <App />
                </StaticRouter>
            </AppProviders>
        </SeoCollectorContext>,
        {
            // React normally moves large sections into hidden <div>s revealed by small
            // inline scripts (for streaming). A static page should be plain HTML: it
            // shows without JavaScript and works with a strict Content-Security-Policy.
            progressiveChunkSize: Number.MAX_SAFE_INTEGER
        }
    );

    const failedQueries = queryClient.getQueryCache().getAll()
        .filter((query) => query.state.status === 'error')
        .map((query) => query.queryKey.join('/'));

    const html = await streamToString(prelude);
    const state = dehydrate(queryClient);
    // Drop the cache: its clean-up timers would otherwise keep Node running for minutes.
    queryClient.clear();

    return { html, seo, state, failedQueries };
}

/** Contact settings and rooms for the site-wide structured data and the sitemap. */
export async function loadSiteData() {
    const queryClient = createQueryClient({ prerender: true });
    const [settings, rooms] = await Promise.allSettled([
        queryClient.fetchQuery(settingsQuery()),
        queryClient.fetchQuery(roomsQuery())
    ]);
    queryClient.clear();
    return {
        settings: settings.status === 'fulfilled' ? settings.value : undefined,
        rooms: rooms.status === 'fulfilled' ? rooms.value : [],
        reachable: settings.status === 'fulfilled' || rooms.status === 'fulfilled'
    };
}
