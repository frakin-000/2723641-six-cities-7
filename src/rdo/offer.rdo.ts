import { Expose, Type } from 'class-transformer';

import { OfferSummaryRdo } from './offer-summary.rdo.js';
import { UserRdo } from './user.rdo.js';

export class OfferRdo extends OfferSummaryRdo {
  @Expose()
  public description!: string;

  @Expose()
  public images!: string[];

  @Expose()
  public roomCount!: number;

  @Expose()
  public guestCount!: number;

  @Expose()
  public amenities!: string[];

  @Expose()
  @Type(() => UserRdo)
  public author!: UserRdo;

  @Expose()
  public location!: object;
}
