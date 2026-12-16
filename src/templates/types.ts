import type { Font } from 'opentype.js';
import type { Result } from '../core/result';
import type {
  CardDocument,
  CardSize,
  FontId,
  PathCommand,
} from '../core/types';

/** Template identifiers (see docs/PLAN.md 4). */
export type TemplateId =
  | 'classic-centered'
  | 'modern-split'
  | 'qr-contact'
  | 'logo-badge'
  | 'monogram-minimal';

/** What the QR Contact template encodes. */
export type QrContent = 'vcard' | 'website';

/**
 * The shared field set. Every template reads from it, so switching
 * templates keeps what the user typed.
 */
export interface CardFields {
  readonly fullName: string;
  readonly jobTitle: string;
  readonly company: string;
  readonly phone: string;
  readonly email: string;
  readonly website: string;
  readonly addressLine: string;
  readonly fontId: FontId;
  readonly showBorder: boolean;
  readonly qrContent: QrContent;
}

/** Keys of the free-text fields. */
export type TextFieldKey = Exclude<
  keyof CardFields,
  'fontId' | 'showBorder' | 'qrContent'
>;

/** Parsed regular and bold faces of the chosen font. */
export interface TemplateFonts {
  readonly regular: Font;
  readonly bold: Font;
}

/** Inputs to a template build besides the fields. */
export interface BuildOptions {
  readonly fonts: TemplateFonts;
  /** Adds the card outline on the cut layer (off for pre-cut blanks). */
  readonly includeCutOutline: boolean;
  /** Uploaded logo outlines (any coordinates; templates fit them). */
  readonly logo?: readonly PathCommand[] | null;
}

/** Extra form controls a template needs. */
export interface TemplateFeatures {
  readonly logo?: boolean;
  readonly qr?: boolean;
}

/** A card layout. Templates use only the card size, never fixed positions. */
export interface CardTemplate {
  readonly id: TemplateId;
  readonly name: string;
  readonly description: string;
  /** Text fields shown in the form, in display order. */
  readonly usedFields: readonly TextFieldKey[];
  readonly requiredFields: readonly TextFieldKey[];
  readonly features?: TemplateFeatures;
  /** Returns an error when a required field is empty. */
  build(
    fields: CardFields,
    size: CardSize,
    options: BuildOptions
  ): Result<CardDocument>;
}
