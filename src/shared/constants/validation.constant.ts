export const OFFER_LIMITS = {
  title: { minLength: 10, maxLength: 100 },
  description: { minLength: 20, maxLength: 1024 },
  imageCount: 6,
  roomCount: { min: 1, max: 8 },
  guestCount: { min: 1, max: 10 },
  rentPrice: { min: 100, max: 100000 },
} as const;

export const USER_LIMITS = {
  name: { minLength: 1, maxLength: 15 },
  password: { minLength: 6, maxLength: 12 },
} as const;

export const COMMENT_LIMITS = {
  text: { minLength: 5, maxLength: 1024 },
  maxCount: 50,
} as const;

export const RATING_SETTINGS = {
  min: 1,
  max: 5,
  defaultValue: 1,
  fractionDigits: 1,
} as const;

export const LOCATION_LIMITS = {
  latitude: { min: -90, max: 90 },
  longitude: { min: -180, max: 180 },
} as const;

export const HOUSING_TYPES = ['apartment', 'house', 'room', 'hotel'] as const;

export const AMENITIES = [
  'Breakfast',
  'Air conditioning',
  'Laptop friendly workspace',
  'Baby seat',
  'Washer',
  'Towels',
  'Fridge',
] as const;

export const USER_TYPES = ['regular', 'pro'] as const;
