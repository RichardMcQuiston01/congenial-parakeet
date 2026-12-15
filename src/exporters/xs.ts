import {
  createXCS,
  fontSizePoints,
  layoutGlyphText,
} from '@richardmcquiston01/unofficial-xcs-writer';
import { FONTS } from '../core/fonts';
import {
  boundsOfCommands,
  toSvgPathData,
  translateCommands,
} from '../core/geometry';
import type { Material } from '../core/materials';
import { err, ok, type Result } from '../core/result';
import type { CardDocument, CardShape, LayerKind } from '../core/types';
import type { TemplateFonts } from '../templates/types';
import type { XtoolMachineOption } from './xtoolMachines';

/** xTool Studio processing settings for one layer. */
interface LayerProcessing {
  readonly processingType: string;
  readonly values: Readonly<Record<string, unknown>>;
}

/**
 * Starting points only; the UI tells users to confirm before running.
 * The engrave fill matches a real X1 fill profile (20% / 2000 mm/s /
 * density 180). The cut uses xTool Studio's own new-profile defaults, so
 * it does nothing until the user sets it.
 */
export const XS_PROCESSING: Readonly<Record<LayerKind, LayerProcessing>> = {
  engrave: {
    processingType: 'FILL_VECTOR_ENGRAVING',
    values: { power: 20, speed: 2000, density: 180, repeat: 1 },
  },
  score: {
    processingType: 'VECTOR_ENGRAVING',
    values: { power: 20, speed: 1000, repeat: 1 },
  },
  cut: {
    processingType: 'VECTOR_CUTTING',
    values: { power: 1, speed: 16, repeat: 1 },
  },
};

/** xTool Studio layer colors per layer kind. */
const LAYER_COLORS: Readonly<Record<LayerKind, string>> = {
  engrave: '#00befe', // xTool's default layer
  score: '#0000ff',
  cut: '#ff0000',
};

const LAYER_NAMES: Readonly<Record<'score' | 'cut', string>> = {
  score: 'Score',
  cut: 'Cut',
};

/** Inputs to `exportXs`. */
export interface XsExportOptions {
  readonly machine: XtoolMachineOption;
  readonly material: Material;
  /** Fonts the document was built with; used for editable text. */
  readonly fonts: TemplateFonts;
}

/**
 * Builds an xTool Studio `.xs` project. Text shapes become editable text
 * objects named with the standard font (e.g. Arial) and carrying glyph
 * outlines from the bundled stand-in; other shapes become paths.
 */
export function exportXs(
  doc: CardDocument,
  options: XsExportOptions
): Result<Uint8Array> {
  const { machine, material, fonts } = options;
  try {
    const project = createXCS(machine.machineKey, {
      laserModule: machine.laserModule,
    }).setMaterial(material.xtoolMaterialKey, material.thicknessMm);

    const usedKinds = new Set(doc.shapes.map((shape) => shape.layer));
    let order = 2; // xTool's default layer is order 1
    for (const kind of ['score', 'cut'] as const) {
      if (usedKinds.has(kind)) {
        project.addLayer(LAYER_COLORS[kind], LAYER_NAMES[kind], order++);
      }
    }

    for (const shape of doc.shapes) {
      const processing = processingFor(shape.layer, machine);
      const layerColor = LAYER_COLORS[shape.layer];
      if (shape.sourceText && shape.layer === 'engrave') {
        if (addText(project, shape, fonts, processing, layerColor)) continue;
      }
      const bounds = boundsOfCommands(shape.commands);
      if (!bounds) continue;
      project.addPath(
        toSvgPathData(translateCommands(shape.commands, -bounds.x, -bounds.y)),
        bounds.x,
        bounds.y,
        bounds.width,
        bounds.height,
        { isFill: shape.layer === 'engrave', processing, layerColor }
      );
    }
    return ok(project.toXsBytes());
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return err(`Could not build the xTool Studio file: ${reason}`);
  }
}

type XcsProject = ReturnType<typeof createXCS>;
type Processing = { processingType: string; values: Record<string, unknown> };

/** Adds an editable text object; false when no layout could be made. */
function addText(
  project: XcsProject,
  shape: CardShape,
  fonts: TemplateFonts,
  processing: Processing,
  layerColor: string
): boolean {
  const run = shape.sourceText!;
  const bounds = boundsOfCommands(shape.commands);
  if (!bounds) return false;
  const font = run.weight === 'bold' ? fonts.bold : fonts.regular;
  // Anchor the ink box where our own outlines put it.
  const layout = layoutGlyphText(
    font,
    run.text,
    run.sizeMm,
    bounds.x,
    bounds.y
  );
  if (!layout) return false;
  project.addText(run.text, layout.x, layout.y, {
    fontFamily: FONTS[run.fontId].xsFamily,
    fontSize: fontSizePoints(run.sizeMm),
    align: run.align,
    layout,
    processing,
    layerColor,
  });
  return true;
}

function processingFor(
  kind: LayerKind,
  machine: XtoolMachineOption
): Processing {
  const base = XS_PROCESSING[kind];
  const values: Record<string, unknown> = { ...base.values };
  if (machine.lightSource) values.processingLightSource = machine.lightSource;
  return { processingType: base.processingType, values };
}
