import { createContext } from 'react';

// Provided only while prerendering (src/entry-server.jsx): a callback that receives
// the page's SEO settings so scripts/prerender.mjs can write them into the HTML <head>.
export const SeoCollectorContext = createContext(null);
