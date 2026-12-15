import { CARD_SIZES } from '../core/cardSizes';
import type { CardDocument } from '../core/types';
import { classicCentered } from '../templates/classicCentered';
import { DEFAULT_FIELDS } from '../templates/fields';
import type { CardFields, TemplateFonts } from '../templates/types';
import { requireTestFont } from './fonts';

/** Arial (Arimo) regular and bold from node_modules. */
export function testFonts(
  fontId: CardFields['fontId'] = 'arial'
): TemplateFonts {
  return {
    regular: requireTestFont(fontId, 'regular'),
    bold: requireTestFont(fontId, 'bold'),
  };
}

/** The Classic Centered sample card, optionally with the cut outline. */
export function sampleDoc(includeCutOutline = false): CardDocument {
  const result = classicCentered.build(DEFAULT_FIELDS, CARD_SIZES.us, {
    fonts: testFonts(),
    includeCutOutline,
  });
  if (!result.ok) throw new Error(result.error);
  return result.value;
}
