import { ApiPropertyOptional } from '@nestjs/swagger';
import { ContractStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';

/** Filtros e paginação de GET /contracts (docs/api-contracts.md, seções 3 e 9). */
export class ListContractsQueryDto {
  @ApiPropertyOptional({ enum: ContractStatus, description: 'Filtra pela situação do contrato' })
  @IsOptional()
  @IsEnum(ContractStatus, { message: 'Status de contrato inválido.' })
  status?: ContractStatus;

  @ApiPropertyOptional({ description: 'Contrato de um lead' })
  @IsOptional()
  @IsUUID('4', { message: 'O leadId deve ser um UUID válido.' })
  leadId?: string;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'A página deve ser um número inteiro.' })
  @Min(1, { message: 'A página deve ser maior ou igual a 1.' })
  page?: number;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'O tamanho da página deve ser um número inteiro.' })
  @Min(1, { message: 'O tamanho da página deve estar entre 1 e 100.' })
  @Max(100, { message: 'O tamanho da página deve estar entre 1 e 100.' })
  pageSize?: number;
}
