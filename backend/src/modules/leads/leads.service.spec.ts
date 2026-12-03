import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Client, ClientStatus, FunnelStage, Lead } from '@prisma/client';
import { ClientsService } from '../clients/clients.service';
import { LeadsRepository } from './leads.repository';
import { LeadsService } from './leads.service';

const stage = (key: string, name: string, position: number): FunnelStage => ({
  id: `id-${key}`,
  key,
  name,
  position,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
});

const mockClient: Client = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Empresa Exemplo LTDA',
  cnpj: null,
  segment: null,
  status: ClientStatus.ACTIVE,
  notes: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

const mockLead: Lead = {
  id: '22222222-2222-4222-8222-222222222222',
  clientId: mockClient.id,
  stageId: 'id-prospeccao',
  createdById: '33333333-3333-4333-8333-333333333333',
  ownerId: null,
  contactName: 'Mariana Souza',
  contactPhone: '(34) 99999-0000',
  organization: 'Empresa Exemplo LTDA',
  need: 'Sistema web interno',
  source: 'Instagram',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

describe('LeadsService', () => {
  const buildService = () => {
    const repository = {
      findFunnelStagesOrderedByPosition: jest.fn(),
      findInitialFunnelStage: jest.fn(),
      createWithInitialHistory: jest.fn(),
      findMany: jest.fn(),
      findById: jest.fn(),
      update: jest.fn(),
    };
    const clientsService = {
      findOrCreateByName: jest.fn(),
    };

    return { repository, clientsService };
  };

  describe('listFunnelStages', () => {
    it('retorna as etapas na ordem entregue pelo repository', async () => {
      const stages = [
        stage('prospeccao', 'Prospecção', 1),
        stage('diagnostico', 'Reunião/Diagnóstico', 2),
      ];
      const { repository, clientsService } = buildService();
      repository.findFunnelStagesOrderedByPosition.mockResolvedValue(stages);

      const moduleRef = await Test.createTestingModule({
        providers: [
          LeadsService,
          { provide: LeadsRepository, useValue: repository },
          { provide: ClientsService, useValue: clientsService },
        ],
      }).compile();

      await expect(moduleRef.get(LeadsService).listFunnelStages()).resolves.toEqual(stages);
      expect(repository.findFunnelStagesOrderedByPosition).toHaveBeenCalledTimes(1);
    });
  });

  describe('create (RF01 a RF03, RN01)', () => {
    const validInput = {
      contactName: 'Mariana Souza',
      contactPhone: '(34) 99999-0000',
      organization: 'Empresa Exemplo LTDA',
      need: 'Sistema web interno',
      source: 'Instagram',
      createdById: '33333333-3333-4333-8333-333333333333',
    };

    it('permite cadastro por MARKETING, associa cliente e posiciona na primeira etapa', async () => {
      const { repository, clientsService } = buildService();
      const firstStage = stage('prospeccao', 'Prospecção', 1);
      repository.findInitialFunnelStage.mockResolvedValue(firstStage);
      clientsService.findOrCreateByName.mockResolvedValue(mockClient);
      repository.createWithInitialHistory.mockResolvedValue(mockLead);

      const moduleRef = await Test.createTestingModule({
        providers: [
          LeadsService,
          { provide: LeadsRepository, useValue: repository },
          { provide: ClientsService, useValue: clientsService },
        ],
      }).compile();

      const result = await moduleRef.get(LeadsService).create(validInput, 'MARKETING');

      expect(result).toEqual(mockLead);
      expect(clientsService.findOrCreateByName).toHaveBeenCalledWith('Empresa Exemplo LTDA');
      expect(repository.createWithInitialHistory).toHaveBeenCalledWith(
        expect.objectContaining({
          clientId: mockClient.id,
          stageId: firstStage.id,
          contactName: 'Mariana Souza',
        }),
      );
    });

    it('permite cadastro por COMERCIAL', async () => {
      const { repository, clientsService } = buildService();
      repository.findInitialFunnelStage.mockResolvedValue(stage('prospeccao', 'Prospecção', 1));
      clientsService.findOrCreateByName.mockResolvedValue(mockClient);
      repository.createWithInitialHistory.mockResolvedValue(mockLead);

      const moduleRef = await Test.createTestingModule({
        providers: [
          LeadsService,
          { provide: LeadsRepository, useValue: repository },
          { provide: ClientsService, useValue: clientsService },
        ],
      }).compile();

      await expect(
        moduleRef.get(LeadsService).create(validInput, 'COMERCIAL'),
      ).resolves.toEqual(mockLead);
    });

    it('bloqueia cadastro quando o perfil não é MARKETING nem COMERCIAL (RN01)', async () => {
      const { repository, clientsService } = buildService();

      const moduleRef = await Test.createTestingModule({
        providers: [
          LeadsService,
          { provide: LeadsRepository, useValue: repository },
          { provide: ClientsService, useValue: clientsService },
        ],
      }).compile();

      await expect(
        moduleRef.get(LeadsService).create(validInput, 'DESENVOLVEDOR'),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(repository.findInitialFunnelStage).not.toHaveBeenCalled();
    });

    it('rejeita cadastro sem campos obrigatórios antes de consultar o banco', async () => {
      const { repository, clientsService } = buildService();

      const moduleRef = await Test.createTestingModule({
        providers: [
          LeadsService,
          { provide: LeadsRepository, useValue: repository },
          { provide: ClientsService, useValue: clientsService },
        ],
      }).compile();

      await expect(
        moduleRef.get(LeadsService).create({ ...validInput, contactName: '   ' }, 'MARKETING'),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(repository.findInitialFunnelStage).not.toHaveBeenCalled();
    });
  });

  describe('findAll, findOne e update', () => {
    it('lista leads filtrando por etapa', async () => {
      const { repository, clientsService } = buildService();
      repository.findMany.mockResolvedValue([mockLead]);

      const moduleRef = await Test.createTestingModule({
        providers: [
          LeadsService,
          { provide: LeadsRepository, useValue: repository },
          { provide: ClientsService, useValue: clientsService },
        ],
      }).compile();

      await expect(
        moduleRef.get(LeadsService).findAll({ stageKey: 'prospeccao' }),
      ).resolves.toEqual([mockLead]);
      expect(repository.findMany).toHaveBeenCalledWith({
        stageKey: 'prospeccao',
        stageId: undefined,
      });
    });

    it('lança NotFoundException ao consultar lead inexistente', async () => {
      const { repository, clientsService } = buildService();
      repository.findById.mockResolvedValue(null);

      const moduleRef = await Test.createTestingModule({
        providers: [
          LeadsService,
          { provide: LeadsRepository, useValue: repository },
          { provide: ClientsService, useValue: clientsService },
        ],
      }).compile();

      await expect(
        moduleRef.get(LeadsService).findOne('99999999-9999-4999-8999-999999999999'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('complementa dados do lead existente', async () => {
      const { repository, clientsService } = buildService();
      const updated = { ...mockLead, need: 'Nova necessidade detalhada' };
      repository.findById.mockResolvedValue(mockLead);
      repository.update.mockResolvedValue(updated);

      const moduleRef = await Test.createTestingModule({
        providers: [
          LeadsService,
          { provide: LeadsRepository, useValue: repository },
          { provide: ClientsService, useValue: clientsService },
        ],
      }).compile();

      await expect(
        moduleRef.get(LeadsService).update(mockLead.id, { need: 'Nova necessidade detalhada' }),
      ).resolves.toEqual(updated);
    });
  });
});
