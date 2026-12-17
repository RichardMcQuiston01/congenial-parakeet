# Implementation Plan: Laser Engraving Business Card Generator Demo

## 1. Goal

A browser app, deployed on Vercel. The user picks a business card template, fills in their details, sees a live preview, and downloads laser-ready files:

| Format   | Target software           | How it is made                                                    |
| -------- | ------------------------- | ----------------------------------------------------------------- |
| `.svg`   | Any (LightBurn, Inkscape) | Our own SVG serializer, text converted to paths                   |
| `.dxf`   | Any CAD/laser software    | Our own DXF writer (R12/AC1009 `POLYLINE`s)                       |
| `.xs`    | xTool Studio              | `@richardmcquiston01/unofficial-xcs-writer` (`createXCS`)         |
| `.lbrn2` | LightBurn                 | `@richardmcquiston01/unofficial-lb-writer` (`createLbrn2Project`) |

Everything runs client-side. No user data leaves the browser, so there is no backend, database, or auth.

## 2. Stack

| Concern       | Choice                                      | Why                                                                       |
| ------------- | ------------------------------------------- | ------------------------------------------------------------------------- |
| App           | **Vite + React + TypeScript**               | No backend is needed, so a static SPA is simpler and cheaper than Next.js |
| Styling       | Tailwind CSS                                | Stack default                                                             |
| Forms         | Plain React state                           | A handful of fields; no form library needed                               |
| Fonts → paths | `opentype.js` (already a dep of xcs-writer) | Text becomes vector outlines; see 3.6 for the four fonts                  |
| QR codes      | `qrcode-generator` (module matrix only)     | We draw the modules as vector squares ourselves                           |
| Zip download  | `fflate` (already a dep of xcs-writer)      | "Download all" as one `.zip`                                              |
| Logo import   | `@richardmcquiston01/svg-logo-import`       | Turns uploaded SVG logos into filled, non-overlapping outlines            |
| Analytics     | `@vercel/analytics` (`<Analytics />`)       | Cookieless page views; enabled in the Vercel project's Analytics tab      |
| Tests         | Vitest + Testing Library, Playwright + axe  | Unit, component and snapshot tests; browser and accessibility tests       |
| Hosting       | Vercel (static, Git integration)            | Preview deploy per PR, production from `main`                             |

## 3. Architecture

One geometry model, many renderers. Templates never know about file formats; exporters never know about templates.

```
 form values ─┐
 card size  ──┼─► template.build() ─► CardDocument (mm) ─┬─► SVG  (preview + export)
 options    ──┘                                          ├─► DXF
                                                         ├─► XS    (xcs-writer)
                                                         └─► LBRN2 (lb-writer)
```

### 3.1 Core types (`src/core/types.ts`)

```ts
/** All units are millimetres, origin top-left, y down. */
export type LayerKind = 'engrave' | 'score' | 'cut';

export interface CardSize {
  id: CardSizeId;
  label: string;
  widthMm: number;
  heightMm: number;
  cornerRadiusMm: number;
}

export type PathCommand =
  | { type: 'M' | 'L'; x: number; y: number }
  | { type: 'Q'; x1: number; y1: number; x: number; y: number }
  | {
      type: 'C';
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      x: number;
      y: number;
    }
  | { type: 'Z' };

export interface CardShape {
  id: string;
  layer: LayerKind;
  commands: PathCommand[];
  /** Kept so XS/LBRN2 can emit editable text where the format supports it. */
  sourceText?: { text: string; fontId: FontId; sizeMm: number };
}

export interface CardDocument {
  size: CardSize;
  shapes: CardShape[];
  warnings: string[]; // e.g. "Company name shrunk to 2.1 mm to fit"
}

export interface CardTemplate {
  id: TemplateId;
  name: string;
  description: string;
  usedFields: TextFieldKey[]; // shown in the form, in order
  requiredFields: TextFieldKey[];
  /** Returns an error when a required field is blank. */
  build(
    fields: CardFields,
    size: CardSize,
    options: BuildOptions
  ): Result<CardDocument>;
}
```

