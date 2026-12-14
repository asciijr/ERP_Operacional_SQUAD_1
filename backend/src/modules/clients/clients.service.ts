import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { Client, ClientStatus, Prisma } from '@prisma/client';
import { ClientsRepository } from './clients.repository';

export interface CreateClientInput {
  name: string;
  cnpj?: string | null;
  segment?: string | null;
  status?: ClientStatus;
  notes?: string | null;
}

/**
 * Interface PÚBLICA do módulo clients: Cadastro centralizado de clientes e contatos.
 * Outros módulos só conversam com clients por este service.
 */
@Injectable()
export class ClientsService {
  constructor(private readonly clientsRepository: ClientsRepository) {}

  async create(
    input: CreateClientInput,
    tx?: Prisma.TransactionClient,
  ): Promise<Client> {
    const name = input.name?.trim();
    if (!name) {
      throw new BadRequestException('O nome do cliente é obrigatório.');
    }

    const status = input.status ?? ClientStatus.ACTIVE;
    if (!Object.values(ClientStatus).includes(status)) {
      throw new BadRequestException('Status de cliente inválido.');
    }

    let normalizedCnpj: string | null = null;
    if (input.cnpj !== undefined && input.cnpj !== null && input.cnpj.trim() !== '') {
      normalizedCnpj = input.cnpj.replace(/\D/g, '');
      if (!/^\d{14}$/.test(normalizedCnpj)) {
        throw new BadRequestException('CNPJ inválido: informe 14 dígitos numéricos.');
      }

      const existing = tx
        ? await this.clientsRepository.findByCnpj(normalizedCnpj, tx)
        : await this.clientsRepository.findByCnpj(normalizedCnpj);
      if (existing) {
        throw new ConflictException('Já existe um cliente cadastrado com este CNPJ.');
      }
    }

    const payload: Prisma.ClientCreateInput = {
      name,
      cnpj: normalizedCnpj,
      segment: input.segment?.trim() || null,
      status,
      notes: input.notes?.trim() || null,
    };

    try {
      return tx
        ? await this.clientsRepository.create(payload, tx)
        : await this.clientsRepository.create(payload);
    } catch (error) {
      // Dois cadastros simultâneos com o mesmo CNPJ passam pelo findByCnpj; o índice único barra o segundo.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Já existe um cliente cadastrado com este CNPJ.');
      }
      throw error;
    }
  }

  async findOrCreateByName(
    rawName: string,
    tx?: Prisma.TransactionClient,
  ): Promise<Client> {
    const name = rawName?.trim();
    if (!name) {
      throw new BadRequestException('O nome da organização/cliente é obrigatório.');
    }

    const existing = tx
      ? await this.clientsRepository.findByName(name, tx)
      : await this.clientsRepository.findByName(name);
    if (existing) {
      return existing;
    }

    return tx ? this.create({ name }, tx) : this.create({ name });
  }
}
