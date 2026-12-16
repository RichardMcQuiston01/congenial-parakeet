import { parse, type Font } from 'opentype.js';
import arimoRegularUrl from '@fontsource/arimo/files/arimo-latin-400-normal.woff?url';
import arimoBoldUrl from '@fontsource/arimo/files/arimo-latin-700-normal.woff?url';
import cousineRegularUrl from '@fontsource/cousine/files/cousine-latin-400-normal.woff?url';
import cousineBoldUrl from '@fontsource/cousine/files/cousine-latin-700-normal.woff?url';
import gelasioRegularUrl from '@fontsource/gelasio/files/gelasio-latin-400-normal.woff?url';
import gelasioBoldUrl from '@fontsource/gelasio/files/gelasio-latin-700-normal.woff?url';
import tinosRegularUrl from '@fontsource/tinos/files/tinos-latin-400-normal.woff?url';
import tinosBoldUrl from '@fontsource/tinos/files/tinos-latin-700-normal.woff?url';
import { err, ok, type Result } from './result';
import type { FontId, FontWeight, PathCommand, TextAlign } from './types';

/**
 * A font choice. The `.xs` file names `xsFamily` (installed on the user's
 * machine); outlines and measurements use the metric-compatible
 * `outlineFamily`, which ships with the app.
 */
export interface FontInfo {
  readonly id: FontId;
  readonly label: string;
  readonly xsFamily: string;
  readonly outlineFamily: string;
  readonly license: string;
  readonly urls: Readonly<Record<FontWeight, string>>;
}

/** Registry of the four supported fonts. */
export const FONTS: Readonly<Record<FontId, FontInfo>> = {
  arial: {
    id: 'arial',
    label: 'Arial',
    xsFamily: 'Arial',
    outlineFamily: 'Arimo',
    license: 'OFL-1.1',
    urls: { regular: arimoRegularUrl, bold: arimoBoldUrl },
  },
  times: {
    id: 'times',
    label: 'Times New Roman',
    xsFamily: 'Times New Roman',
    outlineFamily: 'Tinos',
    license: 'OFL-1.1',
    urls: { regular: tinosRegularUrl, bold: tinosBoldUrl },
  },
  courier: {
    id: 'courier',
    label: 'Courier New',
    xsFamily: 'Courier New',
    outlineFamily: 'Cousine',
    license: 'OFL-1.1',
    urls: { regular: cousineRegularUrl, bold: cousineBoldUrl },
  },
  georgia: {
    id: 'georgia',
    label: 'Georgia',
    xsFamily: 'Georgia',
    outlineFamily: 'Gelasio',
    license: 'OFL-1.1',
    urls: { regular: gelasioRegularUrl, bold: gelasioBoldUrl },
  },
};

/** Parses a TTF/OTF/WOFF buffer. */
export function parseFont(buffer: ArrayBuffer): Result<Font> {
  try {
    return ok(parse(buffer));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return err(`Could not parse font data: ${reason}`);
  }
}

/** Loads one font; injectable for tests. */
export type FontLoader = (
  id: FontId,
  weight: FontWeight
) => Promise<Result<Font>>;

const fontCache = new Map<string, Promise<Result<Font>>>();

/**
 * Fetches and parses a font once; later calls share the same promise.
 * Failed loads are not cached, so a retry fetches again.
 */
export function loadFont(
  id: FontId,
  weight: FontWeight,
  fetchFn: typeof fetch = fetch
): Promise<Result<Font>> {
  const key = `${id}:${weight}`;
  const cached = fontCache.get(key);
  if (cached) return cached;

  const info = FONTS[id];
  const pending = (async (): Promise<Result<Font>> => {
    try {
      const response = await fetchFn(info.urls[weight]);
      if (!response.ok) {
        return err(
          `Could not load ${info.label} ${weight}: HTTP ${response.status}`
        );
      }
      const parsed = parseFont(await response.arrayBuffer());
      return parsed.ok
        ? parsed
        : err(`${info.label} ${weight}: ${parsed.error}`);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      return err(`Could not load ${info.label} ${weight}: ${reason}`);
    }
  })();
  fontCache.set(key, pending);
  void pending.then((result) => {
    if (!result.ok) fontCache.delete(key);
  });
  return pending;
}

