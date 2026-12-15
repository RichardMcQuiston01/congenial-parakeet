import { useMemo, type ReactElement } from 'react';
import { ANODIZED_ALUMINUM, type MaterialColor } from '../core/materials';
import type { CardDocument, CardSize } from '../core/types';
import { documentToSvg } from '../exporters/svg';

/** Props for `CardPreview`. */
interface CardPreviewProps {
  readonly size: CardSize;
  readonly doc: CardDocument | null;
  /** Shown instead of the card when `doc` is null. */
  readonly placeholder: string;
  /** True when `placeholder` describes a failure. */
  readonly isError: boolean;
  readonly color: MaterialColor;
  readonly onColorChange: (color: MaterialColor) => void;
}

/** True-aspect card preview, material color picker and layout warnings. */
export function CardPreview({
  size,
  doc,
  placeholder,
  isError,
  color,
  onColorChange,
}: CardPreviewProps): ReactElement {
  const svg = useMemo(
    () =>
      doc &&
      // Safe to inject: text is path data (numbers only) and the title is
      // XML-escaped.
      documentToSvg(doc, {
        mode: 'preview',
        color,
        title: `Business card preview on ${color.label.toLowerCase()} anodized aluminum`,
      }),
    [doc, color]
  );

  return (
    <div>
      <div
        className="mt-4 flex w-full items-center justify-center text-center text-sm text-muted"
        style={{ aspectRatio: `${size.widthMm} / ${size.heightMm}` }}
      >
        {svg ? (
          <div
            className="w-full drop-shadow-md [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        ) : (
          <p role={isError ? 'alert' : 'status'}>{placeholder}</p>
        )}
      </div>

      {doc && doc.warnings.length > 0 && (
        <ul
          aria-label="Layout warnings"
          className="mt-4 list-inside list-disc rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
        >
          {doc.warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}

      <fieldset className="mt-4">
        <legend className="text-sm font-medium">
          Card color (preview only)
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {ANODIZED_ALUMINUM.colors.map((option) => (
            <label
              key={option.id}
              className="flex cursor-pointer items-center gap-2 rounded-full border border-line px-3 py-1 text-sm has-checked:border-brand-800 has-checked:bg-brand-50 has-focus-visible:outline-2 has-focus-visible:outline-brand-700"
            >
              <input
                type="radio"
                name="card-color"
                value={option.id}
                checked={option.id === color.id}
                onChange={() => onColorChange(option)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className="size-4 rounded-full border border-black/20"
                style={{ backgroundColor: option.surface }}
              />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
