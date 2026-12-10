import type { NextFunction, Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';

import type { AuthService } from '../modules/user/auth.service.js';
import { HttpError } from '../errors/http-error.js';
import type { Middleware } from './middleware.interface.js';

export class TokenMiddleware implements Middleware {
  constructor(private readonly authService: AuthService) {}

  public async execute(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const authorization = req.get('Authorization');

    if (authorization === undefined) {
      next();
      return;
    }

    const match = /^Bearer ([^\s]+)$/i.exec(authorization);

    if (!match) {
      throw new HttpError(
        StatusCodes.UNAUTHORIZED,
        'Ожидается заголовок Authorization: Bearer <token>',
      );
    }

    const token = await this.authService.verifyToken(match[1]);

    res.locals.userId = token.userId;
    res.locals.tokenId = token.tokenId;
    res.locals.tokenExpiresAt = token.expiresAt;

    next();
  }
}
