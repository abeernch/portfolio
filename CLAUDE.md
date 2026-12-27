# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project shape

A hand-written static site — no `package.json`, no bundler, no build step, no linter, no test suite. Don't go looking for npm scripts; edits to HTML/CSS/JS are the deliverable. The only Node code is `scripts/sync-strava.mjs`, run by CI.

## Commands

**Preview locally** — serve over HTTP, not `file://`:

```bash
python -m http.server 8000     # or: npx serve .
```

`strava.html` falls back to a built-in synthetic demo dataset when the page is opened over `file://` or when `fetch('assets/strava-data.json')` fails, so a `file://` preview silently shows fake numbers.

**Refresh Strava data manually** (normally CI's job):

```bash
STRAVA_CLIENT_ID=… STRAVA_CLIENT_SECRET=… STRAVA_REFRESH_TOKEN=… node scripts/sync-strava.mjs
```

`.github/workflows/strava-sync.yml` runs this daily at 04:00 UTC and commits `assets/strava-data.json` with `[skip ci]` — hence the `chore: refresh Strava data` commits in history.

**Deploy** — push to `main`; GitHub Pages serves it at `https://abeernch.github.io/portfolio/`.

## Architecture

Ten standalone pages. Nine share `styles.css` (the design system) and `main.js`. There is no
templating, so the header, footer, icon sprite and `<head>` meta block are duplicated per page:
a nav change means editing every page except `photography.html`.
`/home/claude/scripts/shared_parts.py` (outside the repo) is only a convenience copy of these blocks.

```
index.html      home: intro (portrait, four-paragraph bio with current status), selected publications,
                awards, education, experience, skills, projects, English tests, contact icons
publications.html  full list by year, venue tag, DOI line, Walkthrough/arXiv/DOI buttons, BibTeX to copy
learning.html   learning lab, rendered from assets/learning/modules.js
strava.html     training log, drawn from assets/strava-data.json only (no invented numbers)
research.html            overview: lead + scope, live TDoA plot (#tdoaCanvas), one entry per paper
  research-fda.html      IEEE TAES 2023, FDA and ETB under target motion
  research-kappa.html    arXiv:2606.14372, kappa vs GDoP (under review, TAES-2026-2036)
  research-tvsd.html     IEEE TAES Early Access (Xplore 11868153), doi:10.1109/TAES.2026.3768140
  research-thesis.html   MS thesis, FDA practical considerations
photography.html  NOT LINKED. Still on legacy.css and still shows picsum.photos placeholders.
                  Re-link it only once real photographs replace the placeholders.
```

## Design system ("lab notebook")

Defined at the top of `styles.css` as tokens. Keep to these rules when editing:

- Roboto for text (`--font`), Roboto Slab for h1/h2 (`--font-head`), self-hosted variable woff2 in
  `assets/fonts/`. Monospace only for DOIs and code.
- White paper, graphite ink, one cobalt accent (`--accent`). Dark theme flips the same tokens.
- No borders, no shadows, no gradients, no glows, no blur. Group with space and flat `--field` surfaces.
- Radii are concentric: `--radius` 4px outside, `--radius-in` 2px for a control nested 2px inside.
- No italics (`em` renders upright), no all-caps labels, no eyebrows above headings, no pills or
  badges, no section numbers except where content is a real sequence (equations, thesis contributions).
- No middle-dot meta strings ("A · B · C"); use commas or separate lines.
- Motion only in answer to the visitor: role expand/collapse, project filter, menu sheet, the TDoA plot,
  plus the paper animations below and a 3px scroll-progress line. No scroll-in reveals. `prefers-reduced-motion` turns transitions off.
- Mobile first. Grids use `minmax(0, 1fr)` columns so long content never widens the page.

Icons are one inline SVG sprite per page (`#i-menu`, `#i-close`, `#i-sun`, `#i-moon`, `#i-external`,
`#i-download`, `#i-chevron`, `#i-mail`), 24 grid, 1.75 stroke, round caps. Add new icons in the same style.
Plus `#i-file`, `#i-copy`, `#i-check`, `#i-play`, `#i-pause`. Brand icons in the home contact row come from
Font Awesome Free 6.5.2 (brands) and Academicons 1.9.5 on jsDelivr; 1.9.4 does not exist.

**`main.js`** is a single IIFE of guarded feature blocks: mobile menu, header state, role accordion,
project filter with "show all", the live TDoA plot (receivers, emitter, closed-form candidates),
theme toggle (dispatches `themechange` so canvases redraw). Older blocks (reveal, counters,
lightbox) remain only for `photography.html`.

Favicon: `assets/favicon.svg` plus PNGs. Share image: `assets/og-image.png` (1200x630).
Each page carries canonical, Open Graph and Twitter meta tags.

## Research pages

The five research pages share a navigation rail (`.research-tabs-shell`) as plain `<a>` elements with
`is-active` + `aria-current="page"` on the current one. Paper pages use `.research-hero` then
`.paper-section`s with `.abstract-grid`, `.dark-band` (now a flat field, not inverted),
`.challenge-grid`, `.equation-band` + `.eq-block`, `.paper-figure`, `.tension-grid`,
`.conclusion-list`, `.cite-block`. MathJax 3 loads from jsDelivr with per-page macros.
Paper media lives in `assets/research/<paper>/`.

## Strava sync

Strava can rotate the refresh token on any refresh and then rejects the old one. The script writes
a rotated token to `$RUNNER_TEMP`, and the workflow step "Save rotated Strava refresh token" writes
it back to the `STRAVA_REFRESH_TOKEN` secret using `STRAVA_SECRET_PAT` (a fine-grained token for
this repository with Secrets read and write). Without that PAT the sync breaks at the next rotation,
which is what stopped it on 1 July 2026.

## Paper animations

`<figure class="anim" data-anim="tvsd|kappa">` is mounted by the last IIFE in `main.js`. Both run the same
closed-form solver on S = (-7,-5), (8,-6), (0,7) km with 50 m range-difference noise per epoch, only while
on screen, with a play/pause button, and start paused under `prefers-reduced-motion`. Readouts are
`[data-out=...]` elements. The TVSD path sits in the region where the physical root is the outer, more
variable one (checked numerically: Gamma between 1.45 and about 5 along the path). Paths near the
degeneracy loci break that and must not be used. The kappa view paints GDoP shading and the kappa = 0
contour once per resize, then moves a target around a 16.5 x 12.5 km ellipse that crosses both.
They appear on `research-tvsd.html`, `research-kappa.html` and as small versions on `research.html`.
