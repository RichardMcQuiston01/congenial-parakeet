import {
  boundsOfCommands,
  rectPath,
  roundedRectPath,
  scaleCommands,
  translateCommands,
} from '../core/geometry';
import { ellipsePath } from '../core/geometry';
import { closeContours, loadFont, type FontLoader } from '../core/fonts';
import { err, ok, type Result } from '../core/result';
import type { PathCommand, Rect } from '../core/types';
import {
  IDENTITY_MATRIX,
  multiplyMatrix,
  parsePathData,
  parseTransform,
  transformPath,
  type Matrix,
} from './svgPath';
import type { FillItem, StrokeItem } from './strokeOutline';
import {
  computeStyle,
  isNoPaint,
  parseLength,
  readStyleSheet,
  styleValue,
  type Style,
} from './svgStyle';
import { LogoFontResolver, textToOutlines, type TextContext } from './svgText';

/** Largest logo file accepted (bytes). */
export const MAX_LOGO_BYTES = 200 * 1024;
/** Most path commands accepted, to keep exports and the preview fast. */
export const MAX_LOGO_COMMANDS = 20_000;

/** A logo converted to outlines in its own coordinates. */
export interface ImportedLogo {
  readonly commands: PathCommand[];
  readonly warnings: string[];
}

/** Options for {@link importSvgLogo}. */
export interface ImportOptions {
  /** Loads the app's fonts, for text whose font isn't embedded. */
  readonly loadFont?: FontLoader;
}

/** Containers whose children we walk. Everything else not drawable is dropped. */
const CONTAINERS = new Set(['svg', 'g', 'a', 'switch']);
const SHAPES = new Set([
  'path',
  'rect',
  'circle',
  'ellipse',
  'line',
  'polygon',
  'polyline',
]);

/** Something to paint: its outline in logo units, and how to paint it. */
interface Drawable {
  readonly commands: PathCommand[];
  readonly style: Style;
  /** How much the element's transform scales stroke widths. */
  readonly strokeScale: number;
  readonly isText: boolean;
}

interface PendingText {
  readonly element: Element;
  readonly style: Style;
  readonly matrix: Matrix;
}

/**
 * Reads an uploaded SVG logo and returns filled outlines. Shapes, lines
 * and strokes are turned into filled outlines; text is drawn with the
 * logo's embedded font, or the closest of the app's fonts. Scripts,
 * images, <use> and external references are dropped. The file is parsed
 * with DOMParser and never inserted into the page.
 */
