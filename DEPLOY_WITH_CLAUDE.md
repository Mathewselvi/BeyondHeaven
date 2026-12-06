# Task: deploy the Beyond Heaven website overhaul safely

You are working in my project folder `/Users/mathewselvi/Desktop/BeyondHeaven`:

- `client/` – React 19 + Vite 8 website and admin panel (public pages are prerendered at build time)
- `server/` – Express + MongoDB API

A large security, speed and SEO overhaul is already written and tested on this computer. It is NOT committed and NOT live yet. Your job: get it live safely, verify it, and finish the remaining setup. Start by reading `README.md`.

## What we know about the live setup

- Website: https://thebeyondheaven.com (also answers on www.) – static files in Hostinger `public_html`, behind Hostinger's CDN.
- API: https://server.thebeyondheaven.com – a separate Node.js app on Hostinger. The live API is older than this repo (`/api/settings` returns 404 there). I don't know exactly how its code gets deployed: find out before changing anything.
- Treat `server/.env` on this computer as pointing at the LIVE database.
- `.github/workflows/deploy.yml` has never deployed successfully. Don't rely on it.

## Rules for the whole task

1. Before anything that changes something outside this computer (pushing to GitHub, uploading or deleting files on Hostinger, restarting the app, purging the CDN, DNS or Google changes), tell me exactly what you will do and wait for my OK.
2. Never show, print, copy or ask me for secrets (`.env` values, passwords, keys). Never commit `.env` files.
3. Never run `node seeder.js` (it deletes data). Never run tests or experiments against the live database.
4. On Hostinger, never delete or overwrite the API's `uploads/` folder (all the site's photos) or its `.env`. Never use `rsync --delete` or anything else that removes files that aren't in the build. Don't touch folders in `public_html` that aren't part of the website build (for example `server/` or `.well-known/`).
5. Back up before overwriting anything on Hostinger.
6. Don't submit bookings or the contact form on the live site: they send real emails.
7. If a check fails, stop and show me what you saw. Don't improvise fixes on the live site; if it's broken, propose rolling back to the backup.
8. When a login is needed (Hostinger, GitHub, Google), pause and let me log in myself.

First, reply with a short plan and a list of what you'll need from me (logins, SSH access). Then go step by step.

## Step 1 – Admin password (I do this myself)

The original setup created the admin account `thebeyondheaven@gmail.com` with a weak default password, and that email is public on the site. Ask me to run this in my own Terminal (not through you), and wait until I confirm it's done:

`cd ~/Desktop/BeyondHeaven/server && node scripts/set-admin-password.js thebeyondheaven@gmail.com`

## Step 2 – Check the code locally

- In `server/`: `npm install`, then `npm test` (expect 22 passing).
- In `client/`: `npm install`, `npm run lint`, `npm test` (expect 18 passing), `npm run build`.
- Show me the `[prerender]` lines from the build: expect `6/6 pages prerendered`. "without live data: settings" is expected until the API is updated.
- Check that `client/dist/` contains `.htaccess`, `assets/.htaccess`, `sw.js`, `registerSW.js`, `sitemap.xml`, `robots.txt`, `index.html`, `about.html`, `rooms.html` and `spa.html`.

## Step 3 – Save the work in git

Create the branch `overhaul-2026-11` and commit. Check `git status` first: no `.env` files, nothing from `client/dist`, and leave `invoice_kvs_spices.html` and `logobeyondheaven.png` (project root) out of the commit; ask me about them. Push the branch. Don't merge into `main` yet: pushing to `main` starts the deploy workflow.

## Step 4 – Deploy the API first

