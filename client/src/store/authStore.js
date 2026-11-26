import { create } from 'zustand';
import { tokenStorage, setUnauthorizedHandler } from '../utils/api';

const ADMIN_KEY = 'adminInfo';

function readSavedAdmin() {
    if (typeof window === 'undefined') return null;
    try {
        const raw = window.localStorage.getItem(ADMIN_KEY);
        const admin = raw ? JSON.parse(raw) : null;
        // Without a token the saved profile is useless; treat as logged out.
        return admin && tokenStorage.get() ? admin : null;
    } catch {
        return null;
    }
}

const useAuthStore = create((set) => ({
    admin: readSavedAdmin(),
    sessionExpired: false,

    login: (user, token) => {
        tokenStorage.set(token);
        try {
            window.localStorage.setItem(ADMIN_KEY, JSON.stringify(user));
        } catch {
            // Storage unavailable: the session lasts until the tab is closed.
        }
        set({ admin: user, sessionExpired: false });
    },

    /** Replace the token after the password is changed (other sessions are signed out). */
    refreshToken: (token) => tokenStorage.set(token),

    logout: ({ expired = false } = {}) => {
        tokenStorage.clear();
        try {
            window.localStorage.removeItem(ADMIN_KEY);
        } catch {
            // ignore
        }
        set({ admin: null, sessionExpired: expired });
    }
}));

// Any 401 from the API means the session is over.
setUnauthorizedHandler(() => {
    if (useAuthStore.getState().admin) useAuthStore.getState().logout({ expired: true });
});

export default useAuthStore;