### 3.2 Layers and laser conventions

| Layer     | Purpose                       | SVG/DXF color | LightBurn layer |
| --------- | ----------------------------- | ------------- | --------------- |
| `engrave` | Filled text, logo, QR         | Black `#000`  | 00 (fill)       |
| `score`   | Thin decorative lines/borders | Blue `#00f`   | 01 (line)       |
| `cut`     | Card outline (optional)       | Red `#f00`    | 02 (line)       |

The cut outline is **off by default**, because the default material is a pre-cut metal blank (see 3.3). It stays as a toggle for users cutting their own cards from other stock.

### 3.3 Material

The default, and only material in v1, is **3/64" (1.19 mm) anodized aluminum**: a generic pre-cut business card blank.

- Defined once in `src/core/materials.ts` as `{id, label, thicknessMm, xtoolMaterialKey, previewColor}`, so more materials can be added later without touching templates.
- **XS:** `.setMaterial('Silver Anodized Aluminum', 1.19)`. That is the closest `XTOOL_MATERIALS` entry. It only labels the canvas; xTool Studio does not apply its recommended power/speed from it.
- **LBRN2, SVG, DXF:** these formats carry no material, so the material shows only in the file name and the on-screen note.
- **Engraving:** anodized aluminum is engraved by removing the dye layer, so all engrave shapes are filled and score lines are single passes. Nothing is cut.
- **Preview:** the card shows as anodized aluminum, with a color swatch (black, silver, blue, red, gold) for looks only. The engraved areas show as bare silver metal.

### 3.4 Size-agnostic templates

Templates lay out against the card's `widthMm`/`heightMm` and a safe margin, never fixed coordinates. That makes adding sizes later a data change, not a rewrite.

- Layout helpers: `insetRect`, `columns(ratio)`, `stackText(lines, box, align)`, `fitTextToWidth(text, font, maxWidth, minSize)`.
- `fitTextToWidth` shrinks text down to a minimum legible size (default 1.8 mm cap height) and adds a warning instead of overflowing.
- Snapshot tests render every template at every registered size to catch overflow early.

### 3.5 Card sizes (`src/core/cardSizes.ts`)

| id        | Size                        | Notes                                    |
| --------- | --------------------------- | ---------------------------------------- |
| `us`      | 88.9 × 50.8 mm (3.5 × 2 in) | **Default, only size exposed in v1**     |
| `iso-id1` | 85.6 × 53.98 mm             | Credit-card size; most metal blanks — v2 |
| `eu`      | 85 × 55 mm                  | Europe — v2                              |

All three are in the registry from day one, with `enabled: false` on the two future sizes. The size picker UI is hidden until more than one size is enabled.

### 3.6 Fonts

Four standard fonts that xTool Studio users already have installed (they ship with Windows and macOS):

| Picker label    | Name written to `.xs` (`fontFamily`) | Bundled outline font (metric-compatible) | License |
| --------------- | ------------------------------------ | ---------------------------------------- | ------- |
| Arial           | `Arial`                              | Arimo                                    | OFL 1.1 |
| Times New Roman | `Times New Roman`                    | Tinos                                    | OFL 1.1 |
| Courier New     | `Courier New`                        | Cousine                                  | OFL 1.1 |
| Georgia         | `Georgia`                            | Gelasio                                  | OFL 1.1 |

