// Writes site/index.html and site/mk/index.html from one template. Run: node build.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const APP = 'https://kota-weather.github.io/app/';
// Open-Meteo, read 2026-12-25 23:15, for 2026-12-26 12:00 at Titov Vrv (41.9936, 20.7990, 2747 m).
const MODELS = [['ECMWF', -9.9], ['ECMWF AI', -7.2], ['GFS', -9.6], ['GFS AI', -10.7], ['ICON', -8.6], ['Météo-France', -8.8], ['UK Met Office', -8.9], ['GEM', -8.3], ['JMA', -11.4], ['CMA', -10.2]];
const sorted = [...MODELS].sort((a, b) => b[1] - a[1]);
const MID = (sorted[4][1] + sorted[5][1]) / 2, NEAR = 1.5; // The app's own rule for "agrees".
const agree = MODELS.filter(([, v]) => Math.abs(v - MID) <= NEAR).length;
const [LOW, HIGH] = [-12, -6.5];
const at = (v) => `${(((v - LOW) / (HIGH - LOW)) * 100).toFixed(1)}%`;
const deg = (v, d = 0) => `${v.toFixed(d).replace('-', '−')}°`;
const PIN = '<svg viewBox="0 0 32 42" aria-hidden="true"><path d="M16 41C16 41 1.5 25.5 1.5 15.5a14.5 14.5 0 0 1 29 0C30.5 25.5 16 41 16 41Z"/><circle cx="16" cy="15.5" r="5.5"/></svg>';
const TEXT = {
  en: {
    title: 'Kota: a forecast for any point you tap', about: 'Tap any point on a 3D map and get its forecast at its real height, from up to ten weather models. Free, no account, no ads.',
    other: 'Македонски', otherUrl: 'mk/', otherLang: 'mk', phoneNav: 'On your phone',
    h1: 'A forecast for any point you tap, at its real height',
    lead: 'A village, a slope or a bare peak, not just the nearest town. Kota combines up to ten weather models into one value and shows you how many of them agree.',
    open: 'Open Kota', get: 'Put it on your phone', peak: 'Titov Vrv, 2747 m', town: 'Tetovo, 471 m', when: 'Forecast for 26 December 2026, 12:00. The two are 14 km apart.',
    scene: 'Kota’s 3D map of the Šar Mountains, with Titov Vrv above the valley of Tetovo',
    mh: 'Ten models, one number, and how far apart they are',
    m1: `Each row is what one model says for Titov Vrv at noon on 26 December. Kota shows the middle value, the median, and counts the models within ${NEAR}° of it.`,
    m2: `Here ${agree} of 10 agree. The fewer agree, the less you should count on the number.`,
    sh: 'What you see when you use it', sp: 'Kota opens on North Macedonia and works for the rest of the world too.',
    s: ['Tap a peak, and the forecast is for 2747 m, not for the valley below', 'Seven days, with the lowest and highest temperature of each', 'The weather over the whole country, hour by hour'],
    alt: ['Kota with a pin on Titov Vrv, showing minus 12 degrees and snow', 'The seven-day forecast for Titov Vrv', 'A temperature map of North Macedonia'],
    ph: 'On your phone, without an app store', pp: 'It opens from your home screen like any other app. Without a connection, places you saved or opened recently still show their last forecast.',
    ios: ['Open Kota in Safari', 'Tap Share', 'Choose “Add to Home Screen”'], and: ['Open Kota in Chrome', 'Open the menu with three dots', 'Choose “Install app” or “Add to Home screen”'],
    f1: 'Kota is free, with no account and no ads. It helps you plan and is not an official warning. Before you go into the mountains, check the official warnings too.', f2: 'This page uses no cookies.',
    report: 'Report a problem', code: 'Source code', credits: 'All licences',
    data: 'Weather data by {om}, {cc}; values here are the median of ten models. Map: {ofm}, © {omt}, data from {osm}. Terrain: produced using Copernicus data and information funded by the European Union, EU-DEM layers.',
  },
  mk: {
    title: 'Kota: прогноза за секоја точка што ќе ја допрете', about: 'Допрете која било точка на 3D карта и добијте прогноза за нејзината вистинска височина, од најмногу десет модели. Бесплатно, без сметка и без реклами.',
    other: 'English', otherUrl: '../', otherLang: 'en', phoneNav: 'На телефон',
    h1: 'Прогноза за секоја точка што ќе ја допрете, на нејзината вистинска височина',
    lead: 'Село, падина или гол врв, а не само најблискиот град. Kota спојува до десет прогностички модели во една вредност и покажува колку од нив се согласуваат.',
    open: 'Отвори ја Kota', get: 'Стави ја на телефон', peak: 'Титов Врв, 2747 м', town: 'Тетово, 471 м', when: 'Прогноза за 26 декември 2026, 12:00. Меѓу нив има 14 км.',
    scene: '3D картата на Kota со Шар Планина и Титов Врв над тетовската котлина',
    mh: 'Десет модели, една бројка и колку тие се разликуваат',
    m1: `Секој ред е прогнозата на еден модел за Титов Врв, на 26 декември напладне. Kota ја прикажува средната вредност, медијаната, и брои колку модели се на најмногу ${String(NEAR).replace('.', ',')}° од неа.`,
    m2: `Тука се согласуваат ${agree} од 10. Колку помалку се согласуваат, толку помалку треба да се потпрете на бројката.`,
    sh: 'Што гледате кога ја користите', sp: 'Kota се отвора на Македонија, а работи и за остатокот од светот.',
    s: ['Допрете врв и прогнозата е за 2747 м, а не за котлината под него', 'Седум дена, со најниската и највисоката температура за секој', 'Времето над целата земја, час по час'],
    alt: ['Kota со ознака на Титов Врв, минус 12 степени и снег', 'Прогноза за седум дена за Титов Врв', 'Карта на температурата во Македонија'],
    ph: 'На телефон, без продавница за апликации', pp: 'Се отвора од почетниот екран како секоја друга апликација. Без интернет, зачуваните и неодамна отворените места сè уште ја прикажуваат последната прогноза.',
    ios: ['Отворете ја Kota во Safari', 'Допрете „Share“', 'Изберете „Add to Home Screen“'], and: ['Отворете ја Kota во Chrome', 'Отворете го менито со три точки', 'Изберете „Инсталирај апликација“ или „Додај на почетен екран“'],
    f1: 'Kota е бесплатна, без сметка и без реклами. Помага при планирање и не е официјално предупредување. Пред да одите на планина, проверете ги и официјалните предупредувања.', f2: 'Оваа страница не користи колачиња.',
    report: 'Пријави проблем', code: 'Изворен код', credits: 'Сите лиценци',
    data: 'Податоци за времето: {om}, {cc}; вредностите тука се медијана од десет модели. Карта: {ofm}, © {omt}, податоци од {osm}. Терен: изработен со податоци и информации од Copernicus, финансирани од Европската Унија, EU-DEM.',
  },
};
const link = (url, text) => `<a href="${url}">${text}</a>`;
const LINKS = { om: link('https://open-meteo.com/', 'Open-Meteo.com'), cc: link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0'), ofm: link('https://openfreemap.org/', 'OpenFreeMap'), omt: link('https://www.openmaptiles.org/', 'OpenMapTiles'), osm: link('https://www.openstreetmap.org/copyright', 'OpenStreetMap') };
const list = (items) => `<ol>${items.map((i) => `<li>${i}</li>`).join('')}</ol>`;
function page(lang) {
  const t = TEXT[lang], up = lang === 'en' ? '' : '../';
  const row = ([name, v]) => `<li${Math.abs(v - MID) <= NEAR ? '' : ' class="off"'}><span>${name}</span><span class="track"><i class="band" style="left:${at(MID - NEAR)};right:calc(100% - ${at(MID + NEAR)})"></i><i class="mid" style="left:${at(MID)}"></i><i class="dot" style="left:${at(v)}"></i></span><span>${lang === 'mk' ? deg(v, 1).replace('.', ',') : deg(v, 1)}</span></li>`;
  const shot = (name, i) => `<figure><img src="${up}img/${name}-${lang}.webp" width="780" height="1688" loading="lazy" alt="${t.alt[i]}"><figcaption>${t.s[i]}</figcaption></figure>`;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self'; font-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t.title}</title>
<meta name="description" content="${t.about}">
<meta name="theme-color" content="#eef1f0">
<link rel="icon" href="${up}icon.svg">
<link rel="alternate" hreflang="${t.otherLang}" href="${t.otherUrl}">
<link rel="stylesheet" href="${up}style.css">
</head>
<body>
<header><a class="brand" href="./">${PIN}Kota</a><nav><a href="#phone">${t.phoneNav}</a><a href="${t.otherUrl}" lang="${t.otherLang}">${t.other}</a></nav></header>
<main>
<section class="hero">
<div class="lead"><h1>${t.h1}</h1><p>${t.lead}</p><div class="go"><a class="button" href="${APP}">${t.open}</a><a href="#phone">${t.get}</a></div></div>
<div class="scene"><picture><source media="(max-width: 700px)" srcset="${up}img/hero-phone.webp" width="1092" height="1400"><img src="${up}img/hero.webp" width="2400" height="1350" alt="${t.scene}"></picture>
<div class="mark peak" style="--x:45.2%;--y:30.6%;--px:40.3%;--py:34.8">${PIN}<p><b>−9°</b>${t.peak}</p></div>
<div class="mark town" style="--x:54.1%;--y:50.3%;--px:59%;--py:53.3"><p><b>6°</b>${t.town}</p></div></div>
<p class="when">${t.when}</p>
</section>
<section class="models"><div><h2>${t.mh}</h2><p>${t.m1}</p><p>${t.m2}</p></div>
<ul class="chart">${sorted.map(row).join('\n')}<li class="total"><span></span><span class="track"><strong style="left:${at(MID)}">${deg(Math.round(MID))}</strong></span><span></span></li></ul></section>
<section class="screens"><h2>${t.sh}</h2><p>${t.sp}</p><div class="shots" tabindex="0" role="group" aria-label="${t.sh}">${['now', 'days', 'layer'].map(shot).join('\n')}</div></section>
<section class="phone" id="phone"><div><h2>${t.ph}</h2><p>${t.pp}</p></div><div class="steps"><div><h3>iPhone</h3>${list(t.ios)}</div><div><h3>Android</h3>${list(t.and)}</div></div></section>
</main>
<footer><div><p>${t.f1}</p><p>${t.f2}</p></div><div><p>${t.data.replace(/\{(\w+)\}/g, (_, k) => LINKS[k])}</p><ul><li>${link('https://tally.so/r/Eq0e62', t.report)}</li><li>${link('https://github.com/kota-weather/app', t.code)}</li><li>${link(`${APP}licences.txt`, t.credits)}</li></ul></div></footer>
</body>
</html>
`;
}
for (const lang of ['en', 'mk']) writeFileSync(new URL(lang === 'en' ? 'site/index.html' : 'site/mk/index.html', import.meta.url), page(lang));
// One file per language that opens by itself, to look at the draft without a server.
mkdirSync(new URL('draft/', import.meta.url), { recursive: true });
const css = readFileSync(new URL('site/style.css', import.meta.url), 'utf8').replace(/url\((fonts\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${readFileSync(new URL(`site/${f}`, import.meta.url)).toString('base64')})`);
for (const lang of ['en', 'mk']) {
  const html = page(lang).replace(/<meta http-equiv[^>]+>\n/, '').replace(/<link rel="(icon|alternate)"[^>]+>\n/g, '').replace(/<link rel="stylesheet"[^>]+>/, () => `<style>${css}</style>`)
    .replace(/(src|srcset)="(?:\.\.\/)?(img\/[^"]+)"/g, (_, a, f) => `${a}="data:image/webp;base64,${readFileSync(new URL(`site/${f}`, import.meta.url)).toString('base64')}"`)
    .replace(`href="${TEXT[lang].otherUrl}"`, `href="kota-${TEXT[lang].otherLang}.html"`).replace('href="./"', 'href="#"');
  writeFileSync(new URL(`draft/kota-${lang}.html`, import.meta.url), html);
}
console.log(`${agree} of ${MODELS.length} agree, median ${MID.toFixed(2)}`);
