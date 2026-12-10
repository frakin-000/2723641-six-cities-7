import { Type } from 'class-transformer';

import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsBoolean,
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

import { CityDto } from './city.dto.js';
import { LocationDto } from './location.dto.js';

import { AMENITIES, HOUSING_TYPES } from './create-offer.dto.js';

export class UpdateOfferDto {
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @Length(10, 100)
  public title?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @Length(20, 1024)
  public description?: string;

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
  @ArrayMinSize(6)
  @ArrayMaxSize(6)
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
  @Min(1)
  @Max(8)
  public roomCount?: number;

  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(10)
  public guestCount?: number;

  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(100)
  @Max(100000)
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
