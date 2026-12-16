import type { MouseEvent, ReactElement } from 'react';
import type { CardTemplate, TemplateId } from '../templates/types';

/** Props for `TemplateGallery`. */
interface TemplateGalleryProps {
  readonly templates: readonly CardTemplate[];
  readonly selectedId: TemplateId;
  /** Arrow keys change the choice; only a click or tap means "done". */
  readonly onSelect: (id: TemplateId) => void;
  /** Called when the user clicks or taps a template, even the chosen one. */
  readonly onPick: (id: TemplateId) => void;
  /** Preview SVG markup per template, or null while fonts load. */
  readonly thumbnails: Readonly<Partial<Record<TemplateId, string>>>;
}

/**
 * Radio group of templates, each with a live thumbnail of the user's card.
 * Thumbnails are decorative (the name and description label each option),
 * so they are hidden from assistive technology.
 */
export function TemplateGallery({
  templates,
  selectedId,
  onSelect,
  onPick,
  thumbnails,
}: TemplateGalleryProps): ReactElement {
  const selected = templates.find((option) => option.id === selectedId);

  // A click from a pointer has detail ≥ 1. Arrow keys and Space also fire
  // click on radios, but with detail 0, so they don't advance the steps.
  const handleClick = (
    event: MouseEvent<HTMLInputElement>,
    id: TemplateId
  ): void => {
    if (event.detail > 0) onPick(id);
  };

  return (
    <fieldset>
      <legend className="sr-only">Template</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {templates.map((option) => {
          const thumbnail = thumbnails[option.id];
          const descriptionId = `template-${option.id}-description`;
          return (
            <label
              key={option.id}
              className="flex cursor-pointer flex-col gap-1.5 rounded-md border border-line p-2 has-checked:border-brand-800 has-checked:bg-brand-50 has-checked:ring-1 has-checked:ring-brand-800 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-700"
            >
              <span
                aria-hidden="true"
                className="block aspect-[88.9/50.8] w-full rounded-sm bg-neutral-200 [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
                dangerouslySetInnerHTML={
                  // Safe: preview SVG holds only path data and numbers.
                  thumbnail ? { __html: thumbnail } : undefined
                }
              />
              <span className="flex items-center gap-2">
                <input
                  type="radio"
                  name="template"
                  value={option.id}
                  checked={option.id === selectedId}
                  onChange={() => onSelect(option.id)}
                  onClick={(event) => handleClick(event, option.id)}
                  aria-describedby={descriptionId}
                  className="accent-brand-800"
                />
                <span className="text-sm font-medium">{option.name}</span>
                <span id={descriptionId} className="sr-only">
                  {option.description}
                </span>
              </span>
            </label>
          );
        })}
      </div>
      {selected && (
        <p className="mt-3 text-sm text-muted" aria-hidden="true">
          <span className="font-medium text-ink">{selected.name}:</span>{' '}
          {selected.description}
        </p>
      )}
    </fieldset>
  );
}
