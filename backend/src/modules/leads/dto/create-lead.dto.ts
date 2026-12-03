import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateLeadDto {
  @ApiProperty({ example: 'Mariana Souza', description: 'Nome da pessoa de contato' })
  @IsString()
  @IsNotEmpty({ message: 'O nome do contato é obrigatório.' })
  contactName!: string;

  @ApiPropertyOptional({ example: '(34) 99999-0000', description: 'Telefone do contato' })
  @IsOptional()
  @IsString()
  contactPhone?: string;

  @ApiProperty({ example: 'Empresa Exemplo LTDA', description: 'Nome da organização/cliente' })
  @IsString()
  @IsNotEmpty({ message: 'A organização é obrigatória.' })
  organization!: string;

  @ApiProperty({ example: 'Desenvolvimento de sistema web interno', description: 'Necessidade relatada' })
  @IsString()
  @IsNotEmpty({ message: 'A necessidade é obrigatória.' })
  need!: string;

  @ApiProperty({ example: 'Instagram', description: 'Canal de origem do lead' })
  @IsString()
  @IsNotEmpty({ message: 'A origem do lead é obrigatória.' })
  source!: string;

  @ApiProperty({ description: 'ID do usuário que está cadastrando o lead' })
  @IsUUID('4', { message: 'O identificador do criador deve ser um UUID válido.' })
  createdById!: string;

  @ApiPropertyOptional({ description: 'ID do responsável comercial (pode ser definido depois)' })
  @IsOptional()
  @IsUUID('4', { message: 'O identificador do responsável comercial deve ser um UUID válido.' })
  ownerId?: string;
}
