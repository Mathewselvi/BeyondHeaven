import axios from 'axios';

const trimSlash = (value) => String(value).replace(/\/+$/, '');

export const API_BASE_URL = trimSlash(import.meta.env.VITE_API_BASE_URL || 'https://server.thebeyondheaven.com/api');
export const SERVER_URL = trimSlash(import.meta.env.VITE_SERVER_URL || 'https://server.thebeyondheaven.com');

const api = axios.create({
    baseURL: API_BASE_URL,
    timeout: 20000
});

// The admin session token. Every access is guarded: storage can be unavailable
// (private mode, blocked cookies) and does not exist during prerendering.
const TOKEN_KEY = 'token';
export const tokenStorage = {
    get() {
        try {
            return typeof window === 'undefined' ? null : window.localStorage.getItem(TOKEN_KEY);
        } catch {
            return null;
        }
    },
    set(token) {
        try {
            window.localStorage.setItem(TOKEN_KEY, token);
        } catch {
            // ignore
        }
    },
    clear() {
        try {
            window.localStorage.removeItem(TOKEN_KEY);
        } catch {
            // ignore
        }
    }
};

api.interceptors.request.use((config) => {
    const token = tokenStorage.get();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// When an admin session expires the API answers 401; sign out once instead of
// leaving every admin page silently broken.
let unauthorizedHandler = null;
export const setUnauthorizedHandler = (handler) => {
    unauthorizedHandler = handler;
};

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const isLogin = error.config?.url?.includes('/auth/login');
        if (error.response?.status === 401 && !isLogin && tokenStorage.get()) {
            unauthorizedHandler?.();
        }
        return Promise.reject(error);
    }
);

/** A message that is safe and useful to show to a visitor. */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
    if (axios.isCancel?.(error)) return '';
    const fromServer = error?.response?.data?.message;
    if (fromServer) return fromServer;
    if (error?.code === 'ECONNABORTED') return 'The server is taking too long to respond. Please try again.';
    if (error && !error.response) return 'Could not reach the server. Please check your internet connection and try again.';
    return fallback;
}

export default api;