- Arial, Times New Roman, Courier New and Georgia are licensed fonts, so the app can't ship their files. It ships the open fonts in the third column instead. Each has the same letter widths as the font it stands in for, so text lays out the same.
- **XS:** text is written as an editable text object named with the standard font (e.g. `fontFamily: 'Arial'`), with glyph outlines from the bundled font (`layoutGlyphText`). xTool Studio finds the installed font by name, so the user doesn't have to pick a replacement. `unofficial-xcs-writer` already does this with Arimo for Arial (`loadDefaultFont`).
- **SVG, DXF, LBRN2:** text is converted to paths, so fonts never need to be installed.
- Font files come from the `@fontsource/*` packages (latin subset, 400 and 700 WOFF, licenses ship in each package). Vite `?url` imports give them hashed asset URLs; they are fetched and parsed on demand. The preview chunk (opentype.js) is lazy-loaded.

## 4. Templates (v1: five)

All templates share one field set, so switching templates keeps what the user typed. Each template marks which fields it uses and which are required.

Shared fields: `fullName`\*, `jobTitle`, `company`, `phone`, `email`, `website`, `addressLine`, `fontId`, `showBorder`, `qrContent` (`vcard` or `website`). The logo is not a field: the uploaded SVG is kept in app state and passed to the template as `BuildOptions.logo`.

