import { Injectable } from '@nestjs/common';
import { Diagnosis, Prisma } from '@prisma/client';
import { PrismaService } from '../../shared/database/prisma.service';

@Injectable()
export class DiagnosticsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByLeadId(leadId: string): Promise<Diagnosis | null> {
    return this.prisma.diagnosis.findUnique({ where: { leadId } });
  }

  create(data: Prisma.DiagnosisUncheckedCreateInput): Promise<Diagnosis> {
    return this.prisma.diagnosis.create({ data });
  }

  async updateOpen(
    leadId: string,
    data: Prisma.DiagnosisUncheckedUpdateManyInput,
  ): Promise<number> {
    const { count } = await this.prisma.diagnosis.updateMany({
      where: { leadId, completedAt: null },
      data,
    });
    return count;
  }
}
