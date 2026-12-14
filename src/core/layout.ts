import type { Font } from 'opentype.js';
import {
  capHeightRatio,
  measureText,
  textToPath,
  verticalMetrics,
} from './fonts';
import type {
  CardShape,
  FontId,
  FontWeight,
  LayerKind,
  Rect,
  TextAlign,
} from './types';

/** Smallest cap height we allow when shrinking text (legibility on metal). */
export const MIN_CAP_HEIGHT_MM = 1.8;

/** Shrinks a rectangle by `margin` on every side (never below zero size). */
export function insetRect(rect: Rect, margin: number): Rect {
  return {
    x: rect.x + margin,
    y: rect.y + margin,
    width: Math.max(0, rect.width - 2 * margin),
    height: Math.max(0, rect.height - 2 * margin),
  };
}

/**
 * Splits `rect` into side-by-side columns whose widths follow `ratios`,
 * separated by `gap` mm.
 */
export function columns(
  rect: Rect,
  ratios: readonly number[],
  gap = 0
): Rect[] {
  const total = ratios.reduce((sum, ratio) => sum + ratio, 0);
  if (ratios.length === 0 || total <= 0) return [];
  const available = Math.max(0, rect.width - gap * (ratios.length - 1));
  let x = rect.x;
  return ratios.map((ratio) => {
    const width = (available * ratio) / total;
    const column = { x, y: rect.y, width, height: rect.height };
    x += width + gap;
    return column;
  });
}

/** Result of fitting text into a width. */
export interface FitResult {
  readonly sizeMm: number;
  /** True when the text was shrunk below the requested size. */
  readonly shrunk: boolean;
  /** True when even the minimum size does not fit. */
  readonly overflows: boolean;
}

/**
 * Returns the largest size ≤ `sizeMm` at which `text` fits `maxWidth`,
 * stopping at a cap height of `MIN_CAP_HEIGHT_MM`.
 */
export function fitTextToWidth(
  font: Font,
  text: string,
  sizeMm: number,
  maxWidth: number
): FitResult {
  const width = measureText(font, text, sizeMm);
  if (width <= maxWidth) return { sizeMm, shrunk: false, overflows: false };
  const minSize = Math.min(sizeMm, MIN_CAP_HEIGHT_MM / capHeightRatio(font));
  // Width scales linearly with size, so solve directly.
  const fitted = (sizeMm * maxWidth) / width;
  if (fitted >= minSize)
    return { sizeMm: fitted, shrunk: true, overflows: false };
  return { sizeMm: minSize, shrunk: true, overflows: true };
}

/** One line of text for `stackText`. */
export interface TextLine {
  /** Field label used in shape ids and warnings, e.g. "name". */
  readonly key: string;
  readonly text: string;
  readonly font: Font;
  readonly fontId: FontId;
  readonly weight: FontWeight;
  readonly sizeMm: number;
  /** Extra space above this line in mm. */
  readonly spaceBeforeMm?: number;
}

/** Vertical placement of a stack within its box. */
export type VerticalAlign = 'top' | 'middle' | 'bottom';

/** Options for `stackText`. */
export interface StackOptions {
  readonly box: Rect;
  readonly align: TextAlign;
  readonly valign: VerticalAlign;
  /** Line height as a multiple of font size. Default 1.2. */
  readonly lineHeight?: number;
  readonly layer?: LayerKind;
}

/** Shapes and warnings from a layout step. */
export interface LayoutResult {
  readonly shapes: CardShape[];
  readonly warnings: string[];
}

/**
 * Lays out lines top to bottom inside `box`. Empty lines are skipped. Lines
 * too wide for the box are shrunk (with a warning); the whole stack is
 * positioned by `valign`.
 */
export function stackText(
  lines: readonly TextLine[],
  options: StackOptions
): LayoutResult {
  const { box, align, valign, lineHeight = 1.2, layer = 'engrave' } = options;
  const warnings: string[] = [];

  const fitted = lines
    .filter((line) => line.text.trim() !== '')
    .map((line) => {
      const text = line.text.trim();
      const fit = fitTextToWidth(line.font, text, line.sizeMm, box.width);
      if (fit.overflows) {
        warnings.push(`"${line.key}" is too long to fit; shorten it.`);
      } else if (fit.shrunk) {
        warnings.push(`"${line.key}" was shrunk to fit.`);
      }
      return { ...line, text, sizeMm: fit.sizeMm };
    });

  // Measure: the first line's box starts at its ascender; later lines
  // advance by lineHeight × size.
  const baselines: number[] = [];
  let cursor = 0;
  fitted.forEach((line, index) => {
    const { ascent } = verticalMetrics(line.font);
    if (index === 0) {
      cursor = ascent * line.sizeMm;
    } else {
      cursor += (line.spaceBeforeMm ?? 0) + line.sizeMm * lineHeight;
    }
    baselines.push(cursor);
  });
  const last = fitted.at(-1);
  const stackHeight = last
    ? cursor + verticalMetrics(last.font).descent * last.sizeMm
    : 0;

  if (stackHeight > box.height + 1e-6) {
    warnings.push('Text block is taller than its area; remove a line.');
  }
  const top =
    valign === 'top'
      ? box.y
      : valign === 'bottom'
        ? box.y + box.height - stackHeight
        : box.y + (box.height - stackHeight) / 2;
  const anchorX =
    align === 'left'
      ? box.x
      : align === 'right'
        ? box.x + box.width
        : box.x + box.width / 2;

  const shapes: CardShape[] = [];
  fitted.forEach((line, index) => {
    const baselineY = top + baselines[index];
    const placed = textToPath(line.font, line.text, {
      x: anchorX,
      baselineY,
      sizeMm: line.sizeMm,
      align,
    });
    if (placed.missingGlyphs.length > 0) {
      warnings.push(
        `"${line.key}" has characters this font can't draw: ${placed.missingGlyphs.join(' ')}`
      );
    }
    shapes.push({
      id: `text-${line.key}`,
      layer,
      commands: placed.commands,
      sourceText: {
        text: line.text,
        fontId: line.fontId,
        weight: line.weight,
        sizeMm: line.sizeMm,
        x: anchorX,
        baselineY,
        align,
      },
    });
  });
  return { shapes, warnings };
}
