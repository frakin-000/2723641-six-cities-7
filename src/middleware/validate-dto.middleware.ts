import type { NextFunction, Request, Response } from 'express';

import { plainToInstance } from 'class-transformer';
import type { ClassConstructor } from 'class-transformer';

import { validate } from 'class-validator';

import { StatusCodes } from 'http-status-codes';

import { HttpError } from '../errors/http-error.js';
import type { Middleware } from './middleware.interface.js';

export class ValidateDtoMiddleware implements Middleware {
  constructor(private readonly dtoClass: ClassConstructor<object>) {}

  public async execute(
    req: Request,
    _res: Response,
    next: NextFunction,
  ): Promise<void> {
    if (typeof req.body !== 'object' || req.body === null || Array.isArray(req.body)) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Тело запроса должно быть JSON-объектом');
    }
    let dto: object;
    try {
      dto = plainToInstance(this.dtoClass, req.body);
    } catch {
      throw new HttpError(
        StatusCodes.BAD_REQUEST,
        'Некорректные данные запроса',
      );
    }

    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
      forbidUnknownValues: true,
    });

    if (errors.length > 0) {
      throw new HttpError(
        StatusCodes.BAD_REQUEST,
        'Некорректные данные запроса',
      );
    }

    req.body = dto;

    next();
  }
}
