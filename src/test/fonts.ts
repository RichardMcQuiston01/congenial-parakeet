import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Font } from 'opentype.js';
import { parseFont } from '../core/fonts';
import { err, type Result } from '../core/result';
import type { FontId, FontWeight } from '../core/types';

const PACKAGES: Record<FontId, string> = {
  arial: 'arimo',
  times: 'tinos',
  courier: 'cousine',
  georgia: 'gelasio',
};

/** Raw WOFF bytes from node_modules (tests run in Node, not Vite). */
export function readTestFontBytes(id: FontId, weight: FontWeight): ArrayBuffer {
  const name = PACKAGES[id];
  const file = resolve(
    'node_modules/@fontsource',
    name,
    'files',
    `${name}-latin-${weight === 'bold' ? 700 : 400}-normal.woff`
  );
  const bytes = readFileSync(file);
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
}

/** Loads and parses a font from node_modules. */
export function readTestFont(id: FontId, weight: FontWeight): Result<Font> {
  try {
    return parseFont(readTestFontBytes(id, weight));
  } catch (error) {
    return err(
      `Could not read the ${id} ${weight} test font: ${String(error)}`
    );
  }
}

/** Like `readTestFont` but throws, for test setup. */
export function requireTestFont(id: FontId, weight: FontWeight): Font {
  const result = readTestFont(id, weight);
  if (!result.ok) throw new Error(result.error);
  return result.value;
}
