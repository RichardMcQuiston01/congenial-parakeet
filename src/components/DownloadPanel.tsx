import { useState, type ReactElement } from 'react';
import { ANODIZED_ALUMINUM } from '../core/materials';
import type { CardDocument } from '../core/types';
import type { ExportFormat } from '../exporters';
import {
  DEFAULT_XTOOL_MACHINE_ID,
  XTOOL_MACHINE_OPTIONS,
  getXtoolMachine,
} from '../exporters/xtoolMachines';
import type { TemplateFonts, TemplateId } from '../templates/types';
import { downloadFile } from '../ui/download';

/** localStorage key for the last machine chosen. */
export const MACHINE_STORAGE_KEY = 'bcg.xtoolMachine';

/** Props for `DownloadPanel`. */
interface DownloadPanelProps {
  readonly doc: CardDocument | null;
  readonly fonts: TemplateFonts | null;
  readonly templateId: TemplateId;
  readonly fullName: string;
}

const BUTTONS: readonly { format: ExportFormat; label: string }[] = [
  { format: 'xs', label: 'xTool Studio (.xs)' },
  { format: 'lbrn2', label: 'LightBurn (.lbrn2)' },
  { format: 'svg', label: 'SVG' },
  { format: 'dxf', label: 'DXF' },
];

function readSavedMachine(): string {
  try {
    return getXtoolMachine(
      localStorage.getItem(MACHINE_STORAGE_KEY) ?? DEFAULT_XTOOL_MACHINE_ID
    ).id;
  } catch {
    return DEFAULT_XTOOL_MACHINE_ID;
  }
}

const buttonClass =
  'rounded-md border border-brand-800 px-4 py-2 font-medium text-brand-800 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-not-allowed disabled:border-neutral-300 disabled:text-neutral-500';

/** Machine picker and one button per format, plus "Download all". */
export function DownloadPanel({
  doc,
  fonts,
  templateId,
  fullName,
}: DownloadPanelProps): ReactElement {
  const [machineId, setMachineId] = useState(readSavedMachine);
  const [errors, setErrors] = useState<Partial<Record<ExportFormat, string>>>(
    {}
  );
  const [busy, setBusy] = useState<ExportFormat | null>(null);
  const ready = doc !== null && fonts !== null;

  const chooseMachine = (id: string): void => {
    setMachineId(id);
    try {
      localStorage.setItem(MACHINE_STORAGE_KEY, id);
    } catch {
      // Private mode or storage full: the choice just isn't remembered.
    }
  };

  const download = async (format: ExportFormat): Promise<void> => {
    if (!doc || !fonts) return;
    setBusy(format);
    let error: string | null = null;
    try {
      // Loaded on first use to keep the page light.
      const { exportFile } = await import('../exporters');
      const file = exportFile(format, doc, {
        templateId,
        fullName,
        machine: getXtoolMachine(machineId),
        material: ANODIZED_ALUMINUM,
        fonts,
      });
      if (file.ok) {
        const saved = downloadFile(
          file.value.fileName,
          file.value.data,
          file.value.mimeType
        );
        if (!saved.ok) error = saved.error;
      } else {
        error = file.error;
      }
    } catch (caught) {
      error = `Could not load the exporter: ${caught instanceof Error ? caught.message : String(caught)}`;
    }
    setErrors((previous) => ({ ...previous, [format]: error ?? undefined }));
    setBusy(null);
  };

  const errorList = Object.values(errors).filter(Boolean);

  return (
    <div className="grid gap-4">
      <div>
        <label htmlFor="xtool-machine" className="text-sm font-medium">
          xTool machine (for .xs)
        </label>
        <select
          id="xtool-machine"
          value={machineId}
          onChange={(event) => chooseMachine(event.target.value)}
          aria-describedby="xtool-machine-note"
          className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-ink focus:border-brand-700 focus:outline-2 focus:outline-brand-700"
        >
          {XTOOL_MACHINE_OPTIONS.map((machine) => (
            <option key={machine.id} value={machine.id}>
              {machine.label}
            </option>
          ))}
        </select>
        <p id="xtool-machine-note" className="mt-1 text-sm text-muted">
          Power and speed in the files are starting points. Confirm them for
          your machine and material before you run.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {BUTTONS.map(({ format, label }) => (
          <button
            key={format}
            type="button"
            onClick={() => void download(format)}
            disabled={!ready || busy !== null}
            className={buttonClass}
          >
            {label}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => void download('zip')}
        disabled={!ready || busy !== null}
        className="justify-self-start rounded-md bg-brand-800 px-4 py-2 font-medium text-white hover:bg-brand-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-not-allowed disabled:bg-neutral-400"
      >
        Download all (.zip)
      </button>
      <p className="text-sm text-muted">
        Engrave is black, score lines are blue, and the cut outline is red.
      </p>
      {errorList.length > 0 && (
        <ul role="alert" className="text-sm text-red-800">
          {errorList.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
