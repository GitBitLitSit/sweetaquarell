// Pages outside the shop app (legal texts, newsletter thank-you, 404): the shop header on top.
// scripts/prerender.mjs writes it into the HTML; here it is hydrated so menu, language switch and cart work.
import { createRoot, hydrateRoot } from 'react-dom/client';
import { Page, Header } from './ui.jsx';
import { texts, staticAlt } from './catalog.js';
import '../fonts.css';
import './shop.css';

const lang = document.documentElement.lang.slice(0, 2);
const path = location.pathname.length > 1 ? location.pathname.replace(/\/$/, '').replace(/\.html$/, '') : '/';
const el = document.getElementById('shop-header');
const header = <Page.Provider value={{ lang, t: texts[lang], active: '', alt: staticAlt(path) }}><Header /></Page.Provider>;
if (el.hasChildNodes()) hydrateRoot(el, header);
else createRoot(el).render(header);

// "Back" returns to where the visitor came from on this site, otherwise it is a plain link to the home page.
document.querySelector('.back a')?.addEventListener('click', e => {
  if (!document.referrer.startsWith(location.origin)) return;
  e.preventDefault();
  history.back();
});
