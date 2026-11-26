import { queryOptions, useQuery } from '@tanstack/react-query';
import api from '../utils/api';
import { DEFAULT_SETTINGS } from '../utils/site';

const FIVE_MINUTES = 5 * 60 * 1000;

export const settingsQuery = () => queryOptions({
    queryKey: ['settings'],
    queryFn: async ({ signal }) => (await api.get('/settings', { signal })).data.data,
    staleTime: FIVE_MINUTES
});

/** All editable sections of a page, keyed by section id (e.g. { hero: {...} }). */
export const pageContentQuery = (page) => queryOptions({
    queryKey: ['content', page],
    queryFn: async ({ signal }) => {
        const sections = (await api.get(`/content/${page}`, { signal })).data.data || [];
        return Object.fromEntries(sections.map((section) => [section.section, section]));
    },
    staleTime: FIVE_MINUTES
});

/** Rooms, optionally only those free for given dates and party size. */
export const roomsQuery = (params = {}) => {
    const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''));
    return queryOptions({
        queryKey: ['rooms', clean],
        queryFn: async ({ signal }) => (await api.get('/rooms', { params: clean, signal })).data.data || [],
        staleTime: 60 * 1000
    });
};

export const roomQuery = (id) => queryOptions({
    queryKey: ['room', id],
    queryFn: async ({ signal }) => (await api.get(`/rooms/${id}`, { signal })).data.data,
    staleTime: 60 * 1000,
    retry: (count, error) => error?.response?.status !== 404 && count < 2
});

/** Live availability and the server's price quote for a stay. */
export const availabilityQuery = ({ roomId, checkIn, checkOut, mealPlan, extraBeds }) => queryOptions({
    queryKey: ['availability', roomId, checkIn, checkOut, mealPlan, extraBeds],
    queryFn: async ({ signal }) => (await api.post('/bookings/check-availability', {
        roomId, checkIn, checkOut, mealPlan, extraBeds
    }, { signal })).data,
    staleTime: 30 * 1000,
    retry: (count, error) => !error?.response && count < 2
});

/** Contact details. Falls back to the built-in defaults until (or unless) the API answers. */
export function useSettings() {
    const query = useQuery(settingsQuery());
    return { ...query, settings: query.data ? { ...DEFAULT_SETTINGS, ...query.data } : DEFAULT_SETTINGS };
}
