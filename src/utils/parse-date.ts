import { isISO8601, isRFC3339 } from 'class-validator';

export function parseDate(value: unknown): Date {
  if (value instanceof Date) {
    return value;
  }

  if (
    typeof value === 'string' &&
    isRFC3339(value) &&
    isISO8601(value, { strict: true })
  ) {
    return new Date(value);
  }

  return new Date(NaN);
}
