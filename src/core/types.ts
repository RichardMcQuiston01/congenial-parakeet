/**
 * Core geometry model. All units are millimetres, origin top-left, y down.
 * Templates produce a `CardDocument`; exporters turn it into files.
 */

/** Which laser operation a shape belongs to (see docs/PLAN.md 3.2). */
export type LayerKind = 'engrave' | 'score' | 'cut';

/** Card size identifiers in the registry (see cardSizes.ts). */
export type CardSizeId = 'us' | 'iso-id1' | 'eu';

/** A physical card size. */
export interface CardSize {
  readonly id: CardSizeId;
  readonly label: string;
  readonly widthMm: number;
  readonly heightMm: number;
  /** Used for the preview outline and the optional cut outline. */
  readonly cornerRadiusMm: number;
  /** Only enabled sizes are offered to users. */
  readonly enabled: boolean;
}

/** One SVG-style path command with absolute coordinates in mm. */
export type PathCommand =
  | { readonly type: 'M' | 'L'; readonly x: number; readonly y: number }
  | {
      readonly type: 'Q';
      readonly x1: number;
      readonly y1: number;
      readonly x: number;
      readonly y: number;
    }
  | {
      readonly type: 'C';
      readonly x1: number;
      readonly y1: number;
      readonly x2: number;
      readonly y2: number;
      readonly x: number;
      readonly y: number;
    }
  | { readonly type: 'Z' };

/** Font identifiers in the registry (see fonts.ts). */
export type FontId = 'arial' | 'times' | 'courier' | 'georgia';

/** Supported font weights. */
export type FontWeight = 'regular' | 'bold';

/** Horizontal text alignment relative to the anchor x. */
export type TextAlign = 'left' | 'center' | 'right';

/**
 * The text a shape was made from, kept so formats with editable text (.xs)
 * can write a text object instead of outlines.
 */
export interface TextRun {
  readonly text: string;
  readonly fontId: FontId;
  readonly weight: FontWeight;
  /** Font size (em height) in mm. */
  readonly sizeMm: number;
  /** Anchor x in mm, interpreted with `align`. */
  readonly x: number;
  /** Baseline y in mm. */
  readonly baselineY: number;
  readonly align: TextAlign;
}

/** One closed or open outline on one layer. */
export interface CardShape {
  readonly id: string;
  readonly layer: LayerKind;
  readonly commands: readonly PathCommand[];
  readonly sourceText?: TextRun;
}

/** A complete card design, ready for any exporter. */
export interface CardDocument {
  readonly size: CardSize;
  readonly shapes: readonly CardShape[];
  /** Human-readable layout warnings, e.g. "Name shrunk to fit". */
  readonly warnings: readonly string[];
}

/** An axis-aligned rectangle in mm. */
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}