| #   | Template             | Layout                                                                                                                                                  | Uses                                        |
| --- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| 1   | **Classic Centered** | Name large and centered, title beneath, thin scored rule, contact lines centered along the bottom. Optional scored inset border.                        | name, title, company, phone, email, website |
| 2   | **Modern Split**     | Vertical scored rule at ~40% width. Left: name + title stacked bottom-left. Right: contact lines right-aligned.                                         | name, title, phone, email, website, address |
| 3   | **Logo Badge**       | Left third: uploaded SVG logo (scaled to fit), or an auto monogram (initials in a circle) when no logo is given. Right: name, title, company, contacts. | all                                         |
| 4   | **Monogram Minimal** | Large engraved initials top-left as a design element; name and one contact line small, bottom-right. Strong negative space for metal cards.             | name, title, email _or_ website             |
| 5   | **QR Contact**       | Left three-fifths: name, title, contacts. Right: vector QR code holding a vCard 3.0 (or just the website URL, user's choice).                           | name, title, company, phone, email, website |

Build order: 1 → 2 → 5 → 3 → 4. Template 1 proves the pipeline; 5 adds the QR code; 3 adds SVG import, the riskiest part.

Logo upload rules (implemented in the [`@richardmcquiston01/svg-logo-import`](https://github.com/RichardMcQuiston01/svg-logo-import) package; `features/svgImport.ts` supplies the four app fonts as fallbacks): SVG only, ≤ 200 KB, parsed with `DOMParser`; `<path>`, `<rect>`, `<circle>`, `<ellipse>`, `<line>`, `<polygon>`, `<polyline>` and `<text>` are kept (scripts and external refs dropped), converted to `PathCommand[]`, scaled to fit its box. Group and element `transform`s are applied and arcs become cubic curves. Styles come from presentation attributes, the `style` attribute and simple `<style>` rules (tag, `.class`, `#id`), with inheritance. Strokes are widened into filled outlines with Clipper2 (`clipper2-ts`, loaded only when needed), honouring width, caps, joins and miter limit; when a logo has strokes, every shape is then merged into non-overlapping outlines so even-odd laser fills leave no holes. Text (`<tspan>`, `<textPath>`, letter-spacing, text-anchor) is drawn with the logo's embedded `@font-face` font (data: URLs only; WOFF2 is unpacked with `woff2-encoder`, loaded only when needed), else the closest of the four app fonts with a warning. `<use>` and `<symbol>` copies are expanded, with a loop guard. `<image>` is skipped with a warning. At most 20,000 path commands.

QR codes: `qrcode-generator`, error correction M, the text encoded as UTF-8 bytes. Anodized aluminum engraves light on dark, so the laser engraves the **light** modules and a 2-module quiet zone; the untouched dark anodizing forms the dark modules. Light modules are merged into horizontal runs to keep the file small. A warning appears when a module is under 0.4 mm. Tests decode the engraved pattern with `jsqr`.

## 5. Export details

### 5.1 SVG

- `width="88.9mm" height="50.8mm" viewBox="0 0 88.9 50.8"` so laser software imports at true size.
- One `<g id="engrave|score|cut">` per layer; engrave paths filled, score/cut stroked at 0.1 mm, no fill.
- The same serializer drives the on-screen preview (with a card-colored background, e.g. anodized black / brushed silver / wood, as a cosmetic toggle).

### 5.2 DXF

- Small in-house writer (`src/exporters/dxf.ts`): AutoCAD R12 (`AC1009`), which needs no object handles and opens in nearly every laser and CAD program. Header with `$INSUNITS = 4` (mm), one DXF layer per `LayerKind` (`ENGRAVE` 7, `SCORE` 5 blue, `CUT` 1 red), curves flattened to `POLYLINE`/`VERTEX` with a 0.02 mm chord tolerance, y-axis flipped (DXF is y-up).
- Verified in tests by parsing with `dxf-parser` (dev dependency only).
- Engrave fills are closed polylines; the laser software applies the fill.

### 5.3 XS (xTool Studio)

- `createXCS(machine)` → `.setMaterial(...)` (see 3.3) → `.addPath()` per shape with `processing` set per layer → `.toXsBytes()`.
- Text: shapes keep `sourceText`, so we can emit `.addText()` with a `layoutGlyphText()` layout, giving editable text in xTool Studio. Fall back to paths if that fails.
- Machine picker, **defaulting to F2 Ultra MOPA**, limited to these xTool models. Each maps to an `XTOOL_MACHINES` key in `unofficial-xcs-writer`, which supplies the device id and default power:

  | Picker label   | `XTOOL_MACHINES` key | `laserModule` | Device code     | Verified against a real xTool Studio file |
  | -------------- | -------------------- | ------------- | --------------- | ----------------------------------------- |
  | F1 Ultra       | `F1 Ultra`           | —             | `GS002`         | In the package's samples                  |
  | F2             | `F2`                 | —             | `GS006`         | Yes                                       |
  | F2 Ultra MOPA  | `F2 Ultra`           | —             | `GS004-CLASS-4` | Yes (dual source, power `[60, 40]`)       |
  | F2 Ultra UV    | `F2 Ultra UV`        | —             | `GS009-CLASS-4` | Yes                                       |
  | X1 – Fiber 30W | `X1`                 | `Fiber 30W`   | `JS001`         | Yes                                       |
  | X1 – MOPA 60W  | `X1`                 | `MOPA 60W`    | `JS001`         | Yes                                       |
  | X1 – UV 5W     | `X1`                 | `UV 5W`       | `JS001`         | Yes                                       |

  X1 entries use `unofficial-xcs-writer` 0.11.0 (X1 + `laserModule` support). The dual-source F-series machines also set `processingLightSource: 'red'` (xTool's name for the fiber/IR/MOPA source) so anodized aluminum isn't run on the diode.

  The list lives in `src/exporters/xtoolMachines.ts` as `{label, machineKey, laserModule?}[]`, so adding a model later is one line. A unit test asserts every `machineKey` exists in `XTOOL_MACHINES`. The last choice is saved in `localStorage` and overrides the default on later visits. Note: xTool Studio keeps every machine a project was ever switched to under `devices/`, so tests and debugging should read `project.json` → `activeDeviceId`, not just the first device file.

- A visible note under the picker: _processing values are starting points; confirm power/speed before you run._
- Starting values (`XS_PROCESSING` in `src/exporters/xs.ts`): engrave `FILL_VECTOR_ENGRAVING` power 20 %, 2000 mm/s, density 180 (from a real X1 fill profile); score `VECTOR_ENGRAVING` 20 %, 1000 mm/s; cut `VECTOR_CUTTING` at xTool's own new-profile defaults (1 %, 16 mm/s), so it does nothing until the user sets it.
- Known limitation: xcs-writer always writes `fontSubfamily: "Regular"`, so bold text carries bold outlines but a Regular style. Editing that text in xTool Studio re-renders it in the regular weight.
- Validate output with `assertXsFormat` in tests.

### 5.4 LBRN2 (LightBurn)

- `createLbrn2Project()` → `addCutSetting` for all three layers, always in order so they land on LightBurn layers 00/01/02 → `toXml()`.
- Shapes are flattened (0.02 mm) and y-flipped. The package's `pathShape` only writes open polylines, and LightBurn won't fill an open shape, so the exporter writes its own closed `<Shape Type="Path">` (a final segment back to vertex 0) with the package's `fmt`/`xform` helpers and inserts them before `</LightBurnProject>`.
- Starting values: engrave Scan 20 % / 100 mm/s, score Cut 20 % / 50 mm/s, cut Cut 20 % / 10 mm/s.
- Validate with `assertLbrn2Format` in tests.

### 5.5 Download

- Per-format buttons plus "Download all (.zip)" (fflate). The exporters load on the first click.
- File name: `business-card-{template}-{slugified-name}.{ext}`.
- Every exporter returns `{ok: true, data} | {ok: false, error: string}`; the UI shows the error and keeps the other formats working.

## 6. UI

Single page, two columns (stacks on mobile). The left column is an accordion with one step open at a time, so the workflow fits on one screen (checked by e2e at 1280×900). Clicking or tapping a template opens step 2; arrow keys change the template without moving on, and "Next" buttons advance for keyboard users. Collapsed steps show a summary (template name; name and font; download status).

1. **Template gallery** — 5 thumbnails rendered live from sample data.
2. **Form** — fields for the chosen template, font picker (Arial, Times New Roman, Courier New, Georgia — see 3.6), border/cut toggles, logo upload.
3. **Preview** — true-aspect SVG, zoom toggle, anodized color swatch (preview only), warnings list (text shrunk, field too long, logo too complex).
4. **Export panel** — format buttons, xTool machine picker (F1 Ultra, F2, F2 Ultra MOPA, F2 Ultra UV, X1 Fiber/MOPA/UV) for XS, zip button.
5. Footer — Ko-fi donate block, GitHub link, license.

Form state persists in `localStorage` so a refresh does not lose input. Accessibility: labelled inputs, keyboard-reachable gallery, WCAG AA contrast.

Saved state: `bcg.workspace.v1` holds the template, fields, cut toggle and preview color; `bcg.logo.v1` holds the uploaded SVG text (at most 200 KB). Each value is validated on load and falls back to its default, so an old or edited save cannot break the app. "Start over" restores the sample card.

The donate card shows in full only on screens at least 112rem (1792 px) wide, where it fits beside the content. Narrower screens get a small pill that opens the card; e2e tests check that neither covers the preview.

## 7. Project layout

```
src/
  App.tsx      header, footer, analytics
  core/        types.ts, cardSizes.ts, materials.ts, geometry.ts (transform, bbox, flatten), layout.ts, fonts.ts, fileName.ts
  templates/   classicCentered.ts, modernSplit.ts, logoBadge.ts, monogramMinimal.ts, qrContact.ts, common.ts, fields.ts, index.ts
  features/    qr.ts, vcard.ts, svgImport.ts (logo import via svg-logo-import, with the app fonts as fallbacks)
  exporters/   svg.ts, dxf.ts, xs.ts, lbrn2.ts, zip.ts, xtoolMachines.ts
  components/  Workspace.tsx, StepPanel.tsx, TemplateGallery.tsx, CardForm.tsx, LogoInput.tsx, CardPreview.tsx, DownloadPanel.tsx, DonateCard.tsx
  hooks/       useTemplateFonts.ts
  ui/          savedWorkspace.ts (localStorage), download.ts
  test/        test helpers (fonts, sample document)
(fonts)        @fontsource/arimo, tinos, cousine, gelasio (npm, OFL 1.1)
e2e/           Playwright browser tests
docs/          PLAN.md, images/
Unit tests sit next to the code they test (*.test.ts, *.test.tsx).
```

## 8. Testing

- **Unit:** geometry (flatten, transform, bbox), `fitTextToWidth`, vCard string, logo import (rejects scripts and external refs; strokes, CSS classes, text, `<textPath>`, embedded TTF/WOFF/WOFF2 fonts).
- **Snapshot:** every template × every registered size → SVG snapshot; assert no shape leaves the safe area.
- **Exporters:** XS passes `assertXsFormat`; LBRN2 passes `assertLbrn2Format`; DXF parses with `dxf-parser` and has the expected layers and units.
- **E2E (Playwright, `npm run test:e2e`):** for each template, fill the form and download each format (file is non-empty); saved state survives a reload; logo upload, including a logo with strokes and text in an embedded WOFF2 font; keyboard-only template choice and download; axe WCAG 2.1 A/AA scan; donate card never covers the preview at common desktop sizes; no horizontal scroll on a phone.
- **Manual:** open one file of each format in xTool Studio and LightBurn and do one real test engrave before calling v1 done.

## 9. Delivery and deployment

Branching follows the repo's git workflow: `feature/<name>` off `dev` → PR to `dev` → PR to `main`.

1. Create `dev` from `main`.
2. Connect the repo to Vercel (framework preset **Vite**, build `npm run build`, output `dist`). Production branch `main`; every PR gets a preview URL.
3. GitHub Actions on every PR: `format:check`, `lint`, `typecheck`, `test` and `build`, then the Playwright browser tests.
4. No environment variables are needed for v1.
5. Analytics: add `@vercel/analytics` and render `<Analytics />` in `App.tsx`, then enable Web Analytics in the Vercel project settings (one toggle). It is cookieless, so no consent banner is needed.

### Milestones

| #   | Branch                     | Deliverable                                                                                             |
| --- | -------------------------- | ------------------------------------------------------------------------------------------------------- |
| 1   | `feature/scaffold`         | Vite/React/TS/Tailwind, oxlint/Prettier, Vitest, CI, Vercel hookup + Web Analytics, empty page deployed |
| 2   | `feature/core-geometry`    | Types, card sizes, fonts → paths, layout helpers, SVG exporter + preview                                |
| 3   | `feature/template-classic` | Template 1 + form + preview end to end; SVG download                                                    |
| 4   | `feature/exporters`        | DXF, XS, LBRN2, zip; exporter tests                                                                     |
| 5   | `feature/templates-2-5`    | Modern Split, QR Contact, Logo Badge (SVG import), Monogram Minimal                                     |
| 6   | `feature/polish`           | Gallery thumbnails, localStorage, warnings UI, a11y pass, Playwright e2e                                |
| 7   | `feature/readme`           | Fill in README Getting Started/Usage/Examples with screenshots; CHANGELOG 0.1.0                         |

### Future (ROADMAP candidates)

- Enable `iso-id1` and `eu` sizes (size picker appears automatically).
- Back side of the card (second canvas in XS, second document in SVG/DXF).
- Batch mode: CSV of names → XS variable rows (`addVariableRow`) for a team.
- Bleed/kerf offset for cut outlines; corner-radius presets.

## 10. Open questions

1. ~~Default material~~ — decided: 3/64" (1.19 mm) anodized aluminum, cut layer off.
2. ~~F2 Ultra MOPA mapping~~: decided: `F2 Ultra` (`GS004-CLASS-4`), confirmed from a sample file. Default machine: F2 Ultra MOPA.
3. ~~`.xs` vs `.xcs`~~ — decided: `.xs` only.
4. ~~Fonts~~ — decided: Arial, Times New Roman, Courier New, Georgia (see 3.6).
5. ~~Single-sided~~ — decided: single-sided for v1; back side stays on the Future list.
6. ~~Analytics~~ — decided: Vercel Web Analytics (see section 9).
