import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import MultilineText from '../components/MultilineText';
import { DEFAULT_SETTINGS } from '../utils/site';

function renderWithProviders(ui, { settings } = {}) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });
    if (settings) client.setQueryData(['settings'], settings);
    return render(
        <QueryClientProvider client={client}>
            <MemoryRouter>{ui}</MemoryRouter>
        </QueryClientProvider>
    );
}

describe('Navbar', () => {
    it('links the mobile menu to real pages (the old "/experience" link was a dead end)', () => {
        renderWithProviders(<Navbar />);
        const mobileMenu = document.getElementById('mobile-menu');
        const hrefs = within(mobileMenu).getAllByRole('link', { hidden: true }).map((a) => a.getAttribute('href'));
        expect(hrefs).toEqual(['/', '/rooms', '/about', '/gallery', '/terms', '/contact']);
        expect(hrefs).not.toContain('/experience');
    });

    it('has an accessible menu button', () => {
        renderWithProviders(<Navbar />);
        const button = screen.getByRole('button', { name: /open menu/i });
        expect(button).toHaveAttribute('aria-expanded', 'false');
    });
});

describe('Footer', () => {
    it('shows the built-in contact details before settings load', () => {
        renderWithProviders(<Footer />);
        expect(screen.getByText(DEFAULT_SETTINGS.phone1)).toBeInTheDocument();
        // No Facebook URL configured: no dead "#" link.
        expect(screen.queryByLabelText(/facebook/i)).not.toBeInTheDocument();
    });

    it('uses the live settings and hides empty optional fields', () => {
        renderWithProviders(<Footer />, {
            settings: { ...DEFAULT_SETTINGS, phone1: '+91 11111 22222', phone2: '', facebook: 'https://facebook.com/beyondheaven' }
        });
        expect(screen.getByText('+91 11111 22222')).toHaveAttribute('href', 'tel:+911111122222');
        expect(screen.queryByText(DEFAULT_SETTINGS.phone2)).not.toBeInTheDocument();
        expect(screen.getByLabelText(/facebook/i)).toHaveAttribute('href', 'https://facebook.com/beyondheaven');
    });
});

describe('MultilineText', () => {
    it('keeps line breaks but never renders HTML from the admin panel', () => {
        const { container } = render(<p><MultilineText text={'Hello\n<img src=x onerror=alert(1)>'} /></p>);
        expect(container.querySelector('br')).not.toBeNull();
        expect(container.querySelector('img')).toBeNull();
        expect(container.textContent).toContain('<img src=x onerror=alert(1)>');
    });
});
