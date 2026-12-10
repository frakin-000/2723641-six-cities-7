import { Type } from 'class-transformer';
import {
  IsDefined, IsIn, IsObject, Validate, ValidateNested,
  ValidatorConstraint,
} from 'class-validator';
import type { ValidationArguments, ValidatorConstraintInterface } from 'class-validator';
import type { CityName } from '../../../types/city.type.js';
import { CITY_LOCATIONS } from '../../../cli/city.constant.js';
import { LocationDto } from './location.dto.js';

export const CITY_NAMES = [
  'Paris', 'Cologne', 'Brussels', 'Amsterdam', 'Hamburg', 'Dusseldorf',
] as const;

@ValidatorConstraint({name: 'cityCoordinates', async: false})
class CityCoordinatesConstraint implements ValidatorConstraintInterface {
  public validate(value: unknown, args: ValidationArguments): boolean {
    const city = args.object as {name: CityName};
    const expected = CITY_LOCATIONS[city.name];
    if (!expected || typeof value !== 'object' || value === null) {
      return false;
    }
    const location = value as LocationDto;
    return location.latitude === expected.latitude
      && location.longitude === expected.longitude;
  }

  public defaultMessage(): string {
    return 'Координаты города должны соответствовать выбранному городу';
  }
}

export class CityDto {
  @IsIn(CITY_NAMES)
  public name!: CityName;

  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Validate(CityCoordinatesConstraint)
  @Type(() => LocationDto)
  public location!: LocationDto;
}
