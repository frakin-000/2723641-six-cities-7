import { TSV_SCHEMA } from './tsv.constant.js';
import type {Amenity} from '../types/amenity.type.js';
import type {CityName} from '../types/city.type.js';
import type {HousingType} from '../types/housing-type.type.js';
import type {Offer} from '../types/offer.type.js';
import type {UserType} from '../types/user.type.js';

import {CITY_LOCATIONS} from './city.constant.js';
import {parseDate} from '../utils/parse-date.js';

export type OfferInput = Omit<Offer, 'commentCount'>;

function parseFields(line: string): string[] {
  const fields = line.split(TSV_SCHEMA.columnSeparator);
  const hasMissingValues = fields.some(
    (value, index) => index !== TSV_SCHEMA.columnIndex.authorAvatar && !value.trim(),
  );

  if (fields.length !== TSV_SCHEMA.columnCount || hasMissingValues) {
    throw new Error(`Строка TSV должна содержать ${TSV_SCHEMA.columnCount} столбец с обязательными значениями`);
  }

  const booleanValues = [
    fields[TSV_SCHEMA.columnIndex.isPremium],
    fields[TSV_SCHEMA.columnIndex.isFavorite],
  ];

  if (!booleanValues.every((value) => value === TSV_SCHEMA.trueValue || value === TSV_SCHEMA.falseValue)) {
    throw new Error('Логические значения TSV должны быть true или false');
  }

  return fields;
}

export function parseOffer(line: string): OfferInput {
  const fields = parseFields(line);
  const [
    title,
    description,
    publicationDate,
    city,
    previewImage,
    images,
    isPremium,
    isFavorite,
    rating,
    housingType,
    roomCount,
    guestCount,
    rentPrice,
    amenities,
    authorName,
    authorEmail,
    authorAvatar,
    authorPassword,
    authorType,
    latitude,
    longitude
  ] = fields;

  const cityName = city as CityName;

  return {
    title,
    description,
    publicationDate: parseDate(publicationDate),

    city: {
      name: cityName,
      location: CITY_LOCATIONS[cityName]
    },

    previewImage,

    images: images.split(TSV_SCHEMA.listSeparator),

    isPremium: isPremium === TSV_SCHEMA.trueValue,
    isFavorite: isFavorite === TSV_SCHEMA.trueValue,

    rating: Number(rating),

    housingType: housingType as HousingType,

    roomCount: Number(roomCount),
    guestCount: Number(guestCount),

    rentPrice: Number(rentPrice),

    amenities: amenities.split(TSV_SCHEMA.listSeparator) as Amenity[],

    author: {
      name: authorName,
      email: authorEmail,
      avatar: authorAvatar || undefined,
      password: authorPassword,
      type: authorType as UserType
    },

    location: {
      latitude: Number(latitude),
      longitude: Number(longitude)
    }
  };
}
