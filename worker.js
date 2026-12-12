// Cloudflare Worker: serves the built pages from dist/ and opens Stripe Checkout at POST /api/checkout.
// The price and what is on sale come from here and dist/catalog.json, never from the browser.
import { PRICE, NEXT } from './src/shop/price.js';

const LANGS = ['de', 'fr', 'it', 'en'];
const MAX_PER_LINE = 20;
const MAX_CARDS = 50;
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/checkout') {
      if (request.method !== 'POST') return json({ error: 'method' }, 405);
      return checkout(request, env, url.origin);
    }
    return env.ASSETS.fetch(request);
  },
};

async function checkout(request, env, origin) {
  const body = await request.json().catch(() => null);
  const lang = body?.lang;
  const items = body?.items;
  if (!LANGS.includes(lang) || !Array.isArray(items) || items.length < 1 || items.length > 30) return json({ error: 'cart' }, 400);

  const catalog = await (await env.ASSETS.fetch(new Request(`${origin}/catalog.json`))).json();
  const form = new URLSearchParams({
    mode: 'payment',
    locale: lang,
    'shipping_address_collection[allowed_countries][0]': 'AT',
    'shipping_address_collection[allowed_countries][1]': 'IT',
    allow_promotion_codes: 'true',
    success_url: `${origin}${catalog.paths[lang].ordered}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}${catalog.paths[lang].cart}`,
  });
  let total = 0;
  let line = 0;
  for (const [i, item] of items.entries()) {
    const card = catalog.cards[item?.card];
    const variant = card?.colors[item?.color];
    const qty = item?.qty;
    if (!variant?.available || !Number.isInteger(qty) || qty < 1 || qty > MAX_PER_LINE) return json({ error: 'cart' }, 400);
    total += qty;
    // The card's language: a painting in that language if there is one, otherwise the German card.
    const cardLang = LANGS.includes(item.lang) && variant.image[item.lang] ? item.lang : 'de';
    // Quantity price: the very first card costs PRICE, every further card NEXT, so the first line is split in two.
    for (const [q, price] of i === 0 ? [[1, PRICE], [qty - 1, NEXT]] : [[qty, NEXT]]) {
      if (!q) continue;
      const p = `line_items[${line++}]`;
      form.set(`${p}[quantity]`, String(q));
      form.set(`${p}[price_data][currency]`, 'eur');
      form.set(`${p}[price_data][unit_amount]`, String(price * 100));
      form.set(`${p}[price_data][product_data][name]`, `${card.name[lang]} – ${catalog.colors[lang][item.color]}`);
      // German line for Laura in the Stripe dashboard: which card to pack.
      form.set(`${p}[price_data][product_data][description]`, `${card.name.de}, ${catalog.colors.de[item.color]}, Kartensprache ${cardLang.toUpperCase()}`);
      if (origin.startsWith('https://')) form.set(`${p}[price_data][product_data][images][0]`, origin + variant.image[cardLang]);
    }
  }
  if (total > MAX_CARDS) return json({ error: 'cart' }, 400);

  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form,
  });
  const session = await res.json();
  if (!res.ok) {
    console.error('Stripe', res.status, session.error?.message);
    return json({ error: 'stripe' }, 502);
  }
  return json({ url: session.url });
}
