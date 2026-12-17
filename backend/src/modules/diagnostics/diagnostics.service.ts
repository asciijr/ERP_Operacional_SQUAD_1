import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Diagnosis, Prisma, TechnicalFeasibility } from '@prisma/client';
import { DiagnosticsRepository } from './diagnostics.repository';
import { UpsertDiagnosisDto } from './dto/upsert-diagnosis.dto';

export interface UpsertDiagnosisResult {
  diagnosis: Diagnosis;
  created: boolean;
}

interface DiagnosisMutableFields {
  situation?: string | null;
  problem?: string | null;
  implication?: string | null;
  attemptedSolutions?: string | null;
  needPayoff?: string | null;
  urgency?: string | null;
  technicalFeasibility?: TechnicalFeasibility | null;
  feasibilityJustification?: string | null;
  commercialConfirmed?: boolean;
  estimatedBudget?: number | null;
  investmentCeiling?: number | null;
}

const TEXT_FIELDS = [
  'situation',
  'problem',
  'implication',
  'attemptedSolutions',
  'needPayoff',
  'urgency',
  'feasibilityJustification',
] as const;

const REQUIRED_FIELDS_FOR_COMPLETION = [
  'problem',
  'implication',
  'attemptedSolutions',
  'needPayoff',
  'urgency',
  'technicalFeasibility',
  'feasibilityJustification',
  'commercialConfirmed',
  'estimatedBudget',
  'investmentCeiling',
] as const;

@Injectable()
export class DiagnosticsService {
  constructor(private readonly diagnosticsRepository: DiagnosticsRepository) {}

  async findByLeadId(leadId: string): Promise<Diagnosis> {
    const diagnosis = await this.diagnosticsRepository.findByLeadId(leadId);
    if (!diagnosis) {
      throw new NotFoundException('Ficha de diagnóstico não encontrada para este lead.');
    }
    return diagnosis;
  }

  async upsert(leadId: string, dto: UpsertDiagnosisDto): Promise<UpsertDiagnosisResult> {
    const existing = await this.diagnosticsRepository.findByLeadId(leadId);

    if (existing?.completedAt) {
      throw new ConflictException('Ficha já concluída não pode ser alterada.');
    }

    const data = this.buildPayload(dto);
    this.validateBudgetRange(
      data.estimatedBudget !== undefined ? data.estimatedBudget : existing?.estimatedBudget,
      data.investmentCeiling !== undefined ? data.investmentCeiling : existing?.investmentCeiling,
    );

    if (!existing) {
      try {
        const diagnosis = await this.diagnosticsRepository.create({
          leadId,
          authorId: dto.authorId,
          ...data,
        });
        return { diagnosis, created: true };
      } catch (error) {
        this.handleCreateError(error);
      }
    }

    if (Object.keys(data).length === 0) {
      return { diagnosis: existing, created: false };
    }

    const updatedCount = await this.diagnosticsRepository.updateOpen(leadId, data);
    if (updatedCount === 0) {
      throw new ConflictException('Ficha já concluída não pode ser alterada.');
    }

    const updated = await this.diagnosticsRepository.findByLeadId(leadId);
    if (!updated) {
      throw new NotFoundException('Ficha de diagnóstico não encontrada para este lead.');
    }

    return { diagnosis: updated, created: false };
  }

  async complete(leadId: string): Promise<Diagnosis> {
    const diagnosis = await this.diagnosticsRepository.findByLeadId(leadId);
    if (!diagnosis) {
      throw new NotFoundException('Ficha de diagnóstico não encontrada para este lead.');
    }

    if (diagnosis.completedAt) {
      throw new ConflictException('Ficha já concluída.');
    }

    const missingFields = this.getMissingFields(diagnosis);
    if (missingFields.length > 0) {
      throw new BadRequestException(
        `Campos obrigatórios ausentes para concluir o diagnóstico: ${missingFields.join(', ')}.`,
      );
    }

    const updatedCount = await this.diagnosticsRepository.updateOpen(leadId, {
      completedAt: new Date(),
    });
    if (updatedCount === 0) {
      throw new ConflictException('Ficha já concluída.');
    }

    const completed = await this.diagnosticsRepository.findByLeadId(leadId);
    if (!completed) {
      throw new NotFoundException('Ficha de diagnóstico não encontrada para este lead.');
    }

    return completed;
  }

  async isComplete(leadId: string): Promise<boolean> {
    const diagnosis = await this.diagnosticsRepository.findByLeadId(leadId);
    return Boolean(diagnosis?.completedAt);
  }

  private buildPayload(dto: UpsertDiagnosisDto): DiagnosisMutableFields {
    const data: DiagnosisMutableFields = {};

    for (const field of TEXT_FIELDS) {
      if (dto[field] !== undefined) {
        data[field] = this.normalizeText(dto[field]);
      }
    }

    if (dto.technicalFeasibility !== undefined) {
      data.technicalFeasibility = dto.technicalFeasibility;
    }

    if (dto.commercialConfirmed !== undefined) {
      data.commercialConfirmed = dto.commercialConfirmed;
    }

    if (dto.estimatedBudget !== undefined) {
      data.estimatedBudget = dto.estimatedBudget;
    }

    if (dto.investmentCeiling !== undefined) {
      data.investmentCeiling = dto.investmentCeiling;
    }

    return data;
  }

  private normalizeText(value: string | null): string | null {
    if (value === null) {
      return null;
    }
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  private validateBudgetRange(estimatedBudget: unknown, investmentCeiling: unknown): void {
    if (estimatedBudget == null || investmentCeiling == null) {
      return;
    }
    const budget = Number(estimatedBudget);
    const ceiling = Number(investmentCeiling);

    if (ceiling < budget) {
      throw new BadRequestException(
        'O teto de investimento não pode ser menor que o orçamento estimado.',
      );
    }
  }

  private getMissingFields(diagnosis: Diagnosis): string[] {
    const missing: string[] = [];

    for (const field of REQUIRED_FIELDS_FOR_COMPLETION) {
      if (field === 'commercialConfirmed') {
        if (!diagnosis.commercialConfirmed) {
          missing.push(field);
        }
        continue;
      }

      const value = diagnosis[field];
      if (value === null || value === undefined || value === '') {
        missing.push(field);
      }
    }

    return missing;
  }

  private handleCreateError(error: unknown): never {
    // Dois PUT simultâneos no mesmo lead: o segundo create bate no @unique de leadId.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictException(
        'A ficha deste lead foi criada por outra requisição. Tente novamente.',
      );
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
      const fieldName = String(error.meta?.field_name ?? '');
      if (fieldName.includes('author_id')) {
        throw new BadRequestException('Autor informado não existe.');
      }
      if (fieldName.includes('lead_id')) {
        throw new NotFoundException('Lead não encontrado.');
      }
    }
    throw error;
  }
}
