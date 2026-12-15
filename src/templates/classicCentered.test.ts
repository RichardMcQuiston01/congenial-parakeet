import { describe, expect, it } from 'vitest';
import { CARD_SIZES } from '../core/cardSizes';
import { boundsOfCommands } from '../core/geometry';
import type { CardDocument, CardShape, Rect } from '../core/types';
import { requireTestFont } from '../test/fonts';
import {
  BORDER_INSET_MM,
  CONTENT_INSET_MM,
  CONTENT_INSET_WITH_BORDER_MM,
  classicCentered,
} from './classicCentered';
import { DEFAULT_FIELDS } from './fields';
import type { BuildOptions, CardFields } from './types';

const options: BuildOptions = {
  fonts: {
    regular: requireTestFont('arial', 'regular'),
    bold: requireTestFont('arial', 'bold'),
  },
  includeCutOutline: false,
};

function build(
  fields: Partial<CardFields> = {},
  overrides: Partial<BuildOptions> = {},
  size = CARD_SIZES.us
): CardDocument {
  const result = classicCentered.build({ ...DEFAULT_FIELDS, ...fields }, size, {
    ...options,
    ...overrides,
  });
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

function within(shape: CardShape, area: Rect): boolean {
  const b = boundsOfCommands(shape.commands);
  const e = 1e-6;
  return (
    b !== null &&
    b.x >= area.x - e &&
    b.y >= area.y - e &&
    b.x + b.width <= area.x + area.width + e &&
    b.y + b.height <= area.y + area.height + e
  );
}

function inset(doc: CardDocument, margin: number): Rect {
  return {
    x: margin,
    y: margin,
    width: doc.size.widthMm - 2 * margin,
    height: doc.size.heightMm - 2 * margin,
  };
}

const LONG_FIELDS: Partial<CardFields> = {
  fullName: 'Maximiliana Alessandra Bartholomew-Featherstonehaugh',
  jobTitle: 'Senior Vice President of Precision Laser Engraving Operations',
  company: 'International Brotherhood of Metal Card Engravers',
  email: 'maximiliana@international-engravers.example.com',
};

describe('classicCentered', () => {
  it('requires a name', () => {
    const result = classicCentered.build(
      { ...DEFAULT_FIELDS, fullName: '   ' },
      CARD_SIZES.us,
      options
    );
    expect(result).toEqual({
      ok: false,
      error: 'Enter the required field: Full name.',
    });
  });

  it('lays out the sample card with no warnings', () => {
    const doc = build();
    expect(doc.warnings).toEqual([]);
    expect(doc.shapes.map((s) => s.id)).toEqual([
      'border',
      'rule',
      'text-fullName',
      'text-jobTitle',
      'text-company',
      'text-phone',
      'text-email',
      'text-website',
    ]);
    expect(doc.shapes.some((s) => s.layer === 'cut')).toBe(false);
  });

  it('keeps text in reading order: header, rule, contacts', () => {
    const doc = build();
    const baseline = (id: string): number =>
      doc.shapes.find((s) => s.id === id)!.sourceText!.baselineY;
    const ruleY = boundsOfCommands(
      doc.shapes.find((s) => s.id === 'rule')!.commands
    )!.y;
    expect(baseline('text-fullName')).toBeLessThan(baseline('text-jobTitle'));
    expect(baseline('text-company')).toBeLessThan(ruleY);
    expect(ruleY).toBeLessThan(baseline('text-phone'));
    expect(baseline('text-phone')).toBeLessThan(baseline('text-website'));
  });

  it('omits blank lines, the rule without contacts, and the border', () => {
    const doc = build({
      jobTitle: '',
      company: '',
      phone: '',
      email: '',
      website: '',
      showBorder: false,
    });
    expect(doc.shapes.map((s) => s.id)).toEqual(['text-fullName']);
  });

  it('adds the cut outline when asked', () => {
    const doc = build({}, { includeCutOutline: true });
    const outline = doc.shapes.find((s) => s.layer === 'cut');
    expect(outline).toBeDefined();
    const b = boundsOfCommands(outline!.commands)!;
    expect(b.width).toBeCloseTo(88.9, 2);
    expect(b.height).toBeCloseTo(50.8, 2);
  });

  it('records the source text and font for editable exports', () => {
    const doc = build({ fontId: 'georgia' });
    const name = doc.shapes.find((s) => s.id === 'text-fullName')!;
    expect(name.sourceText).toMatchObject({
      text: 'Jane Doe',
      fontId: 'georgia',
      weight: 'bold',
      align: 'center',
    });
  });

  it('names fields in warnings with their labels', () => {
    const doc = build(LONG_FIELDS);
    expect(doc.warnings).toContain('Full name was shrunk to fit.');
  });

  it('warns when text cannot fit even at the minimum size', () => {
    const doc = build({
      company: 'Brotherhood of Metal Card Engravers '.repeat(2),
    });
    expect(doc.warnings).toContain('Company is too long to fit; shorten it.');
  });

  describe.each(Object.values(CARD_SIZES))('at $label', (size) => {
    it.each([
      ['sample', {}],
      ['long', LONG_FIELDS],
      ['long, no border', { ...LONG_FIELDS, showBorder: false }],
    ] as const)('keeps every shape in the safe area (%s)', (_, fields) => {
      const doc = build(fields, {}, size);
      const contentInset =
        (fields as Partial<CardFields>).showBorder === false
          ? CONTENT_INSET_MM
          : CONTENT_INSET_WITH_BORDER_MM;
      for (const shape of doc.shapes) {
        const area = shape.sourceText
          ? inset(doc, contentInset)
          : inset(doc, BORDER_INSET_MM);
        expect(within(shape, area), shape.id).toBe(true);
      }
    });
  });
});
