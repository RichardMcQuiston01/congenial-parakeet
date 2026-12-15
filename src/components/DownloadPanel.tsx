import { useState, type ReactElement } from 'react';
import { buildFileName } from '../core/fileName';
import type { CardDocument } from '../core/types';
import { documentToSvg } from '../exporters/svg';
import type { TemplateId } from '../templates/types';
import { downloadFile } from '../ui/download';

/** Props for `DownloadPanel`. */
interface DownloadPanelProps {
  readonly doc: CardDocument | null;
  readonly templateId: TemplateId;
  readonly fullName: string;
}

/** Download buttons. SVG only for now; more formats in milestone 4. */
export function DownloadPanel({
  doc,
  templateId,
  fullName,
}: DownloadPanelProps): ReactElement {
  const [error, setError] = useState<string | null>(null);

  const downloadSvg = (): void => {
    if (!doc) return;
    const result = downloadFile(
      buildFileName(templateId, fullName, 'svg'),
      documentToSvg(doc, { mode: 'export' }),
      'image/svg+xml'
    );
    setError(result.ok ? null : result.error);
  };

  return (
    <div>
      <button
        type="button"
        onClick={downloadSvg}
        disabled={!doc}
        className="rounded-md bg-brand-800 px-4 py-2 font-medium text-white hover:bg-brand-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-not-allowed disabled:bg-neutral-400"
      >
        Download SVG
      </button>
      <p className="mt-3 text-sm text-muted">
        Engrave is black, score lines are blue, and the cut outline is red. DXF,
        xTool Studio (.xs) and LightBurn (.lbrn2) are coming next.
      </p>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}
