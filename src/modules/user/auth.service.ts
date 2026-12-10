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

const ISSUER = 'six-cities';
const AUDIENCE = 'six-cities-api';

@injectable()
export class AuthService {
  private readonly secret: Uint8Array;

  constructor(
    @inject(Component.UserService)
    private readonly userService: UserService,

    @inject(Component.Config)
    private readonly config: Config,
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
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(this.secret);
  }

  public async verifyToken(token: string): Promise<string> {
    try {
      const { payload } = await jwtVerify(token, this.secret, {
        algorithms: ['HS256'],
        issuer: ISSUER,
        audience: AUDIENCE,
        requiredClaims: ['sub', 'iat', 'exp'],
      });

      if (
        typeof payload.sub !== 'string' ||
        !isObjectIdOrHexString(payload.sub)
      ) {
        throw new HttpError(StatusCodes.UNAUTHORIZED, 'Некорректный токен');
      }

      return payload.sub;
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
}
