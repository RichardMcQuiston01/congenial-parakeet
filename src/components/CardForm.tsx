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
  TextFieldKey,
} from '../templates/types';

/** Props for `CardForm`. */
interface CardFormProps {
  readonly template: CardTemplate;
  readonly fields: CardFields;
  readonly includeCutOutline: boolean;
  readonly onFieldsChange: (fields: CardFields) => void;
  readonly onIncludeCutOutlineChange: (value: boolean) => void;
}

const inputClass =
  'mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-ink focus:border-brand-700 focus:outline-2 focus:outline-brand-700 aria-invalid:border-red-700';

/** Text fields for the chosen template, font picker and layer toggles. */
export function CardForm({
  template,
  fields,
  includeCutOutline,
  onFieldsChange,
  onIncludeCutOutlineChange,
}: CardFormProps): ReactElement {
  const setText = (key: TextFieldKey, value: string): void =>
    onFieldsChange({ ...fields, [key]: value });

  return (
    <form className="grid gap-4" onSubmit={(event) => event.preventDefault()}>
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

      <fieldset className="grid gap-2">
        <legend className="text-sm font-medium">Lines</legend>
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
          Cut outline (only if you cut your own cards; blanks come pre-cut)
        </label>
      </fieldset>
    </form>
  );
}
