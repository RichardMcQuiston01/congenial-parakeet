import type { ReactElement } from 'react';
import { FONTS } from '../core/fonts';
import type { FontId } from '../core/types';
import {
  FIELD_INPUT_TYPES,
  FIELD_LABELS,
  MAX_FIELD_LENGTH,
} from '../templates/fields';
import type {
  CardFields,
  CardTemplate,
  QrContent,
  TextFieldKey,
} from '../templates/types';
import { LogoInput, type LogoState } from './LogoInput';

/** Props for `CardForm`. */
interface CardFormProps {
  readonly template: CardTemplate;
  readonly fields: CardFields;
  readonly includeCutOutline: boolean;
  readonly onFieldsChange: (fields: CardFields) => void;
  readonly onIncludeCutOutlineChange: (value: boolean) => void;
  readonly logo: LogoState | null;
  readonly onLogoSelect: (
    fileName: string,
    content: { text: string } | { error: string }
  ) => void;
  readonly onLogoClear: () => void;
}

const QR_OPTIONS: ReadonlyArray<{ value: QrContent; label: string }> = [
  { value: 'vcard', label: 'Contact card' },
  { value: 'website', label: 'Website only (easier to scan)' },
];

const inputClass =
  'mt-0.5 w-full rounded-md border border-line bg-white px-3 py-1.5 text-ink focus:border-brand-700 focus:outline-2 focus:outline-brand-700 aria-invalid:border-red-700';

/** Text fields for the chosen template, font picker and layer toggles. */
export function CardForm({
  template,
  fields,
  includeCutOutline,
  onFieldsChange,
  onIncludeCutOutlineChange,
  logo,
  onLogoSelect,
  onLogoClear,
}: CardFormProps): ReactElement {
  const setText = (key: TextFieldKey, value: string): void =>
    onFieldsChange({ ...fields, [key]: value });

  return (
    <form
      className="grid gap-x-4 gap-y-2.5 sm:grid-cols-2"
      onSubmit={(event) => event.preventDefault()}
    >
      {template.usedFields.map((key) => {
        const id = `field-${key}`;
        const required = template.requiredFields.includes(key);
        const invalid = required && fields[key].trim() === '';
        return (
          <div key={key}>
            <label htmlFor={id} className="text-sm font-medium">
              {FIELD_LABELS[key]}
              {required && <span className="text-muted"> (required)</span>}
            </label>
            <input
              id={id}
              type={FIELD_INPUT_TYPES[key]}
              value={fields[key]}
              maxLength={MAX_FIELD_LENGTH}
              required={required}
              aria-invalid={invalid || undefined}
              aria-describedby={invalid ? `${id}-error` : undefined}
              onChange={(event) => setText(key, event.target.value)}
              className={inputClass}
            />
            {invalid && (
              <p id={`${id}-error`} className="mt-1 text-sm text-red-800">
                {FIELD_LABELS[key]} is required.
              </p>
            )}
          </div>
        );
      })}

      <div>
        <label htmlFor="field-font" className="text-sm font-medium">
          Font
        </label>
        <select
          id="field-font"
          value={fields.fontId}
          onChange={(event) =>
            onFieldsChange({ ...fields, fontId: event.target.value as FontId })
          }
          className={inputClass}
        >
          {Object.values(FONTS).map((font) => (
            <option key={font.id} value={font.id}>
              {font.label}
            </option>
          ))}
        </select>
      </div>

      {template.features?.logo && (
        <div className="sm:col-span-2">
          <LogoInput
            logo={logo}
            onSelect={onLogoSelect}
            onClear={onLogoClear}
          />
        </div>
      )}

      {template.features?.qr && (
        <fieldset className="flex flex-wrap items-center gap-x-6 gap-y-1 sm:col-span-2">
          <legend className="float-left mr-6 text-sm font-medium">
            QR code holds
          </legend>
          {QR_OPTIONS.map((option) => (
            <label
              key={option.value}
              className="flex items-center gap-2 text-sm"
            >
              <input
                type="radio"
                name="qrContent"
                value={option.value}
                checked={fields.qrContent === option.value}
                onChange={() =>
                  onFieldsChange({ ...fields, qrContent: option.value })
                }
                className="size-4 accent-brand-800"
              />
              {option.label}
            </label>
          ))}
        </fieldset>
      )}

      <fieldset className="flex flex-wrap items-center gap-x-6 gap-y-1 sm:col-span-2">
        <legend className="float-left mr-6 text-sm font-medium">Lines</legend>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={fields.showBorder}
            onChange={(event) =>
              onFieldsChange({ ...fields, showBorder: event.target.checked })
            }
            className="size-4 accent-brand-800"
          />
          Scored border
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={includeCutOutline}
            onChange={(event) =>
              onIncludeCutOutlineChange(event.target.checked)
            }
            className="size-4 accent-brand-800"
          />
          Cut outline (pre-cut blanks don’t need it)
        </label>
      </fieldset>
    </form>
  );
}
