import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TechnicalFeasibility } from '@prisma/client';
import {
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

const MAX_TEXT_LENGTH = 2000;
const MAX_MONEY_VALUE = 9999999999.99;

export class UpsertDiagnosisDto {
  @ApiProperty({ example: '1b2c3d4e-0000-4000-8000-000000000100' })
  @IsUUID('4')
  authorId!: string;

  @ApiPropertyOptional({ nullable: true, maxLength: MAX_TEXT_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_TEXT_LENGTH)
  situation?: string | null;

  @ApiPropertyOptional({ nullable: true, maxLength: MAX_TEXT_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_TEXT_LENGTH)
  problem?: string | null;

  @ApiPropertyOptional({ nullable: true, maxLength: MAX_TEXT_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_TEXT_LENGTH)
  implication?: string | null;

  @ApiPropertyOptional({ nullable: true, maxLength: MAX_TEXT_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_TEXT_LENGTH)
  attemptedSolutions?: string | null;

  @ApiPropertyOptional({ nullable: true, maxLength: MAX_TEXT_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_TEXT_LENGTH)
  needPayoff?: string | null;

  @ApiPropertyOptional({ nullable: true, maxLength: MAX_TEXT_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_TEXT_LENGTH)
  urgency?: string | null;

  @ApiPropertyOptional({ enum: TechnicalFeasibility, nullable: true })
  @IsOptional()
  @IsEnum(TechnicalFeasibility)
  technicalFeasibility?: TechnicalFeasibility | null;

  @ApiPropertyOptional({ nullable: true, maxLength: MAX_TEXT_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_TEXT_LENGTH)
  feasibilityJustification?: string | null;

  @ApiPropertyOptional({ example: false })
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  commercialConfirmed?: boolean;

  @ApiPropertyOptional({ nullable: true, example: 12000.5 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(MAX_MONEY_VALUE)
  estimatedBudget?: number | null;

  @ApiPropertyOptional({ nullable: true, example: 15000 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(MAX_MONEY_VALUE)
  investmentCeiling?: number | null;
}
