import type { Request, Response } from 'express';

import { plainToInstance } from 'class-transformer';
import { inject, injectable } from 'inversify';

import type { Logger } from '../shared/logger/logger.interface.js';

import type { CommentService } from '../modules/comment/comment-service.interface.js';
import type { UserService } from '../modules/user/user-service.interface.js';
import type { OfferService } from '../modules/offer/offer-service.interface.js';

import { CreateCommentDto } from '../modules/comment/dto/create-comment.dto.js';

import { ValidateDtoMiddleware } from '../middleware/validate-dto.middleware.js';
import { ValidateObjectIdMiddleware } from '../middleware/validate-objectid.middleware.js';

import { CommentRdo } from '../rdo/comment.rdo.js';
import { Component } from '../types/component.enum.js';

import { Controller } from './controller.abstract.js';
import { HttpMethod } from './http-method.enum.js';

import { CheckDocumentExistsMiddleware } from '../middleware/check-document-exists.middleware.js';

import type { AuthService } from '../modules/user/auth.service.js';

import {
  PrivateRouteMiddleware,
  ResolveUserMiddleware,
} from '../middleware/private-route.middleware.js';
@injectable()
export class CommentController extends Controller {
  constructor(
    @inject(Component.Logger)
      logger: Logger,

    @inject(Component.CommentService)
    private readonly commentService: CommentService,

    @inject(Component.OfferService)
    private readonly offerService: OfferService,

    @inject(Component.UserService)
    private readonly userService: UserService,
    @inject(Component.AuthService)
    private readonly authService: AuthService,
  ) {
    super(logger);

    this.addRoute({
      path: '/:offerId/comments',
      method: HttpMethod.Get,
      handler: this.getList,
      middlewares: [
        new ValidateObjectIdMiddleware('offerId'),
        new CheckDocumentExistsMiddleware(this.offerService, (req) => req.params.offerId, 'Предложение не найдено'),
        new ResolveUserMiddleware(this.userService, this.authService, false),
      ],
    });

    this.addRoute({
      path: '/:offerId/comments',
      method: HttpMethod.Post,
      handler: this.create,
      middlewares: [
        new PrivateRouteMiddleware(),
        new ValidateObjectIdMiddleware('offerId'),
        new ValidateDtoMiddleware(CreateCommentDto),
        new CheckDocumentExistsMiddleware(
          this.offerService,
          (req) => req.params.offerId,
          'Предложение не найдено',
          'offer',
        ),
        new ResolveUserMiddleware(this.userService, this.authService),
      ],
    });
  }

  private async getList(req: Request, res: Response): Promise<void> {
    const comments = await this.commentService.findByOfferId(
      req.params.offerId,
    );

    const commentRdos = plainToInstance(
      CommentRdo,
      comments.map((comment) => comment.toObject()),
      { excludeExtraneousValues: true },
    );

    Controller.sendOk(res, commentRdos);
  }

  private async create(req: Request, res: Response): Promise<void> {
    const dto = req.body as CreateCommentDto;
    const offerId = req.params.offerId;

    const comment = await this.commentService.create({
      ...dto,
      offerId,
      author: Controller.getUserId(res),
    });

    const response = plainToInstance(CommentRdo, comment.toObject(), {
      excludeExtraneousValues: true,
    });

    Controller.sendCreated(res, response);
  }
}
