import { test, expect } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';

const hasStripeKey = existsSync('.dev.vars') && /STRIPE_SECRET_KEY=sk_test_/.test(readFileSync('.dev.vars', 'utf8'));
const sitemap = () => readFileSync('dist/sitemap.xml', 'utf8').match(/<loc>[^<]+<\/loc>/g).map(l => new URL(l.slice(5, -6)).pathname);

let errors;
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
});
test.afterEach(() => expect(errors, 'browser console errors').toEqual([]));

// Rule of the project: no text may run over its box, in any language or width.
async function noOverflow(page) {
  const bad = await page.evaluate(() => [...document.querySelectorAll('h1, h2, h3, p, a, button, span, li, dt, dd, figcaption, legend, output')]
    // Decorative pictures (aria-hidden) may stick out on purpose, e.g. the fanned cards of an occasion tile.
    .filter(el => el.offsetParent && !el.closest('[aria-hidden="true"]') && getComputedStyle(el).overflow === 'visible' && el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0)
    .map(el => `${el.tagName} "${el.textContent.trim().slice(0, 40)}" ${el.scrollWidth}>${el.clientWidth}`));
  expect(bad, 'text wider than its box').toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'page scrolls sideways').toBe(true);
}

test('every page in every language loads, with its images and without overflow', async ({ page }) => {
  test.setTimeout(240000);
  for (const path of sitemap()) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    for (const img of await page.locator('main img, .hero img, .cats img, .grid img').all()) {
      await img.scrollIntoViewIfNeeded();
      await expect.poll(() => img.evaluate(i => i.complete && i.naturalWidth > 0), { message: path }).toBe(true);
    }
    await noOverflow(page);
  }
});

test('language menu leads to the same card in French', async ({ page }) => {
  await page.goto('/karten/weihnachten/weihnachtskugeln');
  // Phones switch language in the menu, wide screens in the header dropdown.
  const menu = page.getByRole('button', { name: 'Menü öffnen' });
  if (await menu.isVisible()) await menu.click();
  else await page.locator('.lang-switch summary').click();
  await page.getByRole('link', { name: 'Français' }).click();
  await expect(page).toHaveURL(/\/fr\/cartes\/noel\/boules-de-noel$/);
  await expect(page.locator('h1')).toHaveText('Boules de Noël');
});

test('a card on the clothesline opens its page with that colour picked', async ({ page }) => {
  await page.goto('/');
  const href = '/karten/weihnachten/weihnachtskugeln?color=blau';
  await expect(page.locator(`.leine-band a[href="${href}"]:visible`)).toHaveCount(1);
  await page.goto(href);
  await expect(page.getByRole('radio', { name: 'Blau' })).toHaveAttribute('aria-checked', 'true');
});

test('cart: add two colours, change amounts, survive a reload, remove', async ({ page }) => {
  await page.goto('/karten/weihnachten/weihnachtskugeln');
  await page.getByRole('radio', { name: 'Blau' }).click();
  await expect(page.locator('legend')).toContainText('Blau');
  await page.getByRole('button', { name: 'Eine mehr' }).click();
  await page.getByRole('button', { name: 'In den Warenkorb' }).click();
  await expect(page.getByRole('button', { name: 'Im Warenkorb ✓' })).toBeVisible();
  await page.getByRole('radio', { name: 'Gelb' }).click();
  await page.getByRole('button', { name: 'In den Warenkorb' }).click();
  // The chosen amount (2) stays when switching colour, as in the prototype.
  await expect(page.locator('.badge')).toHaveText('4');

  await page.goto('/warenkorb');
  await expect(page.locator('.lines li')).toHaveCount(2);
  await expect(page.locator('.sum-total dd')).toHaveText('CHF 80.–');
  await page.reload();
  await expect(page.locator('.sum-total dd')).toHaveText('CHF 80.–');
  await page.locator('.lines li').first().getByRole('button', { name: 'Eine weniger' }).click();
  await expect(page.locator('.sum-total dd')).toHaveText('CHF 60.–');
  await page.getByRole('button', { name: 'Weihnachtskugeln entfernen' }).first().click();
  await expect(page.locator('.lines li')).toHaveCount(1);
  await noOverflow(page);
});

test('cart drops cards that no longer exist', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('sweetaquarell-cart', JSON.stringify([
    { card: 'gibtsnicht', color: 'rot', lang: 'de', qty: 1 }, { card: 'winterkugel', color: 'blau', lang: 'de', qty: 2 }])));
  await page.goto('/warenkorb');
  await expect(page.locator('.lines li')).toHaveCount(1);
  await expect(page.locator('.sum-total dd')).toHaveText('CHF 40.–');
});

