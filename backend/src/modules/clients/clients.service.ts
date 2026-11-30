import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { Client, ClientStatus } from '@prisma/client';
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

  async create(input: CreateClientInput): Promise<Client> {
    const name = input.name?.trim();
    if (!name) {
      throw new BadRequestException('O nome do cliente é obrigatório.');
    }

    let normalizedCnpj: string | null = null;
    if (input.cnpj !== undefined && input.cnpj !== null && input.cnpj.trim() !== '') {
      normalizedCnpj = input.cnpj.replace(/\D/g, '');
      if (!/^\d{14}$/.test(normalizedCnpj)) {
        throw new BadRequestException('CNPJ inválido: informe 14 dígitos numéricos.');
      }

      const existing = await this.clientsRepository.findByCnpj(normalizedCnpj);
      if (existing) {
        throw new ConflictException('Já existe um cliente cadastrado com este CNPJ.');
      }
    }

    const status = input.status ?? ClientStatus.ACTIVE;
    if (!Object.values(ClientStatus).includes(status)) {
      throw new BadRequestException('Status de cliente inválido.');
    }

    return this.clientsRepository.create({
      name,
      cnpj: normalizedCnpj,
      segment: input.segment?.trim() || null,
      status,
      notes: input.notes?.trim() || null,
    });
  }
}
