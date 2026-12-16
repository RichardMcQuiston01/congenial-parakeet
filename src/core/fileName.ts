/** Lowercase ASCII words joined by hyphens, at most `maxLength` chars. */
export function slugify(text: string, maxLength = 40): string {
  return text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, maxLength)
    .replace(/^-+|-+$/g, '');
}

/** `business-card-{template}-{name}.{ext}` (see docs/PLAN.md 5.5). */
export function buildFileName(
  templateId: string,
  fullName: string,
  extension: string
): string {
  const name = slugify(fullName);
  const parts = ['business-card', slugify(templateId), name].filter(Boolean);
  return `${parts.join('-')}.${extension}`;
}
