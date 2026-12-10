import { Expose, Transform } from 'class-transformer';

export class UserRdo {
  @Expose()
  @Transform(({ obj }) => obj._id.toString())
  public id!: string;

  @Expose()
  public name!: string;

  @Expose()
  public email!: string;

  @Expose()
  @Transform(({value}) => value || '/assets/avatar-max.jpg')
  public avatar!: string;

  @Expose()
  public type!: string;
}
