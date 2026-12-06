import { createElement, lazy } from 'react';
import { matchPath } from 'react-router-dom';

/**
 * A code-split page. `preload()` downloads it ahead of time; once loaded it renders
 * immediately, so a prerendered page hydrates without suspending.
 */
function lazyPage(load) {
    let Loaded = null;
    const preload = () => load().then((module) => {
        Loaded = module.default;
        return module;
    });
    const Lazy = lazy(preload);
    function Page(props) {
        return createElement(Loaded || Lazy, props);
    }
    Page.preload = preload;
    return Page;
}

// Public pages
export const Home = lazyPage(() => import('./pages/Home'));
export const Search = lazyPage(() => import('./pages/Search'));
export const RoomDetails = lazyPage(() => import('./pages/RoomDetails'));
export const Checkout = lazyPage(() => import('./pages/Checkout'));
export const About = lazyPage(() => import('./pages/About'));
export const Gallery = lazyPage(() => import('./pages/Gallery'));
export const Contact = lazyPage(() => import('./pages/Contact'));
export const Terms = lazyPage(() => import('./pages/TermsAndConditions'));
export const PrivacyPolicy = lazyPage(() => import('./pages/PrivacyPolicy'));
export const NotFound = lazyPage(() => import('./pages/NotFound'));

// Admin (never downloaded by regular visitors)
export const AdminLayout = lazyPage(() => import('./components/AdminLayout'));
export const AdminLogin = lazyPage(() => import('./pages/admin/AdminLogin'));
export const AdminDashboard = lazyPage(() => import('./pages/admin/AdminDashboard'));
export const AdminBookings = lazyPage(() => import('./pages/admin/AdminBookings'));
export const AdminRooms = lazyPage(() => import('./pages/admin/AdminRooms'));
export const AdminAddRoom = lazyPage(() => import('./pages/admin/AdminAddRoom'));
export const AdminProperties = lazyPage(() => import('./pages/admin/AdminProperties'));
export const AdminAddProperty = lazyPage(() => import('./pages/admin/AdminAddProperty'));
export const AdminReservationRegister = lazyPage(() => import('./pages/admin/AdminReservationRegister'));
export const AdminSiteContent = lazyPage(() => import('./pages/admin/AdminSiteContent'));
export const AdminSettings = lazyPage(() => import('./pages/admin/AdminSettings'));
export const AdminMessages = lazyPage(() => import('./pages/admin/AdminMessages'));
export const AdminAvailability = lazyPage(() => import('./pages/admin/AdminAvailability'));

const PRELOAD_TABLE = [
    ['/', [Home]],
    ['/search', [Search]],
    ['/rooms', [Search]],
    ['/rooms/:id', [RoomDetails]],
    ['/checkout', [Checkout]],
    ['/about', [About]],
    ['/gallery', [Gallery]],
    ['/contact', [Contact]],
    ['/terms', [Terms]],
    ['/privacy-policy', [PrivacyPolicy]],
    ['/admin/login', [AdminLogin]],
    ['/admin/*', [AdminLayout]]
];

/** Path patterns of every page in src/App.jsx. */
export const ROUTE_PATTERNS = PRELOAD_TABLE.map(([pattern]) => pattern);

const findRoute = (pathname) => PRELOAD_TABLE.find(([pattern]) => matchPath(pattern, pathname));

/**
 * Where the "page not found" page is prerendered (404.html). public/.htaccess
 * serves that file, with status 404, for every address that is not a page.
 */
export const NOT_FOUND_PATH = '/404';

/** True if `pathname` is one of the app's pages; anything else shows NotFound. */
export function isKnownRoute(pathname) {
    return Boolean(findRoute(pathname));
}

/** Download the code for the page at `pathname` (used before hydrating). */
export function preloadRoute(pathname) {
    const match = findRoute(pathname);
    const pages = match ? match[1] : [NotFound];
    return Promise.all(pages.map((page) => page.preload()));
}
