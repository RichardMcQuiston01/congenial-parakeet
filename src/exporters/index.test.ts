import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { ANODIZED_ALUMINUM } from '../core/materials';
import { sampleDoc, testFonts } from '../test/sampleDoc';
import { exportFile, type ExportFormat } from './index';
import { getXtoolMachine } from './xtoolMachines';

const context = {
  templateId: 'classic-centered',
  fullName: 'Jane Doe',
  machine: getXtoolMachine('f2-ultra-mopa'),
  material: ANODIZED_ALUMINUM,
  fonts: testFonts(),
} as const;

describe('exportFile', () => {
  it.each(['svg', 'dxf', 'xs', 'lbrn2'] as ExportFormat[])(
    'names and builds %s',
    (format) => {
      const result = exportFile(format, sampleDoc(), context);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.value.fileName).toBe(
        `business-card-classic-centered-jane-doe.${format}`
      );
      expect(result.value.data.length).toBeGreaterThan(100);
    }
  );

  it('zips all four formats', () => {
    const result = exportFile('zip', sampleDoc(), context);
    if (!result.ok) throw new Error(result.error);
    const files = unzipSync(result.value.data as Uint8Array);
    expect(Object.keys(files).sort()).toEqual([
      'business-card-classic-centered-jane-doe.dxf',
      'business-card-classic-centered-jane-doe.lbrn2',
      'business-card-classic-centered-jane-doe.svg',
      'business-card-classic-centered-jane-doe.xs',
    ]);
    expect(
      strFromU8(files['business-card-classic-centered-jane-doe.svg'])
    ).toContain('width="88.9mm"');
  });
});
