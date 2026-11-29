import { useEffect, useRef, useState } from 'react';
import { Heart } from '../components.jsx';
import { asset } from '../data.js';
import { texts, langs, langPath } from '../locales/index.js';

// Only these photos appear on the cover page; files live in public/cover/, names in src/locales/*.json.
const photos = [1, 8, 3, 9, 4, 5, 10, 6, 7, 11];
// Cards with lettering painted again per language, in public/cover/<lang>/; all others show the German card.
const painted = { fr: [1, 3, 8], it: [1, 3, 8], en: [1, 3, 8] };
const dir = (id, lang) => (painted[lang]?.includes(id) ? `cover/${lang}/` : 'cover/');
const photo = (id, lang) => asset(`${dir(id, lang)}${id}.jpg`);
// Small WebP versions for the page; the JPGs stay only as fallback and for the share image.
const srcSet = (id, lang) => [160, 220, 260, 320, 390, 460].map(w => `${asset(`${dir(id, lang)}${id}-${w}.webp`)} ${w}w`).join(', ');

// Bordeaux Christmas card in the middle, "jemand fehlt" beside it.
const fan = [1, 8, 5, 9, 7];

// The offer as a note circled by hand: two loose pencil loops, the number in script, a small painted heart.
function Offer({ t }) {
  return (
    <div className="offer" aria-hidden="true">
      <svg className="offer-loops" viewBox="0 0 300 180" fill="none" strokeLinecap="round">
        <ellipse cx="150" cy="90" rx="128" ry="68" fill="#FAF6F0" opacity=".88" />
        <path d="M150 14C228 10 290 42 288 92 286 140 214 168 142 166 70 164 12 138 14 90 16 46 74 18 160 16 196 15 226 22 248 34" stroke="#B9706A" strokeWidth="2" opacity=".85" />
        <path d="M138 22C214 16 280 48 280 94 280 136 210 160 140 158 72 156 22 130 24 88 26 52 80 26 150 24" stroke="#8E2A3B" strokeWidth="1.2" opacity=".55" />
      </svg>
      <span className="offer-num">-10%</span>
      <span className="offer-sub">{t.offerSub}</span>
      <svg className="offer-heart" viewBox="0 0 40 36">
        <path d="M20 34C8 25 2 18 3 10 4 4 10 1 15 3 18 4 19 6 20 8 21 6 23 4 26 3 31 1 37 4 37 11 37 18 31 25 20 34Z" fill="#B44A5C" opacity=".85" />
        <path d="M20 34C8 25 2 18 3 10 4 4 10 1 15 3 18 4 19 6 20 8" fill="none" stroke="#8E2A3B" strokeWidth="1.2" opacity=".5" />
      </svg>
    </div>
  );
}

// Brevo: Kontakte → Formulare → Teilen → "action"-URL aus dem HTML-Code.
// One form per language, so the confirmation mail and the thank-you page (/fr/merci, /it/grazie, /en/thank-you) match the visitor's language.
const BREVO_URL = {
  de: 'https://9ce1b378.sibforms.com/serve/MUIFAPdWeGwf3CLCvwCVGB6LUhUnVPDqJN_mNO6mAFdKcC1SV-AvsVzJqDcrrcKBkNYxhhZ5aPbLC8nualp3GmkhTD7qCzPRd-oAgWWgRXAkRqTYjKS0Q8pEfcCG7jwOdypc1bs7_7Bm17utcevdlS50bW-IfAaXEGvjC5WdG8xgNhzmPZgkfzprox_NvxerLDNFRlRx_-9qau1uGQ==',
  fr: 'https://9ce1b378.sibforms.com/serve/MUIFAJA9PH2ybdJbhMe3Lho_eVcfhcTRXUlsMZplf6uZCmuhJEWvoqcAPJxkDzxSbqOgQ7mNilC3ebfUofwkuZMdIHX_5ReHnOirwojTdwCklGs1FkfbDQKq7VwzppyVsvjbB7QwtVgR0P8TpFCn6J0uN5wb3iAg00av_Lg_PHRUi5diu0yNI_lOTq941AAq0VjmBN02NmyJhL_3Vg==',
  it: 'https://9ce1b378.sibforms.com/serve/MUIFAEE8hOdtZQAf4103a-mkO9_PGG4933GATHX5_ltCiLMXmX4pFMsoyS5Iv4pLiEm36rUPh8ZDcdia12TzSFGMSAvm23WtVIokN336HjmoTNutCTOGWxtpe13zbNBUQmxs95jLGaHAYr1t1hyoyPBo6TEM4SrUpaZd_39V5Y87Q4ddINvbFeW4dcpLGOrIxLa9dhaIk0hvfvMykw==',
  en: 'https://9ce1b378.sibforms.com/serve/MUIFACrVjJfy0IJuCfK1trSQxwMDdFVI37fhs8YmfTpd9A-nq3gE1jTaJHQQhhVOYQ3CiG4KOFdInCBBl24OJ21ZrvUrltIyFCE7fT5W_15wB7_qKwUgUyH0d9FQbmcPlxk6LlSvmrZ8uZLyz8nbXyhLnPRpwVlbibHKymGExv8X08K2SGeEAC_yjjeDlmRijdEjUiDMn5JUEqIGtg==',
};

