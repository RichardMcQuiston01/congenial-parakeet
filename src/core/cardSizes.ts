import type { CardSize, CardSizeId } from './types';

/** Every card size the app knows about. Only `enabled` ones are offered. */
export const CARD_SIZES: Readonly<Record<CardSizeId, CardSize>> = {
  us: {
    id: 'us',
    label: 'US (3.5 × 2 in)',
    widthMm: 88.9,
    heightMm: 50.8,
    cornerRadiusMm: 3.175,
    enabled: true,
  },
  'iso-id1': {
    id: 'iso-id1',
    label: 'Credit card (85.6 × 53.98 mm)',
    widthMm: 85.6,
    heightMm: 53.98,
    cornerRadiusMm: 3.18,
    enabled: false,
  },
  eu: {
    id: 'eu',
    label: 'Europe (85 × 55 mm)',
    widthMm: 85,
    heightMm: 55,
    cornerRadiusMm: 3,
    enabled: false,
  },
};

export const DEFAULT_CARD_SIZE_ID: CardSizeId = 'us';

/** Sizes users can pick from, in registry order. */
export function enabledCardSizes(): CardSize[] {
  return Object.values(CARD_SIZES).filter((size) => size.enabled);
}
