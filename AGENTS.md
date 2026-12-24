# Agent notes

This is a static GitHub Pages site. There is no build step.

## Cache version

GitHub Pages sends `Cache-Control: max-age=600`. Local CSS and JS files are loaded with a `?v=` query in `index.html` and `404.html`.

Whenever you change any CSS or JS file, change that version string on every local stylesheet and script URL. A new HTML page must request the matching CSS and JS, or a browser can mix a new page with cached older files.

## Content rules

- Do not invent facts, metrics, dates, or contact details.
- Keep the MSU source link off unless `js/config.js` enables it.
- About-card education lines stay as already approved: BCIT Software Development, graduated, with no date and no credential type; Kookmin University, bachelor's degree.
