import { flattenCommands } from '../core/geometry';
import { err, ok, type Result } from '../core/result';
import type { CardDocument, LayerKind } from '../core/types';

/** Chord tolerance for curves (mm). */
const FLATTEN_TOLERANCE_MM = 0.02;

/** DXF layer names and AutoCAD color indexes (7 black/white, 5 blue, 1 red). */
export const DXF_LAYERS: Readonly<
  Record<LayerKind, { name: string; color: number }>
> = {
  engrave: { name: 'ENGRAVE', color: 7 },
  score: { name: 'SCORE', color: 5 },
  cut: { name: 'CUT', color: 1 },
};

/**
 * Writes an AutoCAD R12 (AC1009) DXF in millimetres. R12 needs no object
 * handles, so it opens in nearly every laser and CAD program. Curves
 * become POLYLINE vertices; y is flipped because DXF is y-up.
 */
export function exportDxf(doc: CardDocument): Result<string> {
  try {
    const out: string[] = [];
    const pair = (code: number, value: string | number): void => {
      out.push(String(code), typeof value === 'number' ? num(value) : value);
    };

    pair(0, 'SECTION');
    pair(2, 'HEADER');
    pair(9, '$ACADVER');
    pair(1, 'AC1009');
    pair(9, '$INSUNITS');
    pair(70, 4); // millimetres
    pair(9, '$MEASUREMENT');
    pair(70, 1); // metric
    pair(9, '$EXTMIN');
    pair(10, 0);
    pair(20, 0);
    pair(9, '$EXTMAX');
    pair(10, doc.size.widthMm);
    pair(20, doc.size.heightMm);
    pair(0, 'ENDSEC');

    pair(0, 'SECTION');
    pair(2, 'TABLES');
    pair(0, 'TABLE');
    pair(2, 'LAYER');
    pair(70, Object.keys(DXF_LAYERS).length);
    for (const layer of Object.values(DXF_LAYERS)) {
      pair(0, 'LAYER');
      pair(2, layer.name);
      pair(70, 0);
      pair(62, layer.color);
      pair(6, 'CONTINUOUS');
    }
    pair(0, 'ENDTAB');
    pair(0, 'ENDSEC');

    pair(0, 'SECTION');
    pair(2, 'ENTITIES');
    const height = doc.size.heightMm;
    for (const shape of doc.shapes) {
      const layer = DXF_LAYERS[shape.layer].name;
      for (const polyline of flattenCommands(
        shape.commands,
        FLATTEN_TOLERANCE_MM
      )) {
        const points = [...polyline.points];
        const first = points[0];
        const last = points.at(-1)!;
        if (polyline.closed && first.x === last.x && first.y === last.y)
          points.pop();
        pair(0, 'POLYLINE');
        pair(8, layer);
        pair(66, 1); // vertices follow
        pair(10, 0);
        pair(20, 0);
        pair(30, 0);
        pair(70, polyline.closed ? 1 : 0);
        for (const point of points) {
          pair(0, 'VERTEX');
          pair(8, layer);
          pair(10, point.x);
          pair(20, height - point.y);
          pair(30, 0);
        }
        pair(0, 'SEQEND');
        pair(8, layer);
      }
    }
    pair(0, 'ENDSEC');
    pair(0, 'EOF');
    return ok(`${out.join('\n')}\n`);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return err(`Could not build the DXF file: ${reason}`);
  }
}

/** Numbers with up to 4 decimals and no trailing zeros. */
function num(value: number): string {
  const rounded = Number(value.toFixed(4));
  return Object.is(rounded, -0) ? '0' : String(rounded);
}
