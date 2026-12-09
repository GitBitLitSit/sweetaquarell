import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync, readFileSync } from 'node:fs';

// Cards of a "coming soon" category are left out of every build, so nothing of them is public yet.
const hideSoonCards = {
  name: 'hide-soon-cards',
  enforce: 'pre',
  transform(code, id) {
    if (!/\/content\/cards\/[^/]+\.json$/.test(id)) return;
    const cat = new URL(`content/categories/${JSON.parse(code).category}.json`, import.meta.url);
    if (existsSync(cat) && JSON.parse(readFileSync(cat, 'utf8')).soon) return { code: '{}', map: null };
  },
};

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
  plugins: [hideSoonCards, react()],
  build: { rollupOptions: { input: ['index.html', '404.html', 'danke.html', 'fr/merci.html', 'it/grazie.html', 'en/thank-you.html', 'datenschutz.html', 'impressum.html', 'agb.html',
    'fr/confidentialite.html', 'fr/mentions-legales.html', 'fr/cgv.html',
    'it/privacy.html', 'it/note-legali.html', 'it/condizioni.html',
    'en/privacy.html', 'en/legal-notice.html', 'en/terms.html'] } },
}));
