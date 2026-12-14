import { formatNumber, roundedRectPath, toSvgPathData } from '../core/geometry';
import type { MaterialColor } from '../core/materials';
import type { CardDocument, LayerKind } from '../core/types';

/** Stroke width for score and cut lines in exported files (mm). */
const HAIRLINE_MM = 0.1;

/** Layer order and export colors (see docs/PLAN.md 3.2). */
const LAYERS: readonly { kind: LayerKind; color: string }[] = [
  { kind: 'engrave', color: '#000' },
  { kind: 'score', color: '#00f' },
  { kind: 'cut', color: '#f00' },
];

/** Options for `documentToSvg`. */
export type SvgOptions =
  | { readonly mode: 'export' }
  | {
      readonly mode: 'preview';
      readonly color: MaterialColor;
      /** Optional accessible title. */
      readonly title?: string;
    };

/**
 * Renders a card as SVG. `export` mode gives a mm-sized file with one group
 * per layer for laser software. `preview` mode draws the card on its
 * material color for the screen. All text is already outlines, so the
 * output holds no user strings except the escaped title.
 */
export function documentToSvg(doc: CardDocument, options: SvgOptions): string {
  const { widthMm, heightMm, cornerRadiusMm } = doc.size;
  const w = formatNumber(widthMm);
  const h = formatNumber(heightMm);
  const parts: string[] = [];

  if (options.mode === 'export') {
    parts.push(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}">`
    );
    for (const { kind, color } of LAYERS) {
      const shapes = doc.shapes.filter((shape) => shape.layer === kind);
      if (shapes.length === 0) continue;
      const style =
        kind === 'engrave'
          ? `fill="${color}" fill-rule="nonzero" stroke="none"`
          : `fill="none" stroke="${color}" stroke-width="${HAIRLINE_MM}"`;
      parts.push(`<g id="${kind}" ${style}>`);
      for (const shape of shapes) {
        parts.push(`<path d="${toSvgPathData(shape.commands)}"/>`);
      }
      parts.push('</g>');
    }
  } else {
    const { color, title } = options;
    parts.push(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img">`
    );
    if (title) parts.push(`<title>${escapeXml(title)}</title>`);
    const card = roundedRectPath(
      { x: 0, y: 0, width: widthMm, height: heightMm },
      cornerRadiusMm
    );
    parts.push(`<path d="${toSvgPathData(card)}" fill="${color.surface}"/>`);
    for (const shape of doc.shapes) {
      if (shape.layer === 'cut') continue;
      const d = toSvgPathData(shape.commands);
      parts.push(
        shape.layer === 'engrave'
          ? `<path d="${d}" fill="${color.engraved}"/>`
          : `<path d="${d}" fill="none" stroke="${color.engraved}" stroke-width="0.15"/>`
      );
    }
  }
  parts.push('</svg>');
  return parts.join('');
}

/** Escapes text for XML content and attributes. */
export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
