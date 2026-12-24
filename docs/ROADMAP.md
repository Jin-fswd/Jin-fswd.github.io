# Roadmap

One small improvement per day. Each item is independent and worth a single commit.

- [ ] Add a visible focus style for in-page skip-link landing targets
- [ ] Add `aria-current` to the nav link for the section in view
- [ ] Make the language toggle announce the active language to screen readers
- [ ] Persist reduced-motion preference in a class on `<html>` for easier CSS hooks
- [ ] Add a print stylesheet that keeps the MSU case study readable
- [ ] Self-host the two webfonts to remove the Google Fonts request
- [ ] Add `font-display: swap` fallback metrics to reduce layout shift
- [ ] Compress `assets/og.png` and add a WebP alternate
- [ ] Add a 32×32 PNG favicon fallback for older browsers
- [ ] Add Korean copy to `404.html`
- [ ] Add a short MSU learner-flow section: enroll, watch, quiz, certificate
- [ ] Document the Stripe Checkout and webhook path in the case study
- [ ] Document certificate eligibility rules from the platform code
- [ ] Add a note on Google Cloud Storage image uploads in the architecture list
- [ ] Expand the bookmarq card with the public/private bookmark rule
- [ ] Expand the MkDocs card with the guide’s chapter list
- [ ] Add a “stack by project” table on the About section
- [ ] Add Open Graph locale tags that switch with the language toggle
- [ ] Add a JSON-LD `WebSite` block next to the existing `Person` block
- [ ] Add a Content Security Policy meta tag suitable for GitHub Pages
- [ ] Add a simple HTML validator check in GitHub Actions
- [ ] Add a link checker for outbound URLs in GitHub Actions
- [ ] Add a Playwright smoke test for language toggle and MSU CTA
- [ ] Add a Playwright check that the MSU source link stays hidden by default
- [ ] Add an axe accessibility scan in CI
- [ ] Add a Lighthouse CI budget for the homepage
- [ ] Animate the architecture arrows only when motion is allowed
- [ ] Add a subtle hover state for project cards
- [ ] Add keyboard shortcuts: `1` Work, `2` About, `3` Contact
- [ ] Add a Korean glossary for stack names that stay in English
- [ ] Add `hreflang` alternate hints for English and Korean
- [ ] Add a last-updated date in the footer, sourced from the latest commit
- [ ] Add resume, LinkedIn, and email through `js/config.js` when those URLs exist
- [ ] Turn on `MSU_SOURCE_LINK` in `js/config.js` when the source repo is ready to share
