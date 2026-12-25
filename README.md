# Kota website

The page that says what Kota is and leads to the app, in English and Macedonian.

- `build.mjs` holds the texts and the page template. `node build.mjs` writes `site/`, which is what gets published, and `draft/`, one self-contained file per language for looking at it without a server.
- The figures are a real forecast from Open-Meteo, read on 2026-12-25 for 2026-12-26 12:00. The pictures are Kota's own map and screens.
- Font: Commissioner, SIL Open Font License 1.1 (`site/fonts/LICENSE.txt`). Weather, map and terrain credits are in the page footer.
