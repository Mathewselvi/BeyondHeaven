import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Loader2 } from 'lucide-react';
import api, { getErrorMessage } from '../../utils/api';
import useAuthStore from '../../store/authStore';
import SEO from '../../components/SEO';

const AdminLogin = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const admin = useAuthStore((state) => state.admin);
    const sessionExpired = useAuthStore((state) => state.sessionExpired);
    const login = useAuthStore((state) => state.login);

    const destination = location.state?.from?.startsWith('/admin') ? location.state.from : '/admin/dashboard';

    if (admin) return <Navigate to={destination} replace />;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (loading) return;
        setLoading(true);
        setError('');
        try {
            const res = await api.post('/auth/login', { email: email.trim(), password });
            login(res.data.user, res.data.token);
            navigate(destination, { replace: true });
        } catch (err) {
            setError(getErrorMessage(err, 'Login failed'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
            <SEO title="Admin login" path="/admin/login" noindex />
            <div className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-8 shadow-xl">
                <div className="mb-8 flex flex-col items-center">
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-black text-white shadow-lg shadow-black/20">
                        <Lock size={24} aria-hidden="true" />
                    </div>
                    <h1 className="font-sans text-2xl font-bold tracking-tight text-gray-900">Admin Portal</h1>
                    <p className="mt-1 text-sm text-gray-500">Please sign in to continue</p>
                </div>

                {sessionExpired && !error && (
                    <div className="mb-6 rounded-lg border border-amber-100 bg-amber-50 p-3 text-center text-sm text-amber-800">Your session expired. Please sign in again.</div>
                )}
                {error && <div className="mb-6 rounded-lg border border-red-100 bg-red-50 p-3 text-center text-sm text-red-600" role="alert">{error}</div>}

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label htmlFor="admin-email" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-gray-700">Email</label>
                        <input id="admin-email" type="email" required autoComplete="username" className="input-field" value={email} onChange={(e) => setEmail(e.target.value)} />
                    </div>
                    <div>
                        <label htmlFor="admin-password" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-gray-700">Password</label>
                        <input id="admin-password" type="password" required autoComplete="current-password" className="input-field" value={password} onChange={(e) => setPassword(e.target.value)} />
                    </div>
                    <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-lg bg-black py-3 text-sm font-bold uppercase tracking-wider text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-gray-800 hover:shadow-xl disabled:opacity-60">
                        {loading && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
                        {loading ? 'Signing in…' : 'Log In'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default AdminLogin;
