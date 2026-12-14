import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsUUID, ValidateIf } from 'class-validator';

// Campos obrigatórios no banco: podem ser omitidos no PATCH, mas null é recusado (400) em vez de virar 500.
const unlessUndefined = (_: object, value: unknown) => value !== undefined;

export class UpdateLeadDto {
  @ApiPropertyOptional({ example: 'Mariana Souza' })
  @ValidateIf(unlessUndefined)
  @IsString()
  @IsNotEmpty({ message: 'O nome do contato não pode ser vazio.' })
  contactName?: string;

  @ApiPropertyOptional({ example: '(34) 99999-0000', nullable: true })
  @IsOptional()
  @IsString()
  contactPhone?: string | null;

  @ApiPropertyOptional({ example: 'Empresa Exemplo LTDA' })
  @ValidateIf(unlessUndefined)
  @IsString()
  @IsNotEmpty({ message: 'A organização não pode ser vazia.' })
  organization?: string;

  @ApiPropertyOptional({ example: 'Automação de processos comerciais' })
  @ValidateIf(unlessUndefined)
  @IsString()
  @IsNotEmpty({ message: 'A necessidade não pode ser vazia.' })
  need?: string;

  @ApiPropertyOptional({ example: 'Indicação' })
  @ValidateIf(unlessUndefined)
  @IsString()
  @IsNotEmpty({ message: 'A origem não pode ser vazia.' })
  source?: string;

  @ApiPropertyOptional({ description: 'ID do responsável comercial', nullable: true })
  @IsOptional()
  @IsUUID('4', { message: 'O identificador do responsável comercial deve ser um UUID válido.' })
  ownerId?: string | null;
}
