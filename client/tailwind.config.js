/** @type {import('tailwindcss').Config} */
export default {
    content: [
        './index.html',
        './src/**/*.{js,ts,jsx,tsx}'
    ],
    theme: {
        extend: {
            colors: {
                primary: {
                    light: '#F3E5AB', // Vanilla / Champagne
                    DEFAULT: '#C5A059', // Muted metallic gold
                    dark: '#997B36'
                },
                secondary: {
                    light: '#1a1a1a',
                    DEFAULT: '#000000',
                    dark: '#000000'
                },
                accent: {
                    DEFAULT: '#ffffff'
                }
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
                serif: ['"Playfair Display"', 'Georgia', 'Cambria', '"Times New Roman"', 'serif']
            },
            animation: {
                // CSS animations run as soon as the HTML is shown, before JavaScript loads.
                'fade-in': 'fadeIn 0.6s ease-out both',
                'fade-up': 'fadeUp 0.9s cubic-bezier(0.22, 1, 0.36, 1) both',
                'slide-up': 'slideUp 0.5s ease-out both'
            },
            keyframes: {
                fadeIn: {
                    '0%': { opacity: '0' },
                    '100%': { opacity: '1' }
                },
                fadeUp: {
                    '0%': { opacity: '0', transform: 'translateY(24px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' }
                },
                slideUp: {
                    '0%': { transform: 'translateY(20px)', opacity: '0' },
                    '100%': { transform: 'translateY(0)', opacity: '1' }
                }
            }
        }
    },
    plugins: []
};
