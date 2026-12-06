import { Suspense } from 'react';
import { Routes, Route, Outlet, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import LoadingSpinner from './components/LoadingSpinner';
import ScrollToTop from './components/ScrollToTop';
import SmoothScroll from './components/SmoothScroll';
import ProtectedRoute from './components/ProtectedRoute';
import * as Pages from './routes';

function PublicLayout() {
    return (
        <div className="flex min-h-screen flex-col bg-slate-50 font-sans text-secondary selection:bg-primary/20">
            <SmoothScroll />
            <a href="#main" className="skip-link">Skip to content</a>
            <Navbar />
            <main id="main" className="flex-grow">
                {/* Only the page area shows a loader while a page's code downloads. */}
                <Suspense fallback={<LoadingSpinner />}>
                    <Outlet />
                </Suspense>
            </main>
            <Footer />
        </div>
    );
}

// Pages that are prerendered to HTML at build time are listed in src/entry-server.jsx.
// Other routes are rendered in the browser (public/.htaccess serves spa.html for them).
function App() {
    return (
        <>
            <ScrollToTop />
            <Suspense fallback={<LoadingSpinner />}>
                <Routes>
                    <Route element={<PublicLayout />}>
                        <Route index element={<Pages.Home />} />
                        <Route path="rooms" element={<Pages.Search />} />
                        <Route path="search" element={<Pages.Search />} />
                        <Route path="rooms/:id" element={<Pages.RoomDetails />} />
                        <Route path="checkout" element={<Pages.Checkout />} />
                        <Route path="about" element={<Pages.About />} />
                        <Route path="gallery" element={<Pages.Gallery />} />
                        <Route path="contact" element={<Pages.Contact />} />
                        <Route path="terms" element={<Pages.Terms />} />
                        <Route path="privacy-policy" element={<Pages.PrivacyPolicy />} />
                        <Route path="admin/login" element={<Pages.AdminLogin />} />
                        <Route path="*" element={<Pages.NotFound />} />
                    </Route>

                    <Route path="admin" element={<ProtectedRoute />}>
                        <Route element={<Pages.AdminLayout />}>
                            <Route index element={<Navigate to="dashboard" replace />} />
                            <Route path="dashboard" element={<Pages.AdminDashboard />} />
                            <Route path="bookings" element={<Pages.AdminBookings />} />
                            <Route path="register" element={<Pages.AdminReservationRegister />} />
                            <Route path="rooms" element={<Pages.AdminRooms />} />
                            <Route path="rooms/add" element={<Pages.AdminAddRoom />} />
                            <Route path="rooms/edit/:id" element={<Pages.AdminAddRoom />} />
                            <Route path="properties" element={<Pages.AdminProperties />} />
                            <Route path="properties/add" element={<Pages.AdminAddProperty />} />
                            <Route path="properties/edit/:id" element={<Pages.AdminAddProperty />} />
                            <Route path="content" element={<Pages.AdminSiteContent />} />
                            <Route path="settings" element={<Pages.AdminSettings />} />
                            <Route path="messages" element={<Pages.AdminMessages />} />
                            <Route path="availability" element={<Pages.AdminAvailability />} />
                        </Route>
                    </Route>
                </Routes>
            </Suspense>
        </>
    );
}

export default App;
