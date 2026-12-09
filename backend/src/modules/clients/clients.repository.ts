import { Injectable } from '@nestjs/common';
import { Client, Prisma } from '@prisma/client';
import { PrismaService } from '../../shared/database/prisma.service';

/**
 * Acesso ao banco do módulo clients. Interno: outros módulos usam o ClientsService.
 */
@Injectable()
export class ClientsRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(
    data: Prisma.ClientCreateInput,
    db: Prisma.TransactionClient = this.prisma,
  ): Promise<Client> {
    return db.client.create({ data });
  }

  findByCnpj(
    cnpj: string,
    db: Prisma.TransactionClient = this.prisma,
  ): Promise<Client | null> {
    return db.client.findUnique({ where: { cnpj } });
  }

  findByName(
    name: string,
    db: Prisma.TransactionClient = this.prisma,
  ): Promise<Client | null> {
    return db.client.findFirst({
      where: { name: { equals: name, mode: 'insensitive' } },
    });
  }
}
