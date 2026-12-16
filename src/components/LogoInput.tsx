import { useId, useRef, type ReactElement } from 'react';
import { MAX_LOGO_BYTES } from '../features/svgImport';

/** What the user picked, and what importing it produced. */
export interface LogoState {
  readonly fileName: string;
  /** True while the file is being converted. */
  readonly loading: boolean;
  /** Set when the file could not be used. */
  readonly error: string | null;
  readonly warnings: readonly string[];
}

/** Props for `LogoInput`. */
interface LogoInputProps {
  readonly logo: LogoState | null;
  /** Called with the file's text, or with an error when it can't be read. */
  readonly onSelect: (
    fileName: string,
    content: { text: string } | { error: string }
  ) => void;
  readonly onClear: () => void;
}

/** SVG logo upload with import errors, warnings and a remove button. */
export function LogoInput({
  logo,
  onSelect,
  onClear,
}: LogoInputProps): ReactElement {
  const inputId = useId();
  const statusId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File | undefined): Promise<void> => {
    if (!file) return;
    if (file.size > MAX_LOGO_BYTES) {
      onSelect(file.name, {
        error: `The file is ${Math.ceil(file.size / 1024)} KB; logos must be ${MAX_LOGO_BYTES / 1024} KB or smaller.`,
      });
      return;
    }
    try {
      onSelect(file.name, { text: await file.text() });
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      onSelect(file.name, { error: `The file could not be read (${reason}).` });
    }
  };

  const clear = (): void => {
    if (inputRef.current) inputRef.current.value = '';
    onClear();
  };

  return (
    <div>
      <label htmlFor={inputId} className="text-sm font-medium">
        Logo (SVG)
      </label>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept=".svg,image/svg+xml"
        aria-describedby={statusId}
        onChange={(event) => void handleFile(event.target.files?.[0])}
        className="mt-0.5 block w-full text-sm file:mr-3 file:rounded-md file:border file:border-line file:bg-white file:px-3 file:py-1.5 file:text-ink hover:file:bg-brand-50"
      />
      <div id={statusId} className="mt-1 text-sm" aria-live="polite">
        {!logo && (
          <p className="text-muted">
            Optional. Shapes, lines and text engrave solid, even white ones.
          </p>
        )}
        {logo?.error && <p className="text-red-800">{logo.error}</p>}
        {logo?.loading && (
          <p className="text-muted">Reading {logo.fileName}…</p>
        )}
        {logo && !logo.loading && !logo.error && (
          <p className="text-muted">Using {logo.fileName}.</p>
        )}
        {logo && logo.warnings.length > 0 && (
          <ul className="mt-1 list-disc pl-5 text-amber-900">
            {logo.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        )}
      </div>
      {logo && (
        <button
          type="button"
          onClick={clear}
          className="mt-2 rounded-md border border-line px-3 py-1.5 text-sm hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-700"
        >
          Remove logo
        </button>
      )}
    </div>
  );
}
