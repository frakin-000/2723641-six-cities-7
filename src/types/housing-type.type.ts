import type { HOUSING_TYPES } from '../shared/constants/validation.constant.js';

export type HousingType = (typeof HOUSING_TYPES)[number];
