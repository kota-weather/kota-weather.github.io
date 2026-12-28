// Writes site/index.html and site/mk/index.html from one template. Run: node build.mjs
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
const HOME = 'https://kota-weather.github.io/', APP = `${HOME}app/`;
const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
// Moshi and Kilimanjaro, 26 December 2026 at 12:00 there: the median of ten models from Open-Meteo, 27.2° at 848 m and −4.8° at 5,895 m.
// Oymyakon, the same day at about 18:00 there: the app showed −48°, the models −52° to −38°.
// Counted from the app's own daily comparison (branch "scores"), up to 21 December 2026.
const CHECKS = { days: 87, stations: 8 };
// How far off each of those forecasts was, in steps of 0.1 degrees: source/errors.mjs.
const ERRORS = JSON.parse(read('errors.json'));
// The trial of the learning on past days: for each day the average miss without and with it. The averages are over the 70 stations.
const LEARNING = JSON.parse(read('learning.json')), TRIAL = { plain: 1.63, learned: 1.56 };
const PIN = '<svg viewBox="0 0 32 42" aria-hidden="true"><path d="M16 41C16 41 1.5 25.5 1.5 15.5a14.5 14.5 0 0 1 29 0C30.5 25.5 16 41 16 41Z"/><circle cx="16" cy="15.5" r="5.5"/></svg>';
const LANGS = [['en', 'English', ''], ['mk', 'Македонски', 'mk/']];
const TEXT = {
  en: {
    title: 'Kota: weather forecast for any place or mountain', about: 'Weather app for any place on Earth, from your street to a mountain summit. Tap the map and see what the weather models agree on. Free, no account, no ads.',
    langs: 'Languages', h1: 'No blind ground', lead: 'Weather for, well, anywhere on Earth. Any time.',
    open: 'Open Kota', get: 'Put it on your phone', down: 'Scroll to the next part', film: 'Twelve real places: a rainforest, a desert, a city, snowy peaks, a forest trail, a storm, the sea, a ridge, a pine forest, a mountain under the stars, a village and a view above the clouds',
    ch: 'The weather where you are going, not where the nearest town is', cp: 'Moshi and the summit of Kilimanjaro are 30 km apart. At noon on 26 December 2026 the forecast was 27° in the town and −5° at the top. Kota reads the height of the exact spot you tap.',
    town: 'Moshi', peak: 'Kilimanjaro', high: ['848 m', '5,895 m'], view: 'Kilimanjaro above the town of Moshi, in Kota’s satellite view',
    eh: 'Everything you check before you go, in one place', groups: [
      ['Right now', 'Temperature and what it feels like, wind and gusts, cloud, humidity, pressure, visibility, UV'],
      ['The next hours and days', 'Rain and snow hour by hour, a week ahead, sunrise and sunset, warnings worked out from the models'],
      ['Up high', 'Freezing level, snow depth, and a temperature for the real height of the ground'],
      ['On the map', 'Rain, temperature and wind over the terrain in 3D, with a satellite view when you want it']],
    alt: ['Kota with a pin on the Matterhorn and the weather there now', 'Kota in Oymyakon: −48°, with the models between −52° and −38°', 'The models for Oymyakon side by side'],
    mh: 'When the models disagree, you see it', mp: 'No single forecast is right every time. Kota asks several weather models, shows the middle value and counts how many come close to it. The temperature for the first three days also leans towards the four models that together came closest to weather stations around the world.', mq: 'This is Oymyakon in Siberia, one of the coldest villages on Earth. The models put the same moment anywhere from −52° to −38°. A gap like that tells you to treat the number as a rough guess.',
    kh: 'Checked against real weather stations', kp: 'Every day Kota compares what the models said a day earlier with what the stations measured.',
    k: ['forecasts checked', 'days compared', 'weather stations', 'Kota’s average miss, a day ahead'], miss: 'Kota misses by {v}° in the valleys and {m}° on the mountains, where forecasting is harder. We publish it so you can watch whether it gets smaller.', upto: 'Up to 21 December 2026. The stations are in the Balkans.', scores: 'See all the results',
    lh: 'On most days, learning brought Kota closer', lp: 'Every day Kota checks which four models together came closest to some 700 weather stations around the world, and leans towards them, wherever you tap.',
    tally: ['days closer', 'days not closer'], key: ['A step closer to the measured temperature', 'A step back'], zones: ['Test on past days', 'In the app'], bars: 'One bar for each day of the test: {g} of {n} days came closer to the measured temperature. Use the arrow keys to read the days.',
    day: '{d}: off by {p}° without learning, {l}° with it.', diff: ['{g}° closer.', '{g}° further off.', 'No difference.'], tip: 'One bar is one day. Point at it or tap it to read it.',
    test: 'The first test: temperature a day ahead at about 70 weather stations in the Balkans, each judged only by what the others had taught. On average the miss fell from {p}° to {l}°.', soon: 'In the app the learning started on 26 December 2026; those days appear here once they are measured.',
    live: 'In the app, learning has brought Kota closer on {g} of {n} days since it started on 26 December 2026.',
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    ph: 'On your phone, without an app store', pp: 'It opens from your home screen like any other app. Without a connection, places you saved or opened recently still show their last forecast.',
    ios: ['Open Kota in Safari', 'Tap Share', 'Choose “Add to Home Screen”'], and: ['Open Kota in Chrome', 'Open the menu with three dots', 'Choose “Install app” or “Add to Home screen”'],
    f1: 'Kota is free, with no account and no ads. It helps you plan and is not an official warning. Before you go into the mountains, check the official warnings too.', privacy: 'Privacy', f2: 'Visits to this page are counted by GoatCounter: the country, the kind of browser and device, and the site you came from. It uses no cookies and does not store your IP address. Browsers that ask not to be tracked are not counted. GitHub hosts the page and, like any host, sees your IP address.', f3: 'What the app itself sends is explained in the app, under Settings, Privacy and licences. “Report a problem” opens a form run by Tally, another company, which receives what you write there and your IP address.',
    report: 'Report a problem', code: 'Source code', credits: 'All licences',
    data: 'Weather data by {om}, {cc}; values here are the middle of the models Kota asks. Station measurements: NOAA GHCNh. Satellite view: {eox} by {eoxco} (contains modified Copernicus Sentinel data 2024), {nc}. Map in the app pictures: {ofm} © {omt}, {osm}. Terrain: Mapzen terrain tiles. The film is real footage from {px} and {mix}.',
  },
  mk: {
    title: 'Kota: временска прогноза за секое место и планина', about: 'Временска прогноза за секое место на Земјата, од вашата улица до врв на планина. Допрете на картата и видете во што се согласуваат прогностичките модели. Бесплатно, без сметка и без реклами.',
    langs: 'Јазици', h1: 'Без слепи точки', lead: 'Времето за, па, секое место на Земјата. Во секое време.',
    open: 'Отвори ја Kota', get: 'Стави ја на телефон', down: 'Кон следниот дел', film: 'Дванаесет вистински места: дождовна шума, пустина, град, снежни врвови, шумска патека, невреме, море, гребен, борова шума, планина под ѕвездите, село и поглед над облаците',
    ch: 'Времето таму каде што одите, а не во најблискиот град', cp: 'Моши и врвот на Килиманџаро се на 30 км еден од друг. На 26 декември 2026 напладне прогнозата беше 27° во градот и −5° на врвот. Kota ја зема височината токму на точката што ќе ја допрете.',
    town: 'Моши', peak: 'Килиманџаро', high: ['848 м', '5.895 м'], view: 'Килиманџаро над градот Моши, во сателитскиот приказ на Kota',
    eh: 'Сè што проверувате пред да тргнете, на едно место', groups: [
      ['Во моментов', 'Температура и каква се чувствува, ветер и удари, облачност, влажност, притисок, видливост, УВ-индекс'],
      ['Следните часови и денови', 'Дожд и снег час по час, една недела однапред, изгрејсонце и зајдисонце, предупредувања пресметани од моделите'],
      ['На височина', 'Нулта изотерма, снежна покривка и температура за вистинската височина на теренот'],
      ['На картата', 'Врнежи, температура и ветер врз 3D терен, и сателитски приказ кога ви треба']],
    alt: ['Kota со ознака на Матерхорн и времето таму во моментов', 'Kota во Ојмјакон: −48°, а моделите се меѓу −52° и −38°', 'Моделите за Ојмјакон еден до друг'],
    mh: 'Кога моделите не се согласуваат, тоа се гледа', mp: 'Ниту една прогноза не погодува секогаш. Kota прашува повеќе прогностички модели, ја прикажува средната вредност и брои колку од нив се блиску до неа. Температурата за првите три дена се приближува и кон четирите модели што заедно биле најблиску до метеоролошките станици низ светот.', mq: 'Ова е Ојмјакон во Сибир, едно од најстудените села на Земјата. За истиот момент моделите даваат од −52° до −38°. Волкава разлика значи дека бројката е само груба проценка.',
    kh: 'Проверено со вистински метеоролошки станици', kp: 'Секој ден Kota го споредува она што моделите го кажале еден ден порано со она што станиците го измериле.',
    k: ['проверени прогнози', 'споредени денови', 'метеоролошки станици', 'просечно отстапување на Kota, еден ден однапред'], miss: 'Kota отстапува {v}° во котлините и {m}° на планините, каде што е потешко да се прогнозира. Го објавуваме тоа за да можете да следите дали се намалува.', upto: 'Заклучно со 21 декември 2026. Станиците се на Балканот.', scores: 'Сите резултати',
    lh: 'Во повеќето денови, учењето ја приближи Kota до измереното', lp: 'Секој ден Kota проверува кои четири модели заедно биле најблиску до околу 700 метеоролошки станици низ светот и се приближува кон нив, каде и да допрете.',
    tally: ['дена поблиску', 'дена без подобрување'], key: ['Чекор поблиску до измерената температура', 'Чекор назад'], zones: ['Проба на минати денови', 'Во апликацијата'], bars: 'По еден столб за секој ден од пробата: во {g} од {n} дена прогнозата е поблиску до измерената температура. Со стрелките на тастатурата се читаат деновите.',
    day: '{d}: отстапување {p}° без учење, {l}° со учење.', diff: ['{g}° поблиску.', '{g}° подалеку.', 'Без разлика.'], tip: 'Еден столб е еден ден. Допрете го или покажете на него за да го прочитате.',
    test: 'Првата проба: температура за еден ден однапред на околу 70 метеоролошки станици на Балканот, секоја оценета само според она што го научиле другите. Просечното отстапување се намали од {p}° на {l}°.', soon: 'Во апликацијата учењето почна на 26 декември 2026; тие денови се појавуваат овде откако ќе бидат измерени.',
    live: 'Во апликацијата, учењето ја приближи Kota во {g} од {n} дена откако почна на 26 декември 2026.',
    months: ['јануари', 'февруари', 'март', 'април', 'мај', 'јуни', 'јули', 'август', 'септември', 'октомври', 'ноември', 'декември'],
    ph: 'На телефон, без продавница за апликации', pp: 'Се отвора од почетниот екран како секоја друга апликација. Без интернет, зачуваните и неодамна отворените места сè уште ја прикажуваат последната прогноза.',
    ios: ['Отворете ја Kota во Safari', 'Допрете „Share“', 'Изберете „Add to Home Screen“'], and: ['Отворете ја Kota во Chrome', 'Отворете го менито со три точки', 'Изберете „Инсталирај апликација“ или „Додај на почетен екран“'],
    f1: 'Kota е бесплатна, без сметка и без реклами. Помага при планирање и не е официјално предупредување. Пред да одите на планина, проверете ги и официјалните предупредувања.', privacy: 'Приватност', f2: 'Посетите на оваа страница ги брои GoatCounter: земјата, видот на прелистувачот и уредот, и страницата од која доаѓате. Не користи колачиња и не ја чува вашата IP-адреса. Прелистувачите што бараат да не бидат следени не се бројат. Страницата е на GitHub, кој како секој сервер ја гледа вашата IP-адреса.', f3: 'Што испраќа самата апликација е објаснето во неа, во Поставки, Приватност и лиценци. „Пријави проблем“ отвора образец на Tally, друга компанија, која го добива тоа што ќе го напишете и вашата IP-адреса.',
    report: 'Пријави проблем', code: 'Изворен код', credits: 'Сите лиценци',
    data: 'Податоци за времето: {om}, {cc}; вредностите тука се средината од моделите што ги прашува Kota. Мерења од станици: NOAA GHCNh. Сателитски приказ: {eox} од {eoxco} (содржи изменети податоци од Copernicus Sentinel 2024), {nc}. Карта на сликите од апликацијата: {ofm} © {omt}, {osm}. Терен: Mapzen terrain tiles. Филмот е од вистински снимки, {px} и {mix}.',
  },
};
const link = (url, text) => `<a href="${url}">${text}</a>`;
const LINKS = { om: link('https://open-meteo.com/', 'Open-Meteo.com'), cc: link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0'), px: link('https://www.pexels.com/', 'Pexels'), mix: link('https://mixkit.co/', 'Mixkit'), ofm: link('https://openfreemap.org/', 'OpenFreeMap'), omt: link('https://www.openmaptiles.org/', 'OpenMapTiles'), osm: link('https://www.openstreetmap.org/copyright', 'OpenStreetMap'), eox: link('https://cloudless.eox.at', 'EOxCloudless'), eoxco: link('https://eox.at', 'EOX IT Services GmbH'), nc: link('https://creativecommons.org/licenses/by-nc-sa/4.0/', 'CC BY-NC-SA 4.0') };
const list = (items) => `<ol>${items.map((i) => `<li>${i}</li>`).join('')}</ol>`;
const dec = (n, lang) => n.toFixed(1).replace('.', lang === 'mk' ? ',' : '.');
const num = (n, lang) => String(n).replace(/\B(?=(\d{3})+$)/g, lang === 'mk' ? '.' : ',');
const dec2 = (n, lang) => n.toFixed(2).replace('.', lang === 'mk' ? ',' : '.');
const fill = (text, values) => text.replace(/\{(\w)\}/g, (_, k) => values[k]);
// One bar a day on a true calendar, so days without readings stay empty; then a gap, and room for the days in the app,
// which page.js fetches. The style sheet places each bar from its day (--n) and its gain (--g).
function learning(t, lang) {
  const at = (d) => Date.parse(d) / 864e5, first = at(LEARNING[0][0]), test = at(LEARNING.at(-1)[0]) - first + 1, live = 7, all = test + 3 + live;
  const gains = LEARNING.map(([, p, l]) => p - l), top = Math.max(...gains), span = top - Math.min(...gains), good = gains.filter((g) => g > 0).length;
  const name = (d) => `${+d.slice(8)} ${t.months[d.slice(5, 7) - 1]}`;
  const bars = LEARNING.map(([d, p, l], i) => {
    // The difference of the two shown figures, so that the sentence adds up.
    const g = gains[i], shown = (Math.round(p * 100) - Math.round(l * 100)) / 100;
    const text = `${fill(t.day, { d: name(d), p: dec2(p, lang), l: dec2(l, lang) })} ${fill(t.diff[shown > 0 ? 0 : shown < 0 ? 1 : 2], { g: dec2(Math.abs(shown), lang) })}`;
    return `<i${g > 0 ? '' : ' class="back"'} style="--n:${at(d) - first};--g:${+g.toFixed(3)}" data-t="${text}"></i>`;
  }).join('');
  const day = (d) => `<span style="--n:${at(d) - first}">${name(d)}</span>`;
  return `<section class="learn"><div class="say"><h2>${t.lh}</h2><p>${t.lp}</p></div>
<div class="tally"><p><b>${good}</b>${t.tally[0]}</p><p><b>${LEARNING.length - good}</b>${t.tally[1]}</p></div>
<div class="bars" tabindex="0" role="img" aria-label="${fill(t.bars, { g: good, n: LEARNING.length })}" style="--all:${all};--test:${test};--live:${live};--top:${+top.toFixed(3)};--span:${+span.toFixed(3)}" data-words='${JSON.stringify({ day: t.day, diff: t.diff, live: t.live, months: t.months })}'><u></u><u class="live"></u>${bars}</div>
<div class="when" aria-hidden="true" style="--all:${all}">${day('2026-10-24')}${day('2026-11-15')}${day('2026-12-07')}<span>${name('2026-12-26')}</span><b>${t.zones[0]}</b><b>${t.zones[1]}</b></div>
<p class="key"><span>${t.key[0]}</span><span>${t.key[1]}</span></p><p class="read" aria-live="polite">${t.tip}</p><p class="small">${fill(t.test, { p: dec2(TRIAL.plain, lang), l: dec2(TRIAL.learned, lang) })} <span class="live-days">${t.soon}</span></p></section>`;
}
function page(lang) {
  const t = TEXT[lang], up = lang === 'en' ? '' : '../', here = HOME + (lang === 'en' ? '' : `${lang}/`);
  const menu = `<details class="langs"><summary>${t.langs}</summary><ul>${LANGS.map(([l, name, dir]) => `<li><a href="${up}${dir || './'}" lang="${l}" hreflang="${l}"${l === lang ? ' aria-current="true"' : ''}>${name}</a></li>`).join('')}</ul></details>`;
  const shot = (name, i) => `<img src="${up}img/${name}-${lang}.webp" width="780" height="1688" loading="lazy" alt="${t.alt[i]}">`;
  const spot = (c, name, high, temp) => `<p class="spot ${c}">${PIN}<b>${temp}</b><span>${name}</span><span>${high}</span></p>`;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data:; media-src 'self'; font-src 'self'; script-src 'self'; connect-src https://kota-weather.goatcounter.com https://raw.githubusercontent.com/kota-weather/app/scores/live.json; manifest-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t.title}</title>
<meta name="description" content="${t.about}">
<meta name="theme-color" content="#0f161b">
<link rel="icon" href="${up}icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${up}icon-192.png">
<link rel="manifest" href="/app/manifest.${lang === 'en' ? '' : `${lang}.`}webmanifest">
<link rel="canonical" href="${here}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Kota">
<meta property="og:url" content="${here}">
<meta property="og:title" content="${t.h1}">
<meta property="og:description" content="${t.about}">
<meta property="og:image" content="${HOME}img/share-${lang}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="${lang === 'mk' ? 'mk_MK' : 'en_US'}">
<meta name="twitter:card" content="summary_large_image">
${LANGS.map(([l, , dir]) => `<link rel="alternate" hreflang="${l}" href="${HOME}${dir}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${HOME}">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebSite', name: 'Kota', alternateName: 'Kota Weather', url: HOME },
    { '@type': 'WebApplication', name: 'Kota', url: `${HOME}app/`, description: t.about, inLanguage: lang, applicationCategory: 'WeatherApplication', operatingSystem: 'Any', image: `${HOME}img/share-${lang}.jpg`, offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' } },
  ] })}</script>
<link rel="stylesheet" href="${up}style.css">
</head>
<body>
<header><a class="brand" href="./">${PIN}Kota</a>${menu}</header>
<main>
<section class="hero">
<video autoplay muted loop playsinline preload="auto" poster="${up}film/poster.webp" aria-label="${t.film}" data-wide="${up}film/wide.mp4" data-tall="${up}film/tall.mp4" data-poster="${up}film/poster-tall.webp"></video>
<div class="lead"><h1>${t.h1}</h1><p>${t.lead}</p><div class="go"><a class="glass" href="${APP}${lang === 'en' ? '' : `?lang=${lang}`}"><span>${t.open}</span></a><a class="get" href="#phone">${t.get}</a></div></div>
<a class="down" href="#place" aria-label="${t.down}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg></a>
</section>
<section class="place" id="place"><div class="say"><h2>${t.ch}</h2><p>${t.cp}</p></div>
<div class="view"><picture><source media="(max-width: 700px)" srcset="${up}img/kilimanjaro-tall.webp" width="780" height="1200"><img src="${up}img/kilimanjaro.webp" width="1920" height="1000" loading="lazy" alt="${t.view}"></picture>${spot('peak', t.peak, t.high[1], '−5°')}${spot('town', t.town, t.high[0], '27°')}</div></section>
<section class="all"><div class="say"><h2>${t.eh}</h2><dl>${t.groups.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div>
<div class="device">${shot('now', 0)}</div></section>
<section class="agree"><div class="pair"><div class="device">${shot('split', 1)}</div><div class="device">${shot('models', 2)}</div></div><div class="say"><h2>${t.mh}</h2><p>${t.mp}</p><p>${t.mq}</p></div></section>
<section class="proof"><div class="say"><h2>${t.kh}</h2><p>${t.kp}</p></div>
<p class="sum"><b data-n="${ERRORS.checks}">${num(ERRORS.checks, lang)}</b>${t.k[0]}</p>
<ul><li><b>${CHECKS.days}</b>${t.k[1]}</li><li><b>${CHECKS.stations}</b>${t.k[2]}</li><li><b>${dec(ERRORS.kota.all, lang)}°</b>${t.k[3]}</li></ul><p class="small">${t.miss.replace('{v}', dec(ERRORS.kota.valley, lang)).replace('{m}', dec(ERRORS.kota.mountain, lang))} ${t.upto} ${link('https://github.com/kota-weather/app/tree/scores', t.scores)}</p></section>
${learning(t, lang)}
<section class="phone" id="phone"><div class="say"><h2>${t.ph}</h2><p>${t.pp}</p></div><div class="steps"><div><h3>iPhone</h3>${list(t.ios)}</div><div><h3>Android</h3>${list(t.and)}</div></div></section>
</main>
<footer><div><p>${t.f1}</p><h2>${t.privacy}</h2><p>${t.f2}</p><p>${t.f3}</p></div><div><p>${t.data.replace(/\{(\w+)\}/g, (_, k) => LINKS[k])}</p><ul><li>${link('https://tally.so/r/Eq0e62', t.report)}</li><li>${link('https://github.com/kota-weather/app', t.code)}</li><li>${link(`${APP}licences.txt`, t.credits)}</li></ul></div></footer>
<script src="${up}page.js"></script>
</body>
</html>
`;
}
mkdirSync(new URL('site/mk/', import.meta.url), { recursive: true });
for (const lang of ['en', 'mk']) writeFileSync(new URL(lang === 'en' ? 'site/index.html' : 'site/mk/index.html', import.meta.url), page(lang));
writeFileSync(new URL('site/robots.txt', import.meta.url), `User-agent: *\nAllow: /\n\nSitemap: ${HOME}sitemap.xml\n`);
writeFileSync(new URL('site/sitemap.xml', import.meta.url), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${LANGS.map(([, , dir]) => `  <url><loc>${HOME}${dir}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log('written');
