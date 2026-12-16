import { describe, expect, it } from 'vitest';
import { boundsOfCommands } from '../core/geometry';
import { MAX_LOGO_BYTES, fitLogo, importSvgLogo } from './svgImport';

const svg = (body: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${body}</svg>`;

describe('importSvgLogo', () => {
  it('keeps filled shapes and applies group transforms', () => {
    const result = importSvgLogo(
      svg(
        '<g transform="translate(10 20)"><rect width="10" height="5"/><circle cx="30" cy="0" r="5"/></g>' +
          '<polygon points="0,0 4,0 2,3"/><ellipse cx="50" cy="50" rx="4" ry="2"/>'
      )
    );
    if (!result.ok) throw new Error(result.error);
    expect(result.value.warnings).toEqual([]);
    const b = boundsOfCommands(result.value.commands)!;
    expect(b.x).toBeCloseTo(0, 5);
    expect(b.y).toBeCloseTo(0, 5);
    expect(b.x + b.width).toBeCloseTo(54, 3);
    expect(b.y + b.height).toBeCloseTo(52, 3);
  });

  it('drops scripts, images, text, <use>, defs and unfilled shapes', () => {
    const result = importSvgLogo(
      svg(
        '<script>alert(1)</script>' +
          '<image href="https://evil.example/x.png" width="10" height="10"/>' +
          '<text>Hi</text><use href="#a"/>' +
          '<defs><path id="a" d="M0 0L90 90"/></defs>' +
          '<foreignObject><div xmlns="http://www.w3.org/1999/xhtml">x</div></foreignObject>' +
          '<path d="M0 0L80 80" fill="none" stroke="#000"/>' +
          '<path style="fill:#000" d="M1 1H3V3H1Z" onclick="alert(1)"/>'
      )
    );
    if (!result.ok) throw new Error(result.error);
    const b = boundsOfCommands(result.value.commands)!;
    expect(b).toEqual({ x: 1, y: 1, width: 2, height: 2 });
    expect(result.value.warnings).toHaveLength(4);
  });

  it('skips hidden elements', () => {
    const result = importSvgLogo(
      svg(
        '<rect width="1" height="1"/><rect display="none" width="90" height="90"/>'
      )
    );
    expect(result.ok && boundsOfCommands(result.value.commands)?.width).toBe(1);
  });

  it('rejects non-SVG, empty and oversized files', () => {
    expect(importSvgLogo('<html><body/></html>').ok).toBe(false);
    expect(importSvgLogo('not xml').ok).toBe(false);
    expect(importSvgLogo(svg('<path fill="none" d="M0 0L1 1"/>')).ok).toBe(
      false
    );
    expect(importSvgLogo(svg(' '.repeat(MAX_LOGO_BYTES))).ok).toBe(false);
  });
});

describe('fitLogo', () => {
  it('scales to fit and centers in the box', () => {
    const fitted = fitLogo(
      [
        { type: 'M', x: 100, y: 100 },
        { type: 'L', x: 300, y: 100 },
        { type: 'L', x: 300, y: 200 },
        { type: 'Z' },
      ],
      { x: 0, y: 0, width: 20, height: 20 }
    );
    expect(boundsOfCommands(fitted)).toEqual({
      x: 0,
      y: 5,
      width: 20,
      height: 10,
    });
  });
});
