import { OFFER_LIMITS, RATING_SETTINGS } from '../shared/constants/validation.constant.js';
import type {OfferInput} from '../types/offer.type.js';
import type {MockServerData} from '../types/mock-server-data.type.js';

import {CITY_LOCATIONS} from './city.constant.js';

import {
  getRandomBoolean,
  getRandomInteger,
  getRandomItem,
  getRandomItems
} from '../utils/random.js';

export class OfferGenerator {
  constructor(
    private readonly mockData: MockServerData
  ) {}

  public generate(): OfferInput {
    const cityName = getRandomItem(this.mockData.cities);
    const cityLocation = CITY_LOCATIONS[cityName];

    return {
      title: getRandomItem(this.mockData.titles),

      description:
        getRandomItem(this.mockData.descriptions),

      publicationDate: new Date(),

      city: {
        name: cityName,
        location: cityLocation
      },

      previewImage:
        getRandomItem(this.mockData.previewImages),

      images:
        getRandomItems(this.mockData.images, OFFER_LIMITS.imageCount),

      isPremium: getRandomBoolean(),
      isFavorite: getRandomBoolean(),

      rating: Number(
        (Math.random() * (RATING_SETTINGS.max - RATING_SETTINGS.min) + RATING_SETTINGS.min)
          .toFixed(RATING_SETTINGS.fractionDigits)
      ),

      housingType:
        getRandomItem(this.mockData.housingTypes),

      roomCount: getRandomInteger(OFFER_LIMITS.roomCount.min, OFFER_LIMITS.roomCount.max),
      guestCount: getRandomInteger(OFFER_LIMITS.guestCount.min, OFFER_LIMITS.guestCount.max),

      rentPrice: getRandomInteger(OFFER_LIMITS.rentPrice.min, OFFER_LIMITS.rentPrice.max),

      amenities: getRandomItems(
        this.mockData.amenities,
        getRandomInteger(1, this.mockData.amenities.length)
      ),

      author:
        getRandomItem(this.mockData.users),

      location: cityLocation
    };
  }
}
