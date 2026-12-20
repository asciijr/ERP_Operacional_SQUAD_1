import { Injectable } from '@nestjs/common';
import { FunnelStage, Lead, Prisma } from '@prisma/client';
import { PrismaService } from '../../shared/database/prisma.service';

export interface CreateLeadRecordInput {
  clientId?: string;
  resolveClientId?: (tx: Prisma.TransactionClient) => Promise<string>;
  stageId: string;
  createdById: string;
  ownerId?: string | null;
  contactName: string;
  contactPhone?: string | null;
  organization: string;
  need: string;
  source: string;
}

export interface FindManyLeadsFilter {
  stageKey?: string;
  stageId?: string;
}

const LEAD_DEFAULT_INCLUDE = {
  client: true,
  stage: true,
  owner: { select: { id: true, name: true } },
  createdBy: { select: { id: true, name: true } },
} satisfies Prisma.LeadInclude;

/**
 * Acesso ao banco do m�dulo leads. Interno: outros m�dulos usam o LeadsService.
 */
@Injectable()
export class LeadsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findFunnelStagesOrderedByPosition(): Promise<FunnelStage[]> {
    return this.prisma.funnelStage.findMany({ orderBy: { position: 'asc' } });
  }

  findInitialFunnelStage(): Promise<FunnelStage | null> {
    return this.prisma.funnelStage.findFirst({
      orderBy: { position: 'asc' },
    });
  }

  async createWithInitialHistory(data: CreateLeadRecordInput): Promise<Lead> {
    return this.prisma.$transaction(async (tx) => {
      const clientId = data.resolveClientId ? await data.resolveClientId(tx) : data.clientId;

      if (!clientId) {
        throw new Error('clientId ou resolveClientId � obrigat�rio para criar o lead.');
      }

      const lead = await tx.lead.create({
        data: {
          clientId,
          stageId: data.stageId,
          createdById: data.createdById,
          ownerId: data.ownerId ?? null,
          contactName: data.contactName,
          contactPhone: data.contactPhone ?? null,
          organization: data.organization,
          need: data.need,
          source: data.source,
        },
        include: LEAD_DEFAULT_INCLUDE,
      });

      await tx.leadStageHistory.create({
        data: {
          leadId: lead.id,
          fromStageId: null,
          toStageId: data.stageId,
          changedById: data.createdById,
        },
      });

      return lead;
    });
  }

  findMany(filter: FindManyLeadsFilter = {}): Promise<Lead[]> {
    return this.prisma.lead.findMany({
      where: {
        ...(filter.stageId ? { stageId: filter.stageId } : {}),
        ...(filter.stageKey ? { stage: { key: filter.stageKey } } : {}),
      },
      include: LEAD_DEFAULT_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  findById(id: string): Promise<Lead | null> {
    return this.prisma.lead.findUnique({
      where: { id },
      include: LEAD_DEFAULT_INCLUDE,
    });
  }

  async update(
    id: string,
    data: Prisma.LeadUncheckedUpdateInput,
    resolveClientId?: (tx: Prisma.TransactionClient) => Promise<string>,
  ): Promise<Lead> {
    if (!resolveClientId) {
      return this.prisma.lead.update({
        where: { id },
        data,
        include: LEAD_DEFAULT_INCLUDE,
      });
    }

    return this.prisma.$transaction(async (tx) => {
      const clientId = await resolveClientId(tx);
      return tx.lead.update({
        where: { id },
        data: { ...data, clientId },
        include: LEAD_DEFAULT_INCLUDE,
      });
    });
  }

  findExternoDuplicado(params: {
    contactName: string;
    contactPhone?: string | null;
    organization: string;
    source: string;
  }): Promise<Lead | null> {
    return this.prisma.lead.findFirst({
      where: {
        source: params.source,
        organization: params.organization,
        contactName: params.contactName,
        ...(params.contactPhone ? { contactPhone: params.contactPhone } : {}),
      },
    });
  }
}
