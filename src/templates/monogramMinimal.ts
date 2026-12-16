import { stackText } from '../core/layout';
import { ok, type Result } from '../core/result';
import type { CardDocument, CardSize } from '../core/types';
import { finishCard, initialsOf, placeText, startCard } from './common';
import type {
  BuildOptions,
  CardFields,
  CardTemplate,
  TextFieldKey,
} from './types';

const NAME_SIZE_MM = 3.4;
const DETAIL_SIZE_MM = 2.4;

const REQUIRED_FIELDS: readonly TextFieldKey[] = ['fullName'];

/**
 * Template 4: large engraved initials top-left; name, title and one contact
 * line small at the bottom right. Lots of bare metal.
 */
export const monogramMinimal: CardTemplate = {
  id: 'monogram-minimal',
  name: 'Monogram Minimal',
  description:
    'Large initials with your name and one contact line, small. Shows email, or the website if there is no email.',
  usedFields: ['fullName', 'jobTitle', 'email', 'website'],
  requiredFields: REQUIRED_FIELDS,
  build: buildMonogramMinimal,
};

function buildMonogramMinimal(
  fields: CardFields,
  size: CardSize,
  options: BuildOptions
): Result<CardDocument> {
  const started = startCard(fields, size, options, REQUIRED_FIELDS);
  if (!started.ok) return started;
  const frame = started.value;
  const { content, plain, strong } = frame;
  const warnings: string[] = [];

  const initials = placeText({
    key: 'initials',
    text: initialsOf(fields.fullName),
    style: strong,
    capHeightMm: content.height * 0.45,
    maxWidth: content.width * 0.55,
    x: content.x,
    align: 'left',
    anchor: { capTop: content.y },
  });
  // Shrinking two letters is expected, so their fit warnings are dropped.
  if (initials.shape) frame.shapes.push(initials.shape);

  const contactKey = fields.email.trim() ? 'email' : 'website';
  const details = stackText(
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
        sizeMm: DETAIL_SIZE_MM,
        spaceBeforeMm: 0.4,
      },
      {
        ...plain,
        key: contactKey,
        text: fields[contactKey],
        sizeMm: DETAIL_SIZE_MM,
        spaceBeforeMm: 0.8,
      },
    ],
    { box: content, align: 'right', valign: 'bottom' }
  );
  frame.shapes.push(...details.shapes);
  warnings.push(...details.warnings);
  return ok(finishCard(size, frame, warnings, options));
}
