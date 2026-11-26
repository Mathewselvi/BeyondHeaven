import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

const LINKS = [
    { name: 'Home', path: '/' },
    { name: 'Suites', path: '/rooms' },
    { name: 'Experience', path: '/about' },
    { name: 'Gallery', path: '/gallery' },
    { name: 'Terms', path: '/terms' },
    { name: 'Contact', path: '/contact' }
];

const Navbar = () => {
    const [isScrolled, setIsScrolled] = useState(false);
    const [isHidden, setIsHidden] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const lastY = useRef(0);
    const { pathname } = useLocation();
    const isHome = pathname === '/';

    // One passive listener, throttled to animation frames. State only changes when
    // the header actually needs to change, so scrolling doesn't re-render anything.
    useEffect(() => {
        let frame = 0;
        const update = () => {
            frame = 0;
            const y = window.scrollY;
            setIsScrolled(y > 50);
            setIsHidden(y > lastY.current && y > 120);
            lastY.current = y;
        };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };
        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', onScroll);
            if (frame) cancelAnimationFrame(frame);
        };
    }, []);

    // Close the mobile menu after navigating (adjusting state while rendering
    // avoids an extra render pass compared with doing it in an effect).
    const [menuPath, setMenuPath] = useState(pathname);
    if (menuPath !== pathname) {
        setMenuPath(pathname);
        setIsOpen(false);
    }

    useEffect(() => {
        if (!isOpen) return undefined;
        const onKey = (e) => e.key === 'Escape' && setIsOpen(false);
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [isOpen]);

    const solid = isScrolled || !isHome || isOpen;

    return (
        <header
            className={`fixed inset-x-0 top-0 z-50 transition-[transform,background-color,padding] duration-300 ${isHidden && !isOpen ? '-translate-y-full' : 'translate-y-0'} ${solid ? 'bg-secondary/90 py-4 shadow-lg backdrop-blur-md' : 'bg-transparent py-6'}`}
        >
            <nav className="container-custom flex items-center justify-between text-white" aria-label="Main">
                <Link to="/" className="font-serif text-2xl font-bold tracking-widest text-primary" aria-label="Beyond Heaven home">
                    BEYOND<span className="text-white">HEAVEN</span>
                </Link>

                <ul className="hidden items-center space-x-8 text-sm font-medium uppercase tracking-wider md:flex">
                    {LINKS.map((link) => (
                        <li key={link.path}>
                            <NavLink
                                to={link.path}
                                end={link.path === '/'}
                                className={({ isActive }) => `block transition-[color,transform] duration-200 hover:scale-110 hover:text-primary ${isActive ? 'text-primary' : ''}`}
                            >
                                {link.name}
                            </NavLink>
                        </li>
                    ))}
                </ul>

                <button
                    type="button"
                    onClick={() => setIsOpen((open) => !open)}
                    className="text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary md:hidden"
                    aria-label={isOpen ? 'Close menu' : 'Open menu'}
                    aria-expanded={isOpen}
                    aria-controls="mobile-menu"
                >
                    {isOpen ? <X size={28} /> : <Menu size={28} />}
                </button>
            </nav>

            <div
                id="mobile-menu"
                className={`grid overflow-hidden bg-secondary transition-[grid-template-rows,opacity] duration-300 md:hidden ${isOpen ? 'grid-rows-[1fr] border-t border-white/10 opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
                aria-hidden={!isOpen}
            >
                <ul className="min-h-0 space-y-4 px-4 text-sm font-medium uppercase tracking-wider text-white [&>li:first-child]:pt-4 [&>li:last-child]:pb-4">
                    {LINKS.map((link) => (
                        <li key={link.path}>
                            <NavLink
                                to={link.path}
                                end={link.path === '/'}
                                tabIndex={isOpen ? 0 : -1}
                                className={({ isActive }) => `block hover:text-primary ${isActive ? 'text-primary' : ''}`}
                            >
                                {link.name}
                            </NavLink>
                        </li>
                    ))}
                </ul>
            </div>
        </header>
    );
};

export default Navbar;
