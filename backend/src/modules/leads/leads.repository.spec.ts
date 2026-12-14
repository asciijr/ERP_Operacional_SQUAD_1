import { PrismaService } from '../../shared/database/prisma.service';
import { LeadsRepository } from './leads.repository';

describe('LeadsRepository', () => {
  it('busca etapas ordenadas por position crescente', async () => {
    const findMany = jest.fn().mockResolvedValue([]);
    const prisma = { funnelStage: { findMany } } as unknown as PrismaService;

    await new LeadsRepository(prisma).findFunnelStagesOrderedByPosition();

    expect(findMany).toHaveBeenCalledWith({ orderBy: { position: 'asc' } });
  });

  it('grava o lead e o LeadStageHistory inicial com fromStageId null dentro de $transaction', async () => {
    const createdLead = {
      id: '22222222-2222-4222-8222-222222222222',
      clientId: '11111111-1111-4111-8111-111111111111',
      stageId: 'id-prospeccao',
      createdById: '33333333-3333-4333-8333-333333333333',
      ownerId: null,
      contactName: 'Mariana Souza',
      contactPhone: '(34) 99999-0000',
      organization: 'Empresa Exemplo LTDA',
      need: 'Sistema web interno',
      source: 'Instagram',
    };

    const tx = {
      lead: { create: jest.fn().mockResolvedValue(createdLead) },
      leadStageHistory: { create: jest.fn().mockResolvedValue({ id: 'history-1' }) },
    };
    const prisma = {
      $transaction: jest.fn((callback: (client: typeof tx) => unknown) => callback(tx)),
    } as unknown as PrismaService;

    const resolveClientId = jest
      .fn()
      .mockResolvedValue('11111111-1111-4111-8111-111111111111');

    const result = await new LeadsRepository(prisma).createWithInitialHistory({
      resolveClientId,
      stageId: 'id-prospeccao',
      createdById: '33333333-3333-4333-8333-333333333333',
      contactName: 'Mariana Souza',
      contactPhone: '(34) 99999-0000',
      organization: 'Empresa Exemplo LTDA',
      need: 'Sistema web interno',
      source: 'Instagram',
    });

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(resolveClientId).toHaveBeenCalledWith(tx);
    expect(tx.lead.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          clientId: '11111111-1111-4111-8111-111111111111',
          stageId: 'id-prospeccao',
          createdById: '33333333-3333-4333-8333-333333333333',
        }),
        include: expect.objectContaining({
          owner: { select: { id: true, name: true } },
          createdBy: { select: { id: true, name: true } },
        }),
      }),
    );
    expect(tx.leadStageHistory.create).toHaveBeenCalledWith({
      data: {
        leadId: createdLead.id,
        fromStageId: null,
        toStageId: 'id-prospeccao',
        changedById: '33333333-3333-4333-8333-333333333333',
      },
    });
    expect(result).toEqual(createdLead);
  });
});
