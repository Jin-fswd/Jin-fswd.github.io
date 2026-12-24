# Roadmap

One small improvement per day. Each item is independent and worth a single commit.

- [x] Snap the wheel to the nearest card after inertia ends
- [x] Keep focus on the opened card’s matching wheel button after close
- [x] Make the detail card animate from its arc position
- [x] Return the detail card to the arc on close
- [x] Pause inertia when a detail view opens
- [x] Add a reduced-motion path that jumps instead of spinning
- [ ] Add a visible “spin” affordance on the first card hover
- [ ] Announce the front card name to screen readers after a spin
- [ ] Add Korean accessible names for cloned wheel cards
- [ ] Add a hash for the closed wheel state
- [ ] Support Home and End to jump to the first and last project
- [ ] Add a skip control that focuses the MSU card
- [ ] Increase tap targets on the language toggle for phones
- [ ] Tune wheel radius separately for short laptop screens
- [ ] Keep the front-card label from covering the lowest visible card
- [ ] Self-host the three webfonts
- [ ] Add a 32×32 PNG favicon fallback
- [ ] Compress the social preview image
- [ ] Add Korean copy to `404.html`
- [ ] Add Open Graph text that switches with the language toggle
- [ ] Add a JSON-LD `Person` block with GitHub and LinkedIn
- [ ] Add a Content Security Policy meta tag for GitHub Pages
- [ ] Add an HTML validator check in GitHub Actions
- [ ] Add a link checker for outbound URLs
- [ ] Add a Playwright test for drag that does not open a card
- [ ] Add a Playwright test for hash open, close, and back
- [ ] Add a Playwright test that MSU is the front card on load
- [ ] Add an axe scan for the wheel and detail dialog
- [ ] Add a Lighthouse CI budget for the homepage
- [ ] Translate the noscript project list completely in Korean
- [ ] Add a print stylesheet for the project list
- [ ] Show resume on the About card when `resumeUrl` is set
- [ ] Turn on `MSU_SOURCE_LINK` only when the source repo is ready to share
- [ ] Add a short credit line for the wheel in the page footer
- [ ] Add a visible caption under each card illustration in the detail view
- [ ] Remember the last language choice before first paint
