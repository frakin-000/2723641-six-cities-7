import type { Request, Response } from 'express';

import { inject, injectable } from 'inversify';

import { plainToInstance } from 'class-transformer';

import { StatusCodes } from 'http-status-codes';

import type { Logger } from '../shared/logger/logger.interface.js';

import type { UserService } from '../modules/user/user-service.interface.js';

import { UserRdo } from '../rdo/user.rdo.js';

import { HttpError } from '../errors/http-error.js';

import { Component } from '../types/component.enum.js';

import { Controller } from './controller.abstract.js';
import { HttpMethod } from './http-method.enum.js';

import { CreateUserDto } from '../modules/user/dto/create-user.dto.js';
import { ValidateDtoMiddleware } from '../middleware/validate-dto.middleware.js';

import { LoginUserDto } from '../modules/user/dto/login-user.dto.js';

import type { Config } from '../shared/config/config.interface.js';

import { UploadFileMiddleware } from '../middleware/upload-file.middleware.js';

import type { HydratedDocument } from 'mongoose';
import type { UserEntity } from '../modules/user/user.entity.js';

import { AuthService } from '../modules/user/auth.service.js';

import {
  PrivateRouteMiddleware,
  ResolveUserMiddleware,
} from '../middleware/private-route.middleware.js';

@injectable()
export class UserController extends Controller {
  constructor(
    @inject(Component.Logger)
      logger: Logger,

    @inject(Component.UserService)
    private readonly userService: UserService,

    @inject(Component.Config)
    private readonly config: Config,

    @inject(Component.AuthService)
    private readonly authService: AuthService,
  ) {
    super(logger);

    this.addRoute({
      path: '/',
      method: HttpMethod.Post,
      handler: this.create,
      middlewares: [new ValidateDtoMiddleware(CreateUserDto)],
    });

    this.addRoute({
      path: '/login',
      method: HttpMethod.Post,
      handler: this.login,
      middlewares: [new ValidateDtoMiddleware(LoginUserDto)],
    });

    this.addRoute({
      path: '/logout',
      method: HttpMethod.Delete,
      handler: this.logout,
      middlewares: [
        new PrivateRouteMiddleware(),
        new ResolveUserMiddleware(this.userService, this.authService),
      ],
    });

    this.addRoute({
      path: '/status',
      method: HttpMethod.Get,
      handler: UserController.getStatus,
      middlewares: [
        new PrivateRouteMiddleware(),
        new ResolveUserMiddleware(this.userService, this.authService),
      ],
    });

    this.addRoute({
      path: '/avatar',
      method: HttpMethod.Post,
      handler: this.uploadAvatar,
      middlewares: [
        new PrivateRouteMiddleware(),
        new UploadFileMiddleware(this.config.get('uploadDirectory'), 'avatar'),
        new ResolveUserMiddleware(this.userService, this.authService),
      ],
    });
  }

  private async create(req: Request, res: Response): Promise<void> {
    if (res.locals.userId !== undefined) {
      throw new HttpError(
        StatusCodes.FORBIDDEN,
        'Регистрация доступна только анонимным клиентам',
      );
    }

    const dto = req.body as CreateUserDto;

    const existingUser = await this.userService.findByEmail(dto.email);

    if (existingUser) {
      throw new HttpError(
        StatusCodes.CONFLICT,
        'Пользователь с таким email уже существует',
      );
    }

    const user = await this.userService.create(dto);

    const response = UserController.convertToRdo(user);

    Controller.sendCreated(res, response);
  }

  private async login(req: Request, res: Response): Promise<void> {
    const token = await this.authService.authenticate(req.body as LoginUserDto);

    Controller.sendOk(res, { token });
  }

  private async logout(_req: Request, res: Response): Promise<void> {
    const tokenId: unknown = res.locals.tokenId;
    const expiresAt: unknown = res.locals.tokenExpiresAt;

    if (typeof tokenId !== 'string' || typeof expiresAt !== 'number') {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Необходима авторизация');
    }

    await this.authService.logout(tokenId, expiresAt);

    Controller.sendNoContent(res);
  }

  private static async getStatus(_req: Request, res: Response): Promise<void> {
    const user = res.locals.user as HydratedDocument<UserEntity>;

    Controller.sendOk(
      res,
      UserController.convertToRdo(user),
    );
  }

  private async uploadAvatar(req: Request, res: Response): Promise<void> {
    const file = req.file;

    if (!file) {
      throw new HttpError(
        StatusCodes.BAD_REQUEST,
        'Необходимо передать файл аватара',
      );
    }

    const avatar = `/static/${file.filename}`;

    const user = await this.userService.updateAvatar(
      Controller.getUserId(res),
      avatar,
    );

    if (!user) {
      throw new HttpError(StatusCodes.NOT_FOUND, 'Пользователь не найден');
    }

    res.locals.uploadCommitted = true;

    const response = UserController.convertToRdo(user);

    Controller.sendOk(res, response);
  }

  private static convertToRdo(user: HydratedDocument<UserEntity>): UserRdo {
    return plainToInstance(UserRdo, user.toObject(), {
      excludeExtraneousValues: true,
    });
  }
}
