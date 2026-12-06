// Shared access to the Lenis smooth-scroll instance (only active on the public
// site, on mouse/trackpad devices, when the visitor hasn't asked for reduced motion).

let lenis = null;
let locks = 0;

export function setLenis(instance) {
    lenis = instance;
}

export function scrollToTop() {
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    else if (typeof window !== 'undefined') window.scrollTo(0, 0);
}

/** Stop the page behind a modal or lightbox from scrolling. Calls can be nested. */
export function lockScroll() {
    locks += 1;
    if (locks > 1) return;
    lenis?.stop();
    document.documentElement.style.overflow = 'hidden';
}

export function unlockScroll() {
    locks = Math.max(0, locks - 1);
    if (locks > 0) return;
    document.documentElement.style.overflow = '';
    lenis?.start();
}
