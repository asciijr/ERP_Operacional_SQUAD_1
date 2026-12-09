import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { FunnelStage, Lead, Prisma } from '@prisma/client';
import { ClientsService } from '../clients/clients.service';
import { CreateLeadDto } from './dto/create-lead.dto';
import { ListLeadsQueryDto } from './dto/list-leads-query.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';
import { LeadsRepository } from './leads.repository';

export const ALLOWED_LEAD_CREATOR_ROLES = ['MARKETING', 'COMERCIAL'] as const;
export type LeadCreatorRole = (typeof ALLOWED_LEAD_CREATOR_ROLES)[number];

/**
 * Interface PÚBLICA do módulo leads: Cadastro, consulta, funil (Kanban) e histórico comercial.
 * Outros módulos só conversam com leads por este service.
 */
@Injectable()
export class LeadsService {
  constructor(
    private readonly leadsRepository: LeadsRepository,
    private readonly clientsService: ClientsService,
  ) {}

  /** Etapas do funil na ordem do Kanban (position crescente). */
  listFunnelStages(): Promise<FunnelStage[]> {
    return this.leadsRepository.findFunnelStagesOrderedByPosition();
  }

  async create(input: CreateLeadDto, actorRole?: string): Promise<Lead> {
    const normalizedRole = actorRole?.trim().toUpperCase();
    if (
      !normalizedRole ||
      !ALLOWED_LEAD_CREATOR_ROLES.includes(normalizedRole as LeadCreatorRole)
    ) {
      throw new ForbiddenException(
        'Apenas usuários dos perfis MARKETING ou COMERCIAL podem cadastrar leads.',
      );
    }

    const contactName = input.contactName?.trim();
    if (!contactName) {
      throw new BadRequestException('O nome do contato é obrigatório.');
    }

    const organization = input.organization?.trim();
    if (!organization) {
      throw new BadRequestException('A organização é obrigatória.');
    }

    const need = input.need?.trim();
    if (!need) {
      throw new BadRequestException('A necessidade é obrigatória.');
    }

    const source = input.source?.trim();
    if (!source) {
      throw new BadRequestException('A origem do lead é obrigatória.');
    }

    const createdById = input.createdById?.trim();
    if (!createdById) {
      throw new BadRequestException('O identificador do usuário criador é obrigatório.');
    }

    const initialStage = await this.leadsRepository.findInitialFunnelStage();
    if (!initialStage) {
      throw new BadRequestException(
        'Nenhuma etapa inicial do funil encontrada. Execute o seed das etapas antes de cadastrar leads.',
      );
    }

    try {
      return await this.leadsRepository.createWithInitialHistory({
        resolveClientId: async (tx) => {
          const client = await this.clientsService.findOrCreateByName(organization, tx);
          return client.id;
        },
        stageId: initialStage.id,
        createdById,
        ownerId: input.ownerId?.trim() || null,
        contactName,
        contactPhone: input.contactPhone?.trim() || null,
        organization,
        need,
        source,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new ConflictException('Conflito ao registrar o lead.');
        }
        if (error.code === 'P2003') {
          throw new BadRequestException(
            'Usuário criador ou responsável comercial informado não existe.',
          );
        }
      }
      throw error;
    }
  }

  findAll(query: ListLeadsQueryDto = {}): Promise<Lead[]> {
    return this.leadsRepository.findMany({
      stageKey: query.stageKey?.trim() || undefined,
      stageId: query.stageId?.trim() || undefined,
    });
  }

  async findOne(id: string): Promise<Lead> {
    const lead = await this.leadsRepository.findById(id);
    if (!lead) {
      throw new NotFoundException('Lead não encontrado.');
    }
    return lead;
  }

  async update(id: string, input: UpdateLeadDto): Promise<Lead> {
    if (input.contactName !== undefined && !input.contactName.trim()) {
      throw new BadRequestException('O nome do contato não pode ser vazio.');
    }
    if (input.organization !== undefined && !input.organization.trim()) {
      throw new BadRequestException('A organização não pode ser vazia.');
    }
    if (input.need !== undefined && !input.need.trim()) {
      throw new BadRequestException('A necessidade não pode ser vazia.');
    }
    if (input.source !== undefined && !input.source.trim()) {
      throw new BadRequestException('A origem não pode ser vazia.');
    }

    await this.findOne(id);

    const normalizedOrganization = input.organization?.trim();
    const resolveClientId = normalizedOrganization
      ? async (tx: Prisma.TransactionClient) => {
          const client = await this.clientsService.findOrCreateByName(normalizedOrganization, tx);
          return client.id;
        }
      : undefined;

    try {
      return await this.leadsRepository.update(
        id,
        {
          ...(input.contactName !== undefined ? { contactName: input.contactName.trim() } : {}),
          ...(input.contactPhone !== undefined
            ? { contactPhone: input.contactPhone?.trim() || null }
            : {}),
          ...(normalizedOrganization !== undefined ? { organization: normalizedOrganization } : {}),
          ...(input.need !== undefined ? { need: input.need.trim() } : {}),
          ...(input.source !== undefined ? { source: input.source.trim() } : {}),
          ...(input.ownerId !== undefined ? { ownerId: input.ownerId?.trim() || null } : {}),
        },
        resolveClientId,
      );
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new BadRequestException('Responsável comercial informado não existe.');
      }
      throw error;
    }
  }
}
