import { inject, injectable } from 'inversify';
import type { NextFunction, Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { rm } from 'node:fs/promises';
import { MulterError } from 'multer';
import mongoose from 'mongoose';

import type { Logger } from '../shared/logger/logger.interface.js';
import { Component } from '../types/component.enum.js';
import { HttpError } from '../errors/http-error.js';
import type { ExceptionFilter } from './exception-filter.interface.js';

const MONGO_ERROR_CODES = { duplicateKey: 11000 } as const;
const BODY_ERROR_TYPES = {
  invalidJson: 'entity.parse.failed',
  tooLarge: 'entity.too.large',
} as const;
const UPLOAD_ERROR_CODES = { tooLarge: 'LIMIT_FILE_SIZE' } as const;

type ErrorResponse = {
  statusCode: number;
  message: string;
};

@injectable()
export class AppExceptionFilter implements ExceptionFilter {
  constructor(
    @inject(Component.Logger)
    private readonly logger: Logger,
  ) {}

  public async handle(
    error: Error,
    req: Request,
    res: Response,
    _next: NextFunction,
  ): Promise<void> {
    await this.removeUncommittedFile(req, res);

    const response = AppExceptionFilter.getResponse(error);
    this.logError(error, response.statusCode);
    res.status(response.statusCode).json({ error: response.message });
  }

  private async removeUncommittedFile(req: Request, res: Response): Promise<void> {
    if (!req.file || res.locals.uploadCommitted) {
      return;
    }

    try {
      await rm(req.file.path, { force: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Не удалось удалить файл: ${message}`);
    }
  }

  private logError(error: Error, statusCode: number): void {
    if (error instanceof HttpError) {
      this.logger.warn(`HTTP Error ${error.statusCode}: ${error.message}`);
      return;
    }

    if (statusCode === StatusCodes.INTERNAL_SERVER_ERROR) {
      this.logger.error(`Server Error: ${error.message}`);
    }
  }

  private static getResponse(error: Error): ErrorResponse {
    const knownResponse = AppExceptionFilter.getBodyErrorResponse(error)
      ?? AppExceptionFilter.getDatabaseErrorResponse(error);

    if (knownResponse) {
      return knownResponse;
    }

    if (error instanceof MulterError) {
      const isTooLarge = error.code === UPLOAD_ERROR_CODES.tooLarge;

      return {
        statusCode: isTooLarge ? StatusCodes.REQUEST_TOO_LONG : StatusCodes.BAD_REQUEST,
        message: isTooLarge
          ? 'Размер файла не должен превышать 2 МиБ'
          : 'Некорректный запрос загрузки файла',
      };
    }

    if (error instanceof HttpError) {
      return { statusCode: error.statusCode, message: error.message };
    }

    return {
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      message: 'Internal server error',
    };
  }

  private static getBodyErrorResponse(error: Error): ErrorResponse | null {
    if ('type' in error && error.type === BODY_ERROR_TYPES.invalidJson) {
      return { statusCode: StatusCodes.BAD_REQUEST, message: 'Некорректный JSON' };
    }

    if ('type' in error && error.type === BODY_ERROR_TYPES.tooLarge) {
      return { statusCode: StatusCodes.REQUEST_TOO_LONG, message: 'Слишком большой размер запроса' };
    }

    if (
      'status' in error &&
      typeof error.status === 'number' &&
      error.status >= StatusCodes.BAD_REQUEST &&
      error.status < StatusCodes.INTERNAL_SERVER_ERROR &&
      'expose' in error &&
      error.expose === true
    ) {
      return {
        statusCode: error.status,
        message: error.status === StatusCodes.UNSUPPORTED_MEDIA_TYPE
          ? 'Неподдерживаемая кодировка тела запроса'
          : 'Некорректное тело запроса',
      };
    }

    return null;
  }

  private static getDatabaseErrorResponse(error: Error): ErrorResponse | null {
    if (error instanceof mongoose.mongo.MongoServerError && error.code === MONGO_ERROR_CODES.duplicateKey) {
      return {
        statusCode: StatusCodes.CONFLICT,
        message: 'Запись с таким уникальным значением уже существует',
      };
    }

    if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
      return { statusCode: StatusCodes.BAD_REQUEST, message: 'Некорректные данные запроса' };
    }

    return null;
  }
}
