// Shop content from content/ (written by the CMS) and the address of every page in every language.
import { texts, langs } from '../locales/index.js';
import site from '../../content/site.json';

const cardFiles = import.meta.glob('../../content/cards/*.json', { eager: true, import: 'default' });
const catFiles = import.meta.glob('../../content/categories/*.json', { eager: true, import: 'default' });
const fileId = path => path.split('/').pop().replace(/\.json$/, '');
const byOrder = (a, b) => (a.order ?? 99) - (b.order ?? 99) || a.id.localeCompare(b.id);

export { site, texts, langs };
export const COLORS = { rot: '#9B2335', violett: '#6B3A7D', blau: '#35588C', gruen: '#3E6B47', gelb: '#D6A23E', kupfer: '#C0602F', braun: '#8A5A3B', gold: '#C99A4A' };

const allCats = Object.entries(catFiles).map(([p, c]) => ({ ...c, id: fileId(p) })).sort(byOrder);
// "Coming soon" categories appear greyed out on the home page only: no page of their own, their cards are not shown or sold.
export const categories = allCats.filter(c => !c.soon);
export const soon = allCats.filter(c => c.soon);
// A colour without a German picture cannot be shown or sold, so it is left out.
const allCards = Object.entries(cardFiles)
  .map(([p, c]) => ({ ...c, id: fileId(p), colors: (c.colors || []).filter(v => COLORS[v.color] && v.image?.de), photos: (c.photos || []).filter(Boolean) }))
  .filter(c => c.colors.length && allCats.some(k => k.id === c.category))
  .sort((a, b) => allCats.findIndex(k => k.id === a.category) - allCats.findIndex(k => k.id === b.category) || byOrder(a, b));
export const cards = allCards.filter(c => categories.some(k => k.id === c.category));

// What people search for, e.g. "Handgemalte Weihnachtskarten"; the name when the CMS field is empty.
export const catTitle = (cat, lang) => cat.title?.[lang] || cat.name[lang];
export const cardsOf = catId => cards.filter(c => c.category === catId);
export const cardById = id => cards.find(c => c.id === id);
export const colorOf = (card, color) => card.colors.find(v => v.color === color) || card.colors[0];
// Cards with lettering are painted again per language; without that painting the German card is shown and sold.
export const cardLang = (variant, lang) => (variant.image[lang] ? lang : 'de');
export const imageOf = (variant, lang) => variant.image[cardLang(variant, lang)];
export const firstImage = (card, lang) => imageOf(card.colors.find(v => v.available) || card.colors[0], lang);

export const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const home = lang => (lang === 'de' ? '/' : `/${lang}/`);
const page = (lang, key) => home(lang) + texts[lang].pages[key];
export const url = {
  home,
  catalog: lang => page(lang, 'cards'),
  category: (lang, cat) => `${page(lang, 'cards')}/${slug(cat.name[lang])}`,
  card: (lang, card) => `${url.category(lang, categories.find(k => k.id === card.category))}/${slug(card.name[lang])}`,
  cart: lang => page(lang, 'cart'),
  ordered: lang => page(lang, 'ordered'),
  terms: lang => page(lang, 'terms'),
  privacy: lang => page(lang, 'privacy'),
  imprint: lang => page(lang, 'imprint'),
};

// Every shop page; `key` is the same in all languages, so the language menu and hreflang find the translation.
export const routes = langs.flatMap(lang => [
  { key: 'home', page: 'home', lang, path: url.home(lang) },
  { key: 'catalog', page: 'catalog', lang, path: url.catalog(lang) },
  ...categories.map(cat => ({ key: `cat:${cat.id}`, page: 'catalog', cat, lang, path: url.category(lang, cat) })),
  ...cards.map(card => ({ key: `card:${card.id}`, page: 'card', card, lang, path: url.card(lang, card) })),
  { key: 'cart', page: 'cart', lang, path: url.cart(lang), noindex: true },
  { key: 'ordered', page: 'ordered', lang, path: url.ordered(lang), noindex: true },
]);

const seen = new Set();
for (const r of routes) {
  if (seen.has(r.path)) throw new Error(`Two pages share the address ${r.path}: give one card or category another name.`);
  seen.add(r.path);
}

export const alternates = route => Object.fromEntries(routes.filter(r => r.key === route.key).map(r => [r.lang, r.path]));
export const match = pathname => {
  const p = pathname.length > 1 ? pathname.replace(/\/$/, '').replace(/\.html$/, '') : pathname;
  return routes.find(r => r.path === p || r.path === `${p}/`);
};

// The language menu on pages outside the shop app (see chrome.jsx): legal pages and the newsletter thank-you
// have a translation, everything else (404) offers the home pages.
const THANKS = { de: '/danke', fr: '/fr/merci', it: '/it/grazie', en: '/en/thank-you' };
export const staticAlt = path => {
  const key = ['terms', 'privacy', 'imprint'].find(k => langs.some(l => url[k](l) === path));
  if (key) return Object.fromEntries(langs.map(l => [l, url[key](l)]));
  if (Object.values(THANKS).includes(path)) return THANKS;
  return Object.fromEntries(langs.map(l => [l, url.home(l)]));
};
