import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID } from 'class-validator';

export class ListLeadsQueryDto {
  @ApiPropertyOptional({ example: 'prospeccao', description: 'Chave da etapa do funil (ADR 0004)' })
  @IsOptional()
  @IsString()
  stageKey?: string;

  @ApiPropertyOptional({ description: 'UUID da etapa do funil' })
  @IsOptional()
  @IsUUID('4', { message: 'O stageId deve ser um UUID válido.' })
  stageId?: string;
}
