import { Page } from './ui.jsx';
import { texts, alternates } from './catalog.js';
import { Home, Catalog, CardPage, CartPage, Ordered } from './pages.jsx';

const activeOf = r => ({ home: 'home', cart: 'cart', ordered: '' }[r.page] ?? (r.cat?.id || (r.card ? r.card.category : 'all')));

export default function App({ route }) {
  const ctx = { lang: route.lang, t: texts[route.lang], active: activeOf(route), alt: alternates(route) };
  const body = {
    home: <Home />,
    catalog: <Catalog cat={route.cat} />,
    card: <CardPage key={route.card?.id} card={route.card} />,
    cart: <CartPage />,
    ordered: <Ordered />,
  }[route.page];
  return <Page.Provider value={ctx}>{body}</Page.Provider>;
}
