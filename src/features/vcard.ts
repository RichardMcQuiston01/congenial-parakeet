/** Contact details for a vCard. Blank values are left out. */
export interface VCardFields {
  readonly fullName: string;
  readonly jobTitle?: string;
  readonly company?: string;
  readonly phone?: string;
  readonly email?: string;
  readonly website?: string;
}

/** Escapes a vCard 3.0 text value (RFC 2426 section 4). */
export function escapeVCardText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

/**
 * Builds a vCard 3.0 string (CRLF line endings) that phone cameras turn
 * into "Add contact". The last word of the name is used as the family name.
 */
export function buildVCard(fields: VCardFields): string {
  const name = fields.fullName.trim().replace(/\s+/g, ' ');
  const words = name.split(' ');
  const family = words.length > 1 ? words.at(-1)! : name;
  const given = words.length > 1 ? words.slice(0, -1).join(' ') : '';
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${escapeVCardText(family)};${escapeVCardText(given)};;;`,
    `FN:${escapeVCardText(name)}`,
  ];
  const optional: [string, string | undefined][] = [
    ['ORG', fields.company],
    ['TITLE', fields.jobTitle],
    ['TEL;TYPE=WORK,VOICE', fields.phone],
    ['EMAIL;TYPE=INTERNET', fields.email],
    ['URL', fields.website && withScheme(fields.website.trim())],
  ];
  for (const [key, value] of optional) {
    if (value?.trim()) lines.push(`${key}:${escapeVCardText(value.trim())}`);
  }
  lines.push('END:VCARD');
  return `${lines.join('\r\n')}\r\n`;
}

/** Adds https:// to a bare domain so scanners open it as a link. */
export function withScheme(url: string): string {
  return /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`;
}
