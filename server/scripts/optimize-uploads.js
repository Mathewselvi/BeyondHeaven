// Speeds up the site by preparing every uploaded image ahead of time.
//
//   node scripts/optimize-uploads.js
//       Generate the resized WebP copies (/uploads/_v/...) the website requests,
//       so the first visitor doesn't wait for them to be created. Safe to re-run.
//
//   node scripts/optimize-uploads.js --shrink-originals
//       Also re-save oversized originals (e.g. 8192px, 44 MB camera photos) at
//       2560px in the same format and under the same file name, so nothing in the
//       database changes. Each original is first moved to uploads/.originals/
//       (not publicly served). Check the site, then delete that folder to free space.

const fsp = require('fs/promises');
const path = require('path');
const {
    sharp, UPLOADS_DIR, VARIANT_WIDTHS, MAX_DIMENSION, SOURCE_NAME, getVariant
} = require('../utils/images');

const BACKUP_DIR = path.join(UPLOADS_DIR, '.originals');
const shrinkOriginals = process.argv.includes('--shrink-originals');

const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

async function shrinkOriginal(name) {
    const file = path.join(UPLOADS_DIR, name);
    const meta = await sharp(file).metadata();
    const longest = Math.max(meta.width || 0, meta.height || 0);
    const { size: before } = await fsp.stat(file);
    if (longest <= MAX_DIMENSION && before < 1.5 * 1024 * 1024) return 0;

    await fsp.mkdir(BACKUP_DIR, { recursive: true });
    const backup = path.join(BACKUP_DIR, name);
    await fsp.rename(file, backup);

    try {
        let pipeline = sharp(backup).rotate().resize({
            width: MAX_DIMENSION, height: MAX_DIMENSION, fit: 'inside', withoutEnlargement: true
        });
        if (meta.format === 'png') pipeline = pipeline.png({ compressionLevel: 9, palette: true });
        else if (meta.format === 'webp') pipeline = pipeline.webp({ quality: 82 });
        else pipeline = pipeline.jpeg({ quality: 82, mozjpeg: true });
        await pipeline.toFile(file);
    } catch (err) {
        await fsp.rename(backup, file); // put the original back untouched
        throw err;
    }

    const { size: after } = await fsp.stat(file);
    console.log(`  shrunk ${name}: ${mb(before)} -> ${mb(after)}`);
    return before - after;
}

async function main() {
    if (!sharp) {
        console.error('sharp is not installed. Run "npm install" in the server folder first.');
        process.exit(1);
    }

    const names = (await fsp.readdir(UPLOADS_DIR)).filter((name) => SOURCE_NAME.test(name));
    console.log(`Found ${names.length} images in ${UPLOADS_DIR}`);

    let saved = 0;
    let failed = 0;
    for (const [i, name] of names.entries()) {
        try {
            if (shrinkOriginals) saved += await shrinkOriginal(name);
            for (const width of VARIANT_WIDTHS) {
                await getVariant(name, width);
            }
            if ((i + 1) % 10 === 0 || i === names.length - 1) console.log(`  ${i + 1}/${names.length} done`);
        } catch (err) {
            failed += 1;
            console.warn(`  skipped ${name}: ${err.message}`);
        }
    }

    console.log(`Finished. ${failed ? `${failed} file(s) skipped. ` : ''}${shrinkOriginals ? `Disk space saved: ${mb(saved)}. Backups are in ${BACKUP_DIR}` : ''}`);
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
