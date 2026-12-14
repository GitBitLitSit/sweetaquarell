import { useEffect, useRef, useState } from 'react';
import { categories, soon, cards, catTitle, cardsOf, cardById, colorOf, cardLang, imageOf, firstImage, site, url, langs } from './catalog.js';
import { cart, useCart, countOf } from './cart.js';
import { Signup } from './signup.jsx';
import { PRICE, NEXT, total, eur } from './price.js';
import { usePage, fill, countLabel, Header, Footer, Wash, Grid, Divider, Dot, Arrow, Chevron, Bag, Close, Leine } from './ui.jsx';

const POSE = { 1: [[0, 3]], 2: [[-12, -6], [10, 5]], 3: [[-17, -9], [17, 8], [0, 1]] };
const Fan = ({ imgs }) => (
  <span className="tfan" aria-hidden="true">
    {imgs.map((src, i) => {
      const [x, r] = POSE[imgs.length][i];
      return <img key={i} src={src} alt="" loading="lazy" width="603" height="900" style={{ transform: `translateX(calc(-50% + ${x}px)) rotate(${r}deg)` }} />;
    })}
  </span>
);
const Heart = () => <svg className="heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.6 20.4C9 17.9 3.4 14.3 3.7 9.2 3.9 5.7 8 4.5 10.3 6.7c.9.9 1.5 1.9 1.7 2.7.5-1.8 2-4.2 4.9-4.4 3.4-.2 4.5 3.4 3.3 6.4-1.4 3.5-5.6 6.8-8.8 9.9" /></svg>;
const TINTS = ['232,176,128', '196,178,160', '217,165,160'];

const Shell = ({ n, blots, children }) => (
  <div className="page">
    <Wash n={n} count={blots} />
    <Header />
    {children}
    <Footer />
  </div>
);

// A card on the clothesline or in the hero fan: its picture, linking to its page with that colour picked.
// The colour the card page shows anyway gets the plain address, so Google sees a direct link to every card.
const hang = (lang, c, v) => {
  const shown = c.colors[Math.max(0, c.colors.findIndex(x => x.available))];
  return { src: imageOf(v, lang), href: url.card(lang, c) + (v === shown ? '' : `?color=${v.color}`) };
};

