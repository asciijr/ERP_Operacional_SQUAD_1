import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsNumber, IsPositive, IsString, IsUrl, IsUUID, Max } from 'class-validator';

// Maior valor que cabe em Decimal(12,2) (schema.prisma, model Contract)
const MAX_CONTRACT_VALUE = 9999999999.99;

/** Regras de `value`, compartilhadas entre cadastro e alteração. */
export const ContractValueRules = () =>
  applyDecorators(
    IsNumber(
      { maxDecimalPlaces: 2, allowNaN: false, allowInfinity: false },
      { message: 'O valor do contrato deve ser um número com até 2 casas decimais.' },
    ),
    IsPositive({ message: 'O valor do contrato deve ser maior que zero.' }),
    Max(MAX_CONTRACT_VALUE, { message: 'O valor do contrato excede o limite permitido.' }),
  );

/** Regras de `driveUrl`, compartilhadas entre cadastro e alteração. */
export const DriveUrlRules = () =>
  applyDecorators(
    Transform(({ value }: { value: unknown }) =>
      typeof value === 'string' ? value.trim() : value,
    ),
    IsString({ message: 'O link do documento no Drive deve ser um texto.' }),
    IsNotEmpty({ message: 'O link do documento no Drive é obrigatório.' }),
    IsUrl({}, { message: 'O link do documento no Drive deve ser uma URL válida.' }),
  );

export class CreateContractDto {
  @ApiProperty({
    example: '7a1d2e3f-0000-4000-8000-000000000010',
    description: 'ID do lead (um contrato por lead; o cliente vem do lead)',
  })
  @IsUUID('4', { message: 'O identificador do lead deve ser um UUID válido.' })
  leadId!: string;

  @ApiProperty({
    example: 15000.5,
    description: 'Valor do contrato, maior que zero e com até 2 casas decimais',
  })
  @ContractValueRules()
  value!: number;

  @ApiProperty({
    example: 'https://drive.exemplo.com/contrato-ficticio',
    description: 'Link do documento do contrato no Google Drive',
  })
  @DriveUrlRules()
  driveUrl!: string;
}
