import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import Cover from './pages/Cover.jsx';
import { texts } from './locales/index.js';
import './fonts.css';
import './styles.css';
import './cover.css';

const root = document.getElementById('root');
// Same rule as the prerender: /fr/, /it/, /en/ pick their language, everything else is German.
const segment = location.pathname.slice(import.meta.env.BASE_URL.length).split('/')[0];
const lang = Object.hasOwn(texts, segment) ? segment : 'de';
const app = <StrictMode><Cover lang={lang} /></StrictMode>;
// The production build ships the page pre-rendered with the right <head> (scripts/prerender-cover.mjs); the dev server does not.
if (root.hasChildNodes()) hydrateRoot(root, app);
else {
  document.documentElement.lang = texts[lang].meta.htmlLang;
  document.title = texts[lang].meta.title;
  createRoot(root).render(app);
}
