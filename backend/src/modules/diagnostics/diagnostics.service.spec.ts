/**
 * Suíte do card #389 · Ficha de diagnóstico (SPIN) e orçamento (RF08, RF11).
 * Definida pelo Tech Lead: a implementação deve fazer estes testes passarem sem alterá-los.
 *
 * Campos do model `Diagnosis` esperados pela suíte (mudança no schema.prisma, com migration):
 *
 *   enum TechnicalFeasibility { VIABLE  NOT_VIABLE  NEEDS_INVESTIGATION }
 *
 *   situation                String?                 situação atual (S do SPIN, opcional)
 *   problem                  String?                 problema principal
 *   implication              String?                 impacto no negócio
 *   attemptedSolutions       String?                 soluções já tentadas        @map("attempted_solutions")
 *   needPayoff               String?                 resultado esperado          @map("need_payoff")
 *   urgency                  String?                 urgência / prazo
 *   technicalFeasibility     TechnicalFeasibility?   viabilidade                 @map("technical_feasibility")
 *   feasibilityJustification String?                 justificativa da viabilidade @map("feasibility_justification")
 *   commercialConfirmed      Boolean @default(false) confirmação comercial       @map("commercial_confirmed")
 *   estimatedBudget          Decimal? @db.Decimal(12, 2)  orçamento estimado     @map("estimated_budget")
 *   investmentCeiling        Decimal? @db.Decimal(12, 2)  teto de investimento   @map("investment_ceiling")
 *
 * Interface do DiagnosticsRepository usada pela suíte (interno ao módulo):
 *   findByLeadId(leadId): Promise<Diagnosis | null>
 *   create(data: Prisma.DiagnosisUncheckedCreateInput): Promise<Diagnosis>
 *   updateOpen(leadId, data: Prisma.DiagnosisUncheckedUpdateManyInput): Promise<number>
 *     -> altera só se completedAt for null; devolve quantas linhas mudaram (0 = ficha concluída no meio do caminho)
 */
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Diagnosis, Prisma, TechnicalFeasibility } from '@prisma/client';
import { DiagnosticsRepository } from './diagnostics.repository';
import { DiagnosticsService } from './diagnostics.service';

const DIAGNOSIS_ID = '5c9e1a2b-0000-4000-8000-000000000001';
const LEAD_ID = '7a1d2e3f-0000-4000-8000-000000000010';
const AUTHOR_ID = '1b2c3d4e-0000-4000-8000-000000000100';
const OTHER_USER_ID = '1b2c3d4e-0000-4000-8000-000000000200';

/** Ficha vazia, recém-criada. */
function buildDiagnosis(overrides: Partial<Diagnosis> = {}): Diagnosis {
  return {
    id: DIAGNOSIS_ID,
    leadId: LEAD_ID,
    authorId: AUTHOR_ID,
    situation: null,
    problem: null,
    implication: null,
    attemptedSolutions: null,
    needPayoff: null,
    urgency: null,
    technicalFeasibility: null,
    feasibilityJustification: null,
    commercialConfirmed: false,
    estimatedBudget: null,
    investmentCeiling: null,
    completedAt: null,
    createdAt: new Date('2026-12-14T13:00:00.000Z'),
    updatedAt: new Date('2026-12-14T13:00:00.000Z'),
    ...overrides,
  };
}

/** Ficha com todos os campos exigidos para concluir (dados fictícios). */
function buildFilledDiagnosis(overrides: Partial<Diagnosis> = {}): Diagnosis {
  return buildDiagnosis({
    problem: 'Pedidos anotados em papel se perdem',
    implication: 'Cerca de 10% dos pedidos semanais não são entregues',
    attemptedSolutions: 'Planilha compartilhada, abandonada em 2 meses',
    needPayoff: 'Pedidos centralizados e rastreáveis',
    urgency: 'Até o fim do próximo trimestre',
    technicalFeasibility: TechnicalFeasibility.VIABLE,
    feasibilityJustification: 'Escopo comum, já atendido em outros projetos',
    commercialConfirmed: true,
    estimatedBudget: new Prisma.Decimal('12000'),
    investmentCeiling: new Prisma.Decimal('15000'),
    ...overrides,
  });
}

