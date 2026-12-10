import { resolve } from 'node:path';
import { open } from 'node:fs/promises';
import type { NextFunction, Request, RequestHandler, Response } from 'express';

import multer from 'multer';
import type { FileFilterCallback, StorageEngine } from 'multer';
import mime from 'mime-types';
import { nanoid } from 'nanoid';
import { StatusCodes } from 'http-status-codes';

import { HttpError } from '../errors/http-error.js';
import type { Middleware } from './middleware.interface.js';

const UPLOAD_LIMITS = { fileSize: 2 * 1024 * 1024, files: 1, fields: 0 } as const;
const IMAGE_SIGNATURES: Record<string, readonly number[]> = {
  'image/jpeg': [0xff, 0xd8, 0xff],
  'image/png': [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
};
const ALLOWED_MIME_TYPES = Object.keys(IMAGE_SIGNATURES);
const MULTIPART_PARSE_ERRORS = new Set([
  'Multipart: Boundary not found',
  'Malformed content type',
  'Malformed part header',
  'Unexpected end of form',
  'Unexpected end of file',
]);

export class UploadFileMiddleware implements Middleware {
  private readonly upload: RequestHandler;

  constructor(uploadDirectory: string, fieldName: string) {
    this.upload = multer({
      storage: UploadFileMiddleware.createStorage(uploadDirectory),
      limits: UPLOAD_LIMITS,
      fileFilter: UploadFileMiddleware.filterByMimeType,
    }).single(fieldName);
  }

  public async execute(req: Request, res: Response, next: NextFunction): Promise<void> {
    await this.receive(req, res);

    if (!req.file) {
      throw new HttpError(StatusCodes.BAD_REQUEST, 'Необходимо передать файл');
    }

    await UploadFileMiddleware.validateSignature(req.file);
    next();
  }

  private async receive(req: Request, res: Response): Promise<void> {
    await new Promise<void>((resolveUpload, rejectUpload) => {
      this.upload(req, res, (error: unknown) => {
        if (error) {
          rejectUpload(UploadFileMiddleware.getError(error));
          return;
        }

        resolveUpload();
      });
    });
  }

  private static createStorage(uploadDirectory: string): StorageEngine {
    return multer.diskStorage({
      destination: resolve(uploadDirectory),
      filename: UploadFileMiddleware.createName,
    });
  }

  private static createName(
    _req: Request,
    file: Express.Multer.File,
    callback: (error: Error | null, filename: string) => void,
  ): void {
    const extension = mime.extension(file.mimetype);

    if (!extension) {
      callback(new HttpError(
        StatusCodes.UNSUPPORTED_MEDIA_TYPE,
        'Не удалось определить расширение файла',
      ), '');
      return;
    }

    callback(null, `${nanoid()}.${extension}`);
  }

  private static filterByMimeType(
    _req: Request,
    file: Express.Multer.File,
    callback: FileFilterCallback,
  ): void {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      callback(new HttpError(
        StatusCodes.UNSUPPORTED_MEDIA_TYPE,
        'Допускаются только изображения JPG и PNG',
      ));
      return;
    }

    callback(null, true);
  }

  private static getError(error: unknown): unknown {
    if (error instanceof Error && MULTIPART_PARSE_ERRORS.has(error.message)) {
      return new HttpError(
        StatusCodes.BAD_REQUEST,
        'Некорректное тело запроса загрузки файла',
      );
    }

    return error;
  }

  private static async validateSignature(uploadedFile: Express.Multer.File): Promise<void> {
    const signature = IMAGE_SIGNATURES[uploadedFile.mimetype];
    const file = await open(uploadedFile.path, 'r');

    try {
      const buffer = new Uint8Array(signature.length);
      const { bytesRead } = await file.read(buffer, 0, buffer.length, 0);

      if (bytesRead !== signature.length || !signature.every((byte, index) => byte === buffer[index])) {
        throw new HttpError(
          StatusCodes.UNSUPPORTED_MEDIA_TYPE,
          'Содержимое файла должно соответствовать формату JPG или PNG',
        );
      }
    } finally {
      await file.close();
    }
  }
}
