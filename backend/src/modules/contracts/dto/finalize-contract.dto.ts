import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class FinalizeContractDto {
  @ApiProperty({
    example: '1b2c3d4e-0000-4000-8000-000000000100',
    description:
      'ID do usuário que formaliza o contrato. Provisório: passa a vir do JWT do Squad 2 (ADR 001)',
  })
  @IsUUID('4', { message: 'O identificador de quem finaliza o contrato deve ser um UUID válido.' })
  finalizedById!: string;
}
