import { Test } from '@nestjs/testing';
import { ContractStatus } from '@prisma/client';
import { ContractsController } from './contracts.controller';
import { ContractsService } from './contracts.service';

const CONTRACT_ID = '3f2b8c1e-0000-4000-8000-000000000001';
const LEAD_ID = '7a1d2e3f-0000-4000-8000-000000000010';

describe('ContractsController', () => {
  let controller: ContractsController;
  let service: jest.Mocked<Pick<ContractsService, 'create' | 'findAll' | 'findById' | 'update'>>;

  beforeEach(async () => {
    service = {
      create: jest.fn(),
      findAll: jest.fn(),
      findById: jest.fn(),
      update: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [ContractsController],
      providers: [{ provide: ContractsService, useValue: service }],
    }).compile();

    controller = moduleRef.get(ContractsController);
  });

  it('POST /contracts delega o cadastro ao service', async () => {
    const dto = { leadId: LEAD_ID, value: 15000, driveUrl: 'https://drive.exemplo.com/x' };

    await controller.create(dto);

    expect(service.create).toHaveBeenCalledWith(dto);
  });

  it('GET /contracts delega a listagem com os filtros da query', async () => {
    const query = { status: ContractStatus.DRAFT, page: 2, pageSize: 10 };

    await controller.findAll(query);

    expect(service.findAll).toHaveBeenCalledWith(query);
  });

  it('GET /contracts/:id delega a consulta pelo id', async () => {
    await controller.findById(CONTRACT_ID);

    expect(service.findById).toHaveBeenCalledWith(CONTRACT_ID);
  });

  it('PATCH /contracts/:id delega a alteração pelo id', async () => {
    const dto = { value: 18000 };

    await controller.update(CONTRACT_ID, dto);

    expect(service.update).toHaveBeenCalledWith(CONTRACT_ID, dto);
  });
});

describe('ContractsController: fechamento', () => {
  it('POST /contracts/:id/finalize delega o fechamento com o usuário que formaliza', async () => {
    const userId = '1b2c3d4e-0000-4000-8000-000000000100';
    const service = { finalize: jest.fn() };
    const moduleRef = await Test.createTestingModule({
      controllers: [ContractsController],
      providers: [{ provide: ContractsService, useValue: service }],
    }).compile();

    await moduleRef.get(ContractsController).finalize(CONTRACT_ID, { finalizedById: userId });

    expect(service.finalize).toHaveBeenCalledWith(CONTRACT_ID, userId);
  });
});
