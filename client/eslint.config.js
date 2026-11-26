import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig([
    globalIgnores(['dist', 'dist-ssr', 'src/generated']),
    {
        files: ['**/*.{js,jsx}'],
        extends: [
            js.configs.recommended,
            reactHooks.configs.flat.recommended,
            reactRefresh.configs.vite
        ],
        languageOptions: {
            ecmaVersion: 'latest',
            globals: globals.browser,
            parserOptions: {
                ecmaFeatures: { jsx: true },
                sourceType: 'module'
            }
        },
        rules: {
            'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]', ignoreRestSiblings: true }]
        }
    },
    {
        // Build scripts and config files run in Node.
        files: ['scripts/**/*.{js,mjs}', '*.config.js', 'src/entry-server.jsx'],
        languageOptions: { globals: { ...globals.node } }
    },
    {
        // The prerender entry is never hot-reloaded.
        files: ['src/entry-server.jsx'],
        rules: { 'react-refresh/only-export-components': 'off' }
    },
    {
        files: ['src/tests/**/*.{js,jsx}', '**/*.test.{js,jsx}'],
        languageOptions: { globals: { ...globals.node, ...globals.vitest } }
    },
    {
        // The service-worker clean-up scripts run in the browser as plain scripts.
        files: ['public/**/*.js'],
        languageOptions: { sourceType: 'script', globals: { ...globals.browser, ...globals.serviceworker } }
    }
]);
