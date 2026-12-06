import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * `vite preview` serves the build the same way public/.htaccess does on the
 * live server: /about -> about.html, /rooms/<id> -> _rooms/<id>.html,
 * search/checkout/admin -> spa.html, anything else -> 404.html with status 404.
 */
function previewLikeProduction() {
    return {
        name: 'beyond-heaven:preview-like-production',
        configurePreviewServer(server) {
            const dist = path.resolve(server.config.root, server.config.build.outDir);
            const exists = (file) => fs.existsSync(path.join(dist, file));
            server.middlewares.use((req, res, next) => {
                const url = new URL(req.url, 'http://localhost');
                if (path.extname(url.pathname)) return next();
                const clean = url.pathname.replace(/\/+$/, '') || '/';
                const room = clean.match(/^\/rooms\/([a-f\d]{24})$/i);
                let page;
                if (room) page = `_rooms/${room[1]}.html`;
                else if (clean === '/') page = 'index.html';
                else if (/^\/(search|checkout|admin(\/.*)?)$/.test(clean)) page = 'spa.html';
                else if (!/^\/(404|spa|index)$/.test(clean)) page = `${clean.slice(1)}.html`;
                if (page && exists(page)) {
                    req.url = `/${page}${url.search}`;
                    return next();
                }
                if (!exists('404.html')) return next();
                res.statusCode = 404;
                res.setHeader('Content-Type', 'text/html; charset=utf-8');
                return res.end(fs.readFileSync(path.join(dist, '404.html')));
            });
        }
    };
}

export default defineConfig({
    plugins: [react(), previewLikeProduction()],
    build: {
        sourcemap: false,
        chunkSizeWarningLimit: 600
    },
    server: {
        port: 5173
    },
    preview: {
        port: 4173
    }
});
