import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `npm run cover-sheet` serves the coming-soon page at / instead of the shop (dev server only).
const coverAtRoot = {
  name: 'cover-at-root',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (/^\/((fr|it|en)\/?)?(index\.html)?$/.test(req.url)) req.url = '/cover.html';
      next();
    });
  },
};

// Coming-soon build: put the (small) CSS straight into each HTML page, so the first paint
// does not wait for a separate stylesheet request.
const inlineCss = {
  name: 'inline-css',
  apply: 'build',
  enforce: 'post',
  generateBundle(_, bundle) {
    const css = Object.values(bundle).filter(f => f.fileName.endsWith('.css'));
    for (const page of Object.values(bundle).filter(f => f.fileName.endsWith('.html'))) {
      for (const sheet of css) {
        const tag = new RegExp(`<link rel="stylesheet"[^>]*href="[^"]*${sheet.fileName}"[^>]*>`);
        if (tag.test(page.source)) page.source = page.source.replace(tag, () => `<style>${sheet.source}</style>`);
      }
    }
    css.forEach(sheet => delete bundle[sheet.fileName]);
  },
};

// BASE_PATH is set by the GitHub Pages workflow, e.g. '/sweetAquarellDemo/'.
// Coming-soon build ships Preact instead of React: same components, ~40 KB less JavaScript.
// Only for the production build; the dev server keeps React for fast refresh.
const preactAlias = [
  { find: 'react-dom/client', replacement: 'preact/compat/client' },
  { find: 'react-dom', replacement: 'preact/compat' },
  { find: 'react/jsx-runtime', replacement: 'preact/jsx-runtime' },
  { find: /^react$/, replacement: 'preact/compat' },
];

export default defineConfig(({ mode, command }) => ({
  resolve: mode === 'cover' && command === 'build' ? { alias: preactAlias } : {},
  base: process.env.BASE_PATH || '/',
  plugins: [react(), mode === 'cover' && coverAtRoot, mode === 'cover' && inlineCss],
  // `npm run build:cover` ships only the coming-soon page plus its legal pages.
  build: mode === 'cover' ? { rollupOptions: { input: ['cover.html', '404.html', 'danke.html', 'datenschutz.html', 'impressum.html',
    'fr/merci.html', 'fr/confidentialite.html', 'fr/mentions-legales.html',
    'it/grazie.html', 'it/privacy.html', 'it/note-legali.html',
    'en/thank-you.html', 'en/privacy.html', 'en/legal-notice.html'] } } : {},
}));
