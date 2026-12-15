import { boundsOfCommands, linePath, roundedRectPath } from '../core/geometry';
import { insetRect, stackText, type TextLine } from '../core/layout';
import { err, ok, type Result } from '../core/result';
import type { CardDocument, CardShape, CardSize, Rect } from '../core/types';
import { FIELD_LABELS, missingRequiredFields } from './fields';
import type {
  BuildOptions,
  CardFields,
  CardTemplate,
  TextFieldKey,
} from './types';

/** Distance from the card edge to the scored border (mm). */
export const BORDER_INSET_MM = 3;
/** Distance from the card edge to text, with and without a border (mm). */
export const CONTENT_INSET_WITH_BORDER_MM = 6;
export const CONTENT_INSET_MM = 5;

const NAME_SIZE_MM = 6;
const TITLE_SIZE_MM = 3;
const COMPANY_SIZE_MM = 2.8;
const CONTACT_SIZE_MM = 2.6;
/** Vertical room kept for the rule between header and contacts (mm). */
const RULE_ZONE_MM = 5;
const RULE_MAX_WIDTH_MM = 30;

const USED_FIELDS: readonly TextFieldKey[] = [
  'fullName',
  'jobTitle',
  'company',
  'phone',
  'email',
  'website',
];
const REQUIRED_FIELDS: readonly TextFieldKey[] = ['fullName'];

/**
 * Template 1: name large and centered, title and company beneath, a short
 * scored rule, and contact lines centered along the bottom. Optional
 * scored inset border.
 */
export const classicCentered: CardTemplate = {
  id: 'classic-centered',
  name: 'Classic Centered',
  description:
    'Centered name and title, a scored rule, and contact details along the bottom.',
  usedFields: USED_FIELDS,
  requiredFields: REQUIRED_FIELDS,
  build: buildClassicCentered,
};

function buildClassicCentered(
  fields: CardFields,
  size: CardSize,
  options: BuildOptions
): Result<CardDocument> {
  const missing = missingRequiredFields(fields, REQUIRED_FIELDS);
  if (missing.length > 0) {
    const names = missing.map((key) => FIELD_LABELS[key]).join(', ');
    return err(`Enter the required field: ${names}.`);
  }

  const { regular, bold } = options.fonts;
  const card: Rect = { x: 0, y: 0, width: size.widthMm, height: size.heightMm };
  const content = insetRect(
    card,
    fields.showBorder ? CONTENT_INSET_WITH_BORDER_MM : CONTENT_INSET_MM
  );
  const plain = {
    fontId: fields.fontId,
    weight: 'regular',
    font: regular,
  } as const;
  const strong = { fontId: fields.fontId, weight: 'bold', font: bold } as const;

  const shapes: CardShape[] = [];
  const warnings: string[] = [];

  const contacts = stackText(
    [
      { ...plain, key: 'phone', text: fields.phone, sizeMm: CONTACT_SIZE_MM },
      { ...plain, key: 'email', text: fields.email, sizeMm: CONTACT_SIZE_MM },
      {
        ...plain,
        key: 'website',
        text: fields.website,
        sizeMm: CONTACT_SIZE_MM,
      },
    ],
    { box: content, align: 'center', valign: 'bottom', lineHeight: 1.3 }
  );
  const contactTop = topOf(contacts.shapes);

  const headerBox: Rect =
    contactTop === null
      ? content
      : {
          ...content,
          height: Math.max(0, contactTop - RULE_ZONE_MM - content.y),
        };
  const headerLines: TextLine[] = [
    { ...strong, key: 'fullName', text: fields.fullName, sizeMm: NAME_SIZE_MM },
    {
      ...plain,
      key: 'jobTitle',
      text: fields.jobTitle,
      sizeMm: TITLE_SIZE_MM,
      spaceBeforeMm: 1,
    },
    {
      ...plain,
      key: 'company',
      text: fields.company,
      sizeMm: COMPANY_SIZE_MM,
      spaceBeforeMm: 0.6,
    },
  ];
  const header = stackText(headerLines, {
    box: headerBox,
    align: 'center',
    valign: 'middle',
  });

  if (fields.showBorder) {
    const border = insetRect(card, BORDER_INSET_MM);
    shapes.push({
      id: 'border',
      layer: 'score',
      commands: roundedRectPath(border, Math.max(0.8, size.cornerRadiusMm - 2)),
    });
  }
  if (contactTop !== null) {
    const ruleY = contactTop - RULE_ZONE_MM / 2;
    const half = Math.min(RULE_MAX_WIDTH_MM, content.width * 0.4) / 2;
    const centerX = content.x + content.width / 2;
    shapes.push({
      id: 'rule',
      layer: 'score',
      commands: linePath(centerX - half, ruleY, centerX + half, ruleY),
    });
  }
  shapes.push(...header.shapes, ...contacts.shapes);
  warnings.push(...header.warnings, ...contacts.warnings);

  if (options.includeCutOutline) {
    shapes.push({
      id: 'outline',
      layer: 'cut',
      commands: roundedRectPath(card, size.cornerRadiusMm),
    });
  }

  return ok({
    size,
    shapes,
    warnings: warnings.map((warning) => labelWarning(warning)),
  });
}

/** Top edge of a group of shapes, or null when there are none. */
function topOf(shapes: readonly CardShape[]): number | null {
  let top: number | null = null;
  for (const shape of shapes) {
    const bounds = boundsOfCommands(shape.commands);
    if (bounds && (top === null || bounds.y < top)) top = bounds.y;
  }
  return top;
}

/** Replaces field keys in layout warnings with their form labels. */
function labelWarning(warning: string): string {
  return warning.replace(/"(\w+)"/g, (match, key: string) =>
    key in FIELD_LABELS ? FIELD_LABELS[key as TextFieldKey] : match
  );
}
