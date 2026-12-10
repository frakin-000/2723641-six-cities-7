import type { HydratedDocument } from 'mongoose';

import type { CityName } from '../../types/city.type.js';

import type { CreateOfferDto } from './dto/create-offer.dto.js';
import type { UpdateOfferDto } from './dto/update-offer.dto.js';
import type { OfferEntity } from './offer.entity.js';

export type CreateOfferData = CreateOfferDto & {
  author: string;
};
export interface OfferService {
  find(limit?: number): Promise<HydratedDocument<OfferEntity>[]>;

  findById(id: string): Promise<HydratedDocument<OfferEntity> | null>;

  create(dto: CreateOfferData): Promise<HydratedDocument<OfferEntity>>;

  updateById(
    id: string,
    dto: UpdateOfferDto,
  ): Promise<HydratedDocument<OfferEntity> | null>;

  deleteById(id: string): Promise<HydratedDocument<OfferEntity> | null>;

  findPremium(cityName: CityName): Promise<HydratedDocument<OfferEntity>[]>;

  findFavorites(userId: string): Promise<HydratedDocument<OfferEntity>[]>;

  setFavorite(
    id: string,
    userId: string,
    isFavorite: boolean,
  ): Promise<HydratedDocument<OfferEntity> | null>;
}
