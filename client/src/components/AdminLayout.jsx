import { Suspense, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, CalendarDays, BedDouble, LogOut, ClipboardList, Image, Mail, CalendarCheck, Settings, Menu, X } from 'lucide-react';
import useAuthStore from '../store/authStore';
import SEO from './SEO';
import LoadingSpinner from './LoadingSpinner';

const NAV_ITEMS = [
    { path: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/admin/bookings', label: 'Bookings', icon: CalendarDays },
    { path: '/admin/register', label: 'Register', icon: ClipboardList },
    { path: '/admin/rooms', label: 'Inventory', icon: BedDouble },
    { path: '/admin/content', label: 'Site Content', icon: Image },
    { path: '/admin/messages', label: 'Messages', icon: Mail },
    { path: '/admin/availability', label: 'Availability', icon: CalendarCheck },
    { path: '/admin/settings', label: 'Settings', icon: Settings }
];

const AdminLayout = () => {
    const admin = useAuthStore((state) => state.admin);
    const logout = useAuthStore((state) => state.logout);
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    // Close the mobile sidebar after navigating.
    const [sidebarPath, setSidebarPath] = useState(pathname);
    if (sidebarPath !== pathname) {
        setSidebarPath(pathname);
        setIsSidebarOpen(false);
    }

    const handleLogout = () => {
        logout();
        navigate('/admin/login');
    };

    return (
        <div className="flex min-h-screen bg-gray-50 font-sans">
            <SEO title="Admin" path={pathname} noindex />
            {/* Font for printed vouchers and registers; only loaded in the admin area. */}
            <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;600;700;800&display=swap" precedence="default" />

            <div className="fixed top-0 z-50 flex w-full items-center justify-between bg-secondary p-4 text-white shadow-md md:hidden print:hidden">
                <span className="font-serif text-lg font-bold tracking-wide text-primary">BEYOND MANAGER</span>
                <button type="button" onClick={() => setIsSidebarOpen((open) => !open)} className="text-white transition-colors hover:text-primary" aria-label={isSidebarOpen ? 'Close menu' : 'Open menu'} aria-expanded={isSidebarOpen}>
                    {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
                </button>
            </div>

            {isSidebarOpen && (
                <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden" onClick={() => setIsSidebarOpen(false)} aria-hidden="true" />
            )}

            <aside className={`fixed inset-y-0 left-0 z-50 flex h-full w-72 transform flex-col border-r border-white/5 bg-secondary text-white shadow-2xl transition-transform duration-300 ease-in-out md:sticky md:top-0 md:h-screen md:translate-x-0 print:hidden ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="hidden border-b border-white/5 p-8 md:block">
                    <p className="font-serif text-3xl font-bold tracking-widest text-primary">BEYOND</p>
                    <p className="ml-1 mt-2 text-[10px] uppercase tracking-[0.3em] text-gray-400">Manager Interface</p>
                </div>

                <nav className="mt-8 flex-1 space-y-2 overflow-y-auto px-4" aria-label="Admin">
                    {NAV_ITEMS.map(({ path, label, icon: Icon }) => {
                        const isActive = pathname === path || pathname.startsWith(`${path}/`);
                        return (
                            <Link
                                key={path}
                                to={path}
                                aria-current={isActive ? 'page' : undefined}
                                className={`group relative flex items-center gap-4 overflow-hidden rounded-lg px-6 py-4 text-sm font-medium transition-all duration-300 ${isActive ? 'bg-white/5 text-primary shadow-inner' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}
                            >
                                {isActive && <span className="absolute bottom-0 left-0 top-0 w-1 rounded-r-full bg-primary" />}
                                <Icon size={20} className={`transition-transform duration-300 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`} aria-hidden="true" />
                                <span className="tracking-wide">{label}</span>
                            </Link>
                        );
                    })}
                </nav>

                <div className="border-t border-white/5 p-6">
                    {admin?.email && <p className="mb-3 truncate px-6 text-xs text-gray-500" title={admin.email}>{admin.email}</p>}
                    <button type="button" onClick={handleLogout} className="group flex w-full items-center gap-3 rounded-lg px-6 py-4 text-sm font-medium text-gray-400 transition-all duration-300 hover:bg-red-500/5 hover:text-red-400">
                        <LogOut size={18} className="transition-transform group-hover:-translate-x-1" aria-hidden="true" />
                        <span className="tracking-wide">Logout</span>
                    </button>
                </div>
            </aside>

            <main className="flex-1 overflow-x-hidden bg-white pt-16 md:pt-0 print:overflow-visible print:pt-0">
                <div className="mx-auto min-h-screen max-w-7xl p-4 md:p-8 print:min-h-0 print:p-0">
                    <Suspense fallback={<LoadingSpinner />}>
                        <Outlet />
                    </Suspense>
                </div>
            </main>
        </div>
    );
};

export default AdminLayout;
