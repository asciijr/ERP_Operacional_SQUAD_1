import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Contract, ContractStatus, Prisma } from '@prisma/client';
import { ContractsRepository } from './contracts.repository';
import { ContractsService } from './contracts.service';

const CONTRACT_ID = '3f2b8c1e-0000-4000-8000-000000000001';
const LEAD_ID = '7a1d2e3f-0000-4000-8000-000000000010';

function buildContract(overrides: Partial<Contract> = {}): Contract {
  return {
    id: CONTRACT_ID,
    leadId: LEAD_ID,
    value: new Prisma.Decimal('15000'),
    driveUrl: 'https://drive.exemplo.com/contrato-ficticio',
    status: ContractStatus.DRAFT,
    finalizedById: null,
    finalizedAt: null,
    createdAt: new Date('2026-12-07T13:45:00.000Z'),
    updatedAt: new Date('2026-12-07T13:45:00.000Z'),
    ...overrides,
  };
}

function prismaError(code: string): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Prisma error', {
    code,
    clientVersion: 'test',
  });
}

describe('ContractsService', () => {
  let service: ContractsService;
  let repository: jest.Mocked<
    Pick<ContractsRepository, 'create' | 'findById' | 'findManyAndCount' | 'updateDraft'>
  >;

  beforeEach(() => {
    repository = {
      create: jest.fn(),
      findById: jest.fn(),
      findManyAndCount: jest.fn(),
      updateDraft: jest.fn(),
    };
    service = new ContractsService(repository as unknown as ContractsRepository);
  });

  describe('create', () => {
    it('deve criar o contrato em DRAFT com o link do Drive sem espaços nas pontas', async () => {
      const created = buildContract();
      repository.create.mockResolvedValue(created);

      const result = await service.create({
        leadId: LEAD_ID,
        value: 15000,
        driveUrl: '  https://drive.exemplo.com/contrato-ficticio  ',
      });

      expect(repository.create).toHaveBeenCalledWith({
        leadId: LEAD_ID,
        value: 15000,
        driveUrl: 'https://drive.exemplo.com/contrato-ficticio',
      });
      expect(result).toBe(created);
      expect(result.status).toBe(ContractStatus.DRAFT);
    });

    it('deve lançar ConflictException quando o lead já tiver contrato', async () => {
      repository.create.mockRejectedValue(prismaError('P2002'));

      await expect(
        service.create({ leadId: LEAD_ID, value: 15000, driveUrl: 'https://drive.exemplo.com/x' }),
      ).rejects.toThrow(ConflictException);
    });

    it('deve lançar BadRequestException quando o lead informado não existir', async () => {
      repository.create.mockRejectedValue(prismaError('P2003'));

      await expect(
        service.create({ leadId: LEAD_ID, value: 15000, driveUrl: 'https://drive.exemplo.com/x' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('deve repassar erros inesperados do banco', async () => {
      const unexpected = new Error('falha de conexão');
      repository.create.mockRejectedValue(unexpected);

      await expect(
        service.create({ leadId: LEAD_ID, value: 15000, driveUrl: 'https://drive.exemplo.com/x' }),
      ).rejects.toBe(unexpected);
    });
  });

  describe('findById', () => {
    it('deve retornar o contrato quando existir', async () => {
      const contract = buildContract();
      repository.findById.mockResolvedValue(contract);

      await expect(service.findById(CONTRACT_ID)).resolves.toBe(contract);
      expect(repository.findById).toHaveBeenCalledWith(CONTRACT_ID);
    });

    it('deve lançar NotFoundException quando o contrato não existir', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.findById(CONTRACT_ID)).rejects.toThrow(NotFoundException);
    });
  });

  describe('findAll', () => {
    it('deve aplicar page 1 e pageSize 20 por padrão', async () => {
      const contracts = [buildContract()];
      repository.findManyAndCount.mockResolvedValue([contracts, 1]);

      const result = await service.findAll({});

      expect(repository.findManyAndCount).toHaveBeenCalledWith({}, 0, 20);
      expect(result).toEqual({ data: contracts, page: 1, pageSize: 20, total: 1 });
    });

    it('deve aplicar filtros e calcular o deslocamento da página', async () => {
      repository.findManyAndCount.mockResolvedValue([[], 45]);

      const result = await service.findAll({
        status: ContractStatus.FINALIZED,
        leadId: LEAD_ID,
        page: 3,
        pageSize: 10,
      });

      expect(repository.findManyAndCount).toHaveBeenCalledWith(
        { status: ContractStatus.FINALIZED, leadId: LEAD_ID },
        20,
        10,
      );
      expect(result).toEqual({ data: [], page: 3, pageSize: 10, total: 45 });
    });
  });

  describe('update', () => {
    it('deve atualizar valor e link de um contrato em DRAFT', async () => {
      const updated = buildContract({ value: new Prisma.Decimal('20000.5') });
      repository.findById.mockResolvedValueOnce(buildContract()).mockResolvedValueOnce(updated);
      repository.updateDraft.mockResolvedValue(1);

      const result = await service.update(CONTRACT_ID, {
        value: 20000.5,
        driveUrl: '  https://drive.exemplo.com/contrato-v2  ',
      });

      expect(repository.updateDraft).toHaveBeenCalledWith(CONTRACT_ID, {
        value: 20000.5,
        driveUrl: 'https://drive.exemplo.com/contrato-v2',
      });
      expect(result).toBe(updated);
    });

    it('deve atualizar só os campos enviados', async () => {
      repository.findById.mockResolvedValue(buildContract());
      repository.updateDraft.mockResolvedValue(1);

      await service.update(CONTRACT_ID, { value: 18000 });

      expect(repository.updateDraft).toHaveBeenCalledWith(CONTRACT_ID, { value: 18000 });
    });

    it('deve lançar NotFoundException quando o contrato não existir', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.update(CONTRACT_ID, { value: 18000 })).rejects.toThrow(
        NotFoundException,
      );
      expect(repository.updateDraft).not.toHaveBeenCalled();
    });

    it('deve lançar ConflictException ao alterar contrato FINALIZED (RN14)', async () => {
      repository.findById.mockResolvedValue(
        buildContract({ status: ContractStatus.FINALIZED, finalizedAt: new Date() }),
      );

      await expect(service.update(CONTRACT_ID, { value: 18000 })).rejects.toThrow(
        ConflictException,
      );
      expect(repository.updateDraft).not.toHaveBeenCalled();
    });

    it('deve lançar ConflictException quando o contrato for finalizado durante a alteração', async () => {
      repository.findById.mockResolvedValue(buildContract());
      repository.updateDraft.mockResolvedValue(0);

      await expect(service.update(CONTRACT_ID, { value: 18000 })).rejects.toThrow(
        ConflictException,
      );
    });

    it('deve devolver o contrato sem gravar quando o body vier vazio', async () => {
      const draft = buildContract();
      repository.findById.mockResolvedValue(draft);

      await expect(service.update(CONTRACT_ID, {})).resolves.toBe(draft);
      expect(repository.updateDraft).not.toHaveBeenCalled();
    });

    it('deve lançar ConflictException com body vazio em contrato FINALIZED (RN14)', async () => {
      repository.findById.mockResolvedValue(
        buildContract({ status: ContractStatus.FINALIZED, finalizedAt: new Date() }),
      );

      await expect(service.update(CONTRACT_ID, {})).rejects.toThrow(ConflictException);
      expect(repository.updateDraft).not.toHaveBeenCalled();
    });
  });

  describe('finalize', () => {
    const USER_ID = '1b2c3d4e-0000-4000-8000-000000000100';

    it('deve finalizar o contrato registrando quem e quando formalizou (RF14)', async () => {
      const finalized = buildContract({
        status: ContractStatus.FINALIZED,
        finalizedById: USER_ID,
        finalizedAt: new Date(),
      });
      repository.findById.mockResolvedValueOnce(buildContract()).mockResolvedValueOnce(finalized);
      repository.updateDraft.mockResolvedValue(1);

      const result = await service.finalize(CONTRACT_ID, USER_ID);

      expect(repository.updateDraft).toHaveBeenCalledWith(CONTRACT_ID, {
        status: ContractStatus.FINALIZED,
        finalizedById: USER_ID,
        finalizedAt: expect.any(Date),
      });
      expect(result).toBe(finalized);
    });

    it('deve lançar NotFoundException quando o contrato não existir', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.finalize(CONTRACT_ID, USER_ID)).rejects.toThrow(NotFoundException);
      expect(repository.updateDraft).not.toHaveBeenCalled();
    });

    it('deve lançar ConflictException quando o contrato já estiver finalizado (RN14)', async () => {
      repository.findById.mockResolvedValue(
        buildContract({ status: ContractStatus.FINALIZED, finalizedAt: new Date() }),
      );

      await expect(service.finalize(CONTRACT_ID, USER_ID)).rejects.toThrow(ConflictException);
      expect(repository.updateDraft).not.toHaveBeenCalled();
    });

    it.each([
      ['value zerado', { value: new Prisma.Decimal('0') }],
      ['driveUrl vazio', { driveUrl: '   ' }],
      ['driveUrl inválido', { driveUrl: 'nao-e-url' }],
    ])(
      'deve lançar BadRequestException quando os dados obrigatórios não forem atendidos (RN11): %s',
      async (_case, overrides) => {
        repository.findById.mockResolvedValue(buildContract(overrides));

        await expect(service.finalize(CONTRACT_ID, USER_ID)).rejects.toThrow(BadRequestException);
        expect(repository.updateDraft).not.toHaveBeenCalled();
      },
    );

    it('deve informar na mensagem todos os campos que impedem o fechamento (RN11)', async () => {
      repository.findById.mockResolvedValue(
        buildContract({ value: new Prisma.Decimal('0'), driveUrl: '' }),
      );

      await expect(service.finalize(CONTRACT_ID, USER_ID)).rejects.toThrow(/value.*driveUrl/);
    });

    it('deve lançar BadRequestException quando o usuário que finaliza não existir', async () => {
      repository.findById.mockResolvedValue(buildContract());
      repository.updateDraft.mockRejectedValue(prismaError('P2003'));

      await expect(service.finalize(CONTRACT_ID, USER_ID)).rejects.toThrow(BadRequestException);
    });

    it('deve lançar ConflictException quando o contrato for finalizado por outra requisição ao mesmo tempo', async () => {
      repository.findById.mockResolvedValue(buildContract());
      repository.updateDraft.mockResolvedValue(0);

      await expect(service.finalize(CONTRACT_ID, USER_ID)).rejects.toThrow(ConflictException);
    });
  });
});
