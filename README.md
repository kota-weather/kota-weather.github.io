# Kota website

The page that says what Kota is and leads to the app, in English and Macedonian.

- `build.mjs` holds the texts and the page template. `node build.mjs` writes `site/`, which is what gets published.
- To add a language: add it to `LANGS` and `TEXT` in `build.mjs`, and add app screens for it in `site/img/`.
- Kilimanjaro is the app's own satellite view, with the forecast for noon on 2026-12-26 in Moshi and on the summit. Oymyakon is two screens of the app from the same day. Both are fixed examples, not live. Satellite view: EOxCloudless, CC BY-NC-SA 4.0, so it is for non-commercial use only.
- `errors.json` holds how far off each of the 73,800 day-ahead forecasts was. `node source/errors.mjs <app folder>` counts them again from the public archives; change the dates in it to extend the period.
- `learning.json` holds the average miss of each day without and with the learning, from a test on past days (24 October to 23 December 2026, about 70 stations in the Balkans). The learning in the app started on 26 December 2026; its days are kept apart: the page fetches them from `live.json` on the app's branch `scores`, which grows by itself once a day.

## The film

Twelve real clips, 2.5 seconds each, 30 seconds in a loop. `scenes.json` holds the order, where each clip starts and the crop for phones. It starts by itself and has no pause; people who ask their device for less motion see a still picture.

`python source/film/cut.py <ffmpeg> <clips folder> <work folder>` cuts the clips and writes `site/film/`. Lightning must stay under three flashes a second, so that scene runs slowed down. `source/check/contrast.mjs` measures the text over every scene.

- Pexels (Pexels licence): rainforest 39621813, desert 33665977, sea 31292289, village 15848622, pine forest 10292320.
- Mixkit (Stock Video Free License; never use clips marked "Restricted"): city 2034, snowy peaks 4396, snow ridge 3378, storm 4423, stars over the Matterhorn 4281, forest trail 44340, above the clouds 4695.

The earlier 3D peaks (Matterhorn, K2, Denali, Aconcagua, Korab) are kept for later: `peaks.json`, `scene.py`, `night.sh`, `join.py`. They need the credits for swisstopo, Copernicus DEM and ArcticDEM if they are shown again.

Font: Commissioner, SIL Open Font License 1.1 (`site/fonts/LICENSE.txt`). Data credits are in the page footer.
