import { describe, expect, it } from 'vitest';
import { buildVCard, escapeVCardText, withScheme } from './vcard';

describe('vcard', () => {
  it('builds a vCard 3.0 with only the filled fields', () => {
    expect(
      buildVCard({
        fullName: ' Jane  van Doe ',
        jobTitle: 'Engraver',
        company: '',
        phone: '(555) 010-0199',
        email: 'jane@example.com',
        website: 'example.com',
      })
    ).toBe(
      [
        'BEGIN:VCARD',
        'VERSION:3.0',
        'N:Doe;Jane van;;;',
        'FN:Jane van Doe',
        'TITLE:Engraver',
        'TEL;TYPE=WORK,VOICE:(555) 010-0199',
        'EMAIL;TYPE=INTERNET:jane@example.com',
        'URL:https://example.com',
        'END:VCARD',
        '',
      ].join('\r\n')
    );
  });

  it('handles a one-word name', () => {
    expect(buildVCard({ fullName: 'Cher' })).toContain('N:Cher;;;;\r\nFN:Cher');
  });

  it('escapes special characters', () => {
    expect(escapeVCardText('a,b;c\\d\ne')).toBe('a\\,b\\;c\\\\d\\ne');
  });

  it('keeps an existing URL scheme', () => {
    expect(withScheme('http://x.test')).toBe('http://x.test');
    expect(withScheme('x.test/a')).toBe('https://x.test/a');
  });
});
