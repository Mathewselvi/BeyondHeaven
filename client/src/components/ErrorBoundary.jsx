import { Component } from 'react';
import { AlertCircle } from 'lucide-react';
import { reloadOnce } from '../lib/boot';

// After a new version is deployed, a page left open may ask for code files that
// no longer exist. Loading the latest version fixes it, so do that automatically.
// Chrome: "Failed to fetch dynamically imported module", Firefox: "error loading
// dynamically imported module", Safari: "Importing a module script failed".
const isStaleChunkError = (error) => /dynamically imported module|Importing a module script failed/i.test(String(error?.message || error));

class ErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { error: null };
    }

    static getDerivedStateFromError(error) {
        return { error };
    }

    componentDidCatch(error, errorInfo) {
        if (isStaleChunkError(error) && reloadOnce('chunk-error')) return;
        console.error('Uncaught error:', error, errorInfo);
    }

    render() {
        const { error } = this.state;
        if (!error) return this.props.children;

        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
                <div className="w-full max-w-md rounded-lg bg-white p-8 text-center shadow-xl">
                    <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-red-50">
                        <AlertCircle className="h-8 w-8 text-red-500" aria-hidden="true" />
                    </div>
                    <h1 className="mb-4 font-serif text-2xl text-gray-800">Something went wrong</h1>
                    <p className="mb-8 text-gray-600">
                        Sorry, this page could not be displayed. Please refresh, or contact us if it keeps happening.
                    </p>
                    <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="rounded bg-primary px-6 py-3 font-medium text-white transition-colors hover:bg-primary-dark"
                    >
                        Refresh page
                    </button>
                    {import.meta.env.DEV && (
                        <pre className="mt-8 max-h-48 overflow-auto rounded bg-gray-100 p-4 text-left text-xs text-red-800">
                            {String(error?.stack || error)}
                        </pre>
                    )}
                </div>
            </div>
        );
    }
}

export default ErrorBoundary;
