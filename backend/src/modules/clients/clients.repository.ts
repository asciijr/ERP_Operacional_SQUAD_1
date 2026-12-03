import { Injectable } from '@nestjs/common';
import { Client, Prisma } from '@prisma/client';
import { PrismaService } from '../../shared/database/prisma.service';

/**
 * Acesso ao banco do módulo clients. Interno: outros módulos usam o ClientsService.
 */
@Injectable()
export class ClientsRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.ClientCreateInput): Promise<Client> {
    return this.prisma.client.create({ data });
  }

  findByCnpj(cnpj: string): Promise<Client | null> {
    return this.prisma.client.findUnique({ where: { cnpj } });
  }

  findByName(name: string): Promise<Client | null> {
    return this.prisma.client.findFirst({
      where: { name: { equals: name, mode: 'insensitive' } },
    });
  }
}
