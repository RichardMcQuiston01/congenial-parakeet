import {
  IDENTITY,
  applyToPoint,
  createLbrn2Project,
  flipYMatrix,
  fmt,
  xform,
  type Mat,
} from '@richardmcquiston01/unofficial-lb-writer';
import { flattenCommands, type Point } from '../core/geometry';
import { err, ok, type Result } from '../core/result';
import type { CardDocument, LayerKind } from '../core/types';

/** Chord tolerance for curves (mm). */
const FLATTEN_TOLERANCE_MM = 0.02;

/**
 * LightBurn layers 00, 01 and 02 (black, blue, red), always registered in
 * this order so layer colors match the other formats. Power (%) and speed
 * (mm/s) are starting points to confirm before running.
 */
export const LBRN2_LAYERS: readonly {
  kind: LayerKind;
  name: string;
  type: 'Cut' | 'Scan';
  maxPower: number;
  speed: number;
}[] = [
  { kind: 'engrave', name: 'Engrave', type: 'Scan', maxPower: 20, speed: 100 },
  { kind: 'score', name: 'Score', type: 'Cut', maxPower: 20, speed: 50 },
  { kind: 'cut', name: 'Cut', type: 'Cut', maxPower: 20, speed: 10 },
];

/**
 * Builds a LightBurn `.lbrn2` project. Text is already outlines, so no
 * fonts are needed. Curves are flattened; closed outlines are written as
 * closed paths so LightBurn can fill them.
 */
export function exportLbrn2(doc: CardDocument): Result<string> {
  try {
    const project = createLbrn2Project();
    const cutIndex = new Map<LayerKind, number>();
    for (const layer of LBRN2_LAYERS) {
      cutIndex.set(layer.kind, project.addCutSetting(layer));
    }

    // LightBurn is y-up; our model is y-down.
    const flip = flipYMatrix(doc.size.heightMm);
    const shapes: string[] = [];
    for (const shape of doc.shapes) {
      const index = cutIndex.get(shape.layer)!;
      for (const polyline of flattenCommands(
        shape.commands,
        FLATTEN_TOLERANCE_MM
      )) {
        shapes.push(pathXml(index, flip, polyline.points, polyline.closed));
      }
    }

    const xml = project.toXml();
    const closing = '</LightBurnProject>';
    return ok(
      xml.replace(
        closing,
        `${shapes.join('\n')}${shapes.length ? '\n' : ''}${closing}`
      )
    );
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return err(`Could not build the LightBurn file: ${reason}`);
  }
}

/**
 * A `<Shape Type="Path">` of straight segments. Unlike the package's
 * `pathShape`, a closed outline gets a segment from the last vertex back
 * to the first, which LightBurn needs to fill it.
 */
function pathXml(
  cutIndex: number,
  m: Mat,
  points: readonly Point[],
  closed: boolean
): string {
  const vertices = [...points];
  const first = vertices[0];
  const last = vertices.at(-1)!;
  if (
    closed &&
    vertices.length > 1 &&
    first.x === last.x &&
    first.y === last.y
  ) {
    vertices.pop();
  }
  const v = vertices.map((p) => {
    const [vx, vy] = applyToPoint(m, p.x, p.y);
    return `<V vx="${fmt(vx)}" vy="${fmt(vy)}"/>`;
  });
  const p: string[] = [];
  for (let i = 1; i < vertices.length; i++) {
    p.push(`<P T="L" p0="${i - 1}" p1="${i}"/>`);
  }
  if (closed && vertices.length > 2) {
    p.push(`<P T="L" p0="${vertices.length - 1}" p1="0"/>`);
  }
  return `<Shape Type="Path" CutIndex="${cutIndex}">${xform(IDENTITY)}${v.join('')}${p.join('')}</Shape>`;
}
