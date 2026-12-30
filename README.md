# Hyung jin (Jin) Ahn · portfolio

Personal site for [https://jin-fswd.github.io/](https://jin-fswd.github.io/).

Plain HTML, CSS, and JavaScript. GitHub Pages can serve it from the root of `main` with no build step.

The first screen is a spinning wheel of project cards. Drag, scroll, or use the arrow keys to turn it. Home and End jump to the first and last project. A skip control focuses the MSU card. Open a card for details.

## Local preview

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

## Language

The page loads in English. Use the **EN / 한국어** toggle to switch.

## Asset versions

GitHub Pages caches files for about 10 minutes. Every local CSS and JS URL in `index.html` and `404.html` includes a `?v=` query. Change that version whenever a CSS or JS file changes, so a new page always loads its matching files.

## Later additions

Edit `js/config.js` for GitHub, LinkedIn, resume, and email. `MSU_SOURCE_LINK.enabled` stays `false` unless the MSU source link should appear.

## Wheel credit

The card wheel is adapted from `cm-rotate.js`, Copyright (c) 2013 Jongmin Kim ([http://cmiscm.com](http://cmiscm.com)), MIT licensed. The licence text is in `js/cm-rotate.js`.

## Daily improvements

See [docs/ROADMAP.md](docs/ROADMAP.md). Each checklist item is meant to be one commit.
