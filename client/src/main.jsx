import './index.css';
import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { hydrate } from '@tanstack/react-query';
import App from './App';
import AppProviders from './AppProviders';
import { createQueryClient } from './lib/queryClient';
import { preloadRoute, isKnownRoute, NOT_FOUND_PATH } from './routes';
import { removeLegacyServiceWorker, reloadOnStaleChunks } from './lib/boot';
import { canonicalPath } from './seo/meta';

removeLegacyServiceWorker();
reloadOnStaleChunks();

const queryClient = createQueryClient();

// Data the prerenderer fetched at build time: the page shows it immediately and
// React Query refreshes it in the background.
const stateElement = document.getElementById('__RQ_STATE__');
if (stateElement) {
    try {
        hydrate(queryClient, JSON.parse(stateElement.textContent || '{}'));
    } catch {
        // Start without prerendered data.
    }
    stateElement.remove();
}

const container = document.getElementById('root');
const app = (
    <StrictMode>
        <AppProviders queryClient={queryClient}>
            <BrowserRouter>
                <App />
            </BrowserRouter>
        </AppProviders>
    </StrictMode>
);

const path = canonicalPath(window.location.pathname);
// 404.html is served at any unknown address and already shows NotFound. At an
// address the app does know (a room added after the last build) it is replaced.
const prerendered = container.dataset.route;
const showsThisPage = prerendered === path || (prerendered === NOT_FOUND_PATH && !isKnownRoute(path));
if (showsThisPage && container.firstElementChild) {
    // Prerendered page: load its code first so hydration happens in one pass.
    preloadRoute(path)
        .catch(() => {})
        .finally(() => hydrateRoot(container, app));
} else {
    container.replaceChildren();
    preloadRoute(path).catch(() => {});
    createRoot(container).render(app);
}
