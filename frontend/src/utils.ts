import { MAX_PERCENT_STARS_WIDTH, STARS_COUNT } from './const';

const TOKEN_STORAGE_KEY = 'six-cities-auth-token';

export const formatDate = (date: string) => new Intl.DateTimeFormat(
  'en-US',
  { month: 'long', year: 'numeric' }
).format(new Date(date));

export const getStarsWidth = (rating: number) =>
  `${(MAX_PERCENT_STARS_WIDTH * Math.round(rating)) / STARS_COUNT}%`;

export const getRandomElement = <T>(array: readonly T[]): T => array[Math.floor(Math.random() * array.length)];
export const pluralize = (str: string, count: number) => count === 1 ? str : `${str}s`;
export const capitalize = (str: string) => str.charAt(0).toUpperCase() + str.slice(1);

export const getGalleryImages = (images: string[]): { key: string; source: string }[] => {
  const occurrences = new Map<string, number>();
  return images.map((source) => {
    const occurrence = occurrences.get(source) ?? 0;
    occurrences.set(source, occurrence + 1);
    return { key: JSON.stringify([source, occurrence]), source };
  });
};

export class Token {
  static get() {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);

    return token ?? '';
  }

  static save(token: string) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  }

  static drop() {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}
