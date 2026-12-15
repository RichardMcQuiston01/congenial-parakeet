import { classicCentered } from './classicCentered';
import type { CardTemplate, TemplateId } from './types';

/** Every template, in gallery order. */
export const TEMPLATES: readonly CardTemplate[] = [classicCentered];

export const DEFAULT_TEMPLATE_ID: TemplateId = 'classic-centered';

/** Looks up a template by id. */
export function getTemplate(id: TemplateId): CardTemplate {
  return TEMPLATES.find((template) => template.id === id) ?? classicCentered;
}
