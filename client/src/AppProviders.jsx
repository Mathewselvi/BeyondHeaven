import { QueryClientProvider } from '@tanstack/react-query';
import ErrorBoundary from './components/ErrorBoundary';

/** Providers shared by the browser entry (main.jsx) and the prerenderer (entry-server.jsx). */
export default function AppProviders({ queryClient, children }) {
    return (
        <ErrorBoundary>
            <QueryClientProvider client={queryClient}>
                {children}
            </QueryClientProvider>
        </ErrorBoundary>
    );
}
