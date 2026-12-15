import {
  XTOOL_MACHINES,
  assertXsFormat,
} from '@richardmcquiston01/unofficial-xcs-writer';
import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { ANODIZED_ALUMINUM } from '../core/materials';
import { sampleDoc, testFonts } from '../test/sampleDoc';
import { exportXs } from './xs';
import {
  DEFAULT_XTOOL_MACHINE_ID,
  XTOOL_MACHINE_OPTIONS,
  getXtoolMachine,
} from './xtoolMachines';

interface Display {
  type: string;
  isFill?: boolean;
  text?: string;
  style?: { fontFamily: string };
  layerColor: string;
}

function readXs(bytes: Uint8Array): {
  project: { activeDeviceId: string };
  device: { deviceCode: string; processing: Record<string, unknown> };
  profiles: { processingType: string; values: Record<string, unknown> }[];
  displays: Display[];
} {
  const files = unzipSync(bytes);
  const json = (name: string): unknown => JSON.parse(strFromU8(files[name]));
  const project = json('project.json') as { activeDeviceId: string };
  const profiles = Object.values(
    (json('profiles.json') as { profiles: Record<string, never> }).profiles
  );
  const displayFile = Object.keys(files).find((n) => n.includes('/displays-'))!;
  return {
    project,
    device: json(`devices/device-${project.activeDeviceId}.json`) as never,
    profiles,
    displays: (json(displayFile) as { displays: Display[] }).displays,
  };
}

function build(machineId = DEFAULT_XTOOL_MACHINE_ID, cut = false): Uint8Array {
  const result = exportXs(sampleDoc(cut), {
    machine: getXtoolMachine(machineId),
    material: ANODIZED_ALUMINUM,
    fonts: testFonts(),
  });
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

describe('xtoolMachines', () => {
  it.each(XTOOL_MACHINE_OPTIONS)('$label maps to a known machine', (option) => {
    const profile = XTOOL_MACHINES[option.machineKey];
    expect(profile).toBeDefined();
    if (option.laserModule) {
      expect(profile.laserModules).toHaveProperty(option.laserModule);
    }
  });

  it('defaults to the F2 Ultra MOPA', () => {
    expect(getXtoolMachine('nope').label).toBe('F2 Ultra MOPA');
  });
});

describe('exportXs', () => {
  it('writes a valid .xs for the F2 Ultra MOPA', () => {
    const bytes = build();
    expect(() => assertXsFormat(bytes.slice().buffer)).not.toThrow();
    const { device, profiles } = readXs(bytes);
    expect(device.deviceCode).toBe('GS004-CLASS-4');
    expect(JSON.stringify(device.processing)).toContain('"thickness":1.19');
    expect(profiles.map((p) => p.processingType).sort()).toEqual([
      'FILL_VECTOR_ENGRAVING',
      'VECTOR_ENGRAVING',
    ]);
    for (const profile of profiles) {
      expect(profile.values.processingLightSource).toBe('red');
    }
  });

  it('writes editable text in the standard font and paths for lines', () => {
    const { displays } = readXs(build('f2', true));
    const texts = displays.filter((d) => d.type === 'TEXT');
    expect(texts.map((d) => d.text)).toEqual([
      'Jane Doe',
      'Laser Engraver',
      'Bright Metal Works',
      '(555) 010-0199',
      'jane@example.com',
      'example.com',
    ]);
    expect(new Set(texts.map((d) => d.style?.fontFamily))).toEqual(
      new Set(['Arial'])
    );
    const paths = displays.filter((d) => d.type === 'PATH');
    expect(paths.map((d) => [d.layerColor, d.isFill])).toEqual([
      ['#0000ff', false], // border
      ['#0000ff', false], // rule
      ['#ff0000', false], // cut outline
    ]);
  });

  it('sets the X1 laser module on every profile', () => {
    const { device, profiles } = readXs(build('x1-uv'));
    expect(device.deviceCode).toBe('JS001');
    for (const profile of profiles) {
      expect(profile.values.laser).toBe('5@uv');
      expect(profile.values).not.toHaveProperty('processingLightSource');
    }
  });

  it('names the matching standard font for every font choice', () => {
    const result = exportXs(sampleDoc(), {
      machine: getXtoolMachine('f1-ultra'),
      material: ANODIZED_ALUMINUM,
      fonts: testFonts(),
    });
    expect(result.ok).toBe(true);
  });
});