export async function importSvgLogo(
  source: string,
  options: ImportOptions = {}
): Promise<Result<ImportedLogo>> {
  if (new TextEncoder().encode(source).length > MAX_LOGO_BYTES) {
    return err(
      'The logo is larger than 200 KB. Simplify it or save it as an optimized SVG.'
    );
  }
  const doc = new DOMParser().parseFromString(source, 'image/svg+xml');
  const root = doc.documentElement;
  if (
    doc.getElementsByTagName('parsererror').length > 0 ||
    root.localName !== 'svg'
  ) {
    return err('That file is not a valid SVG.');
  }

  const sheet = readStyleSheet(root);
  const warnings = new Set<string>();
  const drawables: Drawable[] = [];
  const texts: PendingText[] = [];
  let commandCount = 0;
  let error: string | null = null;

  const add = (drawable: Drawable): void => {
    drawables.push(drawable);
    commandCount += drawable.commands.length;
    if (commandCount > MAX_LOGO_COMMANDS)
      error = 'The logo is too detailed. Simplify it and try again.';
  };

  const walk = (
    element: Element,
    parent: Matrix,
    parentStyle: Style | null
  ): void => {
    if (error) return;
    const name = element.localName;
    if (!CONTAINERS.has(name) && !SHAPES.has(name) && name !== 'text') {
      if (name === 'image')
        warnings.add(
          'Images inside the logo were skipped. Use vector shapes only.'
        );
      else if (name === 'use')
        warnings.add('Linked (<use>) shapes were skipped. Expand them first.');
      return;
    }
    const style = computeStyle(element, parentStyle, sheet);
    if (styleValue(style, 'display') === 'none') return;
    const transform = parseTransform(element.getAttribute('transform'));
    if (!transform.ok) {
      error = transform.error;
      return;
    }
    // The root <svg>'s own viewBox/size scaling doesn't matter: we fit later.
    const matrix = multiplyMatrix(parent, transform.value);

    if (CONTAINERS.has(name)) {
      for (const child of Array.from(element.children))
        walk(child, matrix, style);
      return;
    }
    if (isHidden(style)) return;
    if (name === 'text') {
      texts.push({ element, style, matrix });
      return;
    }
    const shape = shapeCommands(element);
    if (!shape.ok) {
      error = shape.error;
      return;
    }
    add({
      commands: transformPath(shape.value, matrix),
      style,
      strokeScale: matrixScale(matrix),
      isText: false,
    });
  };

  walk(root, IDENTITY_MATRIX, null);
  if (error) return err(error);

  if (texts.length > 0) {
    const ids = new Map<string, Element>();
    for (const element of Array.from(root.getElementsByTagName('*'))) {
      const id = element.getAttribute('id');
      if (id && !ids.has(id)) ids.set(id, element);
    }
    const context: TextContext = {
      styleOf: (element, parentStyle) =>
        computeStyle(element, parentStyle, sheet),
      fonts: new LogoFontResolver(sheet, options.loadFont ?? loadFont),
      pathById: (id) => {
        const element = ids.get(id);
        if (!element || !SHAPES.has(element.localName)) return null;
        const shape = shapeCommands(element);
        const transform = parseTransform(element.getAttribute('transform'));
        return shape.ok && transform.ok
          ? transformPath(shape.value, transform.value)
          : null;
      },
    };
    for (const text of texts) {
      const outlines = await textToOutlines(text.element, text.style, context);
      if (!outlines.ok) {
        warnings.add(`Some logo text was skipped: ${outlines.error}`);
        continue;
      }
      const { substitutions, missingGlyphs, brokenTextPath } = outlines.value;
      for (const substitution of substitutions) {
        const [asked, used] = substitution.split('|');
        warnings.add(
          `Logo text in “${asked}” was drawn with ${used}, because that font isn’t in the file. For exact lettering, convert text to outlines first.`
        );
      }
      if (missingGlyphs.length > 0)
        warnings.add(
          `These characters aren’t in the logo’s font and show as boxes: ${missingGlyphs.join(' ')}`
        );
      if (brokenTextPath)
        warnings.add('Text on a path was skipped because its path is missing.');
      add({
        commands: transformPath(outlines.value.commands, text.matrix),
        style: text.style,
        strokeScale: matrixScale(text.matrix),
        isText: true,
      });
      if (error) return err(error);
    }
  }

  const fills: FillItem[] = [];
  const strokes: StrokeItem[] = [];
  for (const { commands, style, strokeScale, isText } of drawables) {
    if (commands.length === 0) continue;
    if (!isNoPaint(styleValue(style, 'fill'))) {
      fills.push({
        commands: closeContours(commands),
        fillRule:
          !isText && styleValue(style, 'fill-rule') === 'evenodd'
            ? 'evenodd'
            : 'nonzero',
      });
    }
    const width =
      parseLength(styleValue(style, 'stroke-width'), 1) * strokeScale;
    if (!isNoPaint(styleValue(style, 'stroke')) && width > 0) {
      strokes.push({
        commands,
        width,
        cap: oneOf(
          styleValue(style, 'stroke-linecap'),
          ['butt', 'round', 'square'],
          'butt'
        ),
        join: oneOf(
          styleValue(style, 'stroke-linejoin'),
          ['miter', 'round', 'bevel'],
          'miter'
        ),
        miterLimit: parseLength(styleValue(style, 'stroke-miterlimit'), 4),
      });
    }
  }

  let commands: PathCommand[];
  if (strokes.length > 0) {
    // Loaded only for logos with strokes.
    const { outlineAndMerge } = await import('./strokeOutline');
    commands = outlineAndMerge(fills, strokes);
  } else {
    commands = fills.flatMap((fill) => fill.commands);
  }
  if (commands.length > MAX_LOGO_COMMANDS) {
    return err('The logo is too detailed. Simplify it and try again.');
  }
  if (commands.length === 0 || !boundsOfCommands(commands)) {
    return err('No shapes, lines or text were found in that SVG.');
  }
  return ok({ commands, warnings: [...warnings] });
}

