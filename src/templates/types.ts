import type { Font } from 'opentype.js';
import type { Result } from '../core/result';
import type { CardDocument, CardSize, FontId } from '../core/types';

/** Template identifiers (see docs/PLAN.md 4). */
export type TemplateId = 'classic-centered';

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
}

/** Keys of the free-text fields. */
export type TextFieldKey = Exclude<keyof CardFields, 'fontId' | 'showBorder'>;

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
}

/** A card layout. Templates use only the card size, never fixed positions. */
export interface CardTemplate {
  readonly id: TemplateId;
  readonly name: string;
  readonly description: string;
  /** Text fields shown in the form, in display order. */
  readonly usedFields: readonly TextFieldKey[];
  readonly requiredFields: readonly TextFieldKey[];
  /** Returns an error when a required field is empty. */
  build(
    fields: CardFields,
    size: CardSize,
    options: BuildOptions
  ): Result<CardDocument>;
}
