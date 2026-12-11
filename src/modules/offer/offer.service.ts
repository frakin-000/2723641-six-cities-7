import { RATING_SETTINGS } from '../../shared/constants/validation.constant.js';
import { SortDirection } from '../../shared/database/sort-direction.enum.js';
import { inject, injectable } from 'inversify';

import type { HydratedDocument, Model } from 'mongoose';

import type { CityName } from '../../types/city.type.js';
import { Component } from '../../types/component.enum.js';

import type { CommentEntity } from '../comment/comment.entity.js';

import type { UpdateOfferDto } from './dto/update-offer.dto.js';
import type { OfferEntity } from './offer.entity.js';

import { Types } from 'mongoose';

import type {
  CreateOfferData,
  OfferService,
} from './offer-service.interface.js';

const OFFER_COUNTS = { defaultValue: 60, premium: 3 } as const;

@injectable()
export class DefaultOfferService implements OfferService {
  constructor(
    @inject(Component.OfferModel)
    private readonly offerModel: Model<OfferEntity>,

    @inject(Component.CommentModel)
    private readonly commentModel: Model<CommentEntity>,
  ) {}

  public async find(
    limit: number = OFFER_COUNTS.defaultValue,
  ): Promise<HydratedDocument<OfferEntity>[]> {
    return this.offerModel
      .find()
      .sort({ publicationDate: SortDirection.Descending })
      .limit(limit)
      .exec();
  }

  public async findById(
    id: string,
  ): Promise<HydratedDocument<OfferEntity> | null> {
    return this.offerModel.findById(id).exec();
  }

  public async create(
    dto: CreateOfferData,
  ): Promise<HydratedDocument<OfferEntity>> {
    return this.offerModel.create({
      ...dto,
      author: new Types.ObjectId(dto.author),
      favoritedBy: [],
      rating: RATING_SETTINGS.defaultValue,
      commentCount: 0,
    });
  }

  public async updateById(
    id: string,
    dto: UpdateOfferDto,
  ): Promise<HydratedDocument<OfferEntity> | null> {
    return this.offerModel
      .findByIdAndUpdate(id, dto, {
        new: true,
        runValidators: true,
      })
      .exec();
  }

  public async deleteById(
    id: string,
  ): Promise<HydratedDocument<OfferEntity> | null> {
    const offer = await this.offerModel.findByIdAndDelete(id).exec();

    if (offer) {
      await this.commentModel
        .deleteMany({
          offerId: offer._id,
        })
        .exec();
    }

    return offer;
  }

  public async findPremium(
    cityName: CityName,
  ): Promise<HydratedDocument<OfferEntity>[]> {
    return this.offerModel
      .find({
        'city.name': cityName,
        isPremium: true,
      })
      .sort({
        publicationDate: SortDirection.Descending,
      })
      .limit(OFFER_COUNTS.premium)
      .exec();
  }

  public async findFavorites(
    userId: string,
  ): Promise<HydratedDocument<OfferEntity>[]> {
    return this.offerModel
      .find({
        favoritedBy: new Types.ObjectId(userId),
      })
      .sort({ publicationDate: SortDirection.Descending })
      .exec();
  }

  public async setFavorite(
    id: string,
    userId: string,
    isFavorite: boolean,
  ): Promise<HydratedDocument<OfferEntity> | null> {
    const userObjectId = new Types.ObjectId(userId);

    const update = isFavorite
      ? { $addToSet: { favoritedBy: userObjectId } }
      : { $pull: { favoritedBy: userObjectId } };

    return this.offerModel.findByIdAndUpdate(id, update, { new: true }).exec();
  }
}
