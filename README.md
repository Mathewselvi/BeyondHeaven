# Beyond Heaven

Website and booking system for Beyond Heaven, Munnar.

- `client/` – React 19 + Vite 8 website and admin panel. Public pages are prerendered to HTML at build time for SEO and speed.
- `server/` – Express + MongoDB API (`https://server.thebeyondheaven.com`).

## Local development

```bash
cd server && npm install && npm run dev      # API on PORT from server/.env (5001)
cd client && npm install && npm run dev      # http://localhost:5173 (uses client/.env)
```

Tests: `npm test` in each folder. Lint: `npm run lint` in `client/`.

## Building the website

```bash
cd client
npm run build      # vite build + prerender: dist/ with index.html, about.html, rooms.html, …, sitemap.xml, robots.txt
npm run preview    # serve dist/ like the live server does
```

The build reads `client/.env.production` (public URLs only) and fetches live data from the API to put into the prerendered pages. If the API is unreachable the build still succeeds.

Photos that ship with the site live full-size in `client/original-images/` (not deployed). After adding or replacing one, run `npm run images` and commit the generated files in `public/images`, `public/icons` and `src/generated/`.

## Deploying (Hostinger)

**Frontend:** upload everything inside `client/dist/` to `public_html`, including the hidden `.htaccess`. `sw.js` and `registerSW.js` must stay: they remove the old service worker from visitors' browsers. After uploading, purge the CDN cache in hPanel (CDN settings → Purge cache), because the CDN may keep old copies of `sw.js` for up to 7 days.

**API:** deploy `server/`, run `npm install --omit=dev`, restart the Node.js app. Environment variables (`server/.env`):

| Variable | Notes |
| --- | --- |
| `MONGO_URI`, `JWT_SECRET` | Required. `JWT_SECRET`: 32+ random characters. |
| `CLIENT_URL` | `https://thebeyondheaven.com` (the www version is allowed automatically; comma-separate extra origins). |
| `NODE_ENV` | `production` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_EMAIL`, `SMTP_PASSWORD`, `FROM_EMAIL`, `FROM_NAME` | Email. Optional `ADMIN_EMAIL` receives booking alerts (defaults to `SMTP_EMAIL`). |
| `TRUST_PROXY` | Number of proxies in front of the app (default `1`). If every visitor shares one rate limit, try `2`. |
| `UPLOADS_DIR` | Optional. Where uploads are stored (default `server/uploads`). |

One-off server scripts:

```bash
node scripts/optimize-uploads.js                     # pre-generate resized images (safe to re-run)
node scripts/optimize-uploads.js --shrink-originals  # also shrink huge originals (backups kept in uploads/.originals)
node scripts/set-admin-password.js admin@email.com   # reset or create an admin login
```

`node seeder.js` deletes data and refuses to run without `--force`. Never run it against the live database.
