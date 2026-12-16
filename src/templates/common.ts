import type { Font } from 'opentype.js';
import { capHeightRatio, measureText, textToPath } from '../core/fonts';
import { boundsOfCommands, roundedRectPath } from '../core/geometry';
import { insetRect, MIN_CAP_HEIGHT_MM } from '../core/layout';
import { err, ok, type Result } from '../core/result';
import type {
  CardDocument,
  CardShape,
  CardSize,
  FontWeight,
  Rect,
  TextAlign,
} from '../core/types';
import { FIELD_LABELS, missingRequiredFields } from './fields';
import type { BuildOptions, CardFields, TextFieldKey } from './types';

/** Distance from the card edge to the scored border (mm). */
export const BORDER_INSET_MM = 3;
/** Distance from the card edge to content, with and without a border (mm). */
export const CONTENT_INSET_WITH_BORDER_MM = 6;
export const CONTENT_INSET_MM = 5;

/** Labels for layout keys that aren't form fields. */
const EXTRA_LABELS: Readonly<Record<string, string>> = {
  initials: 'Initials',
};

/** The parts every template starts from. */
export interface CardFrame {
  readonly card: Rect;
  /** Safe area for text, logos and QR codes. */
  readonly content: Rect;
  /** The scored border, when enabled. */
  readonly shapes: CardShape[];
  /** Line presets for `stackText`. */
  readonly plain: TextStyle;
  readonly strong: TextStyle;
}

/** Font, font id and weight for one text line. */
export interface TextStyle {
  readonly font: Font;
  readonly fontId: CardFields['fontId'];
  readonly weight: FontWeight;
}

/** Checks required fields and sets up the card, safe area and border. */
export function startCard(
  fields: CardFields,
  size: CardSize,
  options: BuildOptions,
  required: readonly TextFieldKey[]
): Result<CardFrame> {
  const missing = missingRequiredFields(fields, required);
  if (missing.length > 0) {
    const names = missing.map((key) => FIELD_LABELS[key]).join(', ');
    return err(`Enter the required field: ${names}.`);
  }
  const card: Rect = { x: 0, y: 0, width: size.widthMm, height: size.heightMm };
  const shapes: CardShape[] = [];
  if (fields.showBorder) {
    shapes.push({
      id: 'border',
      layer: 'score',
      commands: roundedRectPath(
        insetRect(card, BORDER_INSET_MM),
        Math.max(0.8, size.cornerRadiusMm - 2)
      ),
    });
  }
  return ok({
    card,
    content: insetRect(
      card,
      fields.showBorder ? CONTENT_INSET_WITH_BORDER_MM : CONTENT_INSET_MM
    ),
    shapes,
    plain: {
      font: options.fonts.regular,
      fontId: fields.fontId,
      weight: 'regular',
    },
    strong: { font: options.fonts.bold, fontId: fields.fontId, weight: 'bold' },
  });
}

/** Adds the optional cut outline and turns field keys in warnings into labels. */
export function finishCard(
  size: CardSize,
  frame: CardFrame,
  warnings: readonly string[],
  options: BuildOptions
): CardDocument {
  const shapes = [...frame.shapes];
  if (options.includeCutOutline) {
    shapes.push({
      id: 'outline',
      layer: 'cut',
      commands: roundedRectPath(frame.card, size.cornerRadiusMm),
    });
  }
  return { size, shapes, warnings: [...new Set(warnings.map(labelWarning))] };
}

/** Replaces quoted layout keys in warnings with their form labels. */
export function labelWarning(warning: string): string {
  return warning.replace(/"(\w+)"/g, (match, key: string) => {
    if (key in FIELD_LABELS) return FIELD_LABELS[key as TextFieldKey];
    return EXTRA_LABELS[key] ?? match;
  });
}

/** Top edge of a group of shapes, or null when there are none. */
export function topOf(shapes: readonly CardShape[]): number | null {
  let top: number | null = null;
  for (const shape of shapes) {
    const bounds = boundsOfCommands(shape.commands);
    if (bounds && (top === null || bounds.y < top)) top = bounds.y;
  }
  return top;
}

/**
 * Up to two initials: the first letters of the first and last words,
 * uppercased ("Jane van Doe" → "JD").
 */
export function initialsOf(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .map((word) => word.match(/\p{L}|\p{N}/u)?.[0] ?? '')
    .filter(Boolean);
  if (words.length === 0) return '';
  const letters = words.length === 1 ? [words[0]] : [words[0], words.at(-1)!];
  return letters.join('').toLocaleUpperCase();
}

/** Options for `placeText`. */
export interface PlaceTextOptions {
  readonly key: string;
  readonly text: string;
  readonly style: TextStyle;
  /** Desired cap height (mm); shrunk to fit `maxWidth`. */
  readonly capHeightMm: number;
  readonly maxWidth: number;
  readonly x: number;
  readonly align: TextAlign;
  /** Where the caps sit: top edge, or vertical center. */
  readonly anchor: { readonly capTop: number } | { readonly capCenter: number };
}

/**
 * Places one line by cap height rather than font size, so big display
 * text (monograms) lines up with what the eye sees.
 */
export function placeText(options: PlaceTextOptions): {
  shape: CardShape | null;
  warnings: string[];
} {
  const { style, text, key } = options;
  if (text.trim() === '') return { shape: null, warnings: [] };
  const ratio = capHeightRatio(style.font);
  let sizeMm = options.capHeightMm / ratio;
  const warnings: string[] = [];
  const width = measureText(style.font, text, sizeMm);
  if (width > options.maxWidth) {
    sizeMm = Math.max(
      (sizeMm * options.maxWidth) / width,
      MIN_CAP_HEIGHT_MM / ratio
    );
    warnings.push(`"${key}" was shrunk to fit.`);
  }
  const cap = sizeMm * ratio;
  const baselineY =
    'capTop' in options.anchor
      ? options.anchor.capTop + cap
      : options.anchor.capCenter + cap / 2;
  const placed = textToPath(style.font, text, {
    x: options.x,
    baselineY,
    sizeMm,
    align: options.align,
  });
  return {
    shape: {
      id: `text-${key}`,
      layer: 'engrave',
      commands: placed.commands,
      sourceText: {
        text,
        fontId: style.fontId,
        weight: style.weight,
        sizeMm,
        x: options.x,
        baselineY,
        align: options.align,
      },
    },
    warnings,
  };
}
