import type { Request, Response } from 'express';

import { inject, injectable } from 'inversify';

import { plainToInstance } from 'class-transformer';

import { StatusCodes } from 'http-status-codes';

import type { Logger } from '../shared/logger/logger.interface.js';

import type { OfferService } from '../modules/offer/offer-service.interface.js';

import type { CityName } from '../types/city.type.js';

import { OfferRdo } from '../rdo/offer.rdo.js';

import { HttpError } from '../errors/http-error.js';

import { Component } from '../types/component.enum.js';

import { Controller } from './controller.abstract.js';
import { HttpMethod } from './http-method.enum.js';

import { CreateOfferDto } from '../modules/offer/dto/create-offer.dto.js';
import { UpdateOfferDto } from '../modules/offer/dto/update-offer.dto.js';

import { ValidateDtoMiddleware } from '../middleware/validate-dto.middleware.js';
import { ValidateObjectIdMiddleware } from '../middleware/validate-objectid.middleware.js';

import { CITY_NAMES } from '../modules/offer/dto/city.dto.js';

import type { HydratedDocument } from 'mongoose';

import type { UserService } from '../modules/user/user-service.interface.js';
import type { OfferEntity } from '../modules/offer/offer.entity.js';

import { CheckDocumentExistsMiddleware } from '../middleware/check-document-exists.middleware.js';

import {
  PrivateRouteMiddleware,
  ResolveUserMiddleware,
} from '../middleware/private-route.middleware.js';

import type { AuthService } from '../modules/user/auth.service.js';

import { OfferSummaryRdo } from '../rdo/offer-summary.rdo.js';

const FAVORITE_STATUS = { removed: '0', added: '1' } as const;

@injectable()
export class OfferController extends Controller {
  constructor(
    @inject(Component.Logger)
      logger: Logger,

    @inject(Component.OfferService)
    private readonly offerService: OfferService,
    @inject(Component.UserService)
    private readonly userService: UserService,
    @inject(Component.AuthService)
    private readonly authService: AuthService,
  ) {
    super(logger);

    const checkOfferExists = new CheckDocumentExistsMiddleware(
      this.offerService,
      (req) => req.params.offerId,
      'Предложение не найдено',
      'offer',
    );

    this.addRoute({
      path: '/',
      method: HttpMethod.Get,
      handler: this.getList,
      middlewares: [
        new ResolveUserMiddleware(this.userService, this.authService, false),
      ],
    });

    this.addRoute({
      path: '/',
      method: HttpMethod.Post,
      handler: this.create,
      middlewares: [
        new PrivateRouteMiddleware(),
        new ValidateDtoMiddleware(CreateOfferDto),
        new ResolveUserMiddleware(this.userService, this.authService),
      ],
    });

    this.addRoute({
      path: '/favorites',
      method: HttpMethod.Get,
      handler: this.getFavorites,
      middlewares: [
        new PrivateRouteMiddleware(),
        new ResolveUserMiddleware(this.userService, this.authService),
      ],
    });

    this.addRoute({
      path: '/premium/:city',
      method: HttpMethod.Get,
      handler: this.getPremium,
      middlewares: [
        new ResolveUserMiddleware(this.userService, this.authService, false),
      ],
    });

    this.addRoute({
      path: '/:offerId',
      method: HttpMethod.Get,
      handler: OfferController.show,
      middlewares: [
        new ValidateObjectIdMiddleware('offerId'),
        checkOfferExists,
        new ResolveUserMiddleware(this.userService, this.authService, false),
      ],
    });

    this.addRoute({
      path: '/:offerId',
      method: HttpMethod.Put,
      handler: this.update,
      middlewares: [
        new PrivateRouteMiddleware(),
        new ValidateObjectIdMiddleware('offerId'),
        new ValidateDtoMiddleware(UpdateOfferDto),
        checkOfferExists,
        new ResolveUserMiddleware(this.userService, this.authService),
      ],
    });

    this.addRoute({
      path: '/:offerId',
      method: HttpMethod.Delete,
      handler: this.remove,
      middlewares: [
        new PrivateRouteMiddleware(),
        new ValidateObjectIdMiddleware('offerId'),
        checkOfferExists,
        new ResolveUserMiddleware(this.userService, this.authService),
      ],
    });

    this.addRoute({
      path: '/:offerId/favorite/:status',
      method: HttpMethod.Post,
      handler: this.setFavorite,
      middlewares: [
        new PrivateRouteMiddleware(),
        new ValidateObjectIdMiddleware('offerId'),
        checkOfferExists,
        new ResolveUserMiddleware(this.userService, this.authService),
      ],
    });
  }

