import { inject, injectable } from 'inversify';
import { errors, jwtVerify, SignJWT } from 'jose';
import { isObjectIdOrHexString } from 'mongoose';
import { StatusCodes } from 'http-status-codes';

import type { Config } from '../../shared/config/config.interface.js';
import type { UserService } from './user-service.interface.js';
import type { LoginUserDto } from './dto/login-user.dto.js';

import { Component } from '../../types/component.enum.js';
import { HttpError } from '../../errors/http-error.js';
import { verifyPassword } from '../../utils/password.js';

import { randomUUID } from 'node:crypto';
import type { Model } from 'mongoose';

import type { RevokedTokenEntity } from './revoked-token.model.js';

const ISSUER = 'six-cities';
const AUDIENCE = 'six-cities-api';

export type VerifiedToken = {
  userId: string;
  tokenId: string;
  expiresAt: number;
};

@injectable()
export class AuthService {
  private readonly secret: Uint8Array;

  constructor(
    @inject(Component.UserService)
    private readonly userService: UserService,

    @inject(Component.Config)
    private readonly config: Config,

    @inject(Component.RevokedTokenModel)
    private readonly revokedTokenModel: Model<RevokedTokenEntity>,
  ) {
    this.secret = Buffer.from(this.config.get('jwtSecret'), 'utf8');
  }

  public async authenticate(dto: LoginUserDto): Promise<string> {
    const user = await this.userService.findByEmail(dto.email);

    const isValidPassword = user
      ? await verifyPassword(
        dto.password,
        user.password,
        this.config.get('salt'),
      )
      : false;

    if (!user || !isValidPassword) {
      throw new HttpError(
        StatusCodes.UNAUTHORIZED,
        'Неверный email или пароль',
      );
    }

    return new SignJWT({})
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
      .setSubject(user._id.toString())
      .setJti(randomUUID())
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(this.secret);
  }

  public async verifyToken(token: string): Promise<VerifiedToken> {
    try {
      const { payload } = await jwtVerify(token, this.secret, {
        algorithms: ['HS256'],
        issuer: ISSUER,
        audience: AUDIENCE,
        requiredClaims: ['sub', 'jti', 'iat', 'exp'],
      });

      if (
        typeof payload.sub !== 'string' ||
        !isObjectIdOrHexString(payload.sub) ||
        typeof payload.jti !== 'string' ||
        payload.jti.length === 0 ||
        typeof payload.exp !== 'number'
      ) {
        throw new HttpError(StatusCodes.UNAUTHORIZED, 'Некорректный токен');
      }

      return {
        userId: payload.sub,
        tokenId: payload.jti,
        expiresAt: payload.exp,
      };
    } catch (error: unknown) {
      if (error instanceof errors.JOSEError) {
        throw new HttpError(
          StatusCodes.UNAUTHORIZED,
          'Токен недействителен или просрочен',
        );
      }

      throw error;
    }
  }

  public async isRevoked(tokenId: string): Promise<boolean> {
    const token = await this.revokedTokenModel.exists({ tokenId }).exec();

    return token !== null;
  }

  public async logout(tokenId: string, expiresAt: number): Promise<void> {
    await this.revokedTokenModel
      .updateOne(
        { tokenId },
        {
          $setOnInsert: {
            expiresAt: new Date(expiresAt * 1000),
          },
        },
        { upsert: true },
      )
      .exec();
  }
}
