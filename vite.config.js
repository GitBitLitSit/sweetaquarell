import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Builds ship Preact instead of React: same components, ~40 KB less JavaScript.
// Only for the production build; the dev server keeps React for fast refresh.
const preactAlias = [
  { find: 'react-dom/client', replacement: 'preact/compat/client' },
  { find: 'react-dom', replacement: 'preact/compat' },
  { find: 'react/jsx-runtime', replacement: 'preact/jsx-runtime' },
  { find: /^react$/, replacement: 'preact/compat' },
];

export default defineConfig(({ command }) => ({
  resolve: command === 'build' ? { alias: preactAlias } : {},
  plugins: [react()],
  build: { rollupOptions: { input: ['index.html', '404.html', 'datenschutz.html', 'impressum.html', 'agb.html',
    'fr/confidentialite.html', 'fr/mentions-legales.html', 'fr/cgv.html',
    'it/privacy.html', 'it/note-legali.html', 'it/condizioni.html',
    'en/privacy.html', 'en/legal-notice.html', 'en/terms.html'] } },
}));