  private async getList(req: Request, res: Response): Promise<void> {
    const rawLimit = req.query.limit;
    let limit: number | undefined;

    if (rawLimit !== undefined) {
      if (typeof rawLimit !== 'string') {
        throw new HttpError(
          StatusCodes.BAD_REQUEST,
          'Некорректный параметр limit',
        );
      }

      limit = Number(rawLimit);

      if (!Number.isSafeInteger(limit) || limit < 1) {
        throw new HttpError(
          StatusCodes.BAD_REQUEST,
          'Параметр limit должен быть положительным целым числом',
        );
      }
    }

    const offers = await this.offerService.find(limit);

    OfferController.sendList(res, offers);
  }

  private static async show(_req: Request, res: Response): Promise<void> {
    const offer = res.locals.offer as HydratedDocument<OfferEntity>;

    Controller.sendOk(res, await OfferController.convertToRdo(offer, res));
  }

  private async create(req: Request, res: Response): Promise<void> {
    const dto = req.body as CreateOfferDto;

    const offer = await this.offerService.create({
      ...dto,
      author: Controller.getUserId(res),
    });

    Controller.sendCreated(res, await OfferController.convertToRdo(offer, res));
  }

  private async update(req: Request, res: Response): Promise<void> {
    OfferController.checkOwner(res);
    const offerId = req.params.offerId;
    const dto = req.body as UpdateOfferDto;

    const offer = await this.offerService.updateById(offerId, dto);

    if (!offer) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Предложение не найдено');
    }

    Controller.sendOk(res, await OfferController.convertToRdo(offer, res));
  }

  private async remove(req: Request, res: Response): Promise<void> {
    OfferController.checkOwner(res);
    const offer = await this.offerService.deleteById(req.params.offerId);

    if (!offer) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Предложение не найдено');
    }

    Controller.sendNoContent(res);
  }

  private async getPremium(req: Request, res: Response): Promise<void> {
    const city = req.params.city;

    if (!CITY_NAMES.some((name) => name === city)) {
      throw new HttpError(
        StatusCodes.BAD_REQUEST,
        'Некорректное название города',
      );
    }

    const offers = await this.offerService.findPremium(city as CityName);

    OfferController.sendList(res, offers);
  }

  private async getFavorites(_req: Request, res: Response): Promise<void> {
    const offers = await this.offerService.findFavorites(Controller.getUserId(res));

    OfferController.sendList(res, offers);
  }

  private async setFavorite(req: Request, res: Response): Promise<void> {
    const status = req.params.status;

    if (status !== FAVORITE_STATUS.removed && status !== FAVORITE_STATUS.added) {
      throw new HttpError(
        StatusCodes.BAD_REQUEST,
        'Статус избранного должен быть 0 или 1',
      );
    }

    const isFavorite = status === FAVORITE_STATUS.added;

    const offer = await this.offerService.setFavorite(
      req.params.offerId,
      Controller.getUserId(res),
      isFavorite,
    );

    if (!offer) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Предложение не найдено');
    }

    Controller.sendOk(res, await OfferController.convertToRdo(offer, res));
  }

  private static sendList(res: Response, offers: HydratedDocument<OfferEntity>[]): void {
    Controller.sendOk(
      res,
      offers.map((offer) => OfferController.convertToSummaryRdo(offer, res)),
    );
  }

  private static checkOwner(res: Response): void {
    const offer = res.locals.offer as HydratedDocument<OfferEntity>;

    if (offer.author.toString() !== Controller.getUserId(res)) {
      throw new HttpError(
        StatusCodes.FORBIDDEN,
        'Можно изменять и удалять только свои предложения',
      );
    }
  }

  private static getData(offer: HydratedDocument<OfferEntity>, res: Response) {
    const data = offer.toObject();
    const userId: unknown = res.locals.userId;
    return {
      ...data,
      isFavorite: typeof userId === 'string'
        && (data.favoritedBy ?? []).some((id) => id.toString() === userId),
    };
  }

  private static convertToSummaryRdo(offer: HydratedDocument<OfferEntity>, res: Response): OfferSummaryRdo {
    return plainToInstance(OfferSummaryRdo, OfferController.getData(offer, res), {
      excludeExtraneousValues: true,
    });
  }

  private static async convertToRdo(offer: HydratedDocument<OfferEntity>, res: Response): Promise<OfferRdo> {
    await offer.populate({path: 'author', select: 'name email avatar type'});
    return plainToInstance(OfferRdo, OfferController.getData(offer, res), {
      excludeExtraneousValues: true,
    });
  }
}
