const data = JSON.parse(document.getElementById('data').textContent);
const $ = (s) => document.querySelector(s);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, thrifty = navigator.connection?.saveData;

// The film: a tall cut for phones held upright, a wide one for everything else.
const video = $('video'), card = $('.card'), trace = $('.trace'), hold = $('.hold'), tall = matchMedia('(max-aspect-ratio: 4/5)');
let shown = null;
// Where a traced route is now: its points are given for a few moments of the scene, because the camera moves.
function route(p, t) {
  let i = p.at.findIndex((a) => a > t); if (i < 0) i = p.at.length - 1; i = Math.max(i, 1);
  const k = Math.min(1, Math.max(0, (t - p.at[i - 1]) / (p.at[i] - p.at[i - 1])));
  return p.points[i - 1].map(([x, y], n) => [x + (p.points[i][n][0] - x) * k, y + (p.points[i][n][1] - y) * k]);
}
const curve = (q) => q.reduce((d, [x, y], i) => { if (!i) return `M${x} ${y}`; const a = q[Math.max(i - 2, 0)], b = q[i - 1], e = q[Math.min(i + 1, q.length - 1)]; return `${d}C${b[0] + (x - a[0]) / 6} ${b[1] + (y - a[1]) / 6} ${x - (e[0] - b[0]) / 6} ${y - (e[1] - b[1]) / 6} ${x} ${y}`; }, '');
const ease = (k) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3;
function tell(at) {
  const i = Math.floor(at / data.step) % data.film.length, s = data.film[i], t = at % data.step;
  if (i !== shown) {
    shown = i; card.querySelector('svg').innerHTML = data.icons[s.icon]; card.dataset.icon = s.icon;
    card.querySelector('.place').textContent = s.place; card.querySelector('b').textContent = s.big; card.querySelector('.small').textContent = s.small;
    trace.classList.toggle('on', !!s.path); card.classList.toggle('low', !!s.low);
    if (tall.matches) trace.setAttribute('viewBox', `${Math.min(Math.max(1920 * s.x - 304, 0), 1312)} 0 608 1080`); else trace.setAttribute('viewBox', '0 0 1920 1080');
  }
  card.classList.toggle('on', still || video.paused || (t > 0.4 && t < data.step - 0.25));
  const k = still || video.paused ? 1 : ease((t - 0.5) / 1.3);
  card.style.setProperty('--k', k);
  if (s.count) card.querySelector('b').textContent = Math.round(s.count[0] + (s.count[1] - s.count[0]) * k) + s.count[2];
  if (s.path) {
    const q = route(s.path, t), d = curve(q);
    for (const p of trace.querySelectorAll('path')) { p.setAttribute('d', d); p.style.strokeDashoffset = 1 - k; }
    const h = trace.querySelector('.line'), e = h.getPointAtLength(h.getTotalLength() * k), c = trace.querySelector('circle'); c.setAttribute('cx', e.x); c.setAttribute('cy', e.y);
    trace.style.opacity = Math.min(1, Math.max(0, (t - 0.35) / 0.2, 0)) * Math.min(1, (data.step - t) / 0.2);
  }
}
function setFilm() { if (tall.matches) video.poster = video.dataset.poster; shown = null; const t = video.currentTime; video.src = tall.matches ? video.dataset.tall : video.dataset.wide; video.currentTime = t; }
const label = () => { hold.classList.toggle('off', video.paused); hold.setAttribute('aria-label', video.paused ? data.play : data.pause); };
video.addEventListener('play', label); video.addEventListener('pause', label);
hold.addEventListener('click', () => { if (!video.src) setFilm(); if (video.paused) video.play(); else video.pause(); });
tall.addEventListener('change', () => { if (video.src) { const on = !video.paused; setFilm(); if (on) video.play(); } });
if (tall.matches) video.poster = video.dataset.poster;
tell(1.9); label();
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
