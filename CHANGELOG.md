# CHANGELOG

## [Unreleased]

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

### Fixed

- Glyph outlines are now explicitly closed, so text fills correctly in DXF and
  LightBurn.
