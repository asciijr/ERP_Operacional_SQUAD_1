import type { Contract, CreateContractInput, UpdateContractInput } from '../types/contract';
import { apiGet, apiPatch, apiPost } from './api';

interface ContractsPage {
  data: Contract[];
  total: number;
}

const PAGE_SIZE = 100; // máximo aceito pela API

/**
 * Busca todas as páginas: a API não filtra por cliente, então o filtro é feito na tela
 * e precisa da lista completa.
 */
export async function listContracts(): Promise<Contract[]> {
  // Por id: um contrato criado durante a busca desloca as páginas e pode repetir itens
  const contracts = new Map<string, Contract>();
  for (let page = 1; ; page += 1) {
    const { data, total } = await apiGet<ContractsPage>(
      `/contracts?page=${page}&pageSize=${PAGE_SIZE}`,
    );
    data.forEach((contract) => contracts.set(contract.id, contract));
    if (data.length === 0 || page * PAGE_SIZE >= total) return [...contracts.values()];
  }
}

export const getContract = (id: string) => apiGet<Contract>(`/contracts/${id}`);

export const createContract = (input: CreateContractInput) =>
  apiPost<Contract>('/contracts', input);

export const updateContract = (id: string, input: UpdateContractInput) =>
  apiPatch<Contract>(`/contracts/${id}`, input);

export const finalizeContract = (id: string, finalizedById: string) =>
  apiPost<Contract>(`/contracts/${id}/finalize`, { finalizedById });