/** Scales and centers logo outlines to fit inside `box`, keeping proportions. */
export function fitLogo(
  commands: readonly PathCommand[],
  box: Rect
): PathCommand[] {
  const b = boundsOfCommands(commands);
  if (!b || b.width + b.height === 0) return [];
  const scale = Math.min(
    b.width > 0 ? box.width / b.width : Infinity,
    b.height > 0 ? box.height / b.height : Infinity
  );
  const scaled = scaleCommands(translateCommands(commands, -b.x, -b.y), scale);
  return translateCommands(
    scaled,
    box.x + (box.width - b.width * scale) / 2,
    box.y + (box.height - b.height * scale) / 2
  );
}

function isHidden(style: Style): boolean {
  const visibility = styleValue(style, 'visibility');
  return visibility === 'hidden' || visibility === 'collapse';
}

/** How much a matrix scales lengths (exact for uniform scaling). */
function matrixScale(m: Matrix): number {
  return Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
}

function oneOf<T extends string>(
  value: string,
  options: readonly T[],
  fallback: T
): T {
  return (options as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function num(element: Element, attribute: string): number {
  const value = Number.parseFloat(element.getAttribute(attribute) ?? '0');
  return Number.isFinite(value) ? value : 0;
}

function shapeCommands(element: Element): Result<PathCommand[]> {
  switch (element.localName) {
    case 'path':
      return parsePathData(element.getAttribute('d') ?? '');
    case 'rect': {
      const rect = {
        x: num(element, 'x'),
        y: num(element, 'y'),
        width: num(element, 'width'),
        height: num(element, 'height'),
      };
      if (rect.width <= 0 || rect.height <= 0) return ok([]);
      const r = num(element, 'rx') || num(element, 'ry');
      return ok(r > 0 ? roundedRectPath(rect, r) : rectPath(rect));
    }
    case 'circle': {
      const r = num(element, 'r');
      return ok(
        r > 0 ? ellipsePath(num(element, 'cx'), num(element, 'cy'), r, r) : []
      );
    }
    case 'ellipse': {
      const rx = num(element, 'rx');
      const ry = num(element, 'ry');
      return ok(
        rx > 0 && ry > 0
          ? ellipsePath(num(element, 'cx'), num(element, 'cy'), rx, ry)
          : []
      );
    }
    case 'line':
      return ok([
        { type: 'M', x: num(element, 'x1'), y: num(element, 'y1') },
        { type: 'L', x: num(element, 'x2'), y: num(element, 'y2') },
      ]);
    default: {
      // A polygon is closed; a polyline is closed only when filled.
      const values =
        (element.getAttribute('points') ?? '')
          .match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g)
          ?.map(Number) ?? [];
      if (values.length < 4) return ok([]);
      const out: PathCommand[] = [{ type: 'M', x: values[0], y: values[1] }];
      for (let i = 2; i + 1 < values.length; i += 2)
        out.push({ type: 'L', x: values[i], y: values[i + 1] });
      if (element.localName === 'polygon') out.push({ type: 'Z' });
      return ok(out);
    }
  }
}
