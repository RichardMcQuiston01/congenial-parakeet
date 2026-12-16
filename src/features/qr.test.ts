import jsQR from 'jsqr';
import { describe, expect, it } from 'vitest';
import { boundsOfCommands } from '../core/geometry';
import { encodeQr, qrToShape, QUIET_ZONE_MODULES, type QrMatrix } from './qr';
import { buildVCard } from './vcard';

/**
 * Rasterizes what the laser engraves (light) versus leaves (dark), then
 * reads it back with jsQR, the way a phone would.
 */
function scan(matrix: QrMatrix): string | null {
  const shape = qrToShape(matrix, { x: 0, y: 0, width: 100, height: 100 });
  const cells = matrix.size + 2 * QUIET_ZONE_MODULES;
  const px = 4;
  const side = (cells + 4) * px; // extra white border for the decoder
  const data = new Uint8ClampedArray(side * side * 4).fill(255);
  // Start with everything dark inside the code area...
  for (let y = 2 * px; y < side - 2 * px; y++) {
    for (let x = 2 * px; x < side - 2 * px; x++) {
      data.fill(0, (y * side + x) * 4, (y * side + x) * 4 + 3);
    }
  }
  // ...then paint each engraved run light.
  const c = shape.commands;
  for (let i = 0; i < c.length; i += 5) {
    const [a, , b] = [c[i], c[i + 1], c[i + 2]] as { x: number; y: number }[];
    const x0 = Math.round(a.x / shape.moduleMm) + 2;
    const x1 = Math.round(b.x / shape.moduleMm) + 2;
    const y0 = Math.round(a.y / shape.moduleMm) + 2;
    for (let y = y0 * px; y < (y0 + 1) * px; y++) {
      for (let x = x0 * px; x < x1 * px; x++) {
        data.fill(255, (y * side + x) * 4, (y * side + x) * 4 + 3);
      }
    }
  }
  return jsQR(data, side, side)?.data ?? null;
}

describe('qr', () => {
  it('round-trips a vCard with non-ASCII text', () => {
    const text = buildVCard({
      fullName: 'José Núñez',
      phone: '+1 555 010 0199',
      email: 'jose@example.com',
      website: 'example.com',
    });
    const matrix = encodeQr(text);
    if (!matrix.ok) throw new Error(matrix.error);
    expect(scan(matrix.value)).toBe(text);
  });

  it('fits the square in the box and engraves only light cells', () => {
    const matrix = encodeQr('https://example.com');
    if (!matrix.ok) throw new Error(matrix.error);
    const shape = qrToShape(matrix.value, {
      x: 10,
      y: 5,
      width: 30,
      height: 20,
    });
    expect(shape.bounds).toEqual({ x: 10, y: 5, width: 20, height: 20 });
    const b = boundsOfCommands(shape.commands)!;
    expect(b.x).toBeCloseTo(10, 6);
    expect(b.y).toBeCloseTo(5, 6);
    expect(b.width).toBeCloseTo(20, 6);
    expect(shape.moduleMm).toBeCloseTo(20 / (matrix.value.size + 4), 9);
  });

  it('rejects empty and oversized text', () => {
    expect(encodeQr('').ok).toBe(false);
    expect(encodeQr('x'.repeat(5000)).ok).toBe(false);
  });
});
