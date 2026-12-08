// Newsletter sign-up, as on the coming-soon page: posts straight to Brevo's form, Brevo sends the confirmation mail (double opt-in).
import { useRef, useState } from 'react';
import { url } from './catalog.js';
import { usePage } from './ui.jsx';

// Brevo: Kontakte → Formulare → Teilen → "action"-URL aus dem HTML-Code. One form per language, so the confirmation mail matches.
const BREVO_URL = {
  de: 'https://9ce1b378.sibforms.com/serve/MUIFAPdWeGwf3CLCvwCVGB6LUhUnVPDqJN_mNO6mAFdKcC1SV-AvsVzJqDcrrcKBkNYxhhZ5aPbLC8nualp3GmkhTD7qCzPRd-oAgWWgRXAkRqTYjKS0Q8pEfcCG7jwOdypc1bs7_7Bm17utcevdlS50bW-IfAaXEGvjC5WdG8xgNhzmPZgkfzprox_NvxerLDNFRlRx_-9qau1uGQ==',
  fr: 'https://9ce1b378.sibforms.com/serve/MUIFAJA9PH2ybdJbhMe3Lho_eVcfhcTRXUlsMZplf6uZCmuhJEWvoqcAPJxkDzxSbqOgQ7mNilC3ebfUofwkuZMdIHX_5ReHnOirwojTdwCklGs1FkfbDQKq7VwzppyVsvjbB7QwtVgR0P8TpFCn6J0uN5wb3iAg00av_Lg_PHRUi5diu0yNI_lOTq941AAq0VjmBN02NmyJhL_3Vg==',
  it: 'https://9ce1b378.sibforms.com/serve/MUIFAEE8hOdtZQAf4103a-mkO9_PGG4933GATHX5_ltCiLMXmX4pFMsoyS5Iv4pLiEm36rUPh8ZDcdia12TzSFGMSAvm23WtVIokN336HjmoTNutCTOGWxtpe13zbNBUQmxs95jLGaHAYr1t1hyoyPBo6TEM4SrUpaZd_39V5Y87Q4ddINvbFeW4dcpLGOrIxLa9dhaIk0hvfvMykw==',
  en: 'https://9ce1b378.sibforms.com/serve/MUIFACrVjJfy0IJuCfK1trSQxwMDdFVI37fhs8YmfTpd9A-nq3gE1jTaJHQQhhVOYQ3CiG4KOFdInCBBl24OJ21ZrvUrltIyFCE7fT5W_15wB7_qKwUgUyH0d9FQbmcPlxk6LlSvmrZ8uZLyz8nbXyhLnPRpwVlbibHKymGExv8X08K2SGeEAC_yjjeDlmRijdEjUiDMn5JUEqIGtg==',
};

export function Signup() {
  const { lang, t } = usePage();
  const s = t.shop;
  const [state, setState] = useState('idle'); // idle | sending | sent | error
  // Own messages: iOS Safari blocks an invalid submit but shows no hint at all.
  const [hint, setHint] = useState(null); // null | 'email' | 'consent'
  // Time trap: people need a few seconds to type an address, bots submit right after load.
  const shownAt = useRef(Date.now());

  async function submit(e) {
    e.preventDefault();
    const form = e.target;
    if (!form.EMAIL.checkValidity()) { setHint('email'); form.EMAIL.focus(); return; }
    if (!form.consent.checked) { setHint('consent'); return; }
    setHint(null);
    // Bots get the normal thank-you but nothing is sent: too fast, or the hidden honeypot is filled.
    if (Date.now() - shownAt.current < 3000 || form.email_address_check.value) { setState('sent'); return; }
    setState('sending');
    try {
      // shortcut: no-cors hides Brevo's answer, so a rejected address still shows "Danke"; Brevo's confirmation mail is the real check.
      await fetch(BREVO_URL[lang], { method: 'POST', mode: 'no-cors', body: new FormData(form) });
      setState('sent');
    } catch {
      setState('error');
    }
  }

  return (
    <section id="newsletter" className="news-band" aria-labelledby="news-title">
      <div className="wrap news">
        <div className="news-text">
          <div className="script">{s.newsScript}</div>
          <h2 id="news-title">{s.newsTitle}</h2>
          <p>{s.newsText}</p>
        </div>
        {state === 'sent' ? (
          <p role="status" className="news-done">{s.newsThanks}</p>
        ) : (
          <form className="signup" onSubmit={submit} noValidate>
            {/* Brevo's honeypot: bots fill it, Brevo drops those sign-ups. */}
            <input type="text" name="email_address_check" defaultValue="" hidden tabIndex={-1} autoComplete="off" />
            <input type="hidden" name="locale" value={lang} />
            {state === 'error' && <p className="form-hint" role="alert">{s.error}</p>}
            <div className={hint === 'email' ? 'signup-row is-invalid' : 'signup-row'}>
              <label className="sr-only" htmlFor="news-email">{s.emailLabel}</label>
              <input id="news-email" name="EMAIL" type="email" placeholder={s.placeholder} autoComplete="email" required
                aria-invalid={hint === 'email'} aria-describedby={hint === 'email' ? 'news-hint' : undefined}
                onInput={() => hint === 'email' && setHint(null)} />
              <button className="btn" type="submit" disabled={state === 'sending'} aria-busy={state === 'sending'}>{s.newsButton}</button>
            </div>
            {hint === 'email' && <p className="form-hint" id="news-hint" role="alert">{s.emailHint}</p>}
            <label className={hint === 'consent' ? 'consent is-invalid' : 'consent'}>
              <input type="checkbox" name="consent" required aria-invalid={hint === 'consent'} aria-describedby={hint === 'consent' ? 'news-hint' : undefined}
                onChange={() => hint === 'consent' && setHint(null)} />
              <span>{s.consentA}<a href={url.privacy(lang)}>{s.consentLink}</a>{s.consentB}</span>
            </label>
            {hint === 'consent' && <p className="form-hint" id="news-hint" role="alert">{s.consentHint}</p>}
          </form>
        )}
      </div>
    </section>
  );
}
