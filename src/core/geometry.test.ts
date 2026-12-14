import { describe, expect, it } from 'vitest';
import {
  boundsOfCommands,
  flattenCommands,
  formatNumber,
  linePath,
  rectPath,
  roundedRectPath,
  scaleCommands,
  toSvgPathData,
  translateCommands,
} from './geometry';

const unitRect = { x: 0, y: 0, width: 10, height: 5 };

describe('geometry', () => {
  it('serializes paths with trimmed precision', () => {
    expect(toSvgPathData(rectPath(unitRect))).toBe('M0 0L10 0L10 5L0 5Z');
    expect(formatNumber(1.23456)).toBe('1.235');
    expect(formatNumber(-0.0001)).toBe('0');
  });

  it('translates and scales every point', () => {
    const moved = translateCommands(linePath(0, 0, 1, 2), 5, 5);
    expect(toSvgPathData(moved)).toBe('M5 5L6 7');
    const scaled = scaleCommands(
      [{ type: 'Q', x1: 1, y1: 1, x: 2, y: 0 }],
      2,
      3
    );
    expect(scaled[0]).toEqual({ type: 'Q', x1: 2, y1: 3, x: 4, y: 0 });
  });

  it('computes tight bounds of curves', () => {
    const bounds = boundsOfCommands(roundedRectPath(unitRect, 2));
    expect(bounds).not.toBeNull();
    expect(bounds?.x).toBeCloseTo(0, 3);
    expect(bounds?.y).toBeCloseTo(0, 3);
    expect(bounds?.width).toBeCloseTo(10, 3);
    expect(bounds?.height).toBeCloseTo(5, 3);
    expect(boundsOfCommands([])).toBeNull();
  });

  it('clamps the corner radius to half the short side', () => {
    const bounds = boundsOfCommands(roundedRectPath(unitRect, 100));
    expect(bounds?.height).toBeCloseTo(5, 3);
  });

  it('flattens curves within tolerance', () => {
    const r = 10;
    const [circleQuarter] = flattenCommands(
      [
        { type: 'M', x: r, y: 0 },
        {
          type: 'C',
          x1: r,
          y1: r * 0.5523,
          x2: r * 0.5523,
          y2: r,
          x: 0,
          y: r,
        },
      ],
      0.01
    );
    expect(circleQuarter.points.length).toBeGreaterThan(4);
    for (const p of circleQuarter.points) {
      expect(Math.hypot(p.x, p.y)).toBeCloseTo(r, 1);
    }
    const [closed] = flattenCommands(rectPath(unitRect));
    expect(closed.closed).toBe(true);
    expect(closed.points).toHaveLength(4);
  });
});
