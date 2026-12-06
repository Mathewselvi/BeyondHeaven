// Builds the optimised static images the site ships with.
//
//   npm run images
//
// Reads the full-size originals in original-images/ (which are NOT deployed) and
// writes small, fingerprinted WebP files to public/images/, plus the social share
// image, favicons and src/generated/static-images.js. Re-run it after adding or
// replacing an original photo, then commit the results.

import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const originals = path.join(root, 'original-images');
const publicDir = path.join(root, 'public');
const imagesOut = path.join(publicDir, 'images');
const iconsOut = path.join(publicDir, 'icons');
const manifestOut = path.join(root, 'src', 'generated', 'static-images.js');

// Photos used on the site: key -> original file. Keys are what the code imports.
const PHOTOS = {
    'royal-villa': 'royal-villa.jpg',
    'about-nature': 'about/nature.jpg',
    'about-story': 'about/story.jpg',
    'about-gallery-1': 'about/gallery1.jpg',
    'about-gallery-2': 'about/gallery2.jpg',
    'about-gallery-3': 'about/gallery3.jpg'
};
const WIDTHS = [480, 800, 1200, 1600, 2400];
const LOGO = path.join(publicDir, 'logo.png');
// The wings-and-mountains emblem inside logo.png (the full logo's text is unreadable at favicon size).
const EMBLEM = { left: 140, top: 156, width: 219, height: 130 };

const hash = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex').slice(0, 8);
const kb = (bytes) => `${Math.round(bytes / 1024)} KB`;

async function cleanDir(dir) {
    await fs.rm(dir, { recursive: true, force: true });
    await fs.mkdir(dir, { recursive: true });
}

async function buildPhoto(key, file) {
    const source = path.join(originals, file);
    const meta = await sharp(source).metadata();
    const variants = [];
    for (const width of WIDTHS) {
        if (width > meta.width && variants.length) break;
        const buffer = await sharp(source)
            .rotate()
            .resize({ width: Math.min(width, meta.width), withoutEnlargement: true })
            .webp({ quality: 76, effort: 5 })
            .toBuffer();
        const name = `${key}-${width}.${hash(buffer)}.webp`;
        await fs.writeFile(path.join(imagesOut, name), buffer);
        variants.push({ w: width, src: `/images/${name}`, bytes: buffer.length });
    }
    // Tiny blurred preview shown while the real image loads.
    const placeholder = await sharp(source).rotate().resize(24).blur(1.2).webp({ quality: 40 }).toBuffer();
    const { width, height } = meta.orientation >= 5 ? { width: meta.height, height: meta.width } : meta;
    console.log(`${key}: ${variants.map((v) => `${v.w}w ${kb(v.bytes)}`).join(', ')}`);
    return {
        width,
        height,
        placeholder: `data:image/webp;base64,${placeholder.toString('base64')}`,
        variants: variants.map(({ w, src }) => ({ w, src }))
    };
}

async function buildOgImage(manifest) {
    const buffer = await sharp(path.join(originals, PHOTOS['royal-villa']))
        .rotate()
        .resize(1200, 630, { fit: 'cover', position: 'attention' })
        .jpeg({ quality: 80, mozjpeg: true })
        .toBuffer();
    await fs.writeFile(path.join(publicDir, 'og-image.jpg'), buffer);
    manifest.og = { src: '/og-image.jpg', width: 1200, height: 630 };
    console.log(`og-image.jpg: ${kb(buffer.length)}`);
}

/** The emblem centred on a white tile, `size` px square, with `padding` as a fraction of the size. */
async function emblemTile(size, padding, { rounded = false } = {}) {
    const inner = Math.round(size * (1 - padding * 2));
    const emblem = await sharp(LOGO)
        .extract(EMBLEM)
        .resize(inner, inner, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
        .png()
        .toBuffer();
    const radius = rounded ? Math.round(size * 0.22) : 0;
    const tile = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}" fill="#ffffff"/></svg>`);
    return sharp(tile).composite([{ input: emblem, gravity: 'center' }]).png({ compressionLevel: 9 }).toBuffer();
}

/** A .ico file with PNG images inside (supported by every current browser). */
function buildIco(pngs) {
    const header = Buffer.alloc(6);
    header.writeUInt16LE(0, 0);
    header.writeUInt16LE(1, 2);
    header.writeUInt16LE(pngs.length, 4);
    const entries = [];
    let offset = 6 + 16 * pngs.length;
    for (const { size, data } of pngs) {
        const entry = Buffer.alloc(16);
        entry.writeUInt8(size >= 256 ? 0 : size, 0);
        entry.writeUInt8(size >= 256 ? 0 : size, 1);
        entry.writeUInt8(0, 2);
        entry.writeUInt8(0, 3);
        entry.writeUInt16LE(1, 4);
        entry.writeUInt16LE(32, 6);
        entry.writeUInt32LE(data.length, 8);
        entry.writeUInt32LE(offset, 12);
        offset += data.length;
        entries.push(entry);
    }
    return Buffer.concat([header, ...entries, ...pngs.map((p) => p.data)]);
}

async function buildIcons() {
    await cleanDir(iconsOut);
    const write = async (name, buffer) => {
        await fs.writeFile(path.join(iconsOut, name), buffer);
        console.log(`icons/${name}: ${kb(buffer.length)}`);
    };
    await write('favicon-96.png', await emblemTile(96, 0.06, { rounded: true }));
    await write('apple-touch-icon.png', await emblemTile(180, 0.12));
    await write('icon-192.png', await emblemTile(192, 0.08, { rounded: true }));
    await write('icon-512.png', await emblemTile(512, 0.08, { rounded: true }));
    // Maskable icons need the artwork inside the central 80% "safe zone".
    await write('maskable-512.png', await emblemTile(512, 0.18));

    const ico = buildIco(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await emblemTile(size, 0.04, { rounded: true }) }))));
    await fs.writeFile(path.join(publicDir, 'favicon.ico'), ico);
    console.log(`favicon.ico: ${kb(ico.length)}`);

    const webManifest = {
        name: 'Beyond Heaven Resort, Munnar',
        short_name: 'Beyond Heaven',
        description: 'Boutique resort with an infinity pool and valley views in Munnar, Kerala.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#000000',
        theme_color: '#000000',
        icons: [
            { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
    };
    await fs.writeFile(path.join(publicDir, 'site.webmanifest'), `${JSON.stringify(webManifest, null, 2)}\n`);
}

async function main() {
    await cleanDir(imagesOut);
    await fs.mkdir(path.dirname(manifestOut), { recursive: true });

    const manifest = { photos: {} };
    for (const [key, file] of Object.entries(PHOTOS)) {
        manifest.photos[key] = await buildPhoto(key, file);
    }
    await buildOgImage(manifest);
    await buildIcons();

    const banner = '// Generated by scripts/optimize-images.mjs. Do not edit by hand; run `npm run images`.\n';
    await fs.writeFile(manifestOut, `${banner}const staticImages = ${JSON.stringify(manifest, null, 2)};\n\nexport default staticImages;\n`);
    console.log(`Wrote ${path.relative(root, manifestOut)}`);
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
