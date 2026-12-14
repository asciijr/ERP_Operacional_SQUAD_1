import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateContractDto } from './create-contract.dto';
import { ListContractsQueryDto } from './list-contracts-query.dto';
import { UpdateContractDto } from './update-contract.dto';

const LEAD_ID = '7a1d2e3f-0000-4000-8000-000000000010';

async function errorsOf<T extends object>(cls: new () => T, plain: object): Promise<string[]> {
  const errors = await validate(plainToInstance(cls, plain));
  return errors.map((error) => error.property);
}

describe('DTOs de contracts', () => {
  describe('CreateContractDto', () => {
    const valid = { leadId: LEAD_ID, value: 15000.5, driveUrl: 'https://drive.exemplo.com/x' };

    it('deve aceitar um contrato válido', async () => {
      await expect(errorsOf(CreateContractDto, valid)).resolves.toEqual([]);
    });

    it('deve recusar leadId que não seja UUID v4', async () => {
      await expect(errorsOf(CreateContractDto, { ...valid, leadId: '123' })).resolves.toEqual([
        'leadId',
      ]);
    });

    it.each([0, -10, 10.123, '15000'])('deve recusar value %p', async (value) => {
      await expect(errorsOf(CreateContractDto, { ...valid, value })).resolves.toEqual(['value']);
    });

    it('deve recusar value acima do limite de Decimal(12,2)', async () => {
      await expect(errorsOf(CreateContractDto, { ...valid, value: 10000000000 })).resolves.toEqual([
        'value',
      ]);
    });

    it.each(['', '   ', 'nao-e-url'])('deve recusar driveUrl %p', async (driveUrl) => {
      await expect(errorsOf(CreateContractDto, { ...valid, driveUrl })).resolves.toEqual([
        'driveUrl',
      ]);
    });

    it('deve recusar body sem os campos obrigatórios', async () => {
      await expect(errorsOf(CreateContractDto, {})).resolves.toEqual([
        'leadId',
        'value',
        'driveUrl',
      ]);
    });
  });

  describe('UpdateContractDto', () => {
    it('deve aceitar atualização parcial', async () => {
      await expect(errorsOf(UpdateContractDto, { value: 18000 })).resolves.toEqual([]);
    });

    it('deve aplicar as mesmas regras do cadastro aos campos enviados', async () => {
      await expect(
        errorsOf(UpdateContractDto, { value: 0, driveUrl: 'nao-e-url' }),
      ).resolves.toEqual(['value', 'driveUrl']);
    });

    it('não deve declarar leadId (o ValidationPipe recusa o campo)', () => {
      expect(Object.keys(plainToInstance(UpdateContractDto, {}))).not.toContain('leadId');
    });
  });

  describe('ListContractsQueryDto', () => {
    it('deve converter page e pageSize da query para número', () => {
      const query = plainToInstance(ListContractsQueryDto, { page: '2', pageSize: '50' });

      expect(query.page).toBe(2);
      expect(query.pageSize).toBe(50);
    });

    it('deve aceitar filtros válidos', async () => {
      await expect(
        errorsOf(ListContractsQueryDto, { status: 'FINALIZED', leadId: LEAD_ID, page: '1' }),
      ).resolves.toEqual([]);
    });

    it.each([
      [{ status: 'CANCELED' }, 'status'],
      [{ leadId: 'abc' }, 'leadId'],
      [{ page: '0' }, 'page'],
      [{ pageSize: '0' }, 'pageSize'],
      [{ pageSize: '101' }, 'pageSize'],
      [{ page: '1.5' }, 'page'],
    ])('deve recusar a query %p', async (plain, property) => {
      await expect(errorsOf(ListContractsQueryDto, plain)).resolves.toEqual([property]);
    });
  });
});
