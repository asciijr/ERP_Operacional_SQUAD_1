/**
 * Suíte do card #389 · validação do body de PUT /leads/{leadId}/diagnosis.
 * Definida pelo Tech Lead: a implementação deve fazer estes testes passarem sem alterá-los.
 */
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpsertDiagnosisDto } from './upsert-diagnosis.dto';

const AUTHOR_ID = '1b2c3d4e-0000-4000-8000-000000000100';

async function errorsOf(plain: object): Promise<string[]> {
  const errors = await validate(plainToInstance(UpsertDiagnosisDto, plain));
  return errors.map((error) => error.property);
}

const TEXT_FIELDS = [
  'situation',
  'problem',
  'implication',
  'attemptedSolutions',
  'needPayoff',
  'urgency',
  'feasibilityJustification',
] as const;

const MONEY_FIELDS = ['estimatedBudget', 'investmentCeiling'] as const;

describe('UpsertDiagnosisDto', () => {
  it('deve aceitar uma ficha completa', async () => {
    await expect(
      errorsOf({
        authorId: AUTHOR_ID,
        situation: 'Pedidos anotados em papel',
        problem: 'Pedidos se perdem',
        implication: 'Cerca de 10% dos pedidos não são entregues',
        attemptedSolutions: 'Planilha compartilhada',
        needPayoff: 'Pedidos centralizados',
        urgency: 'Até o fim do trimestre',
        technicalFeasibility: 'VIABLE',
        feasibilityJustification: 'Escopo comum',
        commercialConfirmed: true,
        estimatedBudget: 12000.5,
        investmentCeiling: 15000,
      }),
    ).resolves.toEqual([]);
  });

  it('deve aceitar só o autor (preenchimento parcial)', async () => {
    await expect(errorsOf({ authorId: AUTHOR_ID })).resolves.toEqual([]);
  });

  it('deve exigir authorId', async () => {
    await expect(errorsOf({ problem: 'Pedidos se perdem' })).resolves.toEqual(['authorId']);
  });

  it('deve recusar authorId que não seja UUID v4', async () => {
    await expect(errorsOf({ authorId: '123' })).resolves.toEqual(['authorId']);
  });

  describe.each(TEXT_FIELDS)('campo de texto %s', (field) => {
    it('deve aceitar null para limpar o campo', async () => {
      await expect(errorsOf({ authorId: AUTHOR_ID, [field]: null })).resolves.toEqual([]);
    });

    it('deve recusar valor que não seja texto', async () => {
      await expect(errorsOf({ authorId: AUTHOR_ID, [field]: 123 })).resolves.toEqual([field]);
    });

    it('deve recusar texto acima de 2000 caracteres', async () => {
      await expect(errorsOf({ authorId: AUTHOR_ID, [field]: 'a'.repeat(2001) })).resolves.toEqual([
        field,
      ]);
    });
  });

  describe('technicalFeasibility', () => {
    it.each(['VIABLE', 'NOT_VIABLE', 'NEEDS_INVESTIGATION', null])(
      'deve aceitar %p',
      async (technicalFeasibility) => {
        await expect(errorsOf({ authorId: AUTHOR_ID, technicalFeasibility })).resolves.toEqual([]);
      },
    );

    it.each(['viavel', 'MAYBE', ''])('deve recusar %p', async (technicalFeasibility) => {
      await expect(errorsOf({ authorId: AUTHOR_ID, technicalFeasibility })).resolves.toEqual([
        'technicalFeasibility',
      ]);
    });
  });

  describe('commercialConfirmed', () => {
    it.each([true, false])('deve aceitar %p', async (commercialConfirmed) => {
      await expect(errorsOf({ authorId: AUTHOR_ID, commercialConfirmed })).resolves.toEqual([]);
    });

    it.each(['sim', 1, null])('deve recusar %p', async (commercialConfirmed) => {
      await expect(errorsOf({ authorId: AUTHOR_ID, commercialConfirmed })).resolves.toEqual([
        'commercialConfirmed',
      ]);
    });
  });

  describe.each(MONEY_FIELDS)('valor %s', (field) => {
    it.each([0.01, 15000, 15000.5, null])('deve aceitar %p', async (value) => {
      await expect(errorsOf({ authorId: AUTHOR_ID, [field]: value })).resolves.toEqual([]);
    });

    it.each([0, -10, 10.123, '15000'])('deve recusar %p', async (value) => {
      await expect(errorsOf({ authorId: AUTHOR_ID, [field]: value })).resolves.toEqual([field]);
    });

    it('deve recusar valor acima do limite de Decimal(12,2)', async () => {
      await expect(errorsOf({ authorId: AUTHOR_ID, [field]: 10000000000 })).resolves.toEqual([
        field,
      ]);
    });
  });
});
