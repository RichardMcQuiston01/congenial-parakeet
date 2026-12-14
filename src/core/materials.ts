/** Material identifiers in the registry. */
export type MaterialId = 'anodized-aluminum-3-64';

/** A cosmetic anodized color for the preview. */
export interface MaterialColor {
  readonly id: string;
  readonly label: string;
  /** Card surface color. */
  readonly surface: string;
  /** Color of engraved (bare metal) areas. */
  readonly engraved: string;
}

/** A card material. */
export interface Material {
  readonly id: MaterialId;
  readonly label: string;
  readonly thicknessMm: number;
  /** `XTOOL_MATERIALS` key in unofficial-xcs-writer (labels the .xs canvas). */
  readonly xtoolMaterialKey: string;
  /** Preview colors; the first is the default. */
  readonly colors: readonly MaterialColor[];
}

const BARE_ALUMINUM = '#eef0f2';

/** The default and only v1 material (see docs/PLAN.md 3.3). */
export const ANODIZED_ALUMINUM: Material = {
  id: 'anodized-aluminum-3-64',
  label: '3/64″ anodized aluminum',
  thicknessMm: 1.19,
  xtoolMaterialKey: 'Silver Anodized Aluminum',
  colors: [
    {
      id: 'black',
      label: 'Black',
      surface: '#1f2328',
      engraved: BARE_ALUMINUM,
    },
    { id: 'silver', label: 'Silver', surface: '#b9bec4', engraved: '#ffffff' },
    { id: 'blue', label: 'Blue', surface: '#1d4f91', engraved: BARE_ALUMINUM },
    { id: 'red', label: 'Red', surface: '#9b1c24', engraved: BARE_ALUMINUM },
    { id: 'gold', label: 'Gold', surface: '#b8923a', engraved: '#fbf6ea' },
  ],
};

export const MATERIALS: Readonly<Record<MaterialId, Material>> = {
  'anodized-aluminum-3-64': ANODIZED_ALUMINUM,
};