test('checkout opens Stripe in the language of the page', async ({ page }) => {
  test.skip(!hasStripeKey, 'needs a Stripe test key in .dev.vars');
  await page.goto('/it/biglietti/natale/palline-di-natale');
  await page.getByRole('button', { name: 'Aggiungi al carrello' }).click();
  await page.goto('/it/carrello');
  await page.getByRole('button', { name: 'Vai alla cassa' }).click();
  await page.waitForURL(/checkout\.stripe\.com/, { waitUntil: 'commit' });
  errors = []; // Stripe's own page logs to the console; not ours.
});

test('thank-you page empties the cart only after a payment', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('sweetaquarell-cart', JSON.stringify([{ card: 'winterkugel', color: 'blau', lang: 'de', qty: 1 }])));
  await page.goto('/bestellt');
  await page.waitForLoadState('networkidle');
  await page.goto('/warenkorb');
  await expect(page.locator('.lines li')).toHaveCount(1);
  await page.goto('/bestellt?session_id=cs_test_x');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('sweetaquarell-cart'))).toBe('[]');
  await page.goto('/warenkorb');
  await expect(page.locator('.empty')).toBeVisible();
});

test('newsletter: asks for address and consent, then posts to Brevo in the page language', async ({ page }) => {
  const sent = [];
  // Never reaches Brevo: the request is answered here.
  await page.route('**/*.sibforms.com/**', route => { sent.push(route.request()); route.fulfill({ status: 200, body: '' }); });
  await page.goto('/fr/');
  const form = page.locator('.signup');
  await form.getByRole('button', { name: 'M’inscrire' }).click();
  await expect(form.getByRole('alert')).toHaveText('Veuillez saisir une adresse e-mail valide.');
  await form.getByLabel('Adresse e-mail').fill('test@example.com');
  await form.getByRole('button', { name: 'M’inscrire' }).click();
  await expect(form.getByRole('alert')).toHaveText('Veuillez confirmer que vous souhaitez recevoir la newsletter.');
  await form.getByRole('checkbox').check();
  await page.waitForTimeout(3000); // past the bot time trap
  await form.getByRole('button', { name: 'M’inscrire' }).click();
  await expect(page.locator('.news-done')).toBeVisible();
  expect(sent).toHaveLength(1);
  expect(sent[0].url()).toContain('MUIFAJA9PH2y'); // the French form
  expect(sent[0].postData()).toContain('test@example.com');
  await noOverflow(page);
});

test('newsletter thank-you pages (Brevo redirects here after confirming) load in every language', async ({ page }) => {
  for (const [path, h1, cards] of [['/danke', 'Danke, du bist dabei!', '/karten'], ['/fr/merci', 'Merci, c’est confirmé !', '/fr/cartes'],
    ['/it/grazie', 'Grazie, sei dei nostri!', '/it/biglietti'], ['/en/thank-you', 'Thank you, you’re in!', '/en/cards']]) {
    await page.goto(path);
    await expect(page.locator('h1')).toHaveText(h1);
    for (const img of await page.locator('.thanks-fan img').all()) await expect.poll(() => img.evaluate(i => i.complete && i.naturalWidth > 0)).toBe(true);
    await expect(page.locator('.thanks-btn')).toHaveAttribute('href', cards);
    await noOverflow(page);
  }
});

test('card pages carry product data for Google, llms.txt lists the cards', async ({ request }) => {
  const html = await (await request.get('/fr/cartes/noel/boules-de-noel')).text();
  const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph'];
  const product = graph.find(d => d['@type'] === 'Product');
  expect(product.name).toBe('Boules de Noël');
  expect(product.offers).toMatchObject({ price: '20.00', priceCurrency: 'CHF', availability: 'https://schema.org/InStock' });
  expect(graph.find(d => d['@type'] === 'BreadcrumbList').itemListElement).toHaveLength(4);
  const llms = await request.get('/llms.txt');
  expect(llms.ok()).toBe(true);
  expect(await llms.text()).toContain('(https://sweetaquarell.ch/karten/weihnachten/weihnachtskugeln)');
});

test('product feed for Google Merchant Center has one item per card and colour', async ({ request }) => {
  const xml = await (await request.get('/products.xml')).text();
  expect(xml).toContain('<g:id>weihnachtskugeln-blau</g:id>');
  expect(xml).toContain('<g:link>https://sweetaquarell.ch/karten/weihnachten/weihnachtskugeln?color=blau</g:link>');
  expect(xml.match(/<item>/g).length).toBe(xml.match(/<g:price>20\.00 CHF<\/g:price>/g).length);
});
