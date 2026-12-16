import { classicCentered } from './classicCentered';
import { logoBadge } from './logoBadge';
import { modernSplit } from './modernSplit';
import { monogramMinimal } from './monogramMinimal';
import { qrContact } from './qrContact';
import type { CardTemplate, TemplateId } from './types';

/** Every template, in gallery order (see docs/PLAN.md 4). */
export const TEMPLATES: readonly CardTemplate[] = [
  classicCentered,
  modernSplit,
  logoBadge,
  monogramMinimal,
  qrContact,
];

export const DEFAULT_TEMPLATE_ID: TemplateId = 'classic-centered';

/** Looks up a template by id. */
export function getTemplate(id: TemplateId): CardTemplate {
  return TEMPLATES.find((template) => template.id === id) ?? classicCentered;
}
