import qrcode from 'qrcode-generator';
import { rectPath } from '../core/geometry';
import { err, ok, type Result } from '../core/result';
import type { PathCommand, Rect } from '../core/types';

/** Light margin around the code, in modules (the spec asks for 4; 2 scans fine). */
export const QUIET_ZONE_MODULES = 2;
/** Smaller modules are hard for phones to read on metal. */
export const MIN_MODULE_MM = 0.4;

/** An encoded QR code as a square grid of dark/light modules. */
export interface QrMatrix {
  readonly size: number;
  isDark(row: number, col: number): boolean;
}

/** Encodes text (UTF-8, error correction M, smallest version that fits). */
export function encodeQr(text: string): Result<QrMatrix> {
  if (text.length === 0) return err('There is nothing to put in the QR code.');
  try {
    const code = qrcode(0, 'M');
    // The library keeps only the low byte of each UTF-16 unit, so pass it
    // UTF-8 bytes as a binary string.
    const bytes = new TextEncoder().encode(text);
    code.addData(String.fromCharCode(...bytes), 'Byte');
    code.make();
    const size = code.getModuleCount();
    return ok({ size, isDark: (row, col) => code.isDark(row, col) });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return err(`The QR code could not hold that much text (${reason}).`);
  }
}

/** QR outline for engraving, plus layout facts. */
export interface QrShape {
  readonly commands: PathCommand[];
  readonly moduleMm: number;
  /** Total square including the quiet zone. */
  readonly bounds: Rect;
}

/**
 * Turns a QR matrix into engrave outlines inside `box` (a square at its
 * top-left, sized to the smaller side). The laser engraves the LIGHT
 * modules and the quiet zone, so on dark anodized metal the dark modules
 * stay dark and the code reads like a normal printed one. Light cells are
 * merged into horizontal runs, so there are no overlaps or holes.
 */
export function qrToShape(matrix: QrMatrix, box: Rect): QrShape {
  const cells = matrix.size + 2 * QUIET_ZONE_MODULES;
  const side = Math.min(box.width, box.height);
  const moduleMm = side / cells;
  const dark = (row: number, col: number): boolean => {
    const r = row - QUIET_ZONE_MODULES;
    const c = col - QUIET_ZONE_MODULES;
    return r >= 0 && c >= 0 && r < matrix.size && c < matrix.size
      ? matrix.isDark(r, c)
      : false;
  };

  const commands: PathCommand[] = [];
  for (let row = 0; row < cells; row++) {
    let col = 0;
    while (col < cells) {
      if (dark(row, col)) {
        col++;
        continue;
      }
      const start = col;
      while (col < cells && !dark(row, col)) col++;
      commands.push(
        ...rectPath({
          x: box.x + start * moduleMm,
          y: box.y + row * moduleMm,
          width: (col - start) * moduleMm,
          height: moduleMm,
        })
      );
    }
  }
  return {
    commands,
    moduleMm,
    bounds: { x: box.x, y: box.y, width: side, height: side },
  };
}
