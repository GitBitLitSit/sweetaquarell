// Renders every shop page to static HTML after `vite build`, one file per page and language,
// and writes dist/catalog.json (what worker.js may sell) and dist/sitemap.xml.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { createServer } from 'vite';

const SITE = (process.env.SITE_URL || 'https://shop.sweetaquarell.ch').replace(/\/$/, '');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const fileOf = path => `dist${path.endsWith('/') ? `${path}index.html` : `${path}.html`}`;

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const { renderToString } = await import('react-dom/server');
  const { createElement } = await import('react');
  const { default: App } = await vite.ssrLoadModule('/src/shop/App.jsx');
  const { routes, alternates, cards, langs, texts, url } = await vite.ssrLoadModule('/src/shop/catalog.js');
  const { head } = await vite.ssrLoadModule('/src/shop/head.js');
  const template = readFileSync('dist/index.html', 'utf8');
  for (const mark of ['<!--head-->', '<div id="root"></div>', '<html lang="de-CH">', '<title>sweetaquarell</title>']) {
    if (!template.includes(mark)) throw new Error(`${mark} not found in dist/index.html`);
  }

  for (const route of routes) {
    const h = head(route);
    const alt = alternates(route);
    const image = SITE + (h.image || `/og-image${route.lang === 'de' ? '' : `-${route.lang}`}.jpg`);
    const tags = [
      `<meta name="description" content="${esc(h.description)}">`,
      `<meta name="robots" content="${route.noindex ? 'noindex' : 'index, follow'}">`,
      `<link rel="canonical" href="${SITE}${route.path}">`,
      ...Object.entries(alt).map(([l, p]) => `<link rel="alternate" hreflang="${l}" href="${SITE}${p}">`),
      `<link rel="alternate" hreflang="x-default" href="${SITE}${alt.de}">`,
      '<meta property="og:type" content="website">',
      '<meta property="og:site_name" content="sweetaquarell">',
      `<meta property="og:locale" content="${h.ogLocale}">`,
      `<meta property="og:url" content="${SITE}${route.path}">`,
      `<meta property="og:title" content="${esc(h.title)}">`,
      `<meta property="og:description" content="${esc(h.description)}">`,
      `<meta property="og:image" content="${esc(image)}">`,
      '<meta name="twitter:card" content="summary_large_image">',
    ].join('\n  ');
    const html = renderToString(createElement(App, { route }));
    const page = template
      .replace('<html lang="de-CH">', `<html lang="${h.htmlLang}">`)
      .replace('<title>sweetaquarell</title>', () => `<title>${esc(h.title)}</title>`)
      .replace('<!--head-->', () => tags)
      .replace('<div id="root"></div>', () => `<div id="root">${html}</div>`);
    const file = fileOf(route.path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, page);
  }
  console.log(`prerendered ${routes.length} pages`);

  // Only what the checkout needs: names for the Stripe receipt, which colours are on sale, their pictures.
  const catalog = {
    cards: Object.fromEntries(cards.map(c => [c.id, {
      name: c.name,
      colors: Object.fromEntries(c.colors.map(v => [v.color, { available: !!v.available, image: v.image }])),
    }])),
    colors: Object.fromEntries(langs.map(l => [l, texts[l].shop.colors])),
    paths: Object.fromEntries(langs.map(l => [l, { cart: url.cart(l), ordered: url.ordered(l) }])),
  };
  writeFileSync('dist/catalog.json', JSON.stringify(catalog));

  // Uploads no page points to (e.g. the cards of a coming-soon category) are not published.
  const used = readdirSync('dist', { recursive: true }).filter(f => /\.(html|js|css|json)$/.test(f)).map(f => readFileSync(`dist/${f}`, 'utf8')).join('\n');
  for (const f of readdirSync('dist/uploads')) if (!used.includes(`/uploads/${f}`)) rmSync(`dist/uploads/${f}`);

  const urls = routes.filter(r => !r.noindex).map(r => `  <url><loc>${SITE}${r.path}</loc></url>`);
  writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
} finally {
  await vite.close();
}
