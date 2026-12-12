// Renders every shop page to static HTML after `vite build`, one file per page and language,
// and writes dist/catalog.json (what worker.js may sell), dist/sitemap.xml, dist/llms.txt and dist/products.xml.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { createServer } from 'vite';

const SITE = (process.env.SITE_URL || 'https://sweetaquarell.ch').replace(/\/$/, '');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const fileOf = path => `dist${path.endsWith('/') ? `${path}index.html` : `${path}.html`}`;

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const { renderToString } = await import('react-dom/server');
  const { createElement } = await import('react');
  const { default: App } = await vite.ssrLoadModule('/src/shop/App.jsx');
  const { routes, alternates, cards, cardsOf, categories, catTitle, soon, langs, texts, url, staticAlt, imageOf } = await vite.ssrLoadModule('/src/shop/catalog.js');
  const { Page, Header } = await vite.ssrLoadModule('/src/shop/ui.jsx');
  const { head, jsonld } = await vite.ssrLoadModule('/src/shop/head.js');
  const { PRICE } = await vite.ssrLoadModule('/src/shop/price.js');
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
      // The shop only delivers to Austria and Italy: the regional codes point Google there (the .ch domain says Switzerland).
      `<link rel="alternate" hreflang="de-AT" href="${SITE}${alt.de}">`,
      `<link rel="alternate" hreflang="it-IT" href="${SITE}${alt.it}">`,
      `<link rel="alternate" hreflang="x-default" href="${SITE}${alt.de}">`,
      '<meta property="og:type" content="website">',
      '<meta property="og:site_name" content="sweetaquarell">',
      `<meta property="og:locale" content="${h.ogLocale}">`,
      `<meta property="og:url" content="${SITE}${route.path}">`,
      `<meta property="og:title" content="${esc(h.title)}">`,
      `<meta property="og:description" content="${esc(h.description)}">`,
      `<meta property="og:image" content="${esc(image)}">`,
      '<meta name="twitter:card" content="summary_large_image">',
    ];
    const data = jsonld(route, SITE);
    if (data.length) tags.push(`<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': data }).replace(/</g, '\\u003c')}</script>`);
    const html = renderToString(createElement(App, { route }));
    const page = template
      .replace('<html lang="de-CH">', `<html lang="${h.htmlLang}">`)
      .replace('<title>sweetaquarell</title>', () => `<title>${esc(h.title)}</title>`)
      .replace('<!--head-->', () => tags.join('\n  '))
      .replace('<div id="root"></div>', () => `<div id="root">${html}</div>`);
    const file = fileOf(route.path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, page);
  }
  console.log(`prerendered ${routes.length} pages`);

  // Pages outside the shop app (legal texts, thank-you, 404) get the shop header; src/shop/chrome.jsx hydrates it.
  for (const f of readdirSync('dist', { recursive: true }).filter(f => f.endsWith('.html'))) {
    const html = readFileSync(`dist/${f}`, 'utf8');
    if (!html.includes('<div id="shop-header"></div>')) continue;
    const lang = html.match(/<html lang="(\w\w)/)[1];
    const path = `/${f.replace(/\.html$/, '')}`;
    const value = { lang, t: texts[lang], active: '', alt: staticAlt(path) };
    const header = renderToString(createElement(Page.Provider, { value }, createElement(Header)));
    const links = f === '404.html' ? [] : [
      `<link rel="canonical" href="${SITE}${path}">`,
      ...(html.includes('noindex') ? [] : [
        ...Object.entries(value.alt).map(([l, p]) => `<link rel="alternate" hreflang="${l}" href="${SITE}${p}">`),
        `<link rel="alternate" hreflang="x-default" href="${SITE}${value.alt.de}">`,
      ]),
    ];
    writeFileSync(`dist/${f}`, html
      .replace('<div id="shop-header"></div>', () => `<div id="shop-header">${header}</div>`)
      .replace('</head>', () => `${links.map(l => `  ${l}\n`).join('')}</head>`));
  }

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
  // For AI assistants (llmstxt.org): what the shop sells and where, in plain Markdown.
  const de = texts.de;
  const llms = [
    '# sweetaquarell',
    '',
    `> Handgemalte Aquarellkarten. Jede Karte ist ein Original, von Hand gemalt, kein Druck. € ${PRICE} pro Karte, jede weitere € 8, inklusive Versand, nur nach Österreich und Italien. Lieferung nach Österreich in 2–5, nach Italien in 5–12 Werktagen.`,
    '',
    'Die Seite gibt es auf Deutsch, Französisch, Italienisch und Englisch. Bestellt und bezahlt wird online. Es gilt ein 14-tägiges Widerrufsrecht. Kontakt: info@sweetaquarell.ch',
    '',
    ...categories.flatMap(cat => [
      `## ${cat.name.de}`,
      '',
      `${cat.intro.de}`,
      '',
      ...cardsOf(cat.id).map(c => `- [${c.name.de}](${SITE}${url.card('de', c)}): ${c.text.de}`),
      '',
    ]),
    ...(soon.length ? [`## ${de.shop.soon}`, '', ...soon.map(c => `- ${c.name.de}`), ''] : []),
    '## Andere Sprachen',
    '',
    ...langs.filter(l => l !== 'de').map(l => `- [${l.toUpperCase()}](${SITE}${url.home(l)})`),
    '',
    '## Optional',
    '',
    `- [${de.shop.terms}](${SITE}${url.terms('de')})`,
    `- [${de.privacy}](${SITE}${url.privacy('de')})`,
    `- [${de.imprint}](${SITE}${url.imprint('de')})`,
  ];
  writeFileSync('dist/llms.txt', `${llms.join('\n')}\n`);

  // Product feeds for Google Merchant Center, which fetches them every day: one item per card and colour.
  // Google wants the language of the target country: German for Austria (products.xml), Italian for Italy (products-it.xml).
  const feed = (lang, country, file) => {
    const t = texts[lang];
    const items = cards.flatMap(c => c.colors.map(v => {
      const color = t.shop.colors[v.color];
      const photos = c.photos.slice(0, 10).map(src => `<g:additional_image_link>${SITE}${esc(src)}</g:additional_image_link>`);
      return [
        '<item>',
        `<g:id>${c.id}-${v.color}</g:id>`,
        `<g:item_group_id>${c.id}</g:item_group_id>`,
        `<g:title>${esc(`${catTitle(categories.find(k => k.id === c.category), lang)}: ${c.name[lang]}, ${color}`)}</g:title>`,
        `<g:description>${esc(c.text[lang])}</g:description>`,
        `<g:link>${SITE}${url.card(lang, c)}?color=${v.color}</g:link>`,
        `<g:image_link>${SITE}${esc(imageOf(v, lang))}</g:image_link>`,
        ...photos,
        `<g:availability>${v.available ? 'in_stock' : 'out_of_stock'}</g:availability>`,
        `<g:price>${PRICE.toFixed(2)} EUR</g:price>`,
        '<g:condition>new</g:condition>',
        '<g:brand>sweetaquarell</g:brand>',
        '<g:identifier_exists>no</g:identifier_exists>',
        `<g:color>${esc(color)}</g:color>`,
        `<g:shipping><g:country>${country}</g:country><g:price>0.00 EUR</g:price></g:shipping>`,
        '</item>',
      ].join('');
    }));
    writeFileSync(`dist/${file}`, `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>\n<title>sweetaquarell</title><link>${SITE}${url.home(lang)}</link><description>${esc(t.shop.metaHome)}</description>\n${items.join('\n')}\n</channel></rss>\n`);
  };
  feed('de', 'AT', 'products.xml');
  feed('it', 'IT', 'products-it.xml');

  writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
} finally {
  await vite.close();
}
