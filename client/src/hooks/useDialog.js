import { useEffect, useRef } from 'react';
import { lockScroll, unlockScroll } from '../lib/smoothScroll';

/**
 * Behaviour shared by modals and lightboxes: lock background scrolling, close on
 * Escape, run extra key handlers (e.g. arrows) and return focus when closed.
 */
export default function useDialog(open, onClose, keyHandlers = {}) {
    const dialogRef = useRef(null);
    const handlersRef = useRef({ onClose, keyHandlers });

    useEffect(() => {
        handlersRef.current = { onClose, keyHandlers };
    });

    useEffect(() => {
        if (!open) return undefined;
        const previouslyFocused = document.activeElement;
        lockScroll();
        dialogRef.current?.focus({ preventScroll: true });

        const onKeyDown = (event) => {
            const { onClose: close, keyHandlers: handlers } = handlersRef.current;
            if (event.key === 'Escape') {
                event.preventDefault();
                close?.();
            } else if (handlers[event.key]) {
                event.preventDefault();
                handlers[event.key](event);
            }
        };
        window.addEventListener('keydown', onKeyDown);

        return () => {
            window.removeEventListener('keydown', onKeyDown);
            unlockScroll();
            if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus({ preventScroll: true });
        };
    }, [open]);

    return dialogRef;
}
