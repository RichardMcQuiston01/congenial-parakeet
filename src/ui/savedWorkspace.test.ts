import { describe, expect, it } from 'vitest';
import { MAX_LOGO_BYTES } from '../features/svgImport';
import { DEFAULT_FIELDS, MAX_FIELD_LENGTH } from '../templates/fields';
import {
  DEFAULT_WORKSPACE,
  parseSavedLogo,
  parseSavedWorkspace,
} from './savedWorkspace';

describe('parseSavedWorkspace', () => {
  it('returns the defaults for nothing, bad JSON or a non-object', () => {
    for (const json of [null, '', '{', '[]', '42', 'null']) {
      expect(parseSavedWorkspace(json)).toEqual(DEFAULT_WORKSPACE);
    }
  });

  it('round-trips a valid save', () => {
    const saved = {
      templateId: 'qr-contact',
      fields: {
        ...DEFAULT_FIELDS,
        fullName: 'José Núñez',
        fontId: 'georgia',
        showBorder: false,
        qrContent: 'website',
      },
      includeCutOutline: true,
      colorId: 'blue',
    };
    expect(parseSavedWorkspace(JSON.stringify(saved))).toEqual(saved);
  });

  it('replaces each invalid value with its default', () => {
    const doc = parseSavedWorkspace(
      JSON.stringify({
        templateId: 'retired-template',
        fields: {
          fullName: 'x'.repeat(500),
          jobTitle: 7,
          fontId: 'comic-sans',
          showBorder: 'yes',
          qrContent: 'sms',
        },
        includeCutOutline: 'true',
        colorId: 'chartreuse',
      })
    );
    expect(doc.templateId).toBe(DEFAULT_WORKSPACE.templateId);
    expect(doc.fields.fullName).toHaveLength(MAX_FIELD_LENGTH);
    expect(doc.fields.jobTitle).toBe(DEFAULT_FIELDS.jobTitle);
    expect(doc.fields.fontId).toBe(DEFAULT_FIELDS.fontId);
    expect(doc.fields.showBorder).toBe(DEFAULT_FIELDS.showBorder);
    expect(doc.fields.qrContent).toBe(DEFAULT_FIELDS.qrContent);
    expect(doc.includeCutOutline).toBe(false);
    expect(doc.colorId).toBe(DEFAULT_WORKSPACE.colorId);
  });

  it('keeps fields the user cleared', () => {
    const doc = parseSavedWorkspace(
      JSON.stringify({ fields: { ...DEFAULT_FIELDS, company: '' } })
    );
    expect(doc.fields.company).toBe('');
  });
});

describe('parseSavedLogo', () => {
  it('accepts a saved file and rejects bad or oversized ones', () => {
    const logo = { fileName: 'logo.svg', text: '<svg/>' };
    expect(parseSavedLogo(JSON.stringify(logo))).toEqual(logo);
    expect(parseSavedLogo(null)).toBeNull();
    expect(parseSavedLogo('{')).toBeNull();
    expect(parseSavedLogo(JSON.stringify({ fileName: 'a' }))).toBeNull();
    expect(
      parseSavedLogo(
        JSON.stringify({ fileName: 'a', text: 'x'.repeat(MAX_LOGO_BYTES + 1) })
      )
    ).toBeNull();
  });
});