// Opens the connection to Brevo while the visitor fills in the form, so sending skips the DNS and TLS round trips
// that make a cold request take a second or two on mobile. Re-added on each call: browsers drop unused preconnects after ~10 s.
function warmUp() {
  document.head.querySelector('link[data-brevo]')?.remove();
  const link = Object.assign(document.createElement('link'), { rel: 'preconnect', href: new URL(BREVO_URL.de).origin, crossOrigin: 'anonymous' });
  link.dataset.brevo = '';
  document.head.append(link);
}

// The typed address survives a language switch or reload in this tab only (sessionStorage): never in the URL, never sent anywhere.
// Storage can be blocked (private mode, strict settings), so every access is guarded and the form works without it.
const DRAFT = 'signup-email';
const saveDraft = value => { try { value ? sessionStorage.setItem(DRAFT, value) : sessionStorage.removeItem(DRAFT); } catch {} };
const loadDraft = () => { try { return sessionStorage.getItem(DRAFT) || ''; } catch { return ''; } };

function Signup({ t, lang }) {
  const [state, setState] = useState('idle'); // idle | sending | sent | error
  // Own validation messages: iOS Safari blocks an invalid submit but shows no hint at all.
  const [hint, setHint] = useState(null); // null | 'email' | 'consent'
  // Time trap: people need a few seconds to type an address, bots submit right after load.
  const shownAt = useRef(Date.now());
  const email = useRef(null);
  // After hydration, so the prerendered HTML and the first client render stay identical.
  useEffect(() => { const draft = loadDraft(); if (draft && !email.current.value) email.current.value = draft; }, []);

  async function submit(e) {
    e.preventDefault();
    const form = e.target;
    if (!form.EMAIL.checkValidity()) { setHint('email'); form.EMAIL.focus(); return; }
    if (!form.consent.checked) { setHint('consent'); return; }
    setHint(null);
    // Bots get the normal thank-you but nothing is sent to Brevo: too fast, or the hidden honeypot is filled.
    if (Date.now() - shownAt.current < 3000 || form.email_address_check.value) { setState('sent'); return; }
    setState('sending');
    try {
      // shortcut: no-cors hides Brevo's answer, so a rejected address still shows "Danke"; Brevo's DOI mail is the real check.
      await fetch(BREVO_URL[lang], { method: 'POST', mode: 'no-cors', body: new FormData(form) });
      saveDraft('');
      setState('sent');
    } catch {
      setState('error');
    }
  }

  if (state === 'sent') return (
    <div className="signup-done" role="status">
      <div className="script script-lg">{t.thanks} <Heart filled /></div>
      <p>{t.thanksText}</p>
    </div>
  );

  return (
    <form className="signup" onSubmit={submit} noValidate>
      {/* Brevo's honeypot: bots fill it, Brevo drops those sign-ups. */}
      <input type="text" name="email_address_check" defaultValue="" hidden tabIndex={-1} autoComplete="off" />
      <input type="hidden" name="locale" value={lang} />
      {state === 'error' && <p className="form-hint" role="alert">{t.error}</p>}
      <div className={hint === 'email' ? 'signup-row is-invalid' : 'signup-row'}>
        <label className="sr-only" htmlFor="email">{t.emailLabel}</label>
        <input id="email" name="EMAIL" type="email" placeholder={t.placeholder} autoComplete="email" required ref={email}
          aria-invalid={hint === 'email'} aria-describedby={hint === 'email' ? 'hint' : undefined} onFocus={warmUp}
          onInput={e => { saveDraft(e.target.value); if (hint === 'email') setHint(null); }} />
        <button className="btn" type="submit" disabled={state === 'sending'} aria-busy={state === 'sending'}>{t.button}</button>
      </div>
      {hint === 'email' && <p className="form-hint" id="hint" role="alert">{t.emailHint}</p>}
      <label className={hint === 'consent' ? 'consent is-invalid' : 'consent'}>
        <input type="checkbox" name="consent" required aria-invalid={hint === 'consent'} aria-describedby={hint === 'consent' ? 'hint' : undefined}
          onChange={() => { warmUp(); if (hint === 'consent') setHint(null); }} />
        <span>{t.consentA}<a href={asset(langPath(lang) + t.pages.privacy)}>{t.consentLink}</a>{t.consentB}</span>
      </label>
      {hint === 'consent' && <p className="form-hint" id="hint" role="alert">{t.consentHint}</p>}
    </form>
  );
}

