import type { NextFunction, Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';

import type { UserService } from '../modules/user/user-service.interface.js';

import { HttpError } from '../errors/http-error.js';
import type { Middleware } from './middleware.interface.js';

export class PrivateRouteMiddleware implements Middleware {
  public execute(_req: Request, res: Response, next: NextFunction): void {
    if (typeof res.locals.userId !== 'string') {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Необходима авторизация');
    }

    next();
  }
}

export class ResolveUserMiddleware implements Middleware {
  constructor(private readonly userService: UserService) {}

  public async execute(
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const userId: unknown = res.locals.userId;

    if (typeof userId !== 'string') {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Необходима авторизация');
    }

    const user = await this.userService.findById(userId);

    if (!user) {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Пользователь не найден');
    }

    res.locals.user = user;

    next();
  }
}
