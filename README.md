# Laser Engraving Business Card Generator Demo

- Author: [Richard McQuiston](mailto:richard.mcquiston01@gmail.com)
- Website: https://richardmcquiston.com/
- Demo: https://business-card-generator-demo.vercel.app/

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/P1V529Z7ZP)

## Table of Contents

| [Overview](#overview) | [Getting Started](#getting-started) | [Features](#features) | [More Information](#more-information) | [Buy Me a Coffee](#buy-me-a-coffee) | [License](#license) | [Copyright](#copyright) |

## Overview

This web app makes laser-ready business card files. Pick a template, type your details, and download files for your laser software. It is built for 3/64" (1.19 mm) anodized aluminum cards.

Files come out as xTool Studio (`.xs`), LightBurn (`.lbrn2`), SVG, and DXF. Everything runs in your browser. Nothing you type is uploaded.

![The app with the QR Contact template selected](./docs/images/app.png)

[Back to Top](#table-of-contents)

## Getting Started

### Prerequisites

- Node.js 22 or newer
- npm 10 or newer

You only need these to run the code yourself. To just make cards, open the [demo](https://business-card-generator-demo.vercel.app/).

### Installation

```bash
git clone https://github.com/RichardMcQuiston01/congenial-parakeet.git
cd congenial-parakeet
npm install
```

### Usage

Start the app:

```bash
npm run dev
```

Then open http://localhost:5173 and follow the three steps:

1. Choose a template. Clicking one opens the next step.
2. Enter your details. Only the full name is required. Then click **Next: Download**.
3. Pick your xTool machine and download a file.

Check the preview for warnings before you engrave. A warning means some text was shrunk or does not fit.

Other commands:

| Command             | What it does                              |
| ------------------- | ----------------------------------------- |
| `npm run build`     | Type-check and build to `dist/`           |
| `npm run preview`   | Serve the built app                       |
| `npm test`          | Run the unit and component tests (Vitest) |
| `npm run test:e2e`  | Build, then run the browser tests         |
| `npm run lint`      | Lint with oxlint                          |
| `npm run typecheck` | Type-check only                           |
| `npm run format`    | Format with Prettier                      |

The browser tests use Playwright. Before the first run, install its browser:

```bash
npx playwright install chromium
```

### Examples

Make a QR code card for your phone contacts:

1. Choose **QR Contact**.
2. Fill in your name, phone, and email.
3. Leave **QR code holds** on **Contact card**.
4. Click **xTool Studio (.xs)** and open the file in xTool Studio.

Use your own logo:

1. Choose **Logo Badge**.
2. Upload an SVG file of 200 KB or less.
3. Lines and outlines engrave at their full width.
4. Text uses the font saved inside the SVG. If the file has no font, the app uses the closest of its four fonts and tells you.

[Back to Top](#table-of-contents)

## Features

- **Five templates:** Classic Centered, Modern Split, Logo Badge, Monogram Minimal, and QR Contact.
- **Live thumbnails** of your own card for every template.
- **Four fonts:** Arial, Times New Roman, Courier New, and Georgia.
- **Three layers:** engrave (filled), score (lines), and an optional cut outline.
- **Seven xTool machines** for `.xs` files, from the F1 Ultra to the X1.
- **Vector QR code** with a contact card (vCard) or your website.
- **SVG logo upload** for the Logo Badge template. Lines and text are turned into shapes the laser can fill.
- **Saved in your browser,** so a refresh keeps your work.

See [Laser Files](./LASER_FILES.md) for the file formats, machines, starting settings, and known limits.

[Back to Top](#table-of-contents)

## More Information

- [Laser Files](./LASER_FILES.md): formats, machines, settings, and limits
- [Roadmap](./ROADMAP.md): what may come next
- [Changelog](./CHANGELOG.md): what changed in each release
- [Plan](./docs/PLAN.md): the full design plan

[Back to Top](#table-of-contents)

## Buy Me a Coffee

If this app, code, or repository has helped you or someone you know, please consider donating. I appreciate any help to offset the costs of development and/or AI Credits.

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/P1V529Z7ZP)

[Back to Top](#table-of-contents)

## License

Apache 2

[Back to Top](#table-of-contents)

## Copyright

(c)2026 Richard McQuiston. All rights reserved.

[Back to Top](#table-of-contents)
