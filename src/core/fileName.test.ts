import { describe, expect, it } from 'vitest';
import { buildFileName, slugify } from './fileName';

describe('fileName', () => {
  it('slugifies names to safe ASCII', () => {
    expect(slugify('  José Núñez-O’Brien ')).toBe('jose-nunez-o-brien');
    expect(slugify('../../etc/passwd')).toBe('etc-passwd');
    expect(slugify('漢字')).toBe('');
    expect(slugify('a'.repeat(60))).toHaveLength(40);
  });

  it('builds the download name', () => {
    expect(buildFileName('classic-centered', 'Jane Doe', 'svg')).toBe(
      'business-card-classic-centered-jane-doe.svg'
    );
    expect(buildFileName('classic-centered', '', 'svg')).toBe(
      'business-card-classic-centered.svg'
    );
  });
});
