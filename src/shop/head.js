// Title, description and preview picture of a page, for the prerender (and the dev server's tab title).
import { texts, firstImage, imageOf, categories, catTitle, url } from './catalog.js';
import { PRICE } from './price.js';

const brand = s => `${s} | sweetaquarell`;
export function head(route) {
  const t = texts[route.lang];
  const s = t.shop;
  const base = { htmlLang: t.meta.htmlLang, ogLocale: t.meta.ogLocale, image: null };
  switch (route.page) {
    case 'home': return { ...base, title: t.meta.title, description: s.metaHome };
    case 'catalog': return route.cat
      ? { ...base, title: brand(catTitle(route.cat, route.lang)), description: route.cat.intro[route.lang], image: null }
      : { ...base, title: brand(s.allCards), description: s.metaCatalog };
    case 'card': return { ...base, title: brand(`${route.card.name[route.lang]} · ${catTitle(categories.find(k => k.id === route.card.category), route.lang)}`), description: route.card.text[route.lang], image: firstImage(route.card, route.lang) };
    case 'cart': return { ...base, title: brand(s.cartTitle), description: s.metaHome };
    default: return { ...base, title: brand(s.orderedTitle), description: s.metaHome };
  }
}

// The withdrawal right from the terms (AGB, section on Widerruf): 14 days, sent back by post at the customer's cost.
const RETURNS = {
  '@type': 'MerchantReturnPolicy',
  applicableCountry: ['AT', 'IT'],
  returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
  merchantReturnDays: 14,
  returnMethod: 'https://schema.org/ReturnByMail',
  returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
};

// Structured data (JSON-LD) for Google: shop on the home page, product with price and shipping on card pages, breadcrumbs.
export function jsonld(route, site) {
  const { lang } = route;
  const s = texts[lang].shop;
  const crumbs = [[s.allCards, url.catalog(lang)]];
  if (route.cat || route.card) {
    const cat = route.cat || categories.find(k => k.id === route.card.category);
    crumbs.push([cat.name[lang], url.category(lang, cat)]);
  }
  if (route.card) crumbs.push([route.card.name[lang], url.card(lang, route.card)]);
  const breadcrumb = {
    '@type': 'BreadcrumbList',
    itemListElement: [['sweetaquarell', url.home(lang)], ...crumbs].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: site + path })),
  };
  const days = (minValue, maxValue) => ({ '@type': 'QuantitativeValue', minValue, maxValue, unitCode: 'DAY' });
  switch (route.page) {
    case 'home': return [
      { '@type': 'WebSite', name: 'sweetaquarell', url: `${site}/`, inLanguage: texts[lang].meta.htmlLang },
      {
        '@type': 'Organization', name: 'sweetaquarell', url: `${site}/`, logo: `${site}/logo-176.png`, email: 'info@sweetaquarell.ch', description: s.metaHome,
        address: { '@type': 'PostalAddress', streetAddress: 'Schwarzhorngasse 2/17', postalCode: '1050', addressLocality: 'Wien', addressCountry: 'AT' },
        sameAs: ['https://www.instagram.com/sweetaquarell/'],
        hasMerchantReturnPolicy: RETURNS,
      },
    ];
    case 'catalog': return route.cat ? [breadcrumb] : [];
    case 'card': return [breadcrumb, {
      '@type': 'Product',
      name: route.card.name[lang],
      description: route.card.text[lang],
      image: route.card.colors.map(v => site + imageOf(v, lang)),
      brand: { '@type': 'Brand', name: 'sweetaquarell' },
      offers: {
        '@type': 'Offer',
        url: site + route.path,
        price: PRICE.toFixed(2),
        priceCurrency: 'EUR',
        itemCondition: 'https://schema.org/NewCondition',
        availability: `https://schema.org/${route.card.colors.some(v => v.available) ? 'InStock' : 'OutOfStock'}`,
        // Together the working days the shop promises: Austria 2–5, Italy 5–12.
        shippingDetails: [['AT', 2, 3], ['IT', 5, 10]].map(([country, min, max]) => ({
          '@type': 'OfferShippingDetails',
          shippingRate: { '@type': 'MonetaryAmount', value: 0, currency: 'EUR' },
          shippingDestination: { '@type': 'DefinedRegion', addressCountry: country },
          deliveryTime: { '@type': 'ShippingDeliveryTime', handlingTime: days(0, 2), transitTime: days(min, max) },
        })),
        hasMerchantReturnPolicy: RETURNS,
      },
    }];
    default: return [];
  }
}
