import { buildFileName } from '../core/fileName';
import type { Material } from '../core/materials';
import { err, ok, type Result } from '../core/result';
import type { CardDocument } from '../core/types';
import type { TemplateFonts, TemplateId } from '../templates/types';
import { exportDxf } from './dxf';
import { exportLbrn2 } from './lbrn2';
import { documentToSvg } from './svg';
import { exportXs } from './xs';
import type { XtoolMachineOption } from './xtoolMachines';
import { exportZip } from './zip';

/** Downloadable formats. */
export type ExportFormat = 'svg' | 'dxf' | 'xs' | 'lbrn2' | 'zip';

/** A ready-to-save file. */
export interface ExportedFile {
  readonly fileName: string;
  readonly mimeType: string;
  readonly data: string | Uint8Array;
}

/** Everything an export needs besides the document. */
export interface ExportContext {
  readonly templateId: TemplateId;
  readonly fullName: string;
  readonly machine: XtoolMachineOption;
  readonly material: Material;
  readonly fonts: TemplateFonts;
}

const MIME_TYPES: Readonly<Record<ExportFormat, string>> = {
  svg: 'image/svg+xml',
  dxf: 'application/dxf',
  xs: 'application/octet-stream',
  lbrn2: 'application/xml',
  zip: 'application/zip',
};

/** Builds one format. "zip" bundles the other four. */
export function exportFile(
  format: ExportFormat,
  doc: CardDocument,
  context: ExportContext
): Result<ExportedFile> {
  const fileName = buildFileName(context.templateId, context.fullName, format);
  const data = buildData(format, doc, context);
  if (!data.ok) return data;
  return ok({ fileName, mimeType: MIME_TYPES[format], data: data.value });
}

function buildData(
  format: ExportFormat,
  doc: CardDocument,
  context: ExportContext
): Result<string | Uint8Array> {
  switch (format) {
    case 'svg':
      return ok(documentToSvg(doc, { mode: 'export' }));
    case 'dxf':
      return exportDxf(doc);
    case 'lbrn2':
      return exportLbrn2(doc);
    case 'xs':
      return exportXs(doc, context);
    case 'zip': {
      const entries = [];
      for (const part of ['svg', 'dxf', 'xs', 'lbrn2'] as const) {
        const file = exportFile(part, doc, context);
        if (!file.ok) return err(`${file.error} (the zip was not made)`);
        entries.push({ name: file.value.fileName, data: file.value.data });
      }
      return exportZip(entries);
    }
  }
}
