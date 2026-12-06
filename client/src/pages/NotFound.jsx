import { Link } from 'react-router-dom';
import SEO from '../components/SEO';

const NotFound = () => (
    <div className="flex min-h-[80vh] flex-col items-center justify-center bg-slate-50 px-4 pt-24 text-center">
        <SEO title="Page not found" path="/404" noindex />
        <p className="mb-4 text-xs font-bold uppercase tracking-[0.4em] text-primary">Error 404</p>
        <h1 className="mb-4 font-serif text-4xl text-secondary md:text-5xl">This path leads nowhere</h1>
        <p className="mb-10 max-w-md text-gray-500">
            The page you are looking for may have moved. Let us guide you back.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
            <Link to="/" className="btn-primary">Back to Home</Link>
            <Link to="/rooms" className="btn-outline border-secondary text-secondary hover:bg-secondary hover:text-white">See Our Rooms</Link>
        </div>
    </div>
);

export default NotFound;