// Native <details>: opens and links work before the JavaScript has loaded; the effect only adds closing on outside click and Escape.
function LangSwitch({ lang }) {
  const menu = useRef(null);
  useEffect(() => {
    const close = e => { if (e.key === 'Escape' || (e.type === 'click' && !menu.current.contains(e.target))) menu.current.open = false; };
    document.addEventListener('click', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('click', close); document.removeEventListener('keydown', close); };
  }, []);
  const t = texts[lang];
  return (
    <details className="lang-switch" ref={menu}>
      <summary aria-label={`${t.langLabel}: ${t.langName}`}>
        {lang.toUpperCase()}
        <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.8 5 6.6 8 3.8" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </summary>
      <ul>
        {langs.map(l => (
          <li key={l}>
            <a href={asset(langPath(l))} hrefLang={l} lang={l} aria-current={l === lang ? 'page' : undefined}>{texts[l].langName}</a>
          </li>
        ))}
      </ul>
    </details>
  );
}

export default function Cover({ lang = 'de' }) {
  const t = texts[lang];
  return (
    <>
      <div className="grain" aria-hidden="true" />
      <header className="cover-top">
        <div className="brand">
          <img className="logo" src={asset('logo-88.png')} srcSet={`${asset('logo-88.png')} 2x, ${asset('logo-132.png')} 3x, ${asset('logo-176.png')} 4x`} width="44" height="39" alt="" />
          <span className="brand-text">
            <span className="brand-name">sweetaquarell</span>
            <span className="brand-sub">{t.brandSub}</span>
          </span>
        </div>
        <LangSwitch lang={lang} />
      </header>

      <main>
        <section className="cover-hero">
          <div className="blot blot-rose" aria-hidden="true" />
          <div className="fan-wrap">
            <div className="fan" aria-hidden="true">
              {fan.map((id, i) => (
                <img key={id} src={photo(id, lang)} srcSet={srcSet(id, lang)} sizes="(min-width: 1120px) 220px, 150px" width="460" height="690" alt=""
                  fetchpriority={i === 2 ? 'high' : 'auto'} decoding="async" style={{ '--i': i - 2, '--d': Math.abs(i - 2), zIndex: 5 - Math.abs(i - 2) }} />
              ))}
            </div>
            <Offer t={t} />
            <div className="blot blot-rose blot-rose-low" aria-hidden="true" />
          </div>
          <div className="cover-text">
            <div className="script">{t.byLaura}</div>
            <h1>{t.h1} <span className="h1-accent">{t.h1Accent}</span></h1>
            <p>{t.introA}<br className="br-desk" /> {t.introB}</p>
            <p className="offer-note">{t.offerNoteA}<br className="br-mobile" /> <strong>{t.offerNoteB}</strong></p>
            <Signup t={t} lang={lang} />
          </div>
        </section>

        <section className="cover-strip" aria-label={t.stripLabel}>
          <div className="script">{t.stripScript}</div>
          <div className="marquee">
            <div className="marquee-track">
              {/* 4 copies: 7 photos alone would leave a gap on wide screens; -50% scroll stays seamless. */}
              {[...photos, ...photos, ...photos, ...photos].map((id, i) => (
                <img key={i} src={photo(id, lang)} srcSet={srcSet(id, lang)} sizes="(min-width: 900px) 150px, 104px" width="320" height="480" alt={i < photos.length ? t.cards[id] : ''} aria-hidden={i >= photos.length} loading="lazy" decoding="async" />
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="cover-legal">
        <nav aria-label={t.legalNav}>
          <a href={asset(langPath(lang) + t.pages.privacy)}>{t.privacy}</a>
          <a href={asset(langPath(lang) + t.pages.imprint)}>{t.imprint}</a>
        </nav>
      </footer>
    </>
  );
}
