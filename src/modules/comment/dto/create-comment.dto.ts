import { COMMENT_LIMITS, RATING_SETTINGS } from '../../../shared/constants/validation.constant.js';
import { IsInt, IsString, Length, Max, Min } from 'class-validator';

export class CreateCommentDto {
  @IsString()
  @Length(COMMENT_LIMITS.text.minLength, COMMENT_LIMITS.text.maxLength)
  public text!: string;

  @IsInt()
  @Min(RATING_SETTINGS.min)
  @Max(RATING_SETTINGS.max)
  public rating!: number;
}
