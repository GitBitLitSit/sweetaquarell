# sweetaquarell

Shop site for sweetaquarell, Laura's hand-painted watercolour cards.

```sh
npm install
npm run dev        # http://localhost:5173
npm test           # Playwright smoke tests (desktop + phone); first run: npx playwright install chromium
npm run build      # static site in dist/
```

Two Cloudflare Workers, both built from this repo on every push:

- **sweetaquarell** (sweetaquarell.ch): coming-soon page from `master`, build `npm run build:cover`.
- **sweetaquarell-shop** (shop.sweetaquarell.ch): the shop from `shop`, build `npm run build`, `worker.js` opens Stripe Checkout. Secret `STRIPE_SECRET_KEY` is set in the Cloudflare dashboard; locally in `.dev.vars` (never committed). `npm run preview` builds and runs it at http://localhost:8787.

Content (cards, categories, photos) lives in `content/` and `public/uploads/` and is edited in Sveltia CMS at `/admin` (sign in with a fine-grained GitHub token: this repo only, Contents read and write). Every save is a commit, Cloudflare rebuilds the shop. Orders are in the Stripe dashboard.

Coming-soon page: `npm run cover-sheet` (dev), `npm run build:cover` (build). Newsletter sign-ups go to Brevo (form URL in `src/pages/Cover.jsx`).
