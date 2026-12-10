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
  IsDefined,
  IsObject,
  IsIn,
  IsInt,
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

export class CreateOfferDto {
  @IsString()
  @Length(OFFER_LIMITS.title.minLength, OFFER_LIMITS.title.maxLength)
  public title!: string;

  @IsString()
  @Length(OFFER_LIMITS.description.minLength, OFFER_LIMITS.description.maxLength)
  public description!: string;

  @Transform(({ value }) => parseDate(value))
  @IsDate()
  public publicationDate!: Date;

  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => CityDto)
  public city!: CityDto;

  @IsUrl()
  public previewImage!: string;

  @IsArray()
  @ArrayMinSize(OFFER_LIMITS.imageCount)
  @ArrayMaxSize(OFFER_LIMITS.imageCount)
  @IsUrl({}, { each: true })
  public images!: string[];

  @IsBoolean()
  public isPremium!: boolean;

  @IsIn(HOUSING_TYPES)
  public housingType!: HousingType;

  @IsInt()
  @Min(OFFER_LIMITS.roomCount.min)
  @Max(OFFER_LIMITS.roomCount.max)
  public roomCount!: number;

  @IsInt()
  @Min(OFFER_LIMITS.guestCount.min)
  @Max(OFFER_LIMITS.guestCount.max)
  public guestCount!: number;

  @IsInt()
  @Min(OFFER_LIMITS.rentPrice.min)
  @Max(OFFER_LIMITS.rentPrice.max)
  public rentPrice!: number;

  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsIn(AMENITIES, { each: true })
  public amenities!: Amenity[];

  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => LocationDto)
  public location!: LocationDto;
}
