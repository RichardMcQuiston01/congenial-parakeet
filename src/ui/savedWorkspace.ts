import { FONTS } from '../core/fonts';
import { ANODIZED_ALUMINUM } from '../core/materials';
import { MAX_LOGO_BYTES } from '../features/svgImport';
import { DEFAULT_FIELDS, MAX_FIELD_LENGTH } from '../templates/fields';
import { DEFAULT_TEMPLATE_ID, TEMPLATES } from '../templates';
import type { CardFields, TemplateId, TextFieldKey } from '../templates/types';

/** localStorage key for the form, template and preview color. */
export const WORKSPACE_STORAGE_KEY = 'bcg.workspace.v1';
/** localStorage key for the uploaded logo (kept apart: it can be large). */
export const LOGO_STORAGE_KEY = 'bcg.logo.v1';

/** Everything the workspace restores after a refresh. */
export interface SavedWorkspace {
  readonly templateId: TemplateId;
  readonly fields: CardFields;
  readonly includeCutOutline: boolean;
  readonly colorId: string;
}

/** The uploaded logo file. */
export interface SavedLogo {
  readonly fileName: string;
  readonly text: string;
}

export const DEFAULT_WORKSPACE: SavedWorkspace = {
  templateId: DEFAULT_TEMPLATE_ID,
  fields: DEFAULT_FIELDS,
  includeCutOutline: false,
  colorId: ANODIZED_ALUMINUM.colors[0].id,
};

const TEXT_KEYS: readonly TextFieldKey[] = [
  'fullName',
  'jobTitle',
  'company',
  'phone',
  'email',
  'website',
  'addressLine',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function pick<T>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function parseFields(value: unknown): CardFields {
  if (!isRecord(value)) return DEFAULT_FIELDS;
  const text = Object.fromEntries(
    TEXT_KEYS.map((key) => {
      const raw = value[key];
      return [
        key,
        typeof raw === 'string'
          ? raw.slice(0, MAX_FIELD_LENGTH)
          : DEFAULT_FIELDS[key],
      ];
    })
  ) as Record<TextFieldKey, string>;
  return {
    ...text,
    fontId: pick(
      value.fontId,
      Object.values(FONTS).map((font) => font.id),
      DEFAULT_FIELDS.fontId
    ),
    showBorder:
      typeof value.showBorder === 'boolean'
        ? value.showBorder
        : DEFAULT_FIELDS.showBorder,
    qrContent: pick(
      value.qrContent,
      ['vcard', 'website'] as const,
      DEFAULT_FIELDS.qrContent
    ),
  };
}

/**
 * Parses a saved workspace. Unknown or invalid values fall back to the
 * defaults one by one, so an old or hand-edited save never breaks the app.
 */
export function parseSavedWorkspace(json: string | null): SavedWorkspace {
  if (!json) return DEFAULT_WORKSPACE;
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    return DEFAULT_WORKSPACE;
  }
  if (!isRecord(value)) return DEFAULT_WORKSPACE;
  return {
    templateId: pick(
      value.templateId,
      TEMPLATES.map((template) => template.id),
      DEFAULT_WORKSPACE.templateId
    ),
    fields: parseFields(value.fields),
    includeCutOutline: value.includeCutOutline === true,
    colorId: pick(
      value.colorId,
      ANODIZED_ALUMINUM.colors.map((color) => color.id),
      DEFAULT_WORKSPACE.colorId
    ),
  };
}

/** Parses a saved logo, or returns null when there is none or it is bad. */
export function parseSavedLogo(json: string | null): SavedLogo | null {
  if (!json) return null;
  try {
    const value: unknown = JSON.parse(json);
    if (
      isRecord(value) &&
      typeof value.fileName === 'string' &&
      typeof value.text === 'string' &&
      value.text.length <= MAX_LOGO_BYTES
    ) {
      return { fileName: value.fileName.slice(0, 200), text: value.text };
    }
  } catch {
    // Fall through: a corrupt save is the same as none.
  }
  return null;
}

/** Reads a key, or null when storage is unavailable (private mode, etc.). */
export function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * Writes or removes a key. Returns false when storage is unavailable or full;
 * the app keeps working, it just won't remember.
 */
export function writeStorage(key: string, value: string | null): boolean {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
