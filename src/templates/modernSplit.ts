import { linePath } from '../core/geometry';
import { columns, stackText } from '../core/layout';
import { ok, type Result } from '../core/result';
import type { CardDocument, CardSize } from '../core/types';
import { finishCard, startCard } from './common';
import type {
  BuildOptions,
  CardFields,
  CardTemplate,
  TextFieldKey,
} from './types';

const NAME_SIZE_MM = 4.6;
const TITLE_SIZE_MM = 2.6;
const CONTACT_SIZE_MM = 2.4;
/** Space between each column and the rule (mm). */
const GUTTER_MM = 3;

const REQUIRED_FIELDS: readonly TextFieldKey[] = ['fullName'];

/**
 * Template 2: a vertical scored rule at ~40% width. Name and title stacked
 * bottom-left; contact lines right-aligned on the right.
 */
export const modernSplit: CardTemplate = {
  id: 'modern-split',
  name: 'Modern Split',
  description:
    'A scored divider with your name on the left and contact details on the right.',
  usedFields: [
    'fullName',
    'jobTitle',
    'phone',
    'email',
    'website',
    'addressLine',
  ],
  requiredFields: REQUIRED_FIELDS,
  build: buildModernSplit,
};

function buildModernSplit(
  fields: CardFields,
  size: CardSize,
  options: BuildOptions
): Result<CardDocument> {
  const started = startCard(fields, size, options, REQUIRED_FIELDS);
  if (!started.ok) return started;
  const frame = started.value;
  const { content, plain, strong } = frame;
  const [left, right] = columns(content, [2, 3], GUTTER_MM * 2);

  const name = stackText(
    [
      {
        ...strong,
        key: 'fullName',
        text: fields.fullName,
        sizeMm: NAME_SIZE_MM,
      },
      {
        ...plain,
        key: 'jobTitle',
        text: fields.jobTitle,
        sizeMm: TITLE_SIZE_MM,
        spaceBeforeMm: 0.8,
      },
    ],
    { box: left, align: 'left', valign: 'bottom' }
  );
  const contacts = stackText(
    (['phone', 'email', 'website', 'addressLine'] as const).map((key) => ({
      ...plain,
      key,
      text: fields[key],
      sizeMm: CONTACT_SIZE_MM,
    })),
    { box: right, align: 'right', valign: 'bottom', lineHeight: 1.35 }
  );

  const ruleX = left.x + left.width + GUTTER_MM;
  frame.shapes.push(
    {
      id: 'rule',
      layer: 'score',
      commands: linePath(ruleX, content.y, ruleX, content.y + content.height),
    },
    ...name.shapes,
    ...contacts.shapes
  );
  return ok(
    finishCard(size, frame, [...name.warnings, ...contacts.warnings], options)
  );
}
