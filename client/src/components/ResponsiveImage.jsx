import { useState } from 'react';
import staticImages from '../generated/static-images';
import { getImageUrl, getUploadSrcSet, getUploadVariant } from '../utils/images';

/**
 * An <img> that downloads a size suited to the screen instead of the full original.
 *
 * Pass either `photo` (a key from src/generated/static-images.js) or `src` (an
 * uploaded file path or URL). `sizes` tells the browser how wide the image is shown.
 */
export default function ResponsiveImage({
    photo,
    src,
    alt = '',
    sizes = '100vw',
    priority = false,
    blur = false,
    className = '',
    style,
    ...rest
}) {
    const [failed, setFailed] = useState(false);

    let imgSrc;
    let srcSet;
    let placeholder;
    let width;
    let height;

    if (photo) {
        const entry = staticImages.photos[photo];
        if (!entry) return null;
        const largest = entry.variants[entry.variants.length - 1];
        imgSrc = (entry.variants.find((v) => v.w >= 1200) || largest).src;
        srcSet = entry.variants.map((v) => `${v.src} ${v.w}w`).join(', ');
        placeholder = blur ? entry.placeholder : undefined;
        width = entry.width;
        height = entry.height;
    } else {
        if (!src) return null;
        const original = getImageUrl(src);
        srcSet = failed ? undefined : getUploadSrcSet(src) || undefined;
        imgSrc = failed ? original : getUploadVariant(src, 1200) || original;
    }

    return (
        <img
            src={imgSrc}
            srcSet={srcSet}
            sizes={srcSet ? sizes : undefined}
            alt={alt}
            width={width}
            height={height}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            decoding="async"
            className={className}
            style={placeholder ? { backgroundImage: `url(${placeholder})`, backgroundSize: 'cover', backgroundPosition: 'center', ...style } : style}
            onError={src && !failed ? () => setFailed(true) : undefined}
            {...rest}
        />
    );
}
