import { QueryClient } from '@tanstack/react-query';

export function createQueryClient({ prerender = false } = {}) {
    return new QueryClient({
        defaultOptions: {
            queries: {
                // Serve cached data instantly, then refresh it in the background.
                staleTime: 60 * 1000,
                gcTime: 15 * 60 * 1000,
                // Fresh data whenever a visitor comes back to the tab, no reload needed.
                refetchOnWindowFocus: true,
                retry: prerender ? 0 : 2
            },
            mutations: {
                retry: 0
            }
        }
    });
}