function prismaError(code: string, fieldName?: string): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Prisma error', {
    code,
    clientVersion: 'test',
    meta: fieldName ? { field_name: fieldName } : undefined,
  });
}

describe('DiagnosticsService', () => {
  let service: DiagnosticsService;
  let repository: jest.Mocked<
    Pick<DiagnosticsRepository, 'findByLeadId' | 'create' | 'updateOpen'>
  >;

  beforeEach(() => {
    repository = {
      findByLeadId: jest.fn(),
      create: jest.fn(),
      updateOpen: jest.fn(),
    };
    service = new DiagnosticsService(repository as unknown as DiagnosticsRepository);
  });

  describe('findByLeadId', () => {
    it('deve retornar a ficha do lead', async () => {
      const diagnosis = buildDiagnosis();
      repository.findByLeadId.mockResolvedValue(diagnosis);

      await expect(service.findByLeadId(LEAD_ID)).resolves.toBe(diagnosis);
      expect(repository.findByLeadId).toHaveBeenCalledWith(LEAD_ID);
    });

    it('deve lançar NotFoundException quando o lead não tiver ficha', async () => {
      repository.findByLeadId.mockResolvedValue(null);

      await expect(service.findByLeadId(LEAD_ID)).rejects.toThrow(NotFoundException);
    });
  });

  describe('upsert · criação', () => {
    beforeEach(() => {
      repository.findByLeadId.mockResolvedValue(null);
    });

    it('deve criar a ficha com o autor e os campos enviados, sinalizando created = true', async () => {
      const created = buildDiagnosis({ problem: 'Pedidos se perdem' });
      repository.create.mockResolvedValue(created);

      const result = await service.upsert(LEAD_ID, {
        authorId: AUTHOR_ID,
        problem: 'Pedidos se perdem',
      });

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          leadId: LEAD_ID,
          authorId: AUTHOR_ID,
          problem: 'Pedidos se perdem',
        }),
      );
      expect(result).toEqual({ diagnosis: created, created: true });
    });

    it('deve permitir criar a ficha só com o autor (preenchimento aos poucos)', async () => {
      repository.create.mockResolvedValue(buildDiagnosis());

      await expect(service.upsert(LEAD_ID, { authorId: AUTHOR_ID })).resolves.toMatchObject({
        created: true,
      });
      expect(repository.create).toHaveBeenCalledWith({ leadId: LEAD_ID, authorId: AUTHOR_ID });
    });

    it('deve remover espaços das pontas e gravar texto vazio como null', async () => {
      repository.create.mockResolvedValue(buildDiagnosis());

      await service.upsert(LEAD_ID, {
        authorId: AUTHOR_ID,
        problem: '  Pedidos se perdem  ',
        urgency: '   ',
      });

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ problem: 'Pedidos se perdem', urgency: null }),
      );
    });

    it('deve lançar NotFoundException quando o lead não existir', async () => {
      repository.create.mockRejectedValue(prismaError('P2003', 'diagnoses_lead_id_fkey (index)'));

      await expect(service.upsert(LEAD_ID, { authorId: AUTHOR_ID })).rejects.toThrow(
        NotFoundException,
      );
    });

    it('deve lançar BadRequestException quando o autor não existir', async () => {
      repository.create.mockRejectedValue(prismaError('P2003', 'diagnoses_author_id_fkey (index)'));

      await expect(service.upsert(LEAD_ID, { authorId: AUTHOR_ID })).rejects.toThrow(
        BadRequestException,
      );
    });

    it('deve repassar erros inesperados do banco', async () => {
      const unexpected = new Error('falha de conexão');
      repository.create.mockRejectedValue(unexpected);

      await expect(service.upsert(LEAD_ID, { authorId: AUTHOR_ID })).rejects.toBe(unexpected);
    });
  });

  describe('upsert · atualização', () => {
    it('deve atualizar só os campos enviados, sem trocar o autor, sinalizando created = false', async () => {
      const current = buildDiagnosis({ problem: 'Pedidos se perdem' });
      const updated = buildDiagnosis({ problem: 'Pedidos se perdem', urgency: 'Até março' });
      repository.findByLeadId.mockResolvedValueOnce(current).mockResolvedValueOnce(updated);
      repository.updateOpen.mockResolvedValue(1);

      const result = await service.upsert(LEAD_ID, {
        authorId: OTHER_USER_ID,
        urgency: 'Até março',
      });

      expect(repository.updateOpen).toHaveBeenCalledWith(LEAD_ID, { urgency: 'Até março' });
      expect(repository.create).not.toHaveBeenCalled();
      expect(result).toEqual({ diagnosis: updated, created: false });
    });

    it('deve limpar um campo quando ele vier como null', async () => {
      repository.findByLeadId.mockResolvedValue(buildDiagnosis({ urgency: 'Até março' }));
      repository.updateOpen.mockResolvedValue(1);

      await service.upsert(LEAD_ID, { authorId: AUTHOR_ID, urgency: null });

      expect(repository.updateOpen).toHaveBeenCalledWith(LEAD_ID, { urgency: null });
    });

    it('deve devolver a ficha sem gravar quando nenhum campo da ficha vier no body', async () => {
      const current = buildDiagnosis();
      repository.findByLeadId.mockResolvedValue(current);

      await expect(service.upsert(LEAD_ID, { authorId: AUTHOR_ID })).resolves.toEqual({
        diagnosis: current,
        created: false,
      });
      expect(repository.updateOpen).not.toHaveBeenCalled();
    });

    it('deve lançar ConflictException ao alterar uma ficha concluída', async () => {
      repository.findByLeadId.mockResolvedValue(
        buildFilledDiagnosis({ completedAt: new Date('2026-12-14T15:00:00.000Z') }),
      );

      await expect(
        service.upsert(LEAD_ID, { authorId: AUTHOR_ID, urgency: 'Até março' }),
      ).rejects.toThrow(ConflictException);
      expect(repository.updateOpen).not.toHaveBeenCalled();
    });

    it('deve lançar ConflictException quando a ficha for concluída durante a alteração', async () => {
      repository.findByLeadId.mockResolvedValue(buildDiagnosis());
      repository.updateOpen.mockResolvedValue(0);

      await expect(
        service.upsert(LEAD_ID, { authorId: AUTHOR_ID, urgency: 'Até março' }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('upsert · orçamento (RF11)', () => {
    it('deve aceitar teto de investimento igual ao orçamento estimado', async () => {
      repository.findByLeadId.mockResolvedValue(null);
      repository.create.mockResolvedValue(buildDiagnosis());

      await expect(
        service.upsert(LEAD_ID, {
          authorId: AUTHOR_ID,
          estimatedBudget: 15000,
          investmentCeiling: 15000,
        }),
      ).resolves.toMatchObject({ created: true });
    });

    it('deve lançar BadRequestException quando o teto for menor que o orçamento estimado', async () => {
      repository.findByLeadId.mockResolvedValue(null);

      await expect(
        service.upsert(LEAD_ID, {
          authorId: AUTHOR_ID,
          estimatedBudget: 15000,
          investmentCeiling: 12000,
        }),
      ).rejects.toThrow(BadRequestException);
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('deve comparar com o valor já gravado quando só um dos dois campos vier no body', async () => {
      repository.findByLeadId.mockResolvedValue(
        buildDiagnosis({ estimatedBudget: new Prisma.Decimal('15000') }),
      );

      await expect(
        service.upsert(LEAD_ID, { authorId: AUTHOR_ID, investmentCeiling: 12000 }),
      ).rejects.toThrow(BadRequestException);
      expect(repository.updateOpen).not.toHaveBeenCalled();
    });
  });

  describe('complete', () => {
    it('deve concluir a ficha completa registrando completedAt', async () => {
      const filled = buildFilledDiagnosis();
      const completed = buildFilledDiagnosis({ completedAt: new Date() });
      repository.findByLeadId.mockResolvedValueOnce(filled).mockResolvedValueOnce(completed);
      repository.updateOpen.mockResolvedValue(1);

      await expect(service.complete(LEAD_ID)).resolves.toBe(completed);
      expect(repository.updateOpen).toHaveBeenCalledWith(LEAD_ID, {
        completedAt: expect.any(Date),
      });
    });

    it.each([TechnicalFeasibility.NOT_VIABLE, TechnicalFeasibility.NEEDS_INVESTIGATION])(
      'deve concluir também com viabilidade %s (o bloqueio de avanço é do card #392)',
      async (value) => {
        repository.findByLeadId.mockResolvedValue(
          buildFilledDiagnosis({ technicalFeasibility: value }),
        );
        repository.updateOpen.mockResolvedValue(1);

        await expect(service.complete(LEAD_ID)).resolves.toBeDefined();
      },
    );

    it('deve permitir concluir sem a situação atual (campo opcional)', async () => {
      repository.findByLeadId.mockResolvedValue(buildFilledDiagnosis({ situation: null }));
      repository.updateOpen.mockResolvedValue(1);

      await expect(service.complete(LEAD_ID)).resolves.toBeDefined();
    });

    it('deve lançar BadRequestException listando todos os campos que faltam', async () => {
      repository.findByLeadId.mockResolvedValue(buildDiagnosis());

      const error = await service.complete(LEAD_ID).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(BadRequestException);
      const message = (error as BadRequestException).message;
      for (const field of [
        'problem',
        'implication',
        'attemptedSolutions',
        'needPayoff',
        'urgency',
        'technicalFeasibility',
        'feasibilityJustification',
        'commercialConfirmed',
        'estimatedBudget',
        'investmentCeiling',
      ]) {
        expect(message).toContain(field);
      }
      expect(message).not.toContain('situation');
      expect(repository.updateOpen).not.toHaveBeenCalled();
    });

    it('deve exigir a confirmação comercial', async () => {
      repository.findByLeadId.mockResolvedValue(
        buildFilledDiagnosis({ commercialConfirmed: false }),
      );

      await expect(service.complete(LEAD_ID)).rejects.toThrow(/commercialConfirmed/);
    });

    it('deve lançar NotFoundException quando o lead não tiver ficha', async () => {
      repository.findByLeadId.mockResolvedValue(null);

      await expect(service.complete(LEAD_ID)).rejects.toThrow(NotFoundException);
    });

    it('deve lançar ConflictException quando a ficha já estiver concluída', async () => {
      repository.findByLeadId.mockResolvedValue(buildFilledDiagnosis({ completedAt: new Date() }));

      await expect(service.complete(LEAD_ID)).rejects.toThrow(ConflictException);
      expect(repository.updateOpen).not.toHaveBeenCalled();
    });

    it('deve lançar ConflictException quando outra requisição concluir a ficha antes', async () => {
      repository.findByLeadId.mockResolvedValue(buildFilledDiagnosis());
      repository.updateOpen.mockResolvedValue(0);

      await expect(service.complete(LEAD_ID)).rejects.toThrow(ConflictException);
    });
  });

  describe('isComplete (usado pelo bloqueio de avanço, card #392)', () => {
    it('deve retornar true quando a ficha estiver concluída', async () => {
      repository.findByLeadId.mockResolvedValue(buildFilledDiagnosis({ completedAt: new Date() }));

      await expect(service.isComplete(LEAD_ID)).resolves.toBe(true);
    });

    it('deve retornar false quando a ficha existir mas não estiver concluída', async () => {
      repository.findByLeadId.mockResolvedValue(buildFilledDiagnosis());

      await expect(service.isComplete(LEAD_ID)).resolves.toBe(false);
    });

    it('deve retornar false quando o lead não tiver ficha', async () => {
      repository.findByLeadId.mockResolvedValue(null);

      await expect(service.isComplete(LEAD_ID)).resolves.toBe(false);
    });
  });
});
