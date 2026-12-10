import express from 'express';
import { fileURLToPath } from 'node:url';
import { HttpError } from '../errors/http-error.js';
import { StatusCodes } from 'http-status-codes';

import { inject, injectable } from 'inversify';

import type { Config } from '../shared/config/config.interface.js';
import type { Logger } from '../shared/logger/logger.interface.js';

import { Component } from '../types/component.enum.js';

import { OfferController } from '../controllers/offer.controller.js';
import { UserController } from '../controllers/user.controller.js';

import type { ExceptionFilter } from '../exception-filter/exception-filter.interface.js';

import { CommentController } from '../controllers/comment.controller.js';

import type { DatabaseClient } from '../shared/database/database-client.interface.js';

import { resolve } from 'node:path';

import type { ErrorRequestHandler, Express } from 'express';

import asyncHandler from 'express-async-handler';
import { AuthService } from '../modules/user/auth.service.js';
import { TokenMiddleware } from '../middleware/token.middleware.js';

import cors from 'cors';

@injectable()
export class Application {
  private readonly server: Express;

  constructor(
    @inject(Component.Logger)
    private readonly logger: Logger,

    @inject(Component.Config)
    private readonly config: Config,

    @inject(Component.UserController)
    private readonly userController: UserController,

    @inject(Component.OfferController)
    private readonly offerController: OfferController,

    @inject(Component.ExceptionFilter)
    private readonly exceptionFilter: ExceptionFilter,

    @inject(Component.CommentController)
    private readonly commentController: CommentController,

    @inject(Component.DatabaseClient)
    private readonly databaseClient: DatabaseClient,

    @inject(Component.AuthService)
    private readonly authService: AuthService,
  ) {
    this.server = express();
  }

  public async init(): Promise<void> {
    this.logger.info('Приложение инициализировано');

    await this.databaseClient.connect(this.config.get('dbUri'));

    this.registerMiddleware();
    this.registerRoutes();
    this.registerExceptionFilters();

    const port = this.config.get('port');

    try {
      await new Promise<void>((resolveServer, rejectServer) => {
        const server = this.server.listen(port, () => {
          this.logger.info(`Сервер запущен на порту ${port}`);
          resolveServer();
        });

        server.once('error', rejectServer);
      });
    } catch (error: unknown) {
      await this.databaseClient.disconnect();
      throw error;
    }
  }

  private registerMiddleware(): void {
    this.server.use(cors());
    this.server.use('/assets', express.static(
      fileURLToPath(new URL('../../markup/img/', import.meta.url)),
    ));
    this.server.use(express.json());

    const uploadDirectory = resolve(this.config.get('uploadDirectory'));

    this.server.use('/static', express.static(uploadDirectory));

    const tokenMiddleware = new TokenMiddleware(this.authService);

    this.server.use(
      asyncHandler(tokenMiddleware.execute.bind(tokenMiddleware)),
    );
  }

  private registerRoutes(): void {
    this.server.use('/users', this.userController.router);

    this.server.use('/offers', this.offerController.router);

    this.server.use('/offers', this.commentController.router);
    this.server.use((_req, _res, next) => {
      next(new HttpError(StatusCodes.NOT_FOUND, 'Ресурс не найден'));
    });
  }

  private registerExceptionFilters(): void {
    const handler: ErrorRequestHandler = async (error: Error, req, res, next) => {
      try {
        await this.exceptionFilter.handle(error, req, res, next);
      } catch (filterError: unknown) {
        return next(filterError);
      }
    };

    this.server.use(handler);
  }
}
