import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/**
 * false while rendering on the server and during hydration, true afterwards.
 * Use it for anything that differs between the prerendered HTML and the browser
 * (today's date, saved preferences, browser-only features) to avoid hydration errors.
 */
export default function useHydrated() {
    return useSyncExternalStore(subscribe, () => true, () => false);
}
