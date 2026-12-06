import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * `vite preview` serves the build the same way public/.htaccess does on the
 * live server: /about -> about.html, /rooms/<id> -> _rooms/<id>.html,
 * unknown paths -> spa.html.
 */
function previewLikeProduction() {
    return {
        name: 'beyond-heaven:preview-like-production',
        configurePreviewServer(server) {
            const dist = path.resolve(server.config.root, server.config.build.outDir);
            server.middlewares.use((req, res, next) => {
                const url = new URL(req.url, 'http://localhost');
                if (path.extname(url.pathname)) return next();
                const clean = url.pathname.replace(/\/+$/, '') || '/';
                const room = clean.match(/^\/rooms\/([a-f\d]{24})$/i);
                const page = room ? `_rooms/${room[1]}.html` : clean === '/' ? 'index.html' : `${clean.slice(1)}.html`;
                const file = fs.existsSync(path.join(dist, page)) ? page : 'spa.html';
                if (fs.existsSync(path.join(dist, file))) req.url = `/${file}${url.search}`;
                return next();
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
