import { describe, expect, it } from 'vitest';
import { CARD_SIZES } from '../core/cardSizes';
import { rectPath } from '../core/geometry';
import { ANODIZED_ALUMINUM } from '../core/materials';
import type { CardDocument } from '../core/types';
import { documentToSvg, escapeXml } from './svg';

const doc: CardDocument = {
  size: CARD_SIZES.us,
  shapes: [
    {
      id: 'a',
      layer: 'engrave',
      commands: rectPath({ x: 1, y: 1, width: 2, height: 2 }),
    },
    {
      id: 'b',
      layer: 'score',
      commands: rectPath({ x: 3, y: 3, width: 80, height: 40 }),
    },
    {
      id: 'c',
      layer: 'cut',
      commands: rectPath({ x: 0, y: 0, width: 88.9, height: 50.8 }),
    },
  ],
  warnings: [],
};

function parse(svg: string): Document {
  return new DOMParser().parseFromString(svg, 'image/svg+xml');
}

describe('documentToSvg', () => {
  it('exports a mm-sized file with one group per layer', () => {
    const svg = parse(documentToSvg(doc, { mode: 'export' }));
    const root = svg.documentElement;
    expect(root.getAttribute('width')).toBe('88.9mm');
    expect(root.getAttribute('height')).toBe('50.8mm');
    expect(root.getAttribute('viewBox')).toBe('0 0 88.9 50.8');
    const groups = [...root.querySelectorAll('g')];
    expect(groups.map((g) => g.id)).toEqual(['engrave', 'score', 'cut']);
    expect(groups[0].getAttribute('fill')).toBe('#000');
    expect(groups[1].getAttribute('stroke')).toBe('#00f');
    expect(groups[2].getAttribute('stroke')).toBe('#f00');
    expect(groups[1].getAttribute('fill')).toBe('none');
  });

  it('omits empty layers', () => {
    const svg = documentToSvg(
      { ...doc, shapes: doc.shapes.slice(0, 1) },
      { mode: 'export' }
    );
    expect(svg).not.toContain('id="score"');
  });

  it('previews on the material color without the cut layer', () => {
    const color = ANODIZED_ALUMINUM.colors[0];
    const svg = parse(
      documentToSvg(doc, { mode: 'preview', color, title: 'A <b>card</b>' })
    );
    const paths = [...svg.querySelectorAll('path')];
    expect(paths).toHaveLength(3); // background, engrave, score
    expect(paths[0].getAttribute('fill')).toBe(color.surface);
    expect(paths[1].getAttribute('fill')).toBe(color.engraved);
    expect(svg.querySelector('title')?.textContent).toBe('A <b>card</b>');
    expect(svg.querySelector('b')).toBeNull();
  });

  it('escapes XML special characters', () => {
    expect(escapeXml(`<a href="x">&'`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;&amp;&apos;'
    );
  });
});
