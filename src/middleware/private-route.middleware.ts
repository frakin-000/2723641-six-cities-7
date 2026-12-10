import type { NextFunction, Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';

import type { UserService } from '../modules/user/user-service.interface.js';

import { HttpError } from '../errors/http-error.js';
import type { Middleware } from './middleware.interface.js';

import type { AuthService } from '../modules/user/auth.service.js';

export class PrivateRouteMiddleware implements Middleware {
  public execute(_req: Request, res: Response, next: NextFunction): void {
    if (typeof res.locals.userId !== 'string') {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Необходима авторизация');
    }

    next();
  }
}

export class ResolveUserMiddleware implements Middleware {
  constructor(
    private readonly userService: UserService,
    private readonly authService: AuthService,
    private readonly required = true,
  ) {}

  public async execute(
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const userId: unknown = res.locals.userId;

    if (userId === undefined && !this.required) {
      next();
      return;
    }

    const tokenId: unknown = res.locals.tokenId;

    if (typeof userId !== 'string' || typeof tokenId !== 'string') {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Необходима авторизация');
    }

    if (await this.authService.isRevoked(tokenId)) {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Сеанс завершён');
    }

    const user = await this.userService.findById(userId);

    if (!user) {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Пользователь не найден');
    }

    res.locals.user = user;

    next();
  }
}
