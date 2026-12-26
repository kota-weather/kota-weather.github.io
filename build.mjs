// Writes site/index.html and site/mk/index.html from one template. Run: node build.mjs
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
const APP = 'https://kota-weather.github.io/app/';
const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
// Ground from Zermatt over Schwarzsee and the Hörnli hut to the summit, and Open-Meteo's ten models along it, read 2026-12-26 01:03 for 12:00 that day.
const CLIMB = JSON.parse(read('climb.json'));
// The film's scenes and the glass card over each one. source/film/join.py cuts the clips in this order.
const SCENES = JSON.parse(read('scenes.json'));
const STEP = 2.5;
const FILM = SCENES.list;
// Counted from the app's own daily comparison (branch "scores"), up to 21 December 2026.
const CHECKS = { days: 87, stations: 8, checks: 81037, miss: 1.71 };
const PIN = '<svg viewBox="0 0 32 42" aria-hidden="true"><path d="M16 41C16 41 1.5 25.5 1.5 15.5a14.5 14.5 0 0 1 29 0C30.5 25.5 16 41 16 41Z"/><circle cx="16" cy="15.5" r="5.5"/></svg>';
const LANGS = [['en', 'English', ''], ['mk', 'Македонски', 'mk/']];
const TEXT = {
  en: {
    title: 'Kota: weather for any place on Earth', about: 'Tap any place on Earth, from your street to a summit, and see what the weather models agree on. Free, no account, no ads.',
    langs: 'Languages', h1: 'No blind ground', lead: 'Tap any place on Earth, from your street to a summit, and see what the weather models agree on.',
    open: 'Open Kota', get: 'Put it on your phone', pause: 'Pause the film', play: 'Play the film', film: 'Twelve places with their weather: a rainforest, a desert, a city, a climber, a ridge, a storm, a ski slope, a trail, the sea, a village, a summit above the clouds and a foggy forest',
    ch: 'Same hour, 16 degrees apart', cp: 'Zermatt sits below the Matterhorn. At noon on 26 December it is 8° in the village and −8° at the top. Kota reads the height of the exact spot you tap, so you get the weather where you are going, not where the nearest town is.',
    slide: 'Move along the climb', stop: '{h} m', gust: 'gusts {g} km/h', agree: '{a} of {n} models agree', from: 'Zermatt', to: 'Matterhorn', hut: 'Hörnli hut',
    eh: 'Everything you check before you go, in one place', groups: [
      ['Right now', 'Temperature and what it feels like, wind and gusts, cloud, humidity, pressure, visibility, UV'],
      ['The next hours and days', 'Rain and snow hour by hour, a week ahead, sunrise and sunset, warnings worked out from the models'],
      ['Up high', 'Freezing level, snow depth, and a temperature for the real height of the ground'],
      ['On the map', 'Rain, temperature and wind over the terrain in 3D, with a satellite view when you want it']],
    alt: ['Kota with a pin on the Matterhorn and the weather there now', 'The seven-day forecast for the Matterhorn', 'The models side by side, and how many agree'],
    mh: 'When the models disagree, you see it', mp: 'No single forecast is right every time. Kota asks up to ten weather models, shows the middle value and counts how many are close to it. When few agree, plan for more than one kind of day.',
    kh: 'Checked against real weather stations', kp: 'Every day Kota compares what the models said a day earlier with what the stations measured.',
    k: ['days compared', 'weather stations', 'forecasts checked'], miss: 'A day ahead, Kota’s temperature was off by 1.7° on average. We publish the number so you can watch whether it gets smaller.', upto: 'Up to 21 December 2026. The stations are in and around North Macedonia.', scores: 'See all the results',
    ph: 'On your phone, without an app store', pp: 'It opens from your home screen like any other app. Without a connection, places you saved or opened recently still show their last forecast.',
    ios: ['Open Kota in Safari', 'Tap Share', 'Choose “Add to Home Screen”'], and: ['Open Kota in Chrome', 'Open the menu with three dots', 'Choose “Install app” or “Add to Home screen”'],
    f1: 'Kota is free, with no account and no ads. It helps you plan and is not an official warning. Before you go into the mountains, check the official warnings too.', f2: 'This page uses no cookies.',
    report: 'Report a problem', code: 'Source code', credits: 'All licences',
    data: 'Weather data by {om}, {cc}; values here are the median of ten models. Station measurements: NOAA GHCNh. The film is real footage from {px} and {mix}; the readings on it are examples.',
  },
  mk: {
    title: 'Kota: времето за секое место на Земјата', about: 'Допрете кое било место на Земјата, од вашата улица до врв на планина, и видете во што се согласуваат прогностичките модели. Бесплатно, без сметка и без реклами.',
    langs: 'Јазици', h1: 'Без слепи точки', lead: 'Допрете кое било место на Земјата, од вашата улица до врв на планина, и видете во што се согласуваат прогностичките модели.',
    open: 'Отвори ја Kota', get: 'Стави ја на телефон', pause: 'Паузирај го филмот', play: 'Пушти го филмот', film: 'Дванаесет места со своето време: дождовна шума, пустина, град, качувач, гребен, невреме, скијачка патека, шумска патека, море, село, врв над облаците и шума во магла',
    ch: 'Ист час, 16 степени разлика', cp: 'Цермат е во подножјето на Матерхорн. На 26 декември напладне во селото е 8°, а на врвот −8°. Kota ја зема височината токму на точката што ќе ја допрете, па го гледате времето таму каде што одите, а не во најблискиот град.',
    slide: 'Движете се по искачувањето', stop: '{h} м', gust: 'удари {g} км/ч', agree: 'се согласуваат {a} од {n} модели', from: 'Цермат', to: 'Матерхорн', hut: 'Хернли',
    eh: 'Сè што проверувате пред да тргнете, на едно место', groups: [
      ['Во моментов', 'Температура и каква се чувствува, ветер и удари, облачност, влажност, притисок, видливост, УВ-индекс'],
      ['Следните часови и денови', 'Дожд и снег час по час, една недела однапред, изгрејсонце и зајдисонце, предупредувања пресметани од моделите'],
      ['На височина', 'Нулта изотерма, снежна покривка и температура за вистинската височина на теренот'],
      ['На картата', 'Врнежи, температура и ветер врз 3D терен, и сателитски приказ кога ви треба']],
    alt: ['Kota со ознака на Матерхорн и времето таму во моментов', 'Прогноза за седум дена за Матерхорн', 'Моделите еден до друг и колку од нив се согласуваат'],
    mh: 'Кога моделите не се согласуваат, тоа се гледа', mp: 'Ниту една прогноза не погодува секогаш. Kota прашува до десет прогностички модели, ја прикажува средната вредност и брои колку модели се блиску до неа. Кога малку се согласуваат, подгответе се за повеќе можности.',
    kh: 'Проверено со вистински метеоролошки станици', kp: 'Секој ден Kota го споредува она што моделите го кажале еден ден порано со она што станиците го измериле.',
    k: ['споредени денови', 'метеоролошки станици', 'проверени прогнози'], miss: 'Еден ден однапред, температурата на Kota во просек отстапувала 1,7°. Бројката ја објавуваме за да можете да следите дали се намалува.', upto: 'Заклучно со 21 декември 2026. Станиците се во Македонија и околината.', scores: 'Сите резултати',
    ph: 'На телефон, без продавница за апликации', pp: 'Се отвора од почетниот екран како секоја друга апликација. Без интернет, зачуваните и неодамна отворените места сè уште ја прикажуваат последната прогноза.',
    ios: ['Отворете ја Kota во Safari', 'Допрете „Share“', 'Изберете „Add to Home Screen“'], and: ['Отворете ја Kota во Chrome', 'Отворете го менито со три точки', 'Изберете „Инсталирај апликација“ или „Додај на почетен екран“'],
    f1: 'Kota е бесплатна, без сметка и без реклами. Помага при планирање и не е официјално предупредување. Пред да одите на планина, проверете ги и официјалните предупредувања.', f2: 'Оваа страница не користи колачиња.',
    report: 'Пријави проблем', code: 'Изворен код', credits: 'Сите лиценци',
    data: 'Податоци за времето: {om}, {cc}; вредностите тука се медијана од десет модели. Мерења од станици: NOAA GHCNh. Филмот е од вистински снимки, {px} и {mix}; вредностите на него се примери.',
  },
};
const link = (url, text) => `<a href="${url}">${text}</a>`;
const LINKS = { om: link('https://open-meteo.com/', 'Open-Meteo.com'), cc: link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0'), px: link('https://www.pexels.com/', 'Pexels'), mix: link('https://mixkit.co/', 'Mixkit') };
const list = (items) => `<ol>${items.map((i) => `<li>${i}</li>`).join('')}</ol>`;
const num = (n, lang) => String(n).replace(/\B(?=(\d{3})+$)/g, lang === 'mk' ? '.' : ',');
const deg = (v) => `${Math.round(v)}°`.replace('-', '−');
// The climb, drawn to scale sideways and stretched upwards 1.3 times.
const W = 1200, H = 560, X0 = 24, X1 = 1130, KM = CLIMB.line.at(-1)[0], LOW = 1300, UP = (H - 70) / (4478 - LOW);
const px = (km) => +(X0 + (km / KM) * (X1 - X0)).toFixed(1), py = (m) => +(H - (m - LOW) * UP).toFixed(1);
function climb(t) {
  const d = CLIMB.line.map(([k, m], i) => `${i ? 'L' : 'M'}${px(k)} ${py(m)}`).join('');
  const area = `${d}L${W} ${py(4100)}L${W} ${H}L0 ${H}L0 ${py(CLIMB.line[0][1] + 20)}Z`;
  // Height lines every 100 m, cut to the shape of the ground and bent a little like a map's.
  const lines = []; for (let m = LOW + 100; m < 4478; m += 100) { const y = py(m), b = 5 + ((m / 100) % 7); lines.push(`<path${m % 500 ? '' : ' class="full"'} d="M0 ${y + b}Q${W * 0.3} ${y - b} ${W * 0.55} ${y + b * 0.6}T${W} ${y}"/>`); }
  const marks = [2000, 3000, 4000].map((m) => `<text x="${W}" y="${py(m) - 6}" text-anchor="end">${t.stop.replace('{h}', m)}</text>`).join('');
  return `<svg class="ground" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t.from}, 1618 m, ${deg(CLIMB.stops[0][2])}. ${t.to}, 4478 m, ${deg(CLIMB.stops.at(-1)[2])}."><defs><clipPath id="g"><path d="${area}"/></clipPath><linearGradient id="f"><stop offset="0" stop-color="#000"/><stop offset=".12" stop-color="#fff"/><stop offset=".9" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="m"><rect width="${W}" height="${H}" fill="url(#f)"/></mask></defs><g mask="url(#m)"><path class="fill" d="${area}"/><g class="lines" clip-path="url(#g)">${lines.join('')}</g></g><path class="edge" pathLength="1" d="${d}"/>${marks}</svg>`;
}
function page(lang) {
  const t = TEXT[lang], up = lang === 'en' ? '' : '../', cut = (s) => (lang === 'mk' ? s.replace('.', ',') : s);
  const stops = CLIMB.stops.map(([k, m, v, a, n, g]) => ({ x: (px(k) / W) * 100, y: (py(m) / H) * 100, t: cut(`${v.toFixed(1)}°`.replace('-', '−')), h: t.stop.replace('{h}', m), g: t.gust.replace('{g}', g), a: t.agree.replace('{a}', a).replace('{n}', n) }));
  const menu = `<details class="langs"><summary>${t.langs}</summary><ul>${LANGS.map(([l, name, dir]) => `<li><a href="${up}${dir || './'}" lang="${l}" hreflang="${l}"${l === lang ? ' aria-current="true"' : ''}>${name}</a></li>`).join('')}</ul></details>`;
  const shot = (name, i) => `<img src="${up}img/${name}-${lang}.webp" width="1170" height="2532" loading="lazy" alt="${t.alt[i]}">`;
  const data = JSON.stringify({ step: STEP, film: FILM.map((s) => ({ place: s.place[lang], icon: s.icon, big: s.big[lang], small: s.small[lang], count: s.count, path: s.path, low: s.low, x: s.x })), icons: SCENES.icons, stops, pause: t.pause, play: t.play }).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data:; media-src 'self'; font-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t.title}</title>
<meta name="description" content="${t.about}">
<meta name="theme-color" content="#0f161b">
<link rel="icon" href="${up}icon.svg">
${LANGS.map(([l, , dir]) => `<link rel="alternate" hreflang="${l}" href="${up}${dir || './'}">`).join('\n')}
<link rel="stylesheet" href="${up}style.css">
</head>
<body>
<header><a class="brand" href="./">${PIN}Kota</a>${menu}</header>
<main>
<section class="hero">
<video muted loop playsinline preload="none" poster="${up}film/poster.webp" aria-label="${t.film}" data-wide="${up}film/wide.mp4" data-tall="${up}film/tall.mp4" data-poster="${up}film/poster-tall.webp"></video>
<svg class="trace" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path class="halo" pathLength="1"/><path class="line" pathLength="1"/><circle r="11"/></svg>
<div class="card" aria-hidden="true"><svg viewBox="0 0 24 24"></svg><p><span class="place"></span><b></b><span class="small"></span></p></div>
<div class="lead"><h1>${t.h1}</h1><p>${t.lead}</p><div class="go"><a class="glass" href="${APP}"><span>${t.open}</span></a><a href="#phone">${t.get}</a></div></div>
<button class="hold" type="button" aria-label="${t.pause}"><svg viewBox="0 0 16 16" aria-hidden="true"><path class="p1" d="M4 2.5h2.8v11H4zM9.2 2.5H12v11H9.2z"/><path class="p2" d="M4.5 2.2 13 8l-8.5 5.8z"/></svg></button>
</section>
<section class="climb"><div class="say"><h2>${t.ch}</h2><p>${t.cp}</p></div>
<div class="chart">${climb(t)}<div class="ends" aria-hidden="true"><span style="left:${(px(0) / W) * 100}%">${t.from}</span></div>
<div class="at"><i></i><p><b></b><span class="h"></span><span class="g"></span><span class="a"></span></p></div></div>
<input type="range" min="0" max="${stops.length - 1}" value="${stops.length - 1}" step="1" aria-label="${t.slide}"></section>
<section class="all"><div class="say"><h2>${t.eh}</h2><dl>${t.groups.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div>
<div class="device">${shot('now', 0)}</div></section>
<section class="agree"><div class="pair"><div class="device">${shot('days', 1)}</div><div class="device">${shot('models', 2)}</div></div><div class="say"><h2>${t.mh}</h2><p>${t.mp}</p></div></section>
<section class="proof"><div class="say"><h2>${t.kh}</h2><p>${t.kp}</p></div><ul>${[CHECKS.days, CHECKS.stations, CHECKS.checks].map((n, i) => `<li><b>${num(n, lang)}</b>${t.k[i]}</li>`).join('')}</ul><p class="miss">${t.miss}</p><p class="small">${t.upto} ${link('https://github.com/kota-weather/app/tree/scores', t.scores)}</p></section>
<section class="phone" id="phone"><div class="say"><h2>${t.ph}</h2><p>${t.pp}</p></div><div class="steps"><div><h3>iPhone</h3>${list(t.ios)}</div><div><h3>Android</h3>${list(t.and)}</div></div></section>
</main>
<footer><div><p>${t.f1}</p><p>${t.f2}</p></div><div><p>${t.data.replace(/\{(\w+)\}/g, (_, k) => LINKS[k])}</p><ul><li>${link('https://tally.so/r/Eq0e62', t.report)}</li><li>${link('https://github.com/kota-weather/app', t.code)}</li><li>${link(`${APP}licences.txt`, t.credits)}</li></ul></div></footer>
<script type="application/json" id="data">${data}</script>
<script src="${up}page.js"></script>
</body>
</html>
`;
}
mkdirSync(new URL('site/mk/', import.meta.url), { recursive: true });
for (const lang of ['en', 'mk']) writeFileSync(new URL(lang === 'en' ? 'site/index.html' : 'site/mk/index.html', import.meta.url), page(lang));
console.log('written', FILM.length, 'film scenes');
