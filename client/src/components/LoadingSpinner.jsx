import { RotateCw } from 'lucide-react';

export default function LoadingSpinner({ fullHeight = true, label = 'Loading' }) {
    return (
        <div role="status" className={`flex items-center justify-center ${fullHeight ? 'min-h-[60vh]' : 'py-16'}`}>
            <RotateCw className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
            <span className="sr-only">{label}…</span>
        </div>
    );
}
