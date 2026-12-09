# sweetaquarell

Shop site for sweetaquarell, Laura's hand-painted watercolour cards.

```sh
npm install
npm run dev        # http://localhost:5173
npm test           # Playwright smoke tests (desktop + phone); first run: npx playwright install chromium
npm run build      # static site in dist/
```

Cloudflare Worker **sweetaquarell-shop** serves sweetaquarell.ch, built from `master` on every push (build `npm run build`). `worker.js` opens Stripe Checkout. Secret `STRIPE_SECRET_KEY` is set in the Cloudflare dashboard; locally in `.dev.vars` (never committed). `npm run preview` builds and runs it at http://localhost:8787. www.sweetaquarell.ch and shop.sweetaquarell.ch redirect to sweetaquarell.ch (Cloudflare redirect rules). The old coming-soon Pages project **sweetaquarell** no longer has a domain.

Content (cards, categories, photos) lives in `content/` and `public/uploads/` and is edited in Sveltia CMS at `/admin` (sign in with a fine-grained GitHub token: this repo only, Contents read and write). Every save is a commit, Cloudflare rebuilds the shop. Orders are in the Stripe dashboard.

