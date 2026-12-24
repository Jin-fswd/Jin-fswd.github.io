# Hyung jin (Jin) Ahn · portfolio

Personal site for [https://jin-fswd.github.io/](https://jin-fswd.github.io/).

Plain HTML, CSS, and JavaScript. GitHub Pages can serve it from the root of `main` with no build step.

## Local preview

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

## Language

The page loads in English. Use the **EN / 한국어** toggle to switch. The choice is stored in the browser.

## Later additions

Edit `js/config.js`:

- `resumeUrl`, `linkedinUrl`, and `email` stay hidden while empty
- `MSU_SOURCE_LINK.enabled` is `false` by default; set it to `true` to show the MSU source repository link

## Daily improvements

See [docs/ROADMAP.md](docs/ROADMAP.md). Each checklist item is meant to be one commit.
