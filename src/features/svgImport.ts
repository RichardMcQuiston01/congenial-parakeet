import {
  boundsOfCommands,
  rectPath,
  roundedRectPath,
  scaleCommands,
  translateCommands,
} from '../core/geometry';
import { ellipsePath } from '../core/geometry';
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

/** Largest logo file accepted (bytes). */
export const MAX_LOGO_BYTES = 200 * 1024;
/** Most path commands accepted, to keep exports and the preview fast. */
export const MAX_LOGO_COMMANDS = 20_000;

/** A logo converted to outlines in its own coordinates. */
export interface ImportedLogo {
  readonly commands: PathCommand[];
  readonly warnings: string[];
}

/** Containers whose children we walk. Everything else not drawable is dropped. */
const CONTAINERS = new Set(['svg', 'g', 'a']);
const SHAPES = new Set([
  'path',
  'rect',
  'circle',
  'ellipse',
  'polygon',
  'polyline',
]);

/**
 * Reads an uploaded SVG logo and returns filled outlines. Only path, rect,
 * circle, ellipse, polygon and polyline survive; scripts, images, text,
 * <use>, defs, styles and external references are dropped. The file is
 * parsed with DOMParser and never inserted into the page.
 */
export function importSvgLogo(source: string): Result<ImportedLogo> {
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

  const warnings = new Set<string>();
  const commands: PathCommand[] = [];
  let error: string | null = null;

  const walk = (
    element: Element,
    parent: Matrix,
    inheritedFill: string | null
  ): void => {
    if (error) return;
    const name = element.localName;
    if (!CONTAINERS.has(name) && !SHAPES.has(name)) {
      if (name === 'text')
        warnings.add(
          'Text in the logo was skipped. Convert text to outlines first.'
        );
      else if (name === 'image')
        warnings.add(
          'Images inside the logo were skipped. Use vector shapes only.'
        );
      else if (name === 'use')
        warnings.add('Linked (<use>) shapes were skipped. Expand them first.');
      return;
    }
    if (
      element.getAttribute('display') === 'none' ||
      styleValue(element, 'display') === 'none'
    )
      return;
    const transform = parseTransform(element.getAttribute('transform'));
    if (!transform.ok) {
      error = transform.error;
      return;
    }
    // The root <svg>'s own viewBox/size scaling doesn't matter: we fit later.
    const matrix = multiplyMatrix(parent, transform.value);
    const fill =
      styleValue(element, 'fill') ??
      element.getAttribute('fill') ??
      inheritedFill;

    if (CONTAINERS.has(name)) {
      for (const child of Array.from(element.children))
        walk(child, matrix, fill);
      return;
    }
    if (fill === 'none') {
      warnings.add(
        'Shapes with no fill (outlines only) were skipped. Convert strokes to filled paths first.'
      );
      return;
    }
    const shape = shapeCommands(element);
    if (!shape.ok) {
      error = shape.error;
      return;
    }
    commands.push(...transformPath(shape.value, matrix));
    if (commands.length > MAX_LOGO_COMMANDS) {
      error = 'The logo is too detailed. Simplify it and try again.';
    }
  };

  walk(root, IDENTITY_MATRIX, null);
  if (error) return err(error);
  if (commands.length === 0 || !boundsOfCommands(commands)) {
    return err('No filled shapes were found in that SVG.');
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

function styleValue(element: Element, property: string): string | null {
  const style = element.getAttribute('style');
  if (!style) return null;
  for (const part of style.split(';')) {
    const [key, value] = part.split(':');
    if (key?.trim() === property && value !== undefined) return value.trim();
  }
  return null;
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
    default: {
      // polygon / polyline: filled, so both are closed.
      const values =
        (element.getAttribute('points') ?? '')
          .match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g)
          ?.map(Number) ?? [];
      if (values.length < 6) return ok([]);
      const out: PathCommand[] = [{ type: 'M', x: values[0], y: values[1] }];
      for (let i = 2; i + 1 < values.length; i += 2)
        out.push({ type: 'L', x: values[i], y: values[i + 1] });
      out.push({ type: 'Z' });
      return ok(out);
    }
  }
}
