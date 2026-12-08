import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Contract, ContractStatus, Prisma } from '@prisma/client';
import { ContractsRepository } from './contracts.repository';

export interface CreateContractInput {
  leadId: string;
  value: number;
  driveUrl: string;
}

export interface UpdateContractInput {
  value?: number;
  driveUrl?: string;
}

export interface ListContractsInput {
  status?: ContractStatus;
  leadId?: string;
  page?: number;
  pageSize?: number;
}

export interface ContractsPage {
  data: Contract[];
  page: number;
  pageSize: number;
  total: number;
}

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;

/**
 * Interface PÚBLICA do módulo contracts: Formalização e associação de contratos.
 * Outros módulos só conversam com contracts por este service.
 */
@Injectable()
export class ContractsService {
  constructor(private readonly contractsRepository: ContractsRepository) {}

  async create(input: CreateContractInput): Promise<Contract> {
    try {
      return await this.contractsRepository.create({
        leadId: input.leadId,
        value: input.value,
        driveUrl: input.driveUrl.trim(),
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        // leadId é único: um contrato por lead
        if (error.code === 'P2002') {
          throw new ConflictException('Este lead já possui contrato.');
        }
        // FK de leadId: o lead não existe (validado pelo banco, sem acessar o módulo leads)
        if (error.code === 'P2003') {
          throw new BadRequestException('Lead informado não existe.');
        }
      }
      throw error;
    }
  }

  async findAll(input: ListContractsInput): Promise<ContractsPage> {
    const page = input.page ?? DEFAULT_PAGE;
    const pageSize = input.pageSize ?? DEFAULT_PAGE_SIZE;

    const where: Prisma.ContractWhereInput = {};
    if (input.status) where.status = input.status;
    if (input.leadId) where.leadId = input.leadId;

    const [data, total] = await this.contractsRepository.findManyAndCount(
      where,
      (page - 1) * pageSize,
      pageSize,
    );
    return { data, page, pageSize, total };
  }

  async findById(id: string): Promise<Contract> {
    const contract = await this.contractsRepository.findById(id);
    if (!contract) {
      throw new NotFoundException('Contrato não encontrado.');
    }
    return contract;
  }

  async update(id: string, input: UpdateContractInput): Promise<Contract> {
    const contract = await this.findById(id);
    if (contract.status === ContractStatus.FINALIZED) {
      throw new ConflictException('Contrato finalizado não pode ser alterado.');
    }

    const data: Prisma.ContractUpdateManyMutationInput = {};
    if (input.value !== undefined) data.value = input.value;
    if (input.driveUrl !== undefined) data.driveUrl = input.driveUrl.trim();

    // A escrita só acontece se o contrato ainda estiver em DRAFT (RN14), mesmo com um fechamento simultâneo
    const updatedRows = await this.contractsRepository.updateDraft(id, data);
    if (updatedRows === 0) {
      throw new ConflictException('Contrato finalizado não pode ser alterado.');
    }
    return this.findById(id);
  }
}
