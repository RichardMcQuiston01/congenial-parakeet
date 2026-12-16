import { assertLbrn2Format } from '@richardmcquiston01/unofficial-lb-writer';
import { describe, expect, it } from 'vitest';
import { sampleDoc } from '../test/sampleDoc';
import { exportLbrn2 } from './lbrn2';

function build(cut = false): Document {
  const result = exportLbrn2(sampleDoc(cut));
  if (!result.ok) throw new Error(result.error);
  expect(() => assertLbrn2Format(result.value)).not.toThrow();
  const xml = new DOMParser().parseFromString(result.value, 'application/xml');
  expect(xml.querySelector('parsererror')).toBeNull();
  return xml;
}

describe('exportLbrn2', () => {
  it('registers engrave, score and cut as layers 00, 01, 02', () => {
    const settings = [...build().querySelectorAll('CutSetting')];
    expect(
      settings.map((s) => [
        s.getAttribute('type'),
        s.querySelector('name')?.getAttribute('Value'),
        s.querySelector('index')?.getAttribute('Value'),
      ])
    ).toEqual([
      ['Scan', 'Engrave', '0'],
      ['Cut', 'Score', '1'],
      ['Cut', 'Cut', '2'],
    ]);
  });

  it('closes filled outlines and leaves the rule open', () => {
    const shapes = [...build().querySelectorAll('Shape')];
    expect(shapes.length).toBeGreaterThan(50);
    const engrave = shapes.filter((s) => s.getAttribute('CutIndex') === '0');
    for (const shape of engrave) {
      // A closed loop has one segment per vertex.
      expect(shape.querySelectorAll('P').length).toBe(
        shape.querySelectorAll('V').length
      );
    }
    const score = shapes.filter((s) => s.getAttribute('CutIndex') === '1');
    const segmentsShort = score.filter(
      (s) => s.querySelectorAll('P').length < s.querySelectorAll('V').length
    );
    expect(segmentsShort).toHaveLength(1); // the open rule
  });

  it('flips y so the card sits in LightBurn y-up space', () => {
    const xml = build(true);
    const ys = [...xml.querySelectorAll('Shape[CutIndex="2"] V')].map((v) =>
      Number(v.getAttribute('vy'))
    );
    expect(Math.min(...ys)).toBeCloseTo(0, 2);
    expect(Math.max(...ys)).toBeCloseTo(50.8, 2);
    // The name sits near the top of the card, i.e. high y in LightBurn.
    const allY = [...xml.querySelectorAll('Shape[CutIndex="0"] V')].map((v) =>
      Number(v.getAttribute('vy'))
    );
    expect(Math.max(...allY)).toBeGreaterThan(35);
  });
});
