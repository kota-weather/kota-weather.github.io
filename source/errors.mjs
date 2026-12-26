// Counts how far off every day-ahead forecast was, for the dot mountain on the page. Same method, stations and days as scripts/score.mjs in the app, but only the models Kota uses.
// node source/errors.mjs <path to the app's folder>   writes errors.json: how many checks fell in each 0.1 degree step.
import { writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url'; import { resolve } from 'node:path';
const app = (f) => import(pathToFileURL(resolve(process.argv[2], f)).href);
const { STATIONS, readStation } = await app('scripts/score.mjs'), { MODELS, median } = await app('src/forecast.js');
const ALL = MODELS, kota = { valley: [0, 0], mountain: [0, 0] }, FROM = '2026-09-24', TO = '2026-12-21', LIMIT = 15, bins = new Array(LIMIT * 20 + 1).fill(0);
let n = 0, near = 0, hours = 0, off = 0; const queue = [...STATIONS];
const get = async (u) => { for (let i = 0; ; i++) try { const r = await fetch(u, { signal: AbortSignal.timeout(240000) }); if (!r.ok) throw new Error(r.status); return await r.text(); } catch (e) { if (i > 2) throw e; } };
await Promise.all([1, 2, 3].map(async () => { for (let s; (s = queue.shift());) {
  const { place, measured } = readStation(await get(`https://www.ncei.noaa.gov/oa/global-historical-climatology-network/hourly/access/by-year/2026/psv/GHCNh_${s.id}_2026.psv`));
  const q = new URLSearchParams({ latitude: place.lat, longitude: place.lon, elevation: Math.round(place.elevation), hourly: 'temperature_2m_previous_day1', models: ALL.join(','), start_date: FROM, end_date: TO, timeformat: 'unixtime' });
  const { hourly } = JSON.parse(await get(`https://previous-runs-api.open-meteo.com/v1/forecast?${q}`)); let here = 0;
  hourly.time.forEach((t, i) => { const real = measured.get(t * 1000); if (real === undefined) return; const v = ALL.map((m) => hourly[`temperature_2m_previous_day1_${m}`]?.[i]); if (v.some((x) => typeof x !== 'number')) return; hours++; here++; kota[s.kind][0]++; kota[s.kind][1] += Math.abs(median(v) - real);
    for (const x of v) { const d = Math.round((x - real) * 10); n++; off += Math.abs(x - real); if (Math.abs(d) <= 20) near++; bins[Math.min(LIMIT * 10, Math.max(-LIMIT * 10, d)) + LIMIT * 10]++; } });
  console.log(s.name, here);
} }));
writeFileSync(new URL('../errors.json', import.meta.url), JSON.stringify({ from: FROM, to: TO, step: 0.1, first: -LIMIT, checks: n, within2: near, kota: { valley: +(kota.valley[1] / kota.valley[0]).toFixed(2), mountain: +(kota.mountain[1] / kota.mountain[0]).toFixed(2), all: +((kota.valley[1] + kota.mountain[1]) / hours).toFixed(2) }, bins }));
console.log(kota, { n, hours, within2: (near / n).toFixed(3), mean: (off / n).toFixed(2), top: Math.max(...bins), ends: [bins[0], bins.at(-1)] });
