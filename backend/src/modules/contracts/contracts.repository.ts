import { Injectable } from '@nestjs/common';
import { Contract, ContractStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../shared/database/prisma.service';

/**
 * Acesso ao banco do módulo contracts. Interno: outros módulos usam o ContractsService.
 */
@Injectable()
export class ContractsRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.ContractUncheckedCreateInput): Promise<Contract> {
    return this.prisma.contract.create({ data });
  }

  findById(id: string): Promise<Contract | null> {
    return this.prisma.contract.findUnique({ where: { id } });
  }

  findManyAndCount(
    where: Prisma.ContractWhereInput,
    skip: number,
    take: number,
  ): Promise<[Contract[], number]> {
    return this.prisma.$transaction([
      this.prisma.contract.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take }),
      this.prisma.contract.count({ where }),
    ]);
  }

  /**
   * Altera o contrato só se ele ainda estiver em DRAFT (RN14). Retorna quantas linhas mudaram:
   * 0 indica que o contrato foi finalizado (ou removido) entre a leitura e a escrita.
   */
  async updateDraft(id: string, data: Prisma.ContractUncheckedUpdateManyInput): Promise<number> {
    const { count } = await this.prisma.contract.updateMany({
      where: { id, status: ContractStatus.DRAFT },
      data,
    });
    return count;
  }
}
