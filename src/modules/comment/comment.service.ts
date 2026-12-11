import { COMMENT_LIMITS, RATING_SETTINGS } from '../../shared/constants/validation.constant.js';
import { SortDirection } from '../../shared/database/sort-direction.enum.js';
import { inject, injectable } from 'inversify';

import { Types } from 'mongoose';
import type { HydratedDocument, Model } from 'mongoose';
import { StatusCodes } from 'http-status-codes';

import { HttpError } from '../../errors/http-error.js';
import { Component } from '../../types/component.enum.js';
import type { OfferEntity } from '../offer/offer.entity.js';

import type { CommentEntity } from './comment.entity.js';

import type {
  CommentService,
  CreateCommentData,
} from './comment-service.interface.js';

type RatingResult = {
  _id: null;
  commentCount: number;
  rating: number;
};

@injectable()
export class DefaultCommentService implements CommentService {
  constructor(
    @inject(Component.CommentModel)
    private readonly commentModel: Model<CommentEntity>,

    @inject(Component.OfferModel)
    private readonly offerModel: Model<OfferEntity>,
  ) {}

  public async findByOfferId(
    offerId: string,
  ): Promise<HydratedDocument<CommentEntity>[]> {
    return this.commentModel
      .find({ offerId })
      .sort({ publicationDate: SortDirection.Descending })
      .limit(COMMENT_LIMITS.maxCount)
      .populate('author')
      .exec();
  }

  public async create(
    dto: CreateCommentData,
  ): Promise<HydratedDocument<CommentEntity>> {
    const comment = await this.commentModel.create({
      text: dto.text,
      rating: dto.rating,
      author: new Types.ObjectId(dto.author),
      offerId: new Types.ObjectId(dto.offerId),
      publicationDate: new Date(),
    });

    await this.recalculateOffer(dto.offerId);

    if (!await this.offerModel.exists({ _id: dto.offerId })) {
      await this.commentModel.deleteOne({ _id: comment._id }).exec();
      throw new HttpError(StatusCodes.NOT_FOUND, 'Предложение не найдено');
    }

    await comment.populate('author');

    return comment;
  }

  public async deleteByOfferId(offerId: string): Promise<void> {
    await this.commentModel.deleteMany({ offerId }).exec();
  }

  private async recalculateOffer(offerId: string): Promise<void> {
    const [result] = await this.commentModel.aggregate<RatingResult>([
      {
        $match: {
          offerId: new Types.ObjectId(offerId),
        },
      },
      {
        $group: {
          _id: null,
          commentCount: { $sum: 1 },
          rating: { $avg: '$rating' },
        },
      },
    ]);

    await this.offerModel
      .updateOne(
        {
          _id: offerId,
          commentCount: { $lte: result?.commentCount ?? 0 },
        },
        {
          $set: {
            commentCount: result?.commentCount ?? 0,
            rating: result ? Number(result.rating.toFixed(RATING_SETTINGS.fractionDigits)) : RATING_SETTINGS.defaultValue,
          },
        },
      )
      .exec();
  }
}
