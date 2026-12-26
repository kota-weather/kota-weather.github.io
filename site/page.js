const data = JSON.parse(document.getElementById('data').textContent);
const $ = (s) => document.querySelector(s);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, thrifty = navigator.connection?.saveData;

// The film: a tall cut for phones held upright, a wide one for everything else.
const video = $('video'), spot = $('.spot'), hold = $('.hold'), tall = matchMedia('(max-aspect-ratio: 4/5)');
let shown = null;
function place(s) {
  const upright = tall.matches, w = video.clientWidth, h = video.clientHeight, vw = upright ? 720 : 1920, vh = upright ? 1280 : 1080, k = Math.max(w / vw, h / vh);
  const fx = upright ? 0.5 : s[3] / 100; // the tall cut is centred on the summit
  spot.style.translate = `${w / 2 + (fx - 0.5) * vw * k}px ${h / 2 + (s[4] / 100 - 0.5) * vh * k}px`;
}
function tell(at) {
  const s = data.film.find((f) => at >= f[0] && at < f[1]) ?? data.film[0];
  const near = at - s[0] < 0.25 || s[1] - at < 0.42;
  if (s !== shown) { shown = s; spot.querySelector('span').textContent = s[2]; spot.classList.toggle('bare', s[3] === null); if (s[3] === null) spot.style.translate = ''; else place(s); }
  spot.classList.toggle('on', !near || video.paused);
}
function setFilm() { if (tall.matches) video.poster = video.dataset.poster; shown = null; const t = video.currentTime; video.src = tall.matches ? video.dataset.tall : video.dataset.wide; video.currentTime = t; }
const label = () => { hold.classList.toggle('off', video.paused); hold.setAttribute('aria-label', video.paused ? data.play : data.pause); };
video.addEventListener('play', label); video.addEventListener('pause', label);
hold.addEventListener('click', () => { if (!video.src) setFilm(); if (video.paused) video.play(); else video.pause(); });
tall.addEventListener('change', () => { if (video.src) { const on = !video.paused; setFilm(); if (on) video.play(); } });
addEventListener('resize', () => { if (shown && shown[3] !== null) place(shown); });
if (tall.matches) video.poster = video.dataset.poster;
tell(0.5); label();
if (!still && !thrifty) { setFilm(); video.play().catch(label); }
const frame = () => { if (!video.paused) tell(video.currentTime); requestAnimationFrame(frame); };
requestAnimationFrame(frame);
// Rest while nobody is looking.
let rest = false;
new IntersectionObserver(([e]) => { if (!e.isIntersecting && !video.paused) { video.pause(); rest = true; } else if (e.isIntersecting && rest) { rest = false; video.play().catch(() => {}); } }).observe(video);

// The climb: drag the slider or point at the ground.
const chart = $('.chart'), at = $('.at'), range = $('.climb input');
function show(i) {
  const s = data.stops[i]; at.style.left = `${s.x}%`; at.style.top = `${s.y}%`; at.classList.toggle('left', s.x > 60);
  $('.at b').textContent = s.t; $('.at .h').textContent = s.h; $('.at .g').textContent = s.g; $('.at .a').textContent = s.a;
  range.value = i; range.setAttribute('aria-valuetext', `${s.h}, ${s.t}, ${s.g}, ${s.a}`);
}
range.addEventListener('input', () => show(+range.value));
chart.addEventListener('pointermove', (e) => { const b = chart.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * 100; show(data.stops.reduce((m, s, i) => (Math.abs(s.x - x) < Math.abs(data.stops[m].x - x) ? i : m), 0)); });
show(data.stops.length - 1);
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { chart.classList.add('seen'); o.disconnect(); } }, { threshold: 0.3 }).observe(chart);

// The language menu closes when you click elsewhere or press Escape.
const langs = $('.langs');
addEventListener('click', (e) => { if (!langs.contains(e.target)) langs.open = false; });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && langs.open) { langs.open = false; langs.querySelector('summary').focus(); } });
