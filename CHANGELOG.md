# CHANGELOG

## [Unreleased]

### Changed

- Logo import now uses the
  [`@richardmcquiston01/svg-logo-import`](https://www.npmjs.com/package/@richardmcquiston01/svg-logo-import)
  package, which was extracted from this app. Logos that use `<use>` or
  `<symbol>` copies now import those shapes instead of skipping them.

### Added

- Vite + React + TypeScript app shell with Tailwind CSS and a dark green theme.
- Vitest with Testing Library, oxlint, Prettier, and a GitHub Actions CI workflow.
- Vercel Web Analytics (`@vercel/analytics`).
- Floating Ko-fi donate card and `.github/FUNDING.yml`.
- Core geometry model (mm, top-left origin): card sizes, anodized aluminum
  material, path helpers, curve flattening and bounds.
- Font registry (Arial, Times New Roman, Courier New, Georgia) with
  metric-compatible outlines from Arimo, Tinos, Cousine and Gelasio.
- Text layout helpers: fit-to-width with a minimum cap height, line stacking
  and layout warnings.
- SVG exporter (layered export and on-screen preview) and a live card preview
  with a material color picker.
- Classic Centered template, the details form (font picker, scored border and
  cut outline toggles), layout warnings, and SVG download.
- DXF (R12), xTool Studio (.xs) and LightBurn (.lbrn2) exporters, and
  "Download all (.zip)".
- xTool machine picker (F1 Ultra, F2, F2 Ultra MOPA, F2 Ultra UV, X1 Fiber,
  MOPA and UV); the choice is remembered.
- Modern Split, Logo Badge, Monogram Minimal and QR Contact templates.
- SVG logo upload for Logo Badge (paths and basic shapes, transforms and arcs);
  initials in a scored circle when there is no logo.
- Vector QR code holding a vCard 3.0 or the website, engraved inverted for
  anodized metal.
- Template gallery with live thumbnails of your card.
- The form, template, preview color and logo are saved in the browser, with a
  "Start over" button.
- "Show at about actual size" preview toggle and a clearer layout warnings
  panel that screen readers announce.
- Playwright end-to-end tests (every template and format, saving, keyboard
  use) with axe accessibility checks, run in CI.

### Changed

- The three steps are now an accordion with one step open at a time.
  Clicking a template opens the details step, and "Next" buttons move on, so
  the workflow fits on one screen. Collapsed steps show a short summary.
- The details form uses two columns, and the template gallery shows smaller
  cards, three per row.
- Uploaded logos are repaired instead of trimmed: strokes and lines become
  filled outlines at their full width (merged so nothing overlaps), and text
  is drawn with the font embedded in the SVG (TrueType, WOFF or WOFF2), or
  the closest app font with a note. `<line>`, `<tspan>`, `<textPath>` and
  simple `<style>` class rules are now supported.

- README rewritten with a screenshot, usage steps, examples and features.
  Format, machine, settings and limits details moved to `LASER_FILES.md`;
  `ROADMAP.md` now lists planned ideas.

- The donate card starts as a small "Support this project" pill unless the
  screen is wide enough to show it beside the app.

### Fixed

- Glyph outlines are now explicitly closed, so text fills correctly in DXF and
  LightBurn.
