import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { categories, firstImage, COLORS, url } from './catalog.js';
import { useCart, countOf } from './cart.js';
import { PRICE, eur } from './price.js';

// lang, t (texts of that language), active (menu entry) and alt (this page in the other languages).
export const Page = createContext(null);
export const usePage = () => useContext(Page);
export const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k]);
export const countLabel = (s, n) => (n === 1 ? s.one : fill(s.many, { n }));

const LANG_NAMES = { de: 'Deutsch', fr: 'Français', it: 'Italiano', en: 'English' };

export const Arrow = ({ dir = 'right', size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={dir === 'down' ? 'M8 3v10M3.5 8.5 8 13l4.5-4.5' : 'M3 8h10M8.5 3.5 13 8l-4.5 4.5'} />
  </svg>
);
const Chevron = ({ dir = 'right', size = 22, color = 'currentColor', style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style}>
    <path d={{ right: 'm9 5 7 7-7 7', left: 'M15 5l-7 7 7 7', down: 'm6 9 6 6 6-6', up: 'm6 15 6-6 6 6' }[dir]} />
  </svg>
);
export const Bag = ({ size = 24, width = 1.4 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5.5 8.5h13l-1 11.5h-11z" /><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" />
  </svg>
);
export const Close = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
);
export { Chevron };

export const Dot = ({ color, size = 12 }) => <span className="dot" style={{ width: size, height: size, background: COLORS[color] }} />;
export const Divider = () => <div className="divider" aria-hidden="true"><span /><i /><span /></div>;

// Watercolour blots behind the page; the pattern depends only on the page number, as in the prototype.
function rng(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function Wash({ n, count = 9 }) {
  const r = rng(n * 977 + 31);
  const third = n % 3 === 0;
  let side = third ? 'left' : 'right';
  let y = third ? 40 : n % 2 === 0 ? 560 + Math.round(r() * 160) : 88;
  const blots = [];
  for (let i = 0; i < count; i++) {
    const first = i === 0 && n % 2 === 1 && !third;
    const w = first ? 460 : Math.round(380 + r() * 160);
    const h = first ? 400 : Math.round(w * (0.8 + r() * 0.14));
    if (!first) r(); // the old edge-bleed draw: kept so sizes and heights stay as they were
    const a = first ? 0.7 : 0.52 + r() * 0.18;
    blots.push(<div key={i} className={i === 0 ? 'blot blot-hero' : 'blot'} style={{
      // centre on the content edge (.wrap: 1120px wide, 22px padding), shifted inwards by --blot-in on desktop
      top: y, [side]: `calc(max(0px, (100% - 1120px) / 2) + var(--blot-in) + ${22 - w / 2}px)`, width: w, height: h,
      background: `radial-gradient(closest-side,rgba(217,165,160,${a.toFixed(2)}) 0%,rgba(217,165,160,${(a * 0.68).toFixed(2)}) 35%,rgba(217,165,160,${(a * 0.26).toFixed(2)}) 70%,rgba(217,165,160,0) 100%)`,
    }} />);
    y += (third ? 1000 : 780) + Math.round(r() * 420);
    side = side === 'left' ? 'right' : 'left';
  }
  return <div className="wash" aria-hidden="true">{blots}</div>;
}

// Cards pegged to a sagging string. Card i hangs at x = t on the curve y = 30 + 240·t·(1−t), the same curve the string draws.
const TILT = [-4, 3, -2, 4, -3, 2, -4, 3, -2];
// A card touched by the pointer swings on its peg; the class goes again when the swing is over.
const nudge = e => {
  const img = e.currentTarget.lastChild;
  if (img.classList.contains('nudge')) return;
  img.classList.add('nudge');
  img.addEventListener('animationend', () => img.classList.remove('nudge'), { once: true });
};
// spread: the cards fill the whole string (home page); otherwise they keep to its middle 80 %.
export function Leine({ items, className, spread }) {
  const n = items.length;
  const w = spread ? 7.8 : n === 1 ? 22 : Math.min(19, 84 / n);
  return (
    <div className={className} aria-hidden="true">
      <svg viewBox="0 0 100 120" preserveAspectRatio="none"><path className="string" d="M0 30 Q 50 150 100 30" /></svg>
      {items.map(({ src, href }, i) => {
        const t = spread ? (i + 0.5) / n : n === 1 ? 0.5 : 0.1 + 0.8 * i / (n - 1);
        return (
          <a key={i} href={href} tabIndex={-1} className="peg" onMouseEnter={nudge} style={{ '--p': (4 * t * (1 - t)).toFixed(3), left: `${(t * 100 - w / 2).toFixed(2)}%`, top: `${(26 + 240 * t * (1 - t)).toFixed(1)}px`, width: `${w.toFixed(2)}%`, '--r': `${TILT[i % 9]}deg`, '--d': `${(-i * 0.9).toFixed(1)}s`, '--sw': `${6 + (i % 3)}s`, '--k': String(i) }}>
            <img src={src} alt="" width="603" height="900" loading="lazy" decoding="async" />
          </a>
        );
      })}
    </div>
  );
}

function Logo({ sub }) {
  const { lang, t } = usePage();
  return (
    <a href={url.home(lang)} className="logo" aria-label={sub ? t.shop.homeLabel : undefined}>
      <img src="/logo-88.png" srcSet="/logo-88.png 1x, /logo-176.png 2x" width="38" height="34" alt="" />
      <span>
        <span className="logo-name">sweetaquarell</span>
        {sub && <span className="logo-sub">{t.brandSub}</span>}
      </span>
    </a>
  );
}

export function Header() {
  const { lang, t, active } = usePage();
  const s = t.shop;
  const n = countOf(useCart());
  const [open, setOpen] = useState(false);
  const cur = k => (active === k ? 'page' : undefined);
  return (
    <header className="header">
      <div className="header-start">
        <button type="button" className="icon-btn" aria-label={s.menuOpen} aria-expanded={open} onClick={() => setOpen(true)}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h11M4 17h16" /></svg>
        </button>
      </div>
      <Logo sub />
      {/* Wide screens only: the menu's links in one row; phones use the menu. */}
      <nav className="desk-nav" aria-label={s.menuLabel}>
        <a href={url.home(lang)} aria-current={cur('home')}>{s.home}</a>
        {categories.map(c => <a key={c.id} href={url.category(lang, c)} aria-current={cur(c.id)}>{c.name[lang]}</a>)}
        <a href={url.catalog(lang)} aria-current={cur('all')}>{s.allCards}</a>
        <a href={`${url.home(lang)}#laura`}>{s.aboutLaura}</a>
      </nav>
      <div className="header-end">
        <LangSwitch />
        <a href={url.cart(lang)} className="icon-btn cart-link" aria-label={fill(s.cartLabel, { n: countLabel(s, n) })} aria-current={cur('cart')}>
          <Bag />
          <span className="cart-label" aria-hidden="true">{s.cartTitle}</span>
          {n > 0 && <span className="badge">{n}</span>}
        </a>
      </div>
      {open && <Menu count={n} onClose={() => setOpen(false)} />}
    </header>
  );
}

// Same dropdown as the coming-soon page. Native <details>: opens and links work before the JavaScript has loaded;
// the effect only adds closing on outside click and Escape.
function LangSwitch() {
  const { lang, t, alt } = usePage();
  const menu = useRef(null);
  useEffect(() => {
    const close = e => { if (e.key === 'Escape' || (e.type === 'click' && !menu.current.contains(e.target))) menu.current.open = false; };
    document.addEventListener('click', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('click', close); document.removeEventListener('keydown', close); };
  }, []);
  return (
    <details className="lang-switch" ref={menu}>
      <summary aria-label={`${t.langLabel}: ${LANG_NAMES[lang]}`}>
        {LANG_NAMES[lang]}
        <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.8 5 6.6 8 3.8" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </summary>
      <ul>
        {Object.entries(LANG_NAMES).map(([code, name]) => (
          <li key={code}><a href={alt[code]} hrefLang={code} lang={code} aria-current={code === lang ? 'page' : undefined}>{name}</a></li>
        ))}
      </ul>
    </details>
  );
}

function Menu({ count, onClose }) {
  const { lang, t, active, alt } = usePage();
  const s = t.shop;
  const inCards = active === 'all' || categories.some(c => c.id === active);
  const [open, setOpen] = useState(inCards);
  const closeRef = useRef(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = e => e.key === 'Escape' && onClose();
    addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose]);
  const subs = [
    ...categories.map(c => ({ key: c.id, name: c.name[lang], href: url.category(lang, c), season: c.season })),
    { key: 'all', name: s.allCards, href: url.catalog(lang) },
  ];
  const Item = ({ k, href, children }) => (
    <li className="menu-item">
      <a href={href} aria-current={active === k ? 'page' : undefined} onClick={onClose}>
        <span className={active === k ? 'on' : ''}>{children}</span>
        <Chevron />
      </a>
    </li>
  );
  return (
    <nav className="menu" aria-label={s.menuLabel}>
      <div className="menu-top">
        <div>
          <Logo />
          <button type="button" ref={closeRef} className="icon-btn big" aria-label={s.menuClose} onClick={onClose}><Close /></button>
        </div>
      </div>
      <div className="menu-body">
        <ul>
          <Item k="home" href={url.home(lang)}>{s.home}</Item>
          <li className="menu-item">
            <button type="button" className={inCards ? 'on' : ''} aria-expanded={open} aria-controls="menu-karten" onClick={() => setOpen(!open)}>
              <span>{s.cards}</span>
              <Chevron dir="down" style={{ transition: 'transform .25s', transform: open ? 'rotate(180deg)' : 'none' }} />
            </button>
            {open && (
              <ul id="menu-karten" className="menu-sub">
                {subs.map(c => (
                  <li key={c.key}>
                    <a href={c.href} aria-current={active === c.key ? 'page' : undefined} onClick={onClose}>
                      <span><span className={active === c.key ? 'on' : ''}>{c.name}</span>{c.season && <span className="menu-season">{s.season}</span>}</span>
                      <Chevron size={18} color="#7A6B63" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </li>
          <Item k="laura" href={`${url.home(lang)}#laura`}>{s.aboutLaura}</Item>
        </ul>
        <a href={url.cart(lang)} className="btn menu-cart"><Bag size={22} width={1.6} />{s.toCart}<span>· {countLabel(s, count)}</span></a>
        <div role="group" aria-label={t.langLabel} className="menu-langs">
          {Object.entries(LANG_NAMES).map(([code, name]) => (
            <a key={code} href={alt[code]} lang={code} hrefLang={code} aria-current={code === lang ? 'true' : undefined}>{name}</a>
          ))}
        </div>
      </div>
    </nav>
  );
}

export function Footer() {
  const { lang, t } = usePage();
  const s = t.shop;
  return (
    <footer className="footer">
      <div className="footer-main">
        <div className="footer-brand">
          <div className="footer-logo"><img src="/logo-88.png" srcSet="/logo-88.png 1x, /logo-176.png 2x" width="36" height="32" alt="" /><span>sweetaquarell</span>
            <a href="https://www.instagram.com/sweetaquarell/" className="footer-insta" target="_blank" rel="noopener" aria-label="Instagram">
              <svg width="26" height="26" viewBox="0 0 640 640" fill="currentColor" aria-hidden="true"><path d="M320.3 205C256.8 204.8 205.2 256.2 205 319.7C204.8 383.2 256.2 434.8 319.7 435C383.2 435.2 434.8 383.8 435 320.3C435.2 256.8 383.8 205.2 320.3 205zM319.7 245.4C360.9 245.2 394.4 278.5 394.6 319.7C394.8 360.9 361.5 394.4 320.3 394.6C279.1 394.8 245.6 361.5 245.4 320.3C245.2 279.1 278.5 245.6 319.7 245.4zM413.1 200.3C413.1 185.5 425.1 173.5 439.9 173.5C454.7 173.5 466.7 185.5 466.7 200.3C466.7 215.1 454.7 227.1 439.9 227.1C425.1 227.1 413.1 215.1 413.1 200.3zM542.8 227.5C541.1 191.6 532.9 159.8 506.6 133.6C480.4 107.4 448.6 99.2 412.7 97.4C375.7 95.3 264.8 95.3 227.8 97.4C192 99.1 160.2 107.3 133.9 133.5C107.6 159.7 99.5 191.5 97.7 227.4C95.6 264.4 95.6 375.3 97.7 412.3C99.4 448.2 107.6 480 133.9 506.2C160.2 532.4 191.9 540.6 227.8 542.4C264.8 544.5 375.7 544.5 412.7 542.4C448.6 540.7 480.4 532.5 506.6 506.2C532.8 480 541 448.2 542.8 412.3C544.9 375.3 544.9 264.5 542.8 227.5zM495 452C487.2 471.6 472.1 486.7 452.4 494.6C422.9 506.3 352.9 503.6 320.3 503.6C287.7 503.6 217.6 506.2 188.2 494.6C168.6 486.8 153.5 471.7 145.6 452C133.9 422.5 136.6 352.5 136.6 319.9C136.6 287.3 134 217.2 145.6 187.8C153.4 168.2 168.5 153.1 188.2 145.2C217.7 133.5 287.7 136.2 320.3 136.2C352.9 136.2 423 133.6 452.4 145.2C472 153 487.1 168.1 495 187.8C506.7 217.3 504 287.3 504 319.9C504 352.5 506.7 422.6 495 452z" /></svg>
            </a>
          </div>
          <div className="script wine">{s.catalogScript}</div>
          <div className="small">{s.tagline}</div>
          <a href="mailto:info@sweetaquarell.ch" className="small">info@sweetaquarell.ch</a>
        </div>
        <nav aria-label={s.cards}>
          <div className="eyebrow">{s.cards}</div>
          <a href={url.catalog(lang)}>{s.allCards}</a>
          {categories.map(c => <a key={c.id} href={url.category(lang, c)}>{c.name[lang]}</a>)}
        </nav>
        <nav aria-label={s.service}>
          <div className="eyebrow">{s.service}</div>
          <a href={`${url.terms(lang)}#versand`}>{s.shippingReturns}</a>
          <a href="mailto:info@sweetaquarell.ch">{s.contact}</a>
          <a href={url.terms(lang)}>{s.terms}</a>
        </nav>
      </div>
      <div className="footer-legal">
        <a href={url.privacy(lang)}>{t.privacy}</a>
        <a href={url.imprint(lang)}>{t.imprint}</a>
      </div>
    </footer>
  );
}

// One card in a grid: picture, name, colour dots and price.
export function Tile({ card }) {
  const { lang, t } = usePage();
  const s = t.shop;
  const many = card.colors.length > 1;
  const label = fill(s.tileLabel, { name: card.name[lang], colors: card.colors.map(v => s.colors[v.color]).join(', '), price: eur(PRICE) });
  return (
    <a href={url.card(lang, card)} className="tile" aria-label={label}>
      <div className="tile-img">
        <img src={firstImage(card, lang)} alt="" loading="lazy" width="603" height="900" />
        {many && <span className="tile-count">{fill(s.colorCount, { n: card.colors.length })}</span>}
      </div>
      <div className="tile-body">
        <span className="tile-name">{card.name[lang]}</span>
        <span className="tile-dots" aria-hidden="true">{card.colors.map(v => <Dot key={v.color} color={v.color} />)}</span>
        <span className="tile-price">{eur(PRICE)} <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="#8E2A3B" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M8.5 3.5 13 8l-4.5 4.5" /></svg></span>
      </div>
    </a>
  );
}

export const Grid = ({ cards }) => <div className="grid">{cards.map(c => <Tile key={c.id} card={c} />)}</div>;

