import { columns, stackText, type TextLine } from '../core/layout';
import { ok, type Result } from '../core/result';
import type { CardDocument, CardSize } from '../core/types';
import { encodeQr, MIN_MODULE_MM, qrToShape } from '../features/qr';
import { buildVCard, withScheme } from '../features/vcard';
import { finishCard, startCard } from './common';
import type {
  BuildOptions,
  CardFields,
  CardTemplate,
  TextFieldKey,
} from './types';

const NAME_SIZE_MM = 4.6;
const TITLE_SIZE_MM = 2.6;
const COMPANY_SIZE_MM = 2.4;
const CONTACT_SIZE_MM = 2.3;
const GAP_MM = 4;

const REQUIRED_FIELDS: readonly TextFieldKey[] = ['fullName'];

/**
 * Template 5: name, title and contacts on the left three-fifths; a vector QR
 * code on the right holding a vCard 3.0 or just the website.
 */
export const qrContact: CardTemplate = {
  id: 'qr-contact',
  name: 'QR Contact',
  description:
    'Your details beside a QR code that adds you to a phone’s contacts or opens your website.',
  usedFields: ['fullName', 'jobTitle', 'company', 'phone', 'email', 'website'],
  requiredFields: REQUIRED_FIELDS,
  features: { qr: true },
  build: buildQrContact,
};

/** The text the QR code will hold, or null with a reason. */
export function qrPayload(
  fields: CardFields
): { text: string } | { problem: string } {
  if (fields.qrContent === 'website') {
    const site = fields.website.trim();
    return site
      ? { text: withScheme(site) }
      : {
          problem:
            'Add a website for the QR code, or switch it to a contact card.',
        };
  }
  return { text: buildVCard(fields) };
}

function buildQrContact(
  fields: CardFields,
  size: CardSize,
  options: BuildOptions
): Result<CardDocument> {
  const started = startCard(fields, size, options, REQUIRED_FIELDS);
  if (!started.ok) return started;
  const frame = started.value;
  const { content, plain, strong } = frame;
  const [left, right] = columns(content, [3, 2], GAP_MM);
  const warnings: string[] = [];

  const lines: TextLine[] = [
    { ...strong, key: 'fullName', text: fields.fullName, sizeMm: NAME_SIZE_MM },
    {
      ...plain,
      key: 'jobTitle',
      text: fields.jobTitle,
      sizeMm: TITLE_SIZE_MM,
      spaceBeforeMm: 0.8,
    },
    {
      ...plain,
      key: 'company',
      text: fields.company,
      sizeMm: COMPANY_SIZE_MM,
      spaceBeforeMm: 0.4,
    },
  ];
  (['phone', 'email', 'website'] as const).forEach((key, index) => {
    lines.push({
      ...plain,
      key,
      text: fields[key],
      sizeMm: CONTACT_SIZE_MM,
      spaceBeforeMm: index === 0 ? 2.5 : 0,
    });
  });
  const text = stackText(lines, {
    box: left,
    align: 'left',
    valign: 'middle',
    lineHeight: 1.25,
  });
  warnings.push(...text.warnings);

  const payload = qrPayload(fields);
  if ('problem' in payload) {
    warnings.push(payload.problem);
  } else {
    const matrix = encodeQr(payload.text);
    if (!matrix.ok) {
      warnings.push(matrix.error);
    } else {
      const side = Math.min(right.width, content.height);
      const qr = qrToShape(matrix.value, {
        x: right.x + right.width - side,
        y: content.y + (content.height - side) / 2,
        width: side,
        height: side,
      });
      frame.shapes.push({ id: 'qr', layer: 'engrave', commands: qr.commands });
      if (qr.moduleMm < MIN_MODULE_MM) {
        warnings.push(
          `The QR code is dense (${qr.moduleMm.toFixed(2)} mm squares) and may not scan. Remove a contact line or encode the website only.`
        );
      }
    }
  }
  frame.shapes.push(...text.shapes);
  return ok(finishCard(size, frame, warnings, options));
}
