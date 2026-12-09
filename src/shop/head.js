// Title, description and preview picture of a page, for the prerender (and the dev server's tab title).
import { texts, firstImage } from './catalog.js';

const brand = s => `${s} | sweetaquarell`;
export function head(route) {
  const t = texts[route.lang];
  const s = t.shop;
  const base = { htmlLang: t.meta.htmlLang, ogLocale: t.meta.ogLocale, image: null };
  switch (route.page) {
    case 'home': return { ...base, title: t.meta.title, description: s.metaHome };
    case 'catalog': return route.cat
      ? { ...base, title: brand(route.cat.name[route.lang]), description: route.cat.intro[route.lang], image: null }
      : { ...base, title: brand(s.allCards), description: s.metaCatalog };
    case 'card': return { ...base, title: brand(route.card.name[route.lang]), description: route.card.text[route.lang], image: firstImage(route.card, route.lang) };
    case 'cart': return { ...base, title: brand(s.cartTitle), description: s.metaHome };
    default: return { ...base, title: brand(s.orderedTitle), description: s.metaHome };
  }
}
