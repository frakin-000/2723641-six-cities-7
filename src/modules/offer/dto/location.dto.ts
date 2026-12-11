import { LOCATION_LIMITS } from '../../../shared/constants/validation.constant.js';
import { IsNumber, Max, Min } from 'class-validator';

export class LocationDto {
  @IsNumber()
  @Min(LOCATION_LIMITS.latitude.min)
  @Max(LOCATION_LIMITS.latitude.max)
  public latitude!: number;

  @IsNumber()
  @Min(LOCATION_LIMITS.longitude.min)
  @Max(LOCATION_LIMITS.longitude.max)
  public longitude!: number;
}
