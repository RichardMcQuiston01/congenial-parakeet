import { describe, expect, it } from 'vitest';
import { requireTestFont } from '../test/fonts';
import { capHeightRatio } from './fonts';
import { boundsOfCommands } from './geometry';
import {
  MIN_CAP_HEIGHT_MM,
  columns,
  fitTextToWidth,
  insetRect,
  stackText,
} from './layout';

const regular = requireTestFont('arial', 'regular');
const line = {
  font: regular,
  fontId: 'arial',
  weight: 'regular',
} as const;

describe('layout', () => {
  it('insets and splits rectangles', () => {
    const inner = insetRect({ x: 0, y: 0, width: 20, height: 10 }, 2);
    expect(inner).toEqual({ x: 2, y: 2, width: 16, height: 6 });
    expect(insetRect(inner, 10).width).toBe(0);
    const [a, b] = columns({ x: 0, y: 0, width: 32, height: 5 }, [1, 3], 4);
    expect(a).toEqual({ x: 0, y: 0, width: 7, height: 5 });
    expect(b).toEqual({ x: 11, y: 0, width: 21, height: 5 });
  });

  it('keeps text that fits and shrinks text that does not', () => {
    expect(fitTextToWidth(regular, 'Hi', 5, 50)).toEqual({
      sizeMm: 5,
      shrunk: false,
      overflows: false,
    });
    const fit = fitTextToWidth(regular, 'A rather long job title', 5, 40);
    expect(fit.shrunk).toBe(true);
    expect(fit.overflows).toBe(false);
    expect(fit.sizeMm).toBeLessThan(5);
  });

  it('stops shrinking at the minimum cap height', () => {
    const fit = fitTextToWidth(regular, 'x'.repeat(200), 5, 40);
    expect(fit.overflows).toBe(true);
    expect(fit.sizeMm * capHeightRatio(regular)).toBeCloseTo(
      MIN_CAP_HEIGHT_MM,
      5
    );
  });

  it('stacks lines inside the box and skips empty ones', () => {
    const box = { x: 10, y: 10, width: 60, height: 30 };
    const result = stackText(
      [
        { ...line, key: 'name', text: 'Jane Doe', sizeMm: 6 },
        { ...line, key: 'empty', text: '   ', sizeMm: 3 },
        { ...line, key: 'title', text: 'Engraver', sizeMm: 3 },
      ],
      { box, align: 'center', valign: 'middle' }
    );
    expect(result.warnings).toEqual([]);
    expect(result.shapes.map((s) => s.id)).toEqual(['text-name', 'text-title']);
    for (const shape of result.shapes) {
      const b = boundsOfCommands(shape.commands)!;
      expect(b.x).toBeGreaterThanOrEqual(box.x);
      expect(b.x + b.width).toBeLessThanOrEqual(box.x + box.width);
      expect(b.y).toBeGreaterThanOrEqual(box.y);
      expect(b.y + b.height).toBeLessThanOrEqual(box.y + box.height);
    }
    const [name, title] = result.shapes;
    expect(title.sourceText!.baselineY).toBeGreaterThan(
      name.sourceText!.baselineY
    );
    expect(name.sourceText).toMatchObject({
      text: 'Jane Doe',
      align: 'center',
    });
  });

  it('warns when lines shrink, overflow or are too tall', () => {
    const result = stackText(
      [
        {
          ...line,
          key: 'title',
          text: 'Senior Laser Engraving Lead',
          sizeMm: 5,
        },
        { ...line, key: 'big', text: 'Big', sizeMm: 20 },
      ],
      {
        box: { x: 0, y: 0, width: 40, height: 10 },
        align: 'left',
        valign: 'top',
      }
    );
    expect(result.warnings).toContain('"title" was shrunk to fit.');
    expect(result.warnings).toContain(
      'Text block is taller than its area; remove a line.'
    );
  });
});
