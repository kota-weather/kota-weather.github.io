# Kota website

The page that says what Kota is and leads to the app, in English and Macedonian.

- `build.mjs` holds the texts and the page template. `node build.mjs` writes `site/`, which is what gets published.
- To add a language: add it to `LANGS` and `TEXT` in `build.mjs`, and add app screens for it in `site/img/`.
- `film.json` says which place the film shows when, so the pin and the name follow it. `source/film/join.py` writes it together with the film.
- `climb.json` is a real forecast from Open-Meteo, read on 2026-12-26 for 12:00 that day, along the way from Zermatt to the Matterhorn. It is a fixed example, not live.
- The station figures are counted from the app's `scores` branch, up to 2026-12-21.

## The film

Peaks are drawn in Blender from measured heights (swisstopo, Copernicus DEM, ArcticDEM). `source/film/peaks.json` holds the camera and light for each. `night.sh` renders whatever is missing, `join.py` joins the peaks and the clips. Rock texture, snow cover, clouds and light are drawn, not photographed.

Clips from Pexels: rainforest 37218117, desert 33665977, forest 10292320, village 15848622, sea 31292289.

Font: Commissioner, SIL Open Font License 1.1 (`site/fonts/LICENSE.txt`). Data credits are in the page footer.
