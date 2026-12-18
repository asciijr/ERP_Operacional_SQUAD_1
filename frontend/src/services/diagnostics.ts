import type { Diagnosis, UpsertDiagnosisInput } from '../types/diagnosis';
import { ApiError, apiGet, apiPost, apiPut } from './api';

const diagnosisPath = (leadId: string) => `/leads/${leadId}/diagnosis`;

/** Ficha do lead, ou `null` se ele ainda não tiver ficha. */
export async function getDiagnosis(leadId: string): Promise<Diagnosis | null> {
  try {
    return await apiGet<Diagnosis>(diagnosisPath(leadId));
  } catch (error) {
    // 404 também ocorre quando o lead não existe: quem chama já parte de um lead carregado
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/** Cria a ficha ou atualiza só os campos enviados. */
export const saveDiagnosis = (leadId: string, input: UpsertDiagnosisInput) =>
  apiPut<Diagnosis>(diagnosisPath(leadId), input);

export const completeDiagnosis = (leadId: string) =>
  apiPost<Diagnosis>(`${diagnosisPath(leadId)}/complete`, {});
