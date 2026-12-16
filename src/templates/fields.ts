import type { CardFields, TextFieldKey } from './types';

/** Longest value any text field accepts. */
export const MAX_FIELD_LENGTH = 80;

/** Form labels for the text fields. */
export const FIELD_LABELS: Readonly<Record<TextFieldKey, string>> = {
  fullName: 'Full name',
  jobTitle: 'Job title',
  company: 'Company',
  phone: 'Phone',
  email: 'Email',
  website: 'Website',
  addressLine: 'Address',
};

/** Input types (and so mobile keyboards) for the text fields. */
export const FIELD_INPUT_TYPES: Readonly<Record<TextFieldKey, string>> = {
  fullName: 'text',
  jobTitle: 'text',
  company: 'text',
  phone: 'tel',
  email: 'email',
  website: 'url',
  addressLine: 'text',
};

/** Sample values that fill the form on first load. */
export const DEFAULT_FIELDS: CardFields = {
  fullName: 'Jane Doe',
  jobTitle: 'Laser Engraver',
  company: 'Bright Metal Works',
  phone: '(555) 010-0199',
  email: 'jane@example.com',
  website: 'example.com',
  addressLine: '123 Main St, Springfield',
  fontId: 'arial',
  showBorder: true,
  qrContent: 'vcard',
};

/** Returns the names of required fields that are blank. */
export function missingRequiredFields(
  fields: CardFields,
  required: readonly TextFieldKey[]
): TextFieldKey[] {
  return required.filter((key) => fields[key].trim() === '');
}
