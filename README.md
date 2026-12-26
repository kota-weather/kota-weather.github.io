# Kota website

The page that says what Kota is and leads to the app, in English and Macedonian.

- `build.mjs` holds the texts and the page template. `node build.mjs` writes `site/`, which is what gets published.
- To add a language: add it to `LANGS` and `TEXT` in `build.mjs`, and add app screens for it in `site/img/`.
- `film.json` says which place the film shows when, so the pin and the name follow it. `source/film/join.py` writes it together with the film.
- `climb.json` is a real forecast from Open-Meteo, read on 2026-12-26 for 12:00 that day, along the way from Zermatt to the Matterhorn. It is a fixed example, not live.
- The station figures are counted from the app's `scores` branch, up to 2026-12-21.

## The film

Twelve real clips, 2.5 seconds each, 30 seconds in a loop. `scenes.json` holds the order, where each clip starts, the crop for phones, the weather card in both languages and the two traced routes (points in the 1920 x 1080 picture, for a few moments of the scene). The page draws the cards and routes, so their text is sharp and can be translated; the readings are examples, and the footer says so.

`python source/film/cut.py <ffmpeg> <clips folder> <work folder>` cuts the clips and writes `site/film/`. Lightning must stay under three flashes a second, so that scene runs slowed down. `source/check/scenes.mjs` takes a picture of every scene.

- Pexels (Pexels licence): rainforest 39621813, desert 33665977, sea 31292289, village 15848622, pine forest 10292320.
- Mixkit (Stock Video Free License; never use clips marked "Restricted"): city 2034, rock face 4387, snow ridge 3378, storm 4423, ski slope 3338, forest trail 44340, above the clouds 4695.

The earlier 3D peaks (Matterhorn, K2, Denali, Aconcagua, Korab) are kept for later: `peaks.json`, `scene.py`, `night.sh`, `join.py`. They need the credits for swisstopo, Copernicus DEM and ArcticDEM if they are shown again.

Font: Commissioner, SIL Open Font License 1.1 (`site/fonts/LICENSE.txt`). Data credits are in the page footer.