/** Clears the font cache (for tests). */
export function clearFontCache(): void {
  fontCache.clear();
}

/** Text outlines plus layout facts. */
export interface TextPath {
  readonly commands: PathCommand[];
  /** Advance width in mm, kerning included. */
  readonly width: number;
  /** Characters the font has no glyph for (drawn as the .notdef box). */
  readonly missingGlyphs: string[];
}

/** Options for placing text. */
export interface TextPlacement {
  readonly x: number;
  readonly baselineY: number;
  readonly sizeMm: number;
  readonly align: TextAlign;
}

/** Advance width of `text` in mm, kerning included. */
export function measureText(font: Font, text: string, sizeMm: number): number {
  return font.getAdvanceWidth(text, sizeMm, { kerning: true });
}

/** Cap height as a fraction of the em (falls back to 0.7). */
export function capHeightRatio(font: Font): number {
  const capHeight = font.tables.os2?.sCapHeight as number | undefined;
  return capHeight && capHeight > 0 ? capHeight / font.unitsPerEm : 0.7;
}

/** Ascender and descender (positive) as fractions of the em. */
export function verticalMetrics(font: Font): {
  ascent: number;
  descent: number;
} {
  return {
    ascent: font.ascender / font.unitsPerEm,
    descent: Math.abs(font.descender) / font.unitsPerEm,
  };
}

/** Converts `text` to outline path commands in mm. */
export function textToPath(
  font: Font,
  text: string,
  placement: TextPlacement
): TextPath {
  const { sizeMm, align, baselineY } = placement;
  const width = measureText(font, text, sizeMm);
  const offset = align === 'center' ? width / 2 : align === 'right' ? width : 0;
  const path = font.getPath(text, placement.x - offset, baselineY, sizeMm, {
    kerning: true,
  });

  const missingGlyphs = [
    ...new Set(
      [...text].filter(
        (char) => !/\s/.test(char) && font.charToGlyphIndex(char) === 0
      )
    ),
  ];

  const commands = fromOpentypeCommands(path.commands);
  return { commands: closeContours(commands), width, missingGlyphs };
}

/** Converts opentype.js path commands to ours. */
export function fromOpentypeCommands(
  commands: readonly PathCommandLike[]
): PathCommand[] {
  return commands.map((command): PathCommand => {
    switch (command.type) {
      case 'M':
      case 'L':
        return { type: command.type, x: command.x, y: command.y };
      case 'Q':
        return {
          type: 'Q',
          x1: command.x1,
          y1: command.y1,
          x: command.x,
          y: command.y,
        };
      case 'C':
        return {
          type: 'C',
          x1: command.x1,
          y1: command.y1,
          x2: command.x2,
          y2: command.y2,
          x: command.x,
          y: command.y,
        };
      default:
        return { type: 'Z' };
    }
  });
}

/** The shape of opentype.js path commands. */
type PathCommandLike = Font['getPath'] extends (...args: never[]) => {
  commands: (infer C)[];
}
  ? C
  : never;

/**
 * Glyph contours are always closed, but opentype.js does not always end
 * them with Z. SVG fills close them implicitly; DXF and LightBurn do not,
 * so make it explicit: a Z before every M that follows an open contour,
 * and at the end.
 */
export function closeContours(commands: readonly PathCommand[]): PathCommand[] {
  const closed: PathCommand[] = [];
  let open = false;
  for (const command of commands) {
    if (command.type === 'M' && open) closed.push({ type: 'Z' });
    if (command.type === 'Z') {
      if (!open) continue;
      open = false;
    } else {
      open = true;
    }
    closed.push(command);
  }
  if (open) closed.push({ type: 'Z' });
  return closed;
}
