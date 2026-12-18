export type TechnicalFeasibility = 'VIABLE' | 'NOT_VIABLE' | 'NEEDS_INVESTIGATION';

/** Recurso Diagnosis da API: ficha de diagnóstico de um lead (docs/api-contracts.md, card #389). */
export interface Diagnosis {
  id: string;
  leadId: string;
  authorId: string;
  situation: string | null;
  problem: string | null;
  implication: string | null;
  attemptedSolutions: string | null;
  needPayoff: string | null;
  urgency: string | null;
  technicalFeasibility: TechnicalFeasibility | null;
  feasibilityJustification: string | null;
  commercialConfirmed: boolean;
  /** Decimal serializado como string, por exemplo "12000". */
  estimatedBudget: string | null;
  /** Decimal serializado como string, por exemplo "15000.5". */
  investmentCeiling: string | null;
  /** Diferente de `null` indica ficha completa (somente leitura). */
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type DiagnosisTextField =
  | 'situation'
  | 'problem'
  | 'implication'
  | 'attemptedSolutions'
  | 'needPayoff'
  | 'urgency'
  | 'feasibilityJustification';

/** Campos editáveis da ficha. Envie só os alterados: `null` limpa o campo. */
export type DiagnosisChanges = Partial<
  Record<DiagnosisTextField, string | null> & {
    technicalFeasibility: TechnicalFeasibility | null;
    commercialConfirmed: boolean;
    estimatedBudget: number | null;
    investmentCeiling: number | null;
  }
>;

export interface UpsertDiagnosisInput extends DiagnosisChanges {
  authorId: string;
}

/** Campos exigidos pela API para concluir a ficha (POST /leads/{leadId}/diagnosis/complete). */
export const REQUIRED_DIAGNOSIS_FIELDS = [
  'problem',
  'implication',
  'attemptedSolutions',
  'needPayoff',
  'urgency',
  'technicalFeasibility',
  'feasibilityJustification',
  'estimatedBudget',
  'investmentCeiling',
  'commercialConfirmed',
] as const satisfies readonly (keyof Diagnosis)[];
