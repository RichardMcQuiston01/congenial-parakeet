# Laser Files

[Back to README](./README.md)

| [File Formats](#file-formats) | [Layers](#layers) | [xTool Machines](#xtool-machines) | [Starting Settings](#starting-settings) | [Fonts](#fonts) | [QR Codes](#qr-codes) | [Known Limits](#known-limits) |

## File Formats

| Format                | Opens in                     | Notes                                          |
| --------------------- | ---------------------------- | ---------------------------------------------- |
| xTool Studio (`.xs`)  | xTool Studio                 | Text stays editable. Has machine and settings. |
| LightBurn (`.lbrn2`)  | LightBurn                    | Text is outlines. Has layer settings.          |
| SVG                   | Most laser and design apps   | Sized in millimeters. One group per layer.     |
| DXF (R12)             | CAD apps and most laser apps | Units are millimeters.                         |
| Download all (`.zip`) | Any unzip tool               | All four files in one download.                |

The `.xs` file is made with [unofficial-xcs-writer](https://www.npmjs.com/package/@richardmcquiston01/unofficial-xcs-writer). The `.lbrn2` file is made with [unofficial-lb-writer](https://www.npmjs.com/package/@richardmcquiston01/unofficial-lb-writer).

[Back to Top](#laser-files)

## Layers

| Layer   | Used for                    | SVG and DXF color   | LightBurn layer |
| ------- | --------------------------- | ------------------- | --------------- |
| Engrave | Text, logo, and QR code     | Black (DXF color 7) | 00              |
| Score   | Border, rules, badge circle | Blue                | 01              |
| Cut     | Card outline (optional)     | Red                 | 02              |

Card blanks come pre-cut, so the cut outline is off by default. Turn it on only if you cut your own cards.

[Back to Top](#laser-files)

## xTool Machines

Pick your machine before you download an `.xs` file. The app remembers your choice.

- F1 Ultra
- F2
- F2 Ultra MOPA (default)
- F2 Ultra UV
- X1 – Fiber 30W
- X1 – MOPA 60W
- X1 – UV 5W

[Back to Top](#laser-files)

## Starting Settings

These are starting points only. Test on a spare blank and adjust them before you engrave a real card.

| Layer   | xTool Studio (`.xs`)                            | LightBurn (`.lbrn2`) |
| ------- | ----------------------------------------------- | -------------------- |
| Engrave | Fill, 20% power, 2000 mm/s, density 180         | Scan, 20%, 100 mm/s  |
| Score   | Vector engrave, 20% power, 1000 mm/s            | Cut, 20%, 50 mm/s    |
| Cut     | Vector cut, 1% power, 16 mm/s (set it yourself) | Cut, 20%, 10 mm/s    |

[Back to Top](#laser-files)

## Fonts

The app offers Arial, Times New Roman, Courier New, and Georgia. To draw them, it uses free fonts with the same letter widths: Arimo, Tinos, Cousine, and Gelasio.

In `.xs` files, text stays editable and names the common font, such as Arial. xTool Studio then uses that font from your computer. The other formats hold the text as outlines, so no font is needed.

[Back to Top](#laser-files)

## QR Codes

Anodized aluminum engraves light on a dark surface. So the laser engraves the light squares of the QR code and the border around it. The dark coating left in place forms the dark squares.

A contact card makes a denser code than a website link. If the app warns that the code is dense, remove a contact line or choose **Website only**.

[Back to Top](#laser-files)

## Known Limits

- Files have not yet been tested by opening them in xTool Studio and LightBurn, or by engraving a real card.
- In `.xs` files, bold text is labeled as Regular. The letter shapes are still right.
- Every filled logo shape engraves solid, even a white one. Cut holes into shapes instead of covering them in white.
- Logo text becomes outlines in every format, so you can't edit it in xTool Studio.
- If a logo has lines or outlines, its curves are saved as many tiny straight steps. They are too small to see.
- Only the US card size (3.5 × 2 in) is offered for now. Cards are single-sided.

[Back to Top](#laser-files)

---

[Back to README](./README.md)
