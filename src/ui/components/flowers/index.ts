import type { VarietyId } from '../../../core/gardenLife';
import { COMMON_FLOWERS } from './common';
import { RARE_FLOWERS } from './rare';
import type { FlowerArt } from './types';
import { WEEKLY_FLOWERS } from './weekly';

/** The drawing of every kind of flower. */
export const FLOWERS: Readonly<Record<VarietyId, FlowerArt>> = {
  ...COMMON_FLOWERS,
  ...RARE_FLOWERS,
  ...WEEKLY_FLOWERS,
};
