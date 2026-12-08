import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateContractDto } from './create-contract.dto';

/** Atualização parcial de um contrato em DRAFT: value e/ou driveUrl, com as mesmas regras do cadastro. */
export class UpdateContractDto extends PartialType(
  OmitType(CreateContractDto, ['leadId'] as const),
) {}
