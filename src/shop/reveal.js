// Scroll reveal: what comes into view fades in, one after the other (the CSS for .reveal / .in is in shop.css).
// What is already on screen when the page loads is left alone, so nothing flickers.
const TARGETS = [
  '.occasions .center > *', '.cat-tile', '.news', '.laura-intro > *', '.laura h3', '.studio > *', '.leine',
  '.section-head', '.divider', '.grid > *', '.see-all', '.more', '.related h2', '.related .section-sub', '.footer-main > *',
].join(',');

export function reveal() {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const io = new IntersectionObserver(entries => {
    let k = 0;
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      // Things that come into view together get a short stagger.
      e.target.style.setProperty('--i', Math.min(k++, 5));
      e.target.classList.add('in');
      io.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -12% 0px' });
  for (const el of document.querySelectorAll(TARGETS)) {
    if (el.getBoundingClientRect().top < innerHeight) continue;
    el.classList.add('reveal');
    io.observe(el);
  }
  document.documentElement.classList.add('reveal-on');
}