- Find out how the API is hosted (hPanel's Node.js app settings for server.thebeyondheaven.com, Git deployment, or SSH). Tell me what you found and your plan.
- Back up the current API code (not `uploads/`).
- Install the new `server/` code (everything except `node_modules/`, `.env` and `uploads/`), run `npm install --omit=dev` there, and make sure the app runs on Node.js 22 (20.19 at the very least).
- Environment variables: keep the existing `MONGO_URI`, `JWT_SECRET` and SMTP values. `JWT_SECRET` must be at least 32 characters: tell me if it's shorter, without showing it. Make sure `NODE_ENV=production` and `CLIENT_URL=https://thebeyondheaven.com` are set.
- Restart the app, then verify from this computer:
  - `curl -s https://server.thebeyondheaven.com/api/health` → contains `"status":"ok"` and `"db":"up"`
  - `curl -s https://server.thebeyondheaven.com/api/settings` → JSON with phone numbers (no longer 404)
  - `curl -s -o /dev/null -w "%{http_code}\n" -X POST -H "Content-Type: application/json" -d "{}" https://server.thebeyondheaven.com/api/auth/register` → `401`
  - `curl -sI -H "Origin: https://www.thebeyondheaven.com" https://server.thebeyondheaven.com/api/settings` → `access-control-allow-origin: https://www.thebeyondheaven.com` and `cache-control: no-store`
- If the app won't start, read its logs and tell me. If the optional `sharp` package can't install, the site still works (photos just aren't resized); tell me.

## Step 5 – Prepare the photos (only if there's SSH access to the API)

In the API folder run `node scripts/optimize-uploads.js` (safe to re-run; it creates small copies of every photo). Ask me before adding `--shrink-originals`, which re-saves the big originals to free about 3 GB and keeps backups in `uploads/.originals/`. Without SSH, skip this step: the small copies are made automatically the first time each photo is viewed.

## Step 6 – Deploy the website

- Rebuild: `cd client && npm run build`. The `[prerender]` lines should no longer say "without live data".
- Back up the current `public_html/.htaccess` (and the rest of `public_html` if practical).
- Upload everything inside `client/dist/` into `public_html`, including the hidden files `.htaccess` and `assets/.htaccess`, replacing existing files. Use SFTP/rsync if I have SSH access set up; otherwise make a zip of `client/dist` and walk me through uploading and extracting it in hPanel's File Manager.
- Then delete these old files from `public_html` (show me the list and ask first): the `about/` folder, `royal-villa.jpg`, `hero-video.mov`, `vite.svg`, `manifest.webmanifest` and `workbox-*.js`. Keep `sw.js` and `registerSW.js`: the new versions remove the old service worker from visitors' browsers. Leave the old files in `assets/` for now.
- Purge the whole Hostinger CDN cache in hPanel. Otherwise it may keep serving the old `sw.js` for up to 7 days.

## Step 7 – Verify the live site

From this computer:

- `curl -s https://thebeyondheaven.com/sw.js | head -3` → says the site no longer uses a service worker
- `curl -s https://thebeyondheaven.com/about | grep -c 'data-route="/about"'` → `1`
- `curl -sI https://thebeyondheaven.com/` → `cache-control: no-cache` and a `content-security-policy` header
- `curl -s -o /dev/null -w "%{http_code}\n" https://thebeyondheaven.com/assets/missing-file.js` → `404`
- `curl -s https://thebeyondheaven.com/sitemap.xml` → lists home, rooms, about, gallery, contact, terms and every room

In the browser, on both https://thebeyondheaven.com and https://www.thebeyondheaven.com: no errors in the console, photos load, and the footer shows the contact details. Open a room and choose dates a few weeks ahead: it should say "Available for your dates" and show a total (don't book). Check that I can log in at /admin/login (I type the password).

If a page is blank or the console shows Content-Security-Policy errors, the CSP line in `public_html/.htaccess` is the likely cause: show me the errors before changing it.

Give me the results as a short table.

## Step 8 – Google Search Console

With me logged in to Google: add https://thebeyondheaven.com as a property if it isn't there (ask before adding any DNS record or verification file), submit `https://thebeyondheaven.com/sitemap.xml`, and request indexing for the home page.

## Step 9 – Finish

- Check whether the GitHub secrets `SERVER_HOST`, `SERVER_USER` and `SERVER_KEY` exist. If they do, merging into `main` will run `.github/workflows/deploy.yml`, whose backend step assumes the API is a git checkout in `public_html/server`. Tell me whether that matches what you found in Step 4.
- With my OK, merge `overhaul-2026-11` into `main` and push.
- Give me a final summary: what was deployed, what you verified, what didn't work, and anything left for me to do.
