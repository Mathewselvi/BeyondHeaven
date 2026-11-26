import { useEffect } from 'react';
import { setLenis } from '../lib/smoothScroll';

/**
 * Smooth wheel scrolling for the public site.
 *
 * Skipped on touch devices (native scrolling feels better there and saves battery)
 * and for visitors who prefer reduced motion. Lenis is loaded on demand so it is
 * not part of the first download. Elements with `data-lenis-prevent` (modals,
 * lightboxes) keep their own native scrolling.
 */
export default function SmoothScroll() {
    useEffect(() => {
        const media = window.matchMedia;
        if (media('(prefers-reduced-motion: reduce)').matches || media('(pointer: coarse)').matches) return undefined;

        let instance = null;
        let cancelled = false;

        import('lenis').then(({ default: Lenis }) => {
            if (cancelled) return;
            instance = new Lenis({
                autoRaf: true, // Lenis runs and stops its own animation loop
                lerp: 0.12,
                anchors: { offset: -96 },
                stopInertiaOnNavigate: true
            });
            setLenis(instance);
        }).catch(() => {
            // Smooth scrolling is a nicety; native scrolling still works.
        });

        return () => {
            cancelled = true;
            instance?.destroy();
            setLenis(null);
        };
    }, []);

    return null;
}
