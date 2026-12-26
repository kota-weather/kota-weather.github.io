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

// The checked forecasts as a mountain: one dot for 20 of them, standing where their error was, from 8 degrees too cold to 8 too warm.
const data = JSON.parse($('#data').textContent), canvas = $('canvas'), sum = $('.sum b'), N = +sum.dataset.n, end = sum.textContent, mark = end.replace(/\d/g, '')[0], EACH = 20, SPAN = 8;
const upto = data.bins.reduce((a, b) => (a.push(a.at(-1) + b), a), [0]);
// How many errors lie below d degrees.
const below = (d) => { const x = Math.min(data.bins.length, Math.max(0, (d - data.first) / data.step + 0.5)), i = Math.floor(x); return upto[i] + (data.bins[i] ?? 0) * (x - i); };
let wide = 0, cell, piles, high, now = still ? 1 : 0;
function field() {
  const dpr = devicePixelRatio || 1; wide = canvas.clientWidth; const w = Math.round(wide * dpr), cols = wide < 700 ? 113 : 161;
  cell = w / cols; piles = Array.from({ length: cols }, (_, i) => Math.round((below(((i + 1) / cols * 2 - 1) * SPAN) - below((i / cols * 2 - 1) * SPAN)) / EACH)); high = Math.max(...piles);
  canvas.width = w; canvas.height = Math.ceil(high * cell); canvas.style.height = `${canvas.height / dpr}px`; draw();
}
// The dots fall into place from the middle outwards; k runs from 0 to 1.
function draw() {
  const c = canvas.getContext('2d'), half = (piles.length - 1) / 2; c.clearRect(0, 0, canvas.width, canvas.height);
  piles.forEach((n, i) => {
    const away = Math.abs(i - half) / half, k = Math.min(1, Math.max(0, now * 1.6 - away * 0.6)), up = Math.round(n * (1 - (1 - k) ** 3)), x = (i + 0.5) * cell;
    c.fillStyle = i === half ? '#e2622b' : away * SPAN <= 2 ? '#f3f5f4' : '#6f818b'; c.beginPath();
    for (let j = 0; j < up; j++) { const y = canvas.height - (j + 0.5) * cell; c.moveTo(x + cell * 0.33, y); c.arc(x, y, cell * 0.33, 0, 7); }
    c.fill();
  });
}
field();
new ResizeObserver(() => { if (canvas.clientWidth !== wide) field(); }).observe(canvas);
if (!still) new IntersectionObserver(([e], o) => {
  if (!e.isIntersecting) return; o.disconnect(); const start = performance.now();
  requestAnimationFrame(function step(t) {
    now = Math.min(1, Math.max(0, (t - start) / 2400)); draw();
    sum.textContent = now < 1 ? String(Math.round(N * (1 - (1 - now) ** 3))).replace(/\B(?=(\d{3})+$)/g, mark) : end;
    if (now < 1) requestAnimationFrame(step);
  });
}, { threshold: 0.2 }).observe(canvas);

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
