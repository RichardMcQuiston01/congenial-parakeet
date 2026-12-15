import { afterEach, describe, expect, it, vi } from 'vitest';
import { readTestFontBytes, requireTestFont } from '../test/fonts';
import {
  FONTS,
  closeContours,
  capHeightRatio,
  clearFontCache,
  loadFont,
  measureText,
  parseFont,
  textToPath,
} from './fonts';
import { boundsOfCommands } from './geometry';
import type { FontId } from './types';

const FONT_IDS = Object.keys(FONTS) as FontId[];

describe('fonts', () => {
  afterEach(() => clearFontCache());

  it.each(FONT_IDS)('parses %s in both weights', (id) => {
    for (const weight of ['regular', 'bold'] as const) {
      const font = requireTestFont(id, weight);
      expect(font.unitsPerEm).toBe(2048);
      expect(capHeightRatio(font)).toBeGreaterThan(0.6);
    }
  });

  it('rejects data that is not a font', () => {
    const result = parseFont(new ArrayBuffer(16));
    expect(result.ok).toBe(false);
  });

  it('measures Arimo like Arial (metric compatible)', () => {
    const font = requireTestFont('arial', 'regular');
    // Arial advances: H 1479 + e 1139 + l 455 + l 455 + o 1139 = 4667 / 2048 em.
    expect(measureText(font, 'Hello', 10)).toBeCloseTo((4667 / 2048) * 10, 3);
  });

  it('aligns text around the anchor', () => {
    const font = requireTestFont('arial', 'bold');
    const placement = { x: 50, baselineY: 20, sizeMm: 5 };
    const left = textToPath(font, 'Card', { ...placement, align: 'left' });
    const center = textToPath(font, 'Card', { ...placement, align: 'center' });
    const right = textToPath(font, 'Card', { ...placement, align: 'right' });
    const leftBounds = boundsOfCommands(left.commands);
    const centerBounds = boundsOfCommands(center.commands);
    const rightBounds = boundsOfCommands(right.commands);
    expect(leftBounds?.x).toBeGreaterThanOrEqual(50);
    expect(rightBounds!.x + rightBounds!.width).toBeLessThanOrEqual(50.01);
    const centerMid = centerBounds!.x + centerBounds!.width / 2;
    expect(centerMid).toBeCloseTo(50, 0);
    // Glyphs sit on the baseline (y down: tops are above it).
    expect(leftBounds!.y + leftBounds!.height).toBeCloseTo(20, 0);
  });

  it('reports characters the font cannot draw', () => {
    const font = requireTestFont('arial', 'regular');
    const result = textToPath(font, 'Hi 漢', {
      x: 0,
      baselineY: 10,
      sizeMm: 4,
      align: 'left',
    });
    expect(result.missingGlyphs).toEqual(['漢']);
  });

  it('returns an error result when the font cannot be fetched', async () => {
    const fetchFn = vi.fn(async () => new Response(null, { status: 404 }));
    const result = await loadFont('times', 'bold', fetchFn);
    expect(result).toEqual({
      ok: false,
      error: 'Could not load Times New Roman bold: HTTP 404',
    });
  });

  it('caches successful loads', async () => {
    const bytes = readTestFontBytes('courier', 'regular');
    const fetchFn = vi.fn(async () => new Response(bytes));
    const first = await loadFont('courier', 'regular', fetchFn);
    const second = await loadFont('courier', 'regular', fetchFn);
    expect(first.ok && second.ok).toBe(true);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('closes every glyph contour', () => {
    const font = requireTestFont('arial', 'regular');
    const { commands } = textToPath(font, 'Bob @8', {
      x: 0,
      baselineY: 10,
      sizeMm: 5,
      align: 'left',
    });
    const moves = commands.filter((c) => c.type === 'M').length;
    const closes = commands.filter((c) => c.type === 'Z').length;
    expect(moves).toBeGreaterThan(5);
    expect(closes).toBe(moves);
    for (const [i, c] of commands.entries()) {
      if (c.type === 'M' && i > 0) expect(commands[i - 1].type).toBe('Z');
    }
  });

  it('leaves already-closed contours alone', () => {
    const square = [
      { type: 'M', x: 0, y: 0 },
      { type: 'L', x: 1, y: 0 },
      { type: 'L', x: 1, y: 1 },
      { type: 'Z' },
    ] as const;
    expect(closeContours(square)).toEqual(square);
    expect(closeContours([{ type: 'Z' }])).toEqual([]);
  });
});
