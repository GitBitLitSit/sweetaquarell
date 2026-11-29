// Renders the coming-soon page to static HTML after `vite build --mode cover`, once per language:
// dist/index.html (German), dist/fr/index.html, dist/it/index.html, dist/en/index.html.
// Phones see text and the card fan before the JavaScript has loaded, and search engines get one page per language.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const SITE = 'https://sweetaquarell.ch/';
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// Replaces the value right after `prefix` (up to the next " or <) and fails loudly if cover.html no longer has that tag.
function swap(html, prefix, value) {
  const at = html.indexOf(prefix);
  if (at < 0) throw new Error(`${prefix} not found in dist/index.html`);
  const start = at + prefix.length;
  const end = html.slice(start).search(/["<]/) + start;
  return html.slice(0, start) + esc(value) + html.slice(end);
}

const vite = await createServer({ mode: 'cover', server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const { renderToString } = await import('react-dom/server');
  const { createElement, StrictMode } = await import('react');
  const { default: Cover } = await vite.ssrLoadModule('/src/pages/Cover.jsx');
  const { texts, langPath } = await vite.ssrLoadModule('/src/locales/index.js');
  const template = readFileSync('dist/index.html', 'utf8');
  if (!template.includes('<div id="root"></div>')) throw new Error('root element not found in dist/index.html');

  for (const [lang, { meta }] of Object.entries(texts)) {
    const url = SITE + langPath(lang);
    let page = template;
    page = swap(page, '<html lang="', meta.htmlLang);
    page = swap(page, '<title>', meta.title);
    page = swap(page, '<meta name="description" content="', meta.description);
    page = swap(page, '<link rel="canonical" href="', url);
    page = swap(page, '<meta property="og:locale" content="', meta.ogLocale);
    page = swap(page, '<meta property="og:url" content="', url);
    page = swap(page, '<meta property="og:title" content="', meta.ogTitle);
    page = swap(page, '<meta property="og:description" content="', meta.ogDescription);
    page = swap(page, '<meta property="og:image" content="', `${SITE}og-image${lang === 'de' ? '' : `-${lang}`}.jpg`);
    page = swap(page, '<meta property="og:image:alt" content="', meta.ogImageAlt);
    const html = renderToString(createElement(StrictMode, null, createElement(Cover, { lang })));
    page = page.replace('<div id="root"></div>', () => `<div id="root">${html}</div>`);

    const dir = `dist/${langPath(lang)}`;
    mkdirSync(dir, { recursive: true });
    writeFileSync(`${dir}index.html`, page);
    console.log(`prerendered ${dir}index.html (${(html.length / 1024).toFixed(1)} kB of HTML)`);
  }
} finally {
  await vite.close();
}
