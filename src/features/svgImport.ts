import {
  MAX_LOGO_BYTES,
  fitLogo,
  importSvgLogo as importLogo,
  type FallbackFontLoader,
  type ImportedLogo,
} from '@richardmcquiston01/svg-logo-import';
import { FONTS, loadFont, type FontLoader } from '../core/fonts';
import type { Result } from '../core/result';
import type { FontId } from '../core/types';

export { MAX_LOGO_BYTES, fitLogo, type ImportedLogo };

/** Options for {@link importSvgLogo}. */
export interface ImportOptions {
  /** Loads the app's fonts, for text whose font isn't embedded. */
  readonly loadFont?: FontLoader;
}

/** Families our fonts match exactly (same metrics), so no warning is needed. */
const KNOWN_FAMILIES: Readonly<Record<string, FontId>> = {
  arial: 'arial',
  arimo: 'arial',
  helvetica: 'arial',
  'liberation sans': 'arial',
  'sans-serif': 'arial',
  'times new roman': 'times',
  times: 'times',
  tinos: 'times',
  'liberation serif': 'times',
  serif: 'times',
  'courier new': 'courier',
  courier: 'courier',
  cousine: 'courier',
  'liberation mono': 'courier',
  monospace: 'courier',
  georgia: 'georgia',
  gelasio: 'georgia',
};

const CATEGORY_FONTS = {
  'sans-serif': 'arial',
  serif: 'times',
  monospace: 'courier',
} as const satisfies Record<string, FontId>;

/**
 * Draws logo text whose font isn't embedded with the closest of the app's
 * four fonts. The first family we know wins; it needs no warning only when
 * it is the family the designer asked for first.
 */
export function appFallbackFont(loader: FontLoader): FallbackFontLoader {
  return async ({ families, category, weight }) => {
    const knownIndex = families.findIndex((family) => family in KNOWN_FAMILIES);
    const id =
      knownIndex >= 0
        ? KNOWN_FAMILIES[families[knownIndex]]
        : CATEGORY_FONTS[category];
    const font = await loader(id, weight >= 600 ? 'bold' : 'regular');
    if (!font.ok) return font;
    return {
      ok: true,
      value: {
        font: font.value,
        label: FONTS[id].label,
        exact: knownIndex === 0,
      },
    };
  };
}

/**
 * Reads an uploaded SVG logo and returns filled outlines, using
 * `@richardmcquiston01/svg-logo-import` with the app's fonts as fallbacks.
 */
export function importSvgLogo(
  source: string,
  options: ImportOptions = {}
): Promise<Result<ImportedLogo>> {
  return importLogo(source, {
    fallbackFont: appFallbackFont(options.loadFont ?? loadFont),
  });
}
