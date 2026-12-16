import { describe, expect, it } from 'vitest';
import { CARD_SIZES } from '../core/cardSizes';
import { boundsOfCommands } from '../core/geometry';
import type { CardDocument, CardSize, Rect } from '../core/types';
import { importSvgLogo } from '../features/svgImport';
import { requireTestFont } from '../test/fonts';
import {
  BORDER_INSET_MM,
  CONTENT_INSET_MM,
  CONTENT_INSET_WITH_BORDER_MM,
} from './common';
import { DEFAULT_FIELDS, FIELD_LABELS } from './fields';
import { TEMPLATES } from './index';
import type { BuildOptions, CardFields, CardTemplate } from './types';

const fonts = {
  regular: requireTestFont('arial', 'regular'),
  bold: requireTestFont('arial', 'bold'),
};

const logoResult = await importSvgLogo(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60">' +
    '<path d="M0 0H100V60H0Z"/><circle cx="50" cy="30" r="20"/></svg>'
);
if (!logoResult.ok) throw new Error(logoResult.error);
const LOGO = logoResult.value.commands;

const FIXTURES: Record<string, Partial<CardFields>> = {
  sample: {},
  noBorder: { showBorder: false },
  long: {
    fullName: 'Maximiliana Alessandra Bartholomew-Featherstonehaugh',
    jobTitle: 'Senior Vice President of Precision Laser Engraving Operations',
    company: 'International Brotherhood of Metal Card Engravers',
    email: 'maximiliana@international-engravers.example.com',
    addressLine:
      '12345 Extraordinarily Long Boulevard, Suite 9000, Springfield',
  },
  websiteQr: { qrContent: 'website' },
  nameOnly: {
    jobTitle: '',
    company: '',
    phone: '',
    email: '',
    website: '',
    addressLine: '',
  },
};

function build(
  template: CardTemplate,
  fields: Partial<CardFields>,
  size: CardSize,
  extra: Partial<BuildOptions> = {}
): CardDocument {
  const result = template.build({ ...DEFAULT_FIELDS, ...fields }, size, {
    fonts,
    includeCutOutline: true,
    ...extra,
  });
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

function inset(size: CardSize, margin: number): Rect {
  return {
    x: margin,
    y: margin,
    width: size.widthMm - 2 * margin,
    height: size.heightMm - 2 * margin,
  };
}

/** Glyph ink may overhang its origin slightly (the "j" in an email). */
const INK_TOLERANCE_MM = 0.2;

function inside(b: Rect, area: Rect, e = 1e-6): boolean {
  return (
    b.x >= area.x - e &&
    b.y >= area.y - e &&
    b.x + b.width <= area.x + area.width + e &&
    b.y + b.height <= area.y + area.height + e
  );
}

function overlaps(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height
  );
}

const sizes = Object.values(CARD_SIZES);

describe.each(TEMPLATES.map((t) => [t.name, t] as const))(
  '%s',
  (_, template) => {
    it('requires a name', () => {
      const result = template.build(
        { ...DEFAULT_FIELDS, fullName: ' ' },
        CARD_SIZES.us,
        { fonts, includeCutOutline: false }
      );
      expect(result.ok).toBe(false);
    });

    it('lays out the sample card with no warnings', () => {
      const doc = build(template, {}, CARD_SIZES.us);
      expect(doc.warnings).toEqual([]);
    });

    for (const size of sizes) {
      for (const [fixture, fields] of Object.entries(FIXTURES)) {
        for (const withLogo of [false, true]) {
          it(`keeps shapes in the safe area (${size.id}, ${fixture}, logo ${withLogo})`, () => {
            const doc = build(
              template,
              fields,
              size,
              withLogo ? { logo: LOGO } : {}
            );
            const contentInset =
              fields.showBorder === false
                ? CONTENT_INSET_MM
                : CONTENT_INSET_WITH_BORDER_MM;
            // Text the layout reports as too long is allowed past the margin.
            const overflowing = new Set(
              Object.entries(FIELD_LABELS)
                .filter(([, label]) =>
                  doc.warnings.includes(
                    `${label} is too long to fit; shorten it.`
                  )
                )
                .map(([key]) => `text-${key}`)
            );
            for (const shape of doc.shapes) {
              if (overflowing.has(shape.id)) continue;
              const b = boundsOfCommands(shape.commands);
              expect(b, shape.id).not.toBeNull();
              if (!b) continue;
              if (shape.layer === 'engrave') {
                expect(
                  inside(b, inset(size, contentInset), INK_TOLERANCE_MM),
                  shape.id
                ).toBe(true);
              } else if (shape.layer === 'score') {
                expect(inside(b, inset(size, BORDER_INSET_MM)), shape.id).toBe(
                  true
                );
              }
            }
            expect(doc.shapes.filter((s) => s.layer === 'cut')).toHaveLength(1);
          });
        }
      }

      it(`keeps engraved shapes apart on sample data (${size.id})`, () => {
        const doc = build(template, {}, size, { logo: LOGO });
        const boxes = doc.shapes
          .filter((s) => s.layer === 'engrave')
          .map((s) => ({ id: s.id, b: boundsOfCommands(s.commands)! }));
        for (let i = 0; i < boxes.length; i++) {
          for (let j = i + 1; j < boxes.length; j++) {
            expect(
              overlaps(boxes[i].b, boxes[j].b),
              `${boxes[i].id} vs ${boxes[j].id}`
            ).toBe(false);
          }
        }
      });
    }
  }
);

describe('template features', () => {
  const byId = Object.fromEntries(TEMPLATES.map((t) => [t.id, t]));

  it('lists templates in gallery order with unique ids', () => {
    expect(TEMPLATES.map((t) => t.id)).toEqual([
      'classic-centered',
      'modern-split',
      'logo-badge',
      'monogram-minimal',
      'qr-contact',
    ]);
  });

  it('places the logo, or a scored badge with initials', () => {
    const withLogo = build(byId['logo-badge'], {}, CARD_SIZES.us, {
      logo: LOGO,
    });
    expect(withLogo.shapes.map((s) => s.id)).toContain('logo');
    expect(withLogo.shapes.map((s) => s.id)).not.toContain('badge');
    const without = build(byId['logo-badge'], {}, CARD_SIZES.us);
    expect(without.shapes.map((s) => s.id)).toEqual(
      expect.arrayContaining(['badge', 'text-initials'])
    );
  });

  it('adds a QR code, and warns when website mode has no website', () => {
    const qr = byId['qr-contact'];
    expect(build(qr, {}, CARD_SIZES.us).shapes.map((s) => s.id)).toContain(
      'qr'
    );
    const doc = build(qr, { qrContent: 'website', website: '' }, CARD_SIZES.us);
    expect(doc.shapes.map((s) => s.id)).not.toContain('qr');
    expect(doc.warnings.join(' ')).toMatch(/website/i);
  });

  it('shows email on the monogram card, else the website', () => {
    const mono = byId['monogram-minimal'];
    const ids = (f: Partial<CardFields>) =>
      build(mono, f, CARD_SIZES.us).shapes.map((s) => s.id);
    expect(ids({})).toContain('text-email');
    expect(ids({})).not.toContain('text-website');
    expect(ids({ email: '' })).toContain('text-website');
  });
});
