import { ApiProperty } from '@nestjs/swagger';
import { ContractStatus } from '@prisma/client';

/** Formato de resposta do recurso Contract, usado só na documentação do Swagger. */
export class ContractResponseDto {
  @ApiProperty({ example: '3f2b8c1e-0000-4000-8000-000000000001' })
  id!: string;

  @ApiProperty({ example: '7a1d2e3f-0000-4000-8000-000000000010' })
  leadId!: string;

  @ApiProperty({ example: '15000.5', description: 'Decimal(12,2) serializado como string' })
  value!: string;

  @ApiProperty({ example: 'https://drive.exemplo.com/contrato-ficticio' })
  driveUrl!: string;

  @ApiProperty({ enum: ContractStatus, example: ContractStatus.DRAFT })
  status!: ContractStatus;

  @ApiProperty({ type: String, nullable: true, example: null })
  finalizedById!: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true, example: null })
  finalizedAt!: Date | null;

  @ApiProperty({ example: '2026-12-07T13:45:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-12-07T13:45:00.000Z' })
  updatedAt!: Date;
}

export class ContractsPageResponseDto {
  @ApiProperty({ type: [ContractResponseDto] })
  data!: ContractResponseDto[];

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  pageSize!: number;

  @ApiProperty({ example: 1 })
  total!: number;
}
