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

Nine standalone pages share one `styles.css` and one `main.js`. There is no templating, so
nav markup and `<head>` boilerplate are duplicated per page — a nav change means editing all
nine.

```
index.html  learning.html  strava.html  photography.html
research.html            research opening: threads, index rail, paper cards
  research-fda.html      IEEE TAES 2023 · FDA / ETB under target motion
  research-kappa.html    arXiv:2606.14372 · kappa vs GDoP
  research-tvsd.html     arXiv:2607.10129 · TVSD branch selection
  research-thesis.html   MS thesis · FDA practical considerations
```

**`main.js`** is a single IIFE of independent feature blocks (hero spotlight, ambient waves,
reveal observers, work filter, lightbox, counters, …), each opening with an
element-existence guard so the same file is safe on every page. Add new shared behavior the
same way rather than branching on page identity.

**`styles.css`** (~5.3k lines) is ordered by banner-comment sections: tokens/reset → shared
primitives → per-page blocks (`PAGE: index.html`, `PAGE: strava.html`, …) → dark-theme
overrides → later fix-up sections appended at the end. New page styles go in a new
banner-marked section at the end, with its `[data-theme="dark"]` rules inline in the same
block (the convention the trailing sections use).

**Theming is split two ways.** `index`, `learning` and the five `research*` pages are
themeable: each `<head>` carries an inline pre-paint script that reads `localStorage.theme`
(falling back to `prefers-color-scheme`) and sets `data-theme` on `<html>`, with
`#themeToggle` in `main.js` flipping it. Copy that inline script verbatim into any new
themeable page or it will flash. `strava.html` and `photography.html` are fixed-theme with
their own self-contained visual systems — photography uses different `cinema-*` header
markup and its own Google Fonts link; strava is dark-only, loads Chart.js from jsDelivr, and
keeps a block of inline `<style>` plus all its chart logic inline in the page.

**`learning.html` is data-driven.** Modules render from `window.learningLabModules` in
`assets/learning/modules.js` — add a module by appending an entry there; no page-structure
changes needed. Module payloads live under `assets/learning/<id>/`.

## The research page family

The five research pages share a navigation rail (`.research-tabs-shell` / `.research-tab`),
duplicated in each file as plain `<a>` elements with `is-active` + `aria-current="page"` on
the current one. It used to be a JS tab switcher; that `researchTabs` IIFE has been removed
from `main.js`.

The four paper pages follow one template: `.research-hero` (title, byline,
`.research-hero-meta`, actions, animated SVG backdrop) then numbered `.paper-section`s using
the shared component vocabulary — `.abstract-grid` + `.abstract-aside`, `.dark-band` +
`.problem-grid`/`.challenge-grid`, `.equation-band` + `.eq-block`, `.paper-figure-img`,
`.tension-grid`, `.conclusion-list`, `.cite-block`. All four load MathJax 3 from jsDelivr;
`research-fda.html` and `research-thesis.html` declare the radar macros (`\AF`, `\T3dB`),
the two TDoA pages declare their own (`\kap`, `\A`, `\B`, `\q`, …). `research.html` also
loads MathJax for two inline expressions.

Paper media lives in `assets/research/<paper>/`. Figures were rendered from the arXiv PDFs
at 4x with PyMuPDF rather than taken from the arXiv HTML, which serves downscaled rasters.

## Traps in styles.css

**The background stripper** (around line 132) is three rules that fight anything setting a
background on a top-level `<section>`:

```css
main > section:not(.cta-strip):not(.dark-band):not(.research-tabs-shell) { background: transparent !important; }
main > section:nth-of-type(even):not(...)  { background: rgba(248,245,239,.55) !important; }
main > section:nth-of-type(even):not(...)  { background: var(--bone-light); }   /* ~line 170 */
```

Any new top-level section that needs its own background must be added to **all three**
`:not()` lists. The `nth-of-type(even)` pair in particular will silently override
`.cta-strip` and `.dark-band` otherwise, and the second one has higher specificity than a
plain class selector even without `!important`.

**`main > section` starts at `opacity: 0`** and is revealed by the `stage-in` class that
`main.js` adds via IntersectionObserver. When scripting a page for screenshots, add
`stage-in` to every `main > section` first or the page looks blank below the fold.

**Dark-band colour flips.** `.paper-section.dark-band` is ink-on-bone in light mode, but in
dark mode the surface flips to the *lighter* `--bone-deep` while the tokens it names
(`--bone-light`, `--bone-deep`) also flip — so anything inheriting the band's colour, or
using `var(--ink)` inside it, lands dark-on-dark. New components on a dark band need the
paired treatment used by `.problem-card`/`.challenge-card` (a forced-light rule plus a
`[data-theme="dark"]` flip). MathJax is the usual casualty: `mjx-container` is pinned to
`var(--ink)` globally, so dark bands override it to `color: inherit`.

**`text-transform: uppercase` mangles MathJax** — it turns β into B and ε into E and
collides superscripts. Keep it off any element that can contain inline math.
