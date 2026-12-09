import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App.jsx';
import { match, routes } from './catalog.js';
import { head } from './head.js';
import { reveal } from './reveal.js';
import '../fonts.css';
import './shop.css';

const route = match(location.pathname) || routes[0];
const root = document.getElementById('root');
// The build ships every page prerendered (scripts/prerender.mjs); the dev server does not.
if (root.hasChildNodes()) hydrateRoot(root, <App route={route} />);
else {
  const h = head(route);
  document.documentElement.lang = h.htmlLang;
  document.title = h.title;
  createRoot(root).render(<App route={route} />);
}
requestAnimationFrame(reveal);
