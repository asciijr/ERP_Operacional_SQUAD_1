import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CreateFunnelStageDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @IsString()
  @MinLength(2)
  @MaxLength(50)
  @Matches(/^[A-Za-z0-9_-]+$/, {
    message: 'key must contain only letters, numbers, "_" or "-"',
  })
  key: string;
}
