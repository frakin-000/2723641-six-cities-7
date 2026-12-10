import { AMENITIES, HOUSING_TYPES, OFFER_LIMITS } from '../../../shared/constants/validation.constant.js';
import { Transform, Type } from 'class-transformer';

import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsDate,
  IsIn,
  IsInt,
  ValidateIf,
  IsObject,
  IsString,
  IsUrl,
  Length,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

import type { Amenity } from '../../../types/amenity.type.js';
import type { HousingType } from '../../../types/housing-type.type.js';
import { parseDate } from '../../../utils/parse-date.js';

import { CityDto } from './city.dto.js';
import { LocationDto } from './location.dto.js';


export class UpdateOfferDto {
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @Length(OFFER_LIMITS.title.minLength, OFFER_LIMITS.title.maxLength)
  public title?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @Length(OFFER_LIMITS.description.minLength, OFFER_LIMITS.description.maxLength)
  public description?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) => parseDate(value))
  @IsDate()
  public publicationDate?: Date;

  @ValidateIf((_object, value) => value !== undefined)
  @IsObject()
  @ValidateNested()
  @Type(() => CityDto)
  public city?: CityDto;

  @ValidateIf((_object, value) => value !== undefined)
  @IsUrl()
  public previewImage?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @ArrayMinSize(OFFER_LIMITS.imageCount)
  @ArrayMaxSize(OFFER_LIMITS.imageCount)
  @IsUrl({}, { each: true })
  public images?: string[];

  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  public isPremium?: boolean;

  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(HOUSING_TYPES)
  public housingType?: HousingType;

  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(OFFER_LIMITS.roomCount.min)
  @Max(OFFER_LIMITS.roomCount.max)
  public roomCount?: number;

  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(OFFER_LIMITS.guestCount.min)
  @Max(OFFER_LIMITS.guestCount.max)
  public guestCount?: number;

  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(OFFER_LIMITS.rentPrice.min)
  @Max(OFFER_LIMITS.rentPrice.max)
  public rentPrice?: number;

  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsIn(AMENITIES, { each: true })
  public amenities?: Amenity[];

  @ValidateIf((_object, value) => value !== undefined)
  @IsObject()
  @ValidateNested()
  @Type(() => LocationDto)
  public location?: LocationDto;
}
