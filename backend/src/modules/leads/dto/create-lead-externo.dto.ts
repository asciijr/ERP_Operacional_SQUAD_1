import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateLeadExternoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  @Transform(trim)
  contactName: string;

  @IsOptional()
  @IsString()
  @Matches(/^\+?\d{10,15}$/, {
    message: 'contactPhone deve conter de 10 a 15 d�gitos',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.replace(/[\s()-]/g, '') : value))
  contactPhone?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  @Transform(trim)
  organization: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  @Transform(trim)
  need: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(trim)
  source?: string;
}
