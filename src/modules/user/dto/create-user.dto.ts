import { USER_LIMITS, USER_TYPES } from '../../../shared/constants/validation.constant.js';
import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Length,
  Matches,
} from 'class-validator';

import type { UserType } from '../../../types/user.type.js';

export class CreateUserDto {
  @IsString()
  @Length(USER_LIMITS.name.minLength, USER_LIMITS.name.maxLength)
  public name!: string;

  @IsEmail()
  public email!: string;

  @IsOptional()
  @IsString()
  @Matches(/\.(jpg|png)$/i)
  public avatar?: string;

  @IsString()
  @Length(USER_LIMITS.password.minLength, USER_LIMITS.password.maxLength)
  public password!: string;

  @IsIn(USER_TYPES)
  public type!: UserType;
}
