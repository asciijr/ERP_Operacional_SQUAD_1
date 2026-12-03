import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export class UpdateLeadDto {
  @ApiPropertyOptional({ example: 'Mariana Souza' })
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'O nome do contato não pode ser vazio.' })
  contactName?: string;

  @ApiPropertyOptional({ example: '(34) 99999-0000' })
  @IsOptional()
  @IsString()
  contactPhone?: string | null;

  @ApiPropertyOptional({ example: 'Empresa Exemplo LTDA' })
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'A organização não pode ser vazia.' })
  organization?: string;

  @ApiPropertyOptional({ example: 'Automação de processos comerciais' })
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'A necessidade não pode ser vazia.' })
  need?: string;

  @ApiPropertyOptional({ example: 'Indicação' })
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'A origem não pode ser vazia.' })
  source?: string;

  @ApiPropertyOptional({ description: 'ID do responsável comercial' })
  @IsOptional()
  @IsUUID('4', { message: 'O identificador do responsável comercial deve ser um UUID válido.' })
  ownerId?: string | null;
}
