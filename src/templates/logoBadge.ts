import { ellipsePath } from '../core/geometry';
import { columns, stackText, type TextLine } from '../core/layout';
import { ok, type Result } from '../core/result';
import type { CardDocument, CardSize } from '../core/types';
import { fitLogo } from '../features/svgImport';
import { finishCard, initialsOf, placeText, startCard } from './common';
import type {
  BuildOptions,
  CardFields,
  CardTemplate,
  TextFieldKey,
} from './types';

const NAME_SIZE_MM = 4.4;
const TITLE_SIZE_MM = 2.5;
const COMPANY_SIZE_MM = 2.3;
const CONTACT_SIZE_MM = 2.2;
const GAP_MM = 5;

const REQUIRED_FIELDS: readonly TextFieldKey[] = ['fullName'];

/**
 * Template 3: the uploaded logo in the left third (or initials in a scored
 * circle when there is none); every detail on the right.
 */
export const logoBadge: CardTemplate = {
  id: 'logo-badge',
  name: 'Logo Badge',
  description:
    'Your SVG logo (or a monogram) on the left, with all your details beside it.',
  usedFields: [
    'fullName',
    'jobTitle',
    'company',
    'phone',
    'email',
    'website',
    'addressLine',
  ],
  requiredFields: REQUIRED_FIELDS,
  features: { logo: true },
  build: buildLogoBadge,
};

function buildLogoBadge(
  fields: CardFields,
  size: CardSize,
  options: BuildOptions
): Result<CardDocument> {
  const started = startCard(fields, size, options, REQUIRED_FIELDS);
  if (!started.ok) return started;
  const frame = started.value;
  const { content, plain, strong } = frame;
  const [left, right] = columns(content, [1, 2], GAP_MM);
  const warnings: string[] = [];

  // Square badge area, centered vertically in the left column.
  const side = Math.min(left.width, left.height);
  const badge = {
    x: left.x + (left.width - side) / 2,
    y: left.y + (left.height - side) / 2,
    width: side,
    height: side,
  };
  const cx = badge.x + side / 2;
  const cy = badge.y + side / 2;

  if (options.logo && options.logo.length > 0) {
    frame.shapes.push({
      id: 'logo',
      layer: 'engrave',
      commands: fitLogo(options.logo, badge),
    });
  } else {
    const r = side / 2;
    frame.shapes.push({
      id: 'badge',
      layer: 'score',
      commands: ellipsePath(cx, cy, r, r),
    });
    const initials = placeText({
      key: 'initials',
      text: initialsOf(fields.fullName),
      style: strong,
      capHeightMm: side * 0.34,
      maxWidth: side * 0.62,
      x: cx,
      align: 'center',
      anchor: { capCenter: cy },
    });
    // Shrinking two letters is expected, so their fit warnings are dropped.
    if (initials.shape) frame.shapes.push(initials.shape);
  }

  const lines: TextLine[] = [
    { ...strong, key: 'fullName', text: fields.fullName, sizeMm: NAME_SIZE_MM },
    {
      ...plain,
      key: 'jobTitle',
      text: fields.jobTitle,
      sizeMm: TITLE_SIZE_MM,
      spaceBeforeMm: 0.6,
    },
    {
      ...plain,
      key: 'company',
      text: fields.company,
      sizeMm: COMPANY_SIZE_MM,
      spaceBeforeMm: 0.3,
    },
  ];
  (['phone', 'email', 'website', 'addressLine'] as const).forEach(
    (key, index) => {
      lines.push({
        ...plain,
        key,
        text: fields[key],
        sizeMm: CONTACT_SIZE_MM,
        spaceBeforeMm: index === 0 ? 2 : 0,
      });
    }
  );
  const text = stackText(lines, {
    box: right,
    align: 'left',
    valign: 'middle',
    lineHeight: 1.25,
  });
  frame.shapes.push(...text.shapes);
  warnings.push(...text.warnings);
  return ok(finishCard(size, frame, warnings, options));
}
