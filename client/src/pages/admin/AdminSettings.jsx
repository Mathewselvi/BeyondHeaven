import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Save, Loader, KeyRound } from 'lucide-react';
import api, { getErrorMessage } from '../../utils/api';
import useAuthStore from '../../store/authStore';

const inputClass = 'w-full rounded-lg border border-gray-200 bg-gray-50 p-3 transition-colors focus:border-black focus:outline-none';
const labelClass = 'mb-2 block text-xs font-bold uppercase tracking-wide text-gray-700';

const EMPTY = { location: '', phone1: '', phone2: '', email1: '', email2: '', whatsapp: '', instagram: '', facebook: '' };

function Notice({ notice }) {
    if (!notice) return null;
    return (
        <div className={`mb-6 rounded-lg border p-4 font-medium ${notice.ok ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'}`} role={notice.ok ? 'status' : 'alert'}>
            {notice.text}
        </div>
    );
}

function ChangePassword() {
    const refreshToken = useAuthStore((state) => state.refreshToken);
    const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (form.newPassword !== form.confirm) {
            setNotice({ ok: false, text: 'The new passwords do not match.' });
            return;
        }
        setSaving(true);
        setNotice(null);
        try {
            const res = await api.put('/auth/password', { currentPassword: form.currentPassword, newPassword: form.newPassword });
            refreshToken(res.data.token);
            setForm({ currentPassword: '', newPassword: '', confirm: '' });
            setNotice({ ok: true, text: 'Password changed. Other devices have been signed out.' });
        } catch (err) {
            setNotice({ ok: false, text: getErrorMessage(err, 'Could not change the password.') });
        } finally {
            setSaving(false);
        }
    };

    return (
        <section className="mt-12 rounded-xl border border-gray-100 bg-white p-8 shadow-sm">
            <h2 className="mb-2 flex items-center gap-2 font-sans text-xl font-bold text-gray-900"><KeyRound size={20} aria-hidden="true" /> Change Password</h2>
            <p className="mb-6 text-sm text-gray-500">Use at least 8 characters with letters and numbers. Never reuse a default password such as &ldquo;password123&rdquo;.</p>
            <Notice notice={notice} />
            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 md:grid-cols-3">
                <div>
                    <label htmlFor="pw-current" className={labelClass}>Current password</label>
                    <input id="pw-current" type="password" required autoComplete="current-password" className={inputClass} value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />
                </div>
                <div>
                    <label htmlFor="pw-new" className={labelClass}>New password</label>
                    <input id="pw-new" type="password" required minLength={8} autoComplete="new-password" className={inputClass} value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />
                </div>
                <div>
                    <label htmlFor="pw-confirm" className={labelClass}>Repeat new password</label>
                    <input id="pw-confirm" type="password" required minLength={8} autoComplete="new-password" className={inputClass} value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
                </div>
                <div className="flex justify-end md:col-span-3">
                    <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-lg bg-black px-8 py-3 font-medium text-white shadow-lg transition-colors hover:bg-gray-800 disabled:opacity-50">
                        {saving ? <Loader className="animate-spin" size={18} /> : <KeyRound size={18} />}
                        {saving ? 'Saving…' : 'Change Password'}
                    </button>
                </div>
            </form>
        </section>
    );
}

const AdminSettings = () => {
    const queryClient = useQueryClient();
    const [settings, setSettings] = useState(EMPTY);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState(null);

    useEffect(() => {
        let active = true;
        api.get('/settings')
            .then((res) => active && res.data.data && setSettings({ ...EMPTY, ...res.data.data }))
            .catch((err) => active && setNotice({ ok: false, text: getErrorMessage(err, 'Could not load settings.') }))
            .finally(() => active && setLoading(false));
        return () => { active = false; };
    }, []);

    const update = (field) => (e) => setSettings({ ...settings, [field]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setNotice(null);
        try {
            const payload = Object.fromEntries(Object.keys(EMPTY).map((key) => [key, (settings[key] || '').trim()]));
            const res = await api.put('/settings', payload);
            setSettings({ ...EMPTY, ...res.data.data });
            // Make the public site show the new details straight away.
            queryClient.setQueryData(['settings'], res.data.data);
            setNotice({ ok: true, text: 'Settings saved. The website now shows the new details.' });
        } catch (err) {
            setNotice({ ok: false, text: getErrorMessage(err, 'Failed to save settings') });
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="p-8"><Loader className="animate-spin text-primary" /></div>;

    return (
        <div className="max-w-4xl">
            <h1 className="mb-8 font-serif text-3xl font-bold uppercase tracking-widest text-secondary">Global Contact Settings</h1>
            <Notice notice={notice} />

            <div className="rounded-xl border border-gray-100 bg-white p-8 shadow-sm">
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label htmlFor="s-location" className={labelClass}>Location / Physical Address</label>
                        <textarea id="s-location" value={settings.location} onChange={update('location')} className={inputClass} rows="3" maxLength={300} placeholder="Beyond Heaven Resort, Munnar..." required />
                    </div>

                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                        <div>
                            <label htmlFor="s-phone1" className={labelClass}>Primary Phone</label>
                            <input id="s-phone1" type="tel" value={settings.phone1} onChange={update('phone1')} className={inputClass} placeholder="+91 9633035175" required />
                        </div>
                        <div>
                            <label htmlFor="s-phone2" className={labelClass}>Secondary Phone (optional)</label>
                            <input id="s-phone2" type="tel" value={settings.phone2} onChange={update('phone2')} className={inputClass} placeholder="+91 62820 97720" />
                        </div>
                        <div>
                            <label htmlFor="s-email1" className={labelClass}>Primary Email</label>
                            <input id="s-email1" type="email" value={settings.email1} onChange={update('email1')} className={inputClass} placeholder="thebeyondheaven@gmail.com" required />
                        </div>
                        <div>
                            <label htmlFor="s-email2" className={labelClass}>Secondary Email (optional)</label>
                            <input id="s-email2" type="email" value={settings.email2} onChange={update('email2')} className={inputClass} placeholder="reservations@example.com" />
                        </div>
                        <div className="md:col-span-2">
                            <label htmlFor="s-whatsapp" className={labelClass}>WhatsApp Number</label>
                            <input id="s-whatsapp" type="tel" value={settings.whatsapp} onChange={update('whatsapp')} className={inputClass} placeholder="+91 99461 82774" required />
                            <p className="mt-2 text-xs text-gray-500">Used for the WhatsApp buttons on the website. Include the country code.</p>
                        </div>
                        <div>
                            <label htmlFor="s-instagram" className={labelClass}>Instagram page (optional)</label>
                            <input id="s-instagram" type="url" value={settings.instagram} onChange={update('instagram')} className={inputClass} placeholder="https://www.instagram.com/..." />
                        </div>
                        <div>
                            <label htmlFor="s-facebook" className={labelClass}>Facebook page (optional)</label>
                            <input id="s-facebook" type="url" value={settings.facebook} onChange={update('facebook')} className={inputClass} placeholder="https://www.facebook.com/..." />
                        </div>
                    </div>

                    <div className="flex justify-end border-t border-gray-100 pt-6">
                        <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-lg bg-black px-8 py-3 font-medium text-white shadow-lg transition-colors hover:bg-gray-800 disabled:opacity-50">
                            {saving ? <Loader className="animate-spin" size={18} /> : <Save size={18} />}
                            {saving ? 'Saving…' : 'Save Settings'}
                        </button>
                    </div>
                </form>
            </div>

            <ChangePassword />
        </div>
    );
};

export default AdminSettings;
