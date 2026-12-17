import { ApiProperty } from '@nestjs/swagger';
import { TechnicalFeasibility } from '@prisma/client';

/** Formato de resposta do recurso Diagnosis, usado na documentação do Swagger. */
export class DiagnosisResponseDto {
  @ApiProperty({ example: '3f2b8c1e-0000-4000-8000-000000000001' })
  id!: string;

  @ApiProperty({ example: '7a1d2e3f-0000-4000-8000-000000000010' })
  leadId!: string;

  @ApiProperty({ example: '1b2c3d4e-0000-4000-8000-000000000100' })
  authorId!: string;

  @ApiProperty({ type: String, nullable: true, example: null })
  situation!: string | null;

  @ApiProperty({ type: String, nullable: true, example: null })
  problem!: string | null;

  @ApiProperty({ type: String, nullable: true, example: null })
  implication!: string | null;

  @ApiProperty({ type: String, nullable: true, example: null })
  attemptedSolutions!: string | null;

  @ApiProperty({ type: String, nullable: true, example: null })
  needPayoff!: string | null;

  @ApiProperty({ type: String, nullable: true, example: null })
  urgency!: string | null;

  @ApiProperty({ enum: TechnicalFeasibility, nullable: true, example: null })
  technicalFeasibility!: TechnicalFeasibility | null;

  @ApiProperty({ type: String, nullable: true, example: null })
  feasibilityJustification!: string | null;

  @ApiProperty({ example: false })
  commercialConfirmed!: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '12000',
    description: 'Decimal(12,2) serializado como string',
  })
  estimatedBudget!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '12000',
    description: 'Decimal(12,2) serializado como string',
  })
  investmentCeiling!: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true, example: null })
  completedAt!: Date | null;

  @ApiProperty({ example: '2026-12-14T14:00:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-12-14T14:00:00.000Z' })
  updatedAt!: Date;
}
