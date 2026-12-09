import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { FinalizeContractDto } from './finalize-contract.dto';

describe('FinalizeContractDto', () => {
  it('deve aceitar o UUID v4 de quem finaliza o contrato', async () => {
    const dto = plainToInstance(FinalizeContractDto, {
      finalizedById: '1b2c3d4e-0000-4000-8000-000000000100',
    });

    await expect(validate(dto)).resolves.toEqual([]);
  });

  it.each([{}, { finalizedById: '' }, { finalizedById: '123' }])(
    'deve recusar finalizedById ausente ou inválido: %p',
    async (plain) => {
      const errors = await validate(plainToInstance(FinalizeContractDto, plain));

      expect(errors.map((error) => error.property)).toEqual(['finalizedById']);
    },
  );
});
