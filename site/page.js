const $ = (s) => document.querySelector(s);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// The film: a tall cut for phones held upright, a wide one for everything else. It starts by itself, loops, and has no pause.
const video = $('video'), tall = matchMedia('(max-aspect-ratio: 4/5)');
let seen = true;
const play = () => { if (seen && !still && !document.hidden && video.paused) video.play().catch(() => {}); };
function setFilm() {
  if (tall.matches) video.poster = video.dataset.poster;
  if (still) return;
  const t = video.currentTime; video.src = tall.matches ? video.dataset.tall : video.dataset.wide; video.currentTime = t; play();
}
video.muted = true;
setFilm();
tall.addEventListener('change', setFilm);
// A phone that saves battery may refuse to start a film by itself; then the first touch or scroll starts it.
for (const e of ['canplay', 'pause']) video.addEventListener(e, play);
for (const e of ['pointerup', 'touchend', 'scroll', 'keydown', 'pageshow']) addEventListener(e, play, { passive: true });
document.addEventListener('visibilitychange', play);
// Rest while the film is scrolled out of sight.
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) play(); else video.pause(); }).observe(video);

// The page names the app's own manifest, so installing from here installs the app and not this page. Where the browser
// offers it (Chrome on Android), the link does it at once; elsewhere it leads to the steps.
let offer = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e; });
addEventListener('appinstalled', () => { offer = null; });
$('.get').addEventListener('click', (e) => { if (!offer) return; e.preventDefault(); offer.prompt(); offer = null; });

// Runs once when the element comes into view: step gets 0 to 1.
const once = (el, ms, step) => { if (still) return; step(0); new IntersectionObserver(([e], o) => {
  if (!e.isIntersecting) return; o.disconnect(); const start = performance.now();
  requestAnimationFrame(function f(t) { const k = Math.min(1, Math.max(0, (t - start) / ms)); step(k); if (k < 1) requestAnimationFrame(f); });
}, { threshold: 0.3 }).observe(el); };

// The number of checked forecasts counts up.
const sum = $('.sum b'), N = +sum.dataset.n, end = sum.textContent, mark = end.replace(/\d/g, '')[0];
once(sum, 2400, (k) => { sum.textContent = k < 1 ? String(Math.round(N * (1 - (1 - k) ** 3))).replace(/\B(?=(\d{3})+$)/g, mark) : end; });

// The days of the test go by one after another, and the two counts with them.
const box = $('.bars'), bars = [...box.querySelectorAll('i')], counts = document.querySelectorAll('.tally b');
once(box, 4500, (k) => {
  const n = Math.round(k * bars.length), back = bars.slice(0, n).filter((b) => b.className.includes('back')).length;
  bars.forEach((b, i) => b.classList.toggle('wait', i >= n)); counts[0].textContent = n - back; counts[1].textContent = back;
});
// Pointing, tapping or the arrow keys read one day.
const line = $('.read'), tip = line.textContent;
let day = -1;
const read = (i) => { day = i; line.textContent = i < 0 ? tip : bars[i].dataset.t; box.classList.toggle('one', i >= 0); bars.forEach((b, j) => b.classList.toggle('on', j === i)); };
const near = (e) => { const x = e.clientX, far = bars.map((b) => { const r = b.getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - x); }), least = Math.min(...far); read(least > 24 ? -1 : far.indexOf(least)); };
box.addEventListener('pointermove', near); box.addEventListener('pointerdown', near);
box.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') read(-1); });
box.addEventListener('blur', () => read(-1));
box.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); read(Math.min(bars.length - 1, Math.max(0, day + d))); } });

// The language menu closes when you click elsewhere or press Escape.
const langs = $('.langs');
addEventListener('click', (e) => { if (!langs.contains(e.target)) langs.open = false; });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && langs.open) { langs.open = false; langs.querySelector('summary').focus(); } });

// Counts the visit with GoatCounter: no cookies, no script of theirs, only the site someone came from. The same rules as in the app.
if (location.hostname === 'kota-weather.github.io' && !navigator.webdriver && !navigator.globalPrivacyControl && navigator.doNotTrack !== '1') {
  const q = new URLSearchParams({ p: document.documentElement.lang === 'en' ? '/' : `/${document.documentElement.lang}/`, rnd: Math.random().toString(36).slice(2, 8) });
  const from = URL.canParse?.(document.referrer) ? new URL(document.referrer).origin : '';
  if (/^https?:/.test(from) && from !== location.origin) q.set('r', from);
  fetch(`https://kota-weather.goatcounter.com/count?${q}`, { mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true }).catch(() => {});
}
