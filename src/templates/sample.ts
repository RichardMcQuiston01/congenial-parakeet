import type { Font } from 'opentype.js';
import { roundedRectPath } from '../core/geometry';
import { insetRect, stackText } from '../core/layout';
import type { CardDocument, CardSize } from '../core/types';

/** Fonts the sample card needs. */
export interface SampleFonts {
  readonly regular: Font;
  readonly bold: Font;
}

/**
 * A placeholder design that exercises fonts, layout and the score layer
 * until the real templates land (milestone 3).
 */
export function buildSampleDocument(
  size: CardSize,
  fonts: SampleFonts
): CardDocument {
  const card = { x: 0, y: 0, width: size.widthMm, height: size.heightMm };
  const border = insetRect(card, 3);
  const content = insetRect(card, 7);
  const base = {
    fontId: 'arial',
    weight: 'regular',
    font: fonts.regular,
  } as const;

  const text = stackText(
    [
      {
        ...base,
        key: 'name',
        text: 'Jane Doe',
        sizeMm: 6,
        font: fonts.bold,
        weight: 'bold',
      },
      { ...base, key: 'title', text: 'Laser Engraver', sizeMm: 3.2 },
      {
        ...base,
        key: 'phone',
        text: '(555) 010-0199',
        sizeMm: 2.8,
        spaceBeforeMm: 3,
      },
      { ...base, key: 'email', text: 'jane@example.com', sizeMm: 2.8 },
    ],
    { box: content, align: 'center', valign: 'middle' }
  );

  return {
    size,
    shapes: [
      {
        id: 'border',
        layer: 'score',
        commands: roundedRectPath(border, Math.max(0, size.cornerRadiusMm - 1)),
      },
      ...text.shapes,
    ],
    warnings: text.warnings,
  };
}
