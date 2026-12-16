import type { ReactElement } from 'react';
import type { CardTemplate, TemplateId } from '../templates/types';

/** Props for `TemplateGallery`. */
interface TemplateGalleryProps {
  readonly templates: readonly CardTemplate[];
  readonly selectedId: TemplateId;
  readonly onSelect: (id: TemplateId) => void;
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
  thumbnails,
}: TemplateGalleryProps): ReactElement {
  return (
    <fieldset>
      <legend className="sr-only">Template</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {templates.map((option) => {
          const thumbnail = thumbnails[option.id];
          const descriptionId = `template-${option.id}-description`;
          return (
            <label
              key={option.id}
              className="flex cursor-pointer flex-col gap-2 rounded-md border border-line p-3 has-checked:border-brand-800 has-checked:bg-brand-50 has-checked:ring-1 has-checked:ring-brand-800 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-700"
            >
              <span
                aria-hidden="true"
                className="block aspect-[88.9/50.8] w-full rounded-sm bg-neutral-200 [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
                dangerouslySetInnerHTML={
                  // Safe: preview SVG holds only path data and numbers.
                  thumbnail ? { __html: thumbnail } : undefined
                }
              />
              <span className="flex items-start gap-2">
                <input
                  type="radio"
                  name="template"
                  value={option.id}
                  checked={option.id === selectedId}
                  onChange={() => onSelect(option.id)}
                  aria-describedby={descriptionId}
                  className="mt-1 accent-brand-800"
                />
                <span>
                  <span className="block font-medium">{option.name}</span>
                  <span id={descriptionId} className="block text-sm text-muted">
                    {option.description}
                  </span>
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
