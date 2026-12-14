import { ApiPropertyOptional } from '@nestjs/swagger';
import { ValidateIf } from 'class-validator';
import { ContractValueRules, DriveUrlRules } from './create-contract.dto';

// Campos podem ser omitidos, mas null é recusado (400): value e driveUrl são obrigatórios no banco.
const unlessUndefined = (_: object, value: unknown) => value !== undefined;

/** Atualização parcial de um contrato em DRAFT: value e/ou driveUrl, com as mesmas regras do cadastro. */
export class UpdateContractDto {
  @ApiPropertyOptional({
    example: 18000,
    description: 'Valor do contrato, maior que zero e com até 2 casas decimais',
  })
  @ValidateIf(unlessUndefined)
  @ContractValueRules()
  value?: number;

  @ApiPropertyOptional({
    example: 'https://drive.exemplo.com/contrato-ficticio-v2',
    description: 'Link do documento do contrato no Google Drive',
  })
  @ValidateIf(unlessUndefined)
  @DriveUrlRules()
  driveUrl?: string;
}
