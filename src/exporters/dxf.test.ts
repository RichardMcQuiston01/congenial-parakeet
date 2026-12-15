import DxfParser from 'dxf-parser';
import { describe, expect, it } from 'vitest';
import { sampleDoc } from '../test/sampleDoc';
import { exportDxf } from './dxf';

interface Entity {
  type: string;
  layer: string;
  shape?: boolean;
  vertices: { x: number; y: number }[];
}

function parse(cut = false): {
  header: Record<string, unknown>;
  tables: { layer: { layers: Record<string, { color: number }> } };
  entities: Entity[];
} {
  const result = exportDxf(sampleDoc(cut));
  if (!result.ok) throw new Error(result.error);
  return new DxfParser().parseSync(result.value) as never;
}

describe('exportDxf', () => {
  it('declares millimetres and the three layers', () => {
    const dxf = parse();
    expect(dxf.header.$INSUNITS).toBe(4);
    expect(Object.keys(dxf.tables.layer.layers).sort()).toEqual([
      'CUT',
      'ENGRAVE',
      'SCORE',
    ]);
  });

  it('writes closed polylines for outlines and an open rule', () => {
    const { entities } = parse();
    expect(entities.every((e) => e.type === 'POLYLINE')).toBe(true);
    const engrave = entities.filter((e) => e.layer === 'ENGRAVE');
    expect(engrave.length).toBeGreaterThan(40);
    expect(engrave.every((e) => e.shape)).toBe(true);
    const score = entities.filter((e) => e.layer === 'SCORE');
    expect(score.map((e) => Boolean(e.shape))).toEqual([true, false]);
  });

  it('flips y (DXF is y-up)', () => {
    const { entities } = parse(true);
    const outline = entities.find((e) => e.layer === 'CUT')!;
    const ys = outline.vertices.map((v) => v.y);
    expect(Math.min(...ys)).toBeCloseTo(0, 2);
    expect(Math.max(...ys)).toBeCloseTo(50.8, 2);
    const rule = entities.find((e) => e.layer === 'SCORE' && !e.shape)!;
    // The rule is below the middle in y-down, so below 25.4 in y-up too.
    expect(rule.vertices[0].y).toBeLessThan(25.4);
  });
});