export function Home() {
  const { lang, t } = usePage();
  const s = t.shop;
  const fan = (site.hero || []).map(h => [cardById(h.card), h.color]).map(([c, color]) => c && hang(lang, c, colorOf(c, color))).filter(Boolean).slice(0, 5);
  const rot = { 1: [0], 2: [-8, 8], 3: [-12, 0, 12], 4: [-18, -6, 6, 18], 5: [-24, -12, 0, 12, 24] }[fan.length] || [];
  // The clothesline: every card's first colour, then the second colours and so on, nine at most.
  const most = Math.max(...cards.map(c => c.colors.length));
  const line = Array.from({ length: most }, (_, k) => cards.filter(c => c.colors[k]).map(c => hang(lang, c, c.colors[k]))).flat().slice(0, 9);
  const studio = (site.studio || []).slice(0, 3).map((src, i) => ({ src, alt: s.studio[i].alt }));
  const [viewer, setViewer] = useState(-1);
  const photos = [].concat(site.laura || []).slice(0, 3);
  const [slide, setSlide] = useState(0);
  const gal = useRef(null);
  const [more, setMore] = useState(false);
  const [lead, ...letter] = s.lauraText;
  const go = d => gal.current?.scrollTo({ left: (slide + d) * gal.current.clientWidth, behavior: 'smooth' });
  // only the hero blot: the others would sit under the coloured bands and get cut off
  return (
    <Shell n={1} blots={1}>
      <section className="hero">
        <div className="hero-art">
          <div className="fan" aria-hidden="true">
            {fan.map(({ src, href }, i) => (
              <a key={i} href={href} tabIndex={-1} style={{ transform: `translateX(-50%) rotate(${rot[i]}deg)`, zIndex: 5 - Math.abs(rot[i]) / 12 }}>
                <img src={src} alt="" width="603" height="900" fetchpriority={i === Math.floor(fan.length / 2) ? 'high' : undefined} />
              </a>
            ))}
          </div>
        </div>
        <div className="hero-text">
          <div className="script rose">{t.byLaura}</div>
          <h1>{t.h1} <span>{t.h1Accent}</span></h1>
          <p>{s.heroText}</p>
          <a href={url.catalog(lang)} className="btn">{s.heroCta} <Arrow dir="down" /></a>
        </div>
        <a href="#anlass" className="hint" aria-label={s.heroMoreLabel}><span>{s.heroMore}</span><Chevron dir="down" /></a>
      </section>

      <section className="leine-band" aria-hidden="true">
        <Leine items={line} className="leine leine-d" spread />
        {/* Phones: five cards, so they stay big enough to see. */}
        <Leine items={line.slice(0, 5)} className="leine leine-m" />
      </section>

      <section id="anlass" aria-labelledby="cat-title" className="wrap occasions">
        <div className="occ-blot" aria-hidden="true" />
        <div className="center">
          <div className="script rose">{s.occasionScript}</div>
          <h2 id="cat-title">{s.occasionTitle}</h2>
          <p>{s.occasionText}</p>
        </div>
        <div className="cats">
          {[...categories.filter(c => cardsOf(c.id).length), ...soon].map((c, k) => {
            // Up to three cards fanned out, the occasion's first card on top in the middle. Coming soon: no cards, the tile leads to the newsletter.
            const fan = c.soon ? [] : cardsOf(c.id).slice(0, 3).map(x => firstImage(x, lang));
            fan.push(fan.shift());
            return (
              <a key={c.id} href={c.soon ? '#newsletter' : url.category(lang, c)} className={c.soon ? 'cat-tile soon' : c.season ? 'cat-tile season' : 'cat-tile'}>
                <span className="cat-blot" aria-hidden="true" style={c.season ? undefined : { '--tint': TINTS[k % TINTS.length] }} />
                <span className="cat-text">
                  {c.soon ? <span className="cat-season">{s.soon}</span> : c.season && <span className="cat-season">{s.season}</span>}
                  <span className="cat-name">{c.name[lang]}</span>
                  <span className="cat-sub">{c.sub[lang]}</span>
                  <span className="cat-link">{c.soon ? s.soonLink : s.viewCards} <Arrow /></span>
                </span>
                {!c.soon && <Fan imgs={fan} />}
              </a>
            );
          })}
        </div>
      </section>

      <Signup />

      <section id="laura" aria-labelledby="laura-title" className="laura-band">
        <div className="wrap laura">
          <div className="laura-intro">
            <div className="laura-head">
              <div className="script rose">{s.lauraScript}<Heart /></div>
              <h2 id="laura-title">{s.lauraTitle}</h2>
              <p className="laura-lead">{lead}</p>
            </div>
            <div className="gallery laura-photo">
              <div className="gal" ref={gal} onScroll={e => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
                {photos.map((src, k) => <img key={k} src={src} alt={s.lauraAlt[k]} width="960" height="1200" loading="lazy" />)}
              </div>
              {photos.length > 1 && <>
                <button type="button" className="gal-arrow prev" aria-label={s.prev} onClick={() => go(-1)} disabled={slide === 0}><Chevron dir="left" size={20} /></button>
                <button type="button" className="gal-arrow next" aria-label={s.next} onClick={() => go(1)} disabled={slide === photos.length - 1}><Chevron size={20} /></button>
                <div className="slide-dots" aria-hidden="true">{photos.map((_, k) => <span key={k} className={k === slide ? 'on' : ''} />)}</div>
              </>}
            </div>
              {/* Laura's text as a letter on paper. Phones: it fades out behind "read more"; from 900px it is always open. */}
              <div className="laura-letter">
                <div id="laura-letter" className={more ? 'letter-body open' : 'letter-body'}>
                  {letter.map((x, k) => x.startsWith('> ')
                    ? <p key={k} className="laura-quote">{x.slice(2)}</p>
                    : <p key={k}>{x}{k === letter.length - 1 && <span className="rose">{'\u00a0'}<Heart /></span>}</p>)}
                  <div className="script laura-sign">Laura</div>
                </div>
                <button type="button" className="laura-toggle" aria-expanded={more} aria-controls="laura-letter" onClick={() => setMore(!more)}>
                  {more ? s.readLess : s.readMore} <Chevron dir={more ? 'up' : 'down'} size={16} />
                </button>
              </div>
          </div>
          <div>
            <h3>{s.studioTitle}</h3>
            <div className="studio">
              {studio.map(({ src, alt }, i) => (
                <figure key={i} className={i === 0 ? 'studio-wide' : ''}>
                  <button type="button" aria-label={fill(s.slideLabel, { i: i + 1, n: studio.length })} onClick={() => setViewer(i)}><img src={src} alt={alt} loading="lazy" /></button>
                  <figcaption>{s.studio[i].caption}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </section>
      {viewer >= 0 && <Viewer slides={studio} start={viewer} onClose={() => setViewer(-1)} />}
    </Shell>
  );
}

// All cards (grouped by occasion) or the cards of one occasion.
export function Catalog({ cat }) {
  const { lang, t } = usePage();
  const s = t.shop;
  const per = 6;
  if (cat) {
    const list = cardsOf(cat.id);
    const fan = list.slice(0, 3).map(c => firstImage(c, lang));
    const rot = { 1: [4], 2: [-9, 9], 3: [-14, 0, 14] }[fan.length] || [];
    return (
      <Shell n={3}>
        <div className="wrap head center">
          <div className="mini-fan" aria-hidden="true">
            {fan.map((src, i) => <img key={i} src={src} alt="" width="603" height="900" style={{ transform: `translateX(-50%) rotate(${rot[i]}deg)`, zIndex: rot[i] === 0 || fan.length === 1 ? 3 : 2 }} />)}
          </div>
          <div className="head-text">
            {cat.season && <div><span className="pill">{s.season}</span></div>}
            <h1>{catTitle(cat, lang)}</h1>
            <p>{cat.intro[lang]}</p>
          </div>
          <Leine items={list.flatMap(c => c.colors.map(v => hang(lang, c, v))).slice(0, 6)} className="kleine" />
        </div>
        <section className="wrap section solo" aria-label={cat.name[lang]}><Grid cards={list} /></section>
        {/* Only one occasion with cards: "all cards" would show the same cards again. */}
        {categories.filter(c => cardsOf(c.id).length).length > 1 && <div className="wrap center more"><a href={url.catalog(lang)} className="btn ghost">{s.showAll}</a></div>}
        <div className="spacer" />
      </Shell>
    );
  }
  return (
    <Shell n={2}>
      <div className="wrap head center">
        <div className="head-text">
          <div className="script rose">{s.catalogScript}</div>
          <h1>{s.allCards}</h1>
          <p>{s.catalogText}</p>
        </div>
        <Leine items={cards.map(c => hang(lang, c, c.colors.find(v => v.available) || c.colors[0])).slice(0, 7)} className="kleine" />
      </div>
      {categories.filter(c => cardsOf(c.id).length).map((c, i) => {
        const list = cardsOf(c.id);
        return (
          <section key={c.id} id={c.id} aria-labelledby={`${c.id}-titel`} className="wrap section">
            {i > 0 && <Divider />}
            <div className="section-head">
              <div className="section-title">
                <h2 id={`${c.id}-titel`}>{c.name[lang]}</h2>
                {c.season && <span className="pill">{s.season}</span>}
              </div>
              <div className="section-sub">{c.sub[lang]}</div>
            </div>
            <Grid cards={list.slice(0, per)} />
            {list.length > per && <div className="see-all"><a href={url.category(lang, c)}>{fill(s.seeAll, { n: list.length })} <Arrow /></a></div>}
          </section>
        );
      })}
      <div className="spacer" />
    </Shell>
  );
}

export function CardPage({ card }) {
  const { lang, t } = usePage();
  const s = t.shop;
  const cat = categories.find(c => c.id === card.category);
  const [i, setI] = useState(Math.max(0, card.colors.findIndex(v => v.available)));
  // ?color= from the hero or the clothesline: pick that colour (after hydration, the prerendered page shows the default).
  useEffect(() => {
    const j = card.colors.findIndex(v => v.color === new URLSearchParams(location.search).get('color'));
    if (j >= 0) setI(j);
  }, [card]);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [slide, setSlide] = useState(0);
  const [viewer, setViewer] = useState(-1);
  const gal = useRef(null);
  const v = card.colors[i];
  const name = card.name[lang];
  const colorName = s.colors[v.color];
  const slides = [
    { src: imageOf(v, lang), alt: fill(s.imgAlt, { name, color: colorName }) },
    ...card.photos.map(src => ({ src, alt: fill(s.photoAlt, { name }), photo: true })),
    site.inside && { src: site.inside, alt: s.insideAlt },
    site.envelope && { src: site.envelope, alt: s.envelopeAlt },
  ].filter(Boolean);
  const go = d => gal.current?.scrollTo({ left: (slide + d) * gal.current.clientWidth, behavior: 'smooth' });
  const pickColor = j => { setI(j); setAdded(false); setSlide(0); gal.current?.scrollTo({ left: 0 }); };
  const add = () => { cart.add({ card: card.id, color: v.color, lang: cardLang(v, lang) }, qty); setAdded(true); };
  const related = cardsOf(card.category).filter(c => c.id !== card.id).slice(0, 4);
  return (
    <Shell n={6}>
      <div className="wrap back"><a href={url.category(lang, cat)}><Chevron dir="left" size={16} />{cat.name[lang]}</a></div>
      <main className="wrap detail">
        <div className="gallery">
          <div className="gal" ref={gal} onScroll={e => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
            {slides.map((sl, k) => (
              <button key={k} type="button" className={sl.photo ? 'photo' : undefined} aria-label={fill(s.slideLabel, { i: k + 1, n: slides.length })} onClick={() => setViewer(k)}>
                <img src={sl.src} alt={sl.alt} width={sl.photo ? 720 : 603} height="900" loading={k ? 'lazy' : undefined} />
              </button>
            ))}
          </div>
          {slides.length > 1 && <>
            <button type="button" className="gal-arrow prev" aria-label={s.prev} onClick={() => go(-1)} disabled={slide === 0}><Chevron dir="left" size={20} /></button>
            <button type="button" className="gal-arrow next" aria-label={s.next} onClick={() => go(1)} disabled={slide === slides.length - 1}><Chevron size={20} /></button>
          </>}
          {slides.length > 1 && <div className="slide-dots" aria-hidden="true">{slides.map((_, k) => <span key={k} className={k === slide ? 'on' : ''} />)}</div>}
        </div>

        <div className="buy">
          <h1>{name}</h1>
          <div className="price">{eur(PRICE)} <span className="price-next">· {fill(s.nextCard, { price: eur(NEXT) })}</span></div>
          <div className="ship-note">{s.shipIncluded}</div>
          <p className="desc">{card.text[lang]}</p>
          {card.colors.length > 1 && (
            <fieldset className="colors">
              <legend>{s.color}: <span>{colorName}</span></legend>
              <div role="radiogroup" aria-label={s.color}>
                {card.colors.map((c, j) => (
                  <button key={c.color} type="button" role="radio" aria-checked={j === i} aria-label={s.colors[c.color]} title={s.colors[c.color]} onClick={() => pickColor(j)}>
                    <Dot color={c.color} size={24} />
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          <div className="buy-row">
            <div className="qty" role="group" aria-label={s.qty}>
              <button type="button" aria-label={s.less} onClick={() => setQty(Math.max(1, qty - 1))} disabled={qty <= 1}>−</button>
              <output aria-live="polite">{qty}</output>
              <button type="button" aria-label={s.more} onClick={() => setQty(Math.min(20, qty + 1))} disabled={qty >= 20}>+</button>
            </div>
            <button type="button" className="btn cta" onClick={add} disabled={!v.available}>
              <Bag size={20} width={1.6} /><span>{!v.available ? s.soldOut : added ? s.added : s.add}</span>
            </button>
          </div>
          <p className="note">{s.original}</p>
          <ul className="facts">
            {s.facts.map((f, k) => <li key={k}><span aria-hidden="true">{FACT_ICONS[k]}</span><span>{f}</span></li>)}
          </ul>
        </div>
      </main>

      {related.length > 0 && (
        <section aria-labelledby="dazu-titel" className="wrap section related">
          <Divider />
          <h2 id="dazu-titel">{s.related}</h2>
          <div className="section-sub">{cat.sub[lang]}</div>
          <Grid cards={related} />
        </section>
      )}
      {viewer >= 0 && <Viewer slides={slides} start={viewer} onClose={() => setViewer(-1)} />}
    </Shell>
  );
}

const icon = d => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8E2A3B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
const FACT_ICONS = [
  icon(<><rect x="6" y="3.5" width="12" height="17" rx="1.5" /><path d="M9 7.5h6M9 11h6" /></>),
  icon(<><path d="M12 5v15" /><path d="M12 5 4 7v13l8-2" /><path d="M12 5l8 2v13l-8-2" /></>),
  icon(<><path d="M14.5 4.5l5 5-8 8H6.5v-5z" /><path d="M4 20c1.5 0 2.5-1 2.5-2.5" /></>),
  icon(<><path d="M3 7h11v9H3z" /><path d="M14 10h4l3 3v3h-7" /><circle cx="7" cy="17.5" r="1.6" /><circle cx="17" cy="17.5" r="1.6" /></>),
];

function Viewer({ slides, start, onClose }) {
  const { t } = usePage();
  const s = t.shop;
  const [k, setK] = useState(start);
  const n = slides.length;
  const closeRef = useRef(null);
  useEffect(() => {
    const back = document.activeElement;
    closeRef.current?.focus();
    const onKey = e => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') setK(x => (x - 1 + n) % n);
      if (e.key === 'ArrowRight') setK(x => (x + 1) % n);
    };
    addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', onKey); document.body.style.overflow = ''; back?.focus(); };
  }, [n, onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={s.viewer} className="viewer">
      <div className="viewer-top">
        <span>{k + 1} / {n}</span>
        <button type="button" ref={closeRef} onClick={onClose} aria-label={s.viewerClose}><Close /></button>
      </div>
      <div className="viewer-img"><img src={slides[k].src} alt={slides[k].alt} /></div>
      {n > 1 && (
        <div className="viewer-nav">
          <button type="button" onClick={() => setK((k - 1 + n) % n)} aria-label={s.prev}><Chevron dir="left" size={20} /></button>
          <button type="button" onClick={() => setK((k + 1) % n)} aria-label={s.next}><Chevron size={20} /></button>
        </div>
      )}
    </div>
  );
}

// Cart lines whose card or colour no longer exists (or is sold out) are dropped.
const valid = i => {
  const c = cardById(i.card);
  const v = c?.colors.find(x => x.color === i.color);
  return v?.available && langs.includes(i.lang) && Number.isInteger(i.qty) && i.qty > 0;
};

export function CartPage() {
  const { lang, t } = usePage();
  const s = t.shop;
  const all = useCart();
  const items = all.filter(valid);
  const [state, setState] = useState('idle');
  useEffect(() => { if (items.length !== all.length) cart.keep(valid); }, [items.length, all.length]);
  const n = countOf(items);
  const checkout = async () => {
    setState('busy');
    try {
      const r = await fetch('/api/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang, items: items.map(({ card, color, lang: l, qty }) => ({ card, color, lang: l, qty })) }),
      });
      const { url: to } = await r.json();
      if (!r.ok || !to) throw new Error();
      location.href = to;
    } catch {
      setState('error');
    }
  };
  return (
    <Shell n={7}>
      <main className={n === 0 ? 'cart is-empty' : 'cart'}>
        <div className="cart-head">
          <h1>{s.cartTitle}</h1>
          {n > 0 && <div className="cart-count">{countLabel(s, n)}</div>}
        </div>
        {n === 0 ? (
          <div className="empty">
            <Fan imgs={cards.slice(0, 3).map(c => firstImage(c, lang))} />
            <div className="script wine">{s.empty}</div>
            <p>{s.emptyText}</p>
            <a href={url.catalog(lang)} className="btn">{s.heroCta}</a>
          </div>
        ) : (
          <div className="cart-grid">
            <ul className="box lines">
              {items.map(i => {
                const c = cardById(i.card);
                const v = colorOf(c, i.color);
                const href = url.card(lang, c);
                return (
                  <li key={`${i.card}-${i.color}-${i.lang}`} className="line">
                    <a href={href} tabIndex={-1} className="line-img"><img src={v.image[i.lang] || v.image.de} alt={`${c.name[lang]}, ${s.colors[i.color]}`} width="86" height="128" /></a>
                    <div className="line-body">
                      <div className="line-top">
                        <a href={href} className="line-name">{c.name[lang]}</a>
                        <button type="button" className="del" aria-label={fill(s.remove, { name: c.name[lang] })} onClick={() => cart.setQty(i, 0)}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16" /><path d="M9.5 7V4.5h5V7" /><path d="M6.5 7l1 13h9l1-13" /><path d="M10.5 11v5.5M13.5 11v5.5" /></svg>
                          <span className="del-text">{s.removeTitle}</span>
                        </button>
                      </div>
                      <div className="line-meta"><Dot color={i.color} size={10} />{s.colors[i.color]}{i.lang !== lang && ` · ${i.lang.toUpperCase()}`}<span>· {fill(s.perCard, { price: eur(PRICE) })}</span></div>
                      <div className="line-bottom">
                        <div className="qty small" role="group" aria-label={s.qty}>
                          <button type="button" aria-label={s.less} onClick={() => cart.setQty(i, i.qty - 1)}>−</button>
                          <output>{i.qty}</output>
                          <button type="button" aria-label={s.more} onClick={() => cart.setQty(i, Math.min(20, i.qty + 1))} disabled={i.qty >= 20}>+</button>
                        </div>
                        <div className="line-total">{eur(i.qty * PRICE)}</div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="cart-side">
              <dl className="box sum">
                <div><dt>{s.subtotal}</dt><dd>{eur(n * PRICE)}</dd></div>
                {n > 1 && <div><dt>{s.bundle}</dt><dd>− {eur(n * PRICE - total(n))}</dd></div>}
                <div><dt>{s.shipping}</dt><dd>{s.included}</dd></div>
                <div className="sum-total"><dt>{s.total}</dt><dd>{eur(total(n))}</dd></div>
              </dl>
              <button type="button" className="btn cta wide" onClick={checkout} disabled={state === 'busy'}>
                {state === 'busy' ? s.busy : <>{s.checkout} <Arrow /></>}
              </button>
              {state === 'error' && <p className="error" role="alert">{s.error}</p>}
              <p className="note">{s.codeNote}</p>
              <div className="center"><a href={url.catalog(lang)} className="text-link">{s.continueShopping}</a></div>
            </div>
          </div>
        )}
      </main>
    </Shell>
  );
}

export function Ordered() {
  const { lang, t } = usePage();
  const s = t.shop;
  useEffect(() => { if (new URLSearchParams(location.search).has('session_id')) cart.clear(); }, []);
  return (
    <Shell n={5}>
      <main className="cart center ordered">
        <h1>{s.orderedTitle}</h1>
        <p className="ordered-text">{s.orderedText}</p>
        <a href={url.home(lang)} className="btn">{s.toHome}</a>
      </main>
    </Shell>
  );
}

