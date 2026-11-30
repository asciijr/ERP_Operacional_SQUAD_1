import { BadRequestException, ConflictException } from '@nestjs/common';
import { ClientStatus, Prisma } from '@prisma/client';
import { ClientsRepository } from './clients.repository';
import { ClientsService } from './clients.service';

describe('ClientsService', () => {
  let service: ClientsService;
  let repository: jest.Mocked<Pick<ClientsRepository, 'create' | 'findByCnpj'>>;

  beforeEach(() => {
    repository = {
      create: jest.fn(),
      findByCnpj: jest.fn(),
    };
    service = new ClientsService(repository as unknown as ClientsRepository);
  });

  it('deve criar um cliente válido aplicando valores padrão e normalizando campos', async () => {
    repository.findByCnpj.mockResolvedValue(null);
    repository.create.mockImplementation((data) =>
      Promise.resolve({
        id: 'client-uuid-1',
        name: data.name,
        cnpj: data.cnpj ?? null,
        segment: data.segment ?? null,
        status: data.status ?? ClientStatus.ACTIVE,
        notes: data.notes ?? null,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    );

    const result = await service.create({
      name: '  Acme Tecnologia Ltda  ',
      cnpj: '12.345.678/0001-95',
      segment: '  Tecnologia  ',
      notes: '  Cliente prioritário  ',
    });

    expect(repository.findByCnpj).toHaveBeenCalledWith('12345678000195');
    expect(repository.create).toHaveBeenCalledWith({
      name: 'Acme Tecnologia Ltda',
      cnpj: '12345678000195',
      segment: 'Tecnologia',
      status: ClientStatus.ACTIVE,
      notes: 'Cliente prioritário',
    });
    expect(result.id).toBe('client-uuid-1');
    expect(result.status).toBe(ClientStatus.ACTIVE);
  });

  it('deve criar um cliente sem CNPJ quando não informado', async () => {
    repository.create.mockResolvedValue({
      id: 'client-uuid-2',
      name: 'Cliente Sem CNPJ',
      cnpj: null,
      segment: null,
      status: ClientStatus.ACTIVE,
      notes: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await service.create({ name: 'Cliente Sem CNPJ' });

    expect(repository.findByCnpj).not.toHaveBeenCalled();
    expect(repository.create).toHaveBeenCalledWith({
      name: 'Cliente Sem CNPJ',
      cnpj: null,
      segment: null,
      status: ClientStatus.ACTIVE,
      notes: null,
    });
    expect(result.cnpj).toBeNull();
  });

  it('deve lançar BadRequestException quando o nome estiver vazio', async () => {
    await expect(service.create({ name: '   ' })).rejects.toThrow(BadRequestException);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('deve lançar BadRequestException quando o CNPJ não tiver 14 dígitos', async () => {
    await expect(service.create({ name: 'Empresa X', cnpj: '12345' })).rejects.toThrow(
      BadRequestException,
    );
    expect(repository.findByCnpj).not.toHaveBeenCalled();
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('deve lançar ConflictException quando já existir cliente com o mesmo CNPJ', async () => {
    repository.findByCnpj.mockResolvedValue({
      id: 'existing-id',
      name: 'Empresa Antiga',
      cnpj: '12345678000195',
      segment: null,
      status: ClientStatus.ACTIVE,
      notes: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await expect(
      service.create({ name: 'Empresa Nova', cnpj: '12.345.678/0001-95' }),
    ).rejects.toThrow(ConflictException);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('deve lançar BadRequestException quando o status for inválido', async () => {
    await expect(
      service.create({ name: 'Empresa Y', status: 'INVALID' as ClientStatus }),
    ).rejects.toThrow(BadRequestException);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('deve lançar ConflictException quando o banco rejeitar CNPJ duplicado (cadastro simultâneo)', async () => {
    repository.findByCnpj.mockResolvedValue(null);
    repository.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );

    await expect(
      service.create({ name: 'Empresa Z', cnpj: '12.345.678/0001-95' }),
    ).rejects.toThrow(ConflictException);
  });
});
