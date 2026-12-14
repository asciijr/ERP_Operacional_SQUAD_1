import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError } from '../services/api';
import * as contractsApi from '../services/contracts';
import { listLeads } from '../services/leads';
import { getCurrentUserId } from '../services/session';
import type {
  Contract,
  ContractWithClient,
  CreateContractInput,
  UpdateContractInput,
} from '../types/contract';
import type { Lead } from '../types/lead';

const MISSING_USER_MESSAGE =
  'Usuário não identificado. Em desenvolvimento, defina VITE_DEV_USER_ID no .env (veja o .env.example).';

const STALE_CONTRACT_MESSAGE =
  'O contrato foi alterado por outra pessoa. Confira os dados atualizados antes de formalizar.';

function toMessages(error: unknown, fallback: string): string[] {
  return error instanceof ApiError && error.messages.length > 0 ? error.messages : [fallback];
}

/** Dados e ações da tela de contratos. As ações devolvem o contrato salvo, ou `null` se falharem. */
export function useContracts() {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadFailed, setHasLoadFailed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const fetchAll = useCallback(async () => {
    const [loadedContracts, loadedLeads] = await Promise.all([
      contractsApi.listContracts(),
      listLeads(),
    ]);
    setContracts(loadedContracts);
    setLeads(loadedLeads);
  }, []);

  const load = useCallback(async () => {
    setIsLoading(true);
    setHasLoadFailed(false);
    setErrors([]);
    try {
      await fetchAll();
    } catch (error) {
      setErrors(toMessages(error, 'Não foi possível carregar os contratos.'));
      setHasLoadFailed(true);
    } finally {
      setIsLoading(false);
    }
  }, [fetchAll]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(
    action: () => Promise<Contract>,
    fallbackMessage: string,
  ): Promise<Contract | null> {
    setErrors([]);
    setIsSaving(true);
    try {
      const saved = await action();
      setContracts((current) =>
        current.some((contract) => contract.id === saved.id)
          ? current.map((contract) => (contract.id === saved.id ? saved : contract))
          : [saved, ...current],
      );
      return saved;
    } catch (error) {
      // 409: outra pessoa alterou os dados. Recarrega para a tela mostrar o estado real;
      // se a recarga também falhar, a mensagem do conflito é exibida do mesmo jeito.
      if (error instanceof ApiError && error.status === 409) {
        await fetchAll().catch(() => undefined);
      }
      setErrors(toMessages(error, fallbackMessage));
      return null;
    } finally {
      setIsSaving(false);
    }
  }

  const create = (input: CreateContractInput) =>
    save(() => contractsApi.createContract(input), 'Não foi possível cadastrar o contrato.');

  const update = (id: string, input: UpdateContractInput) =>
    save(() => contractsApi.updateContract(id, input), 'Não foi possível salvar o contrato.');

  /**
   * O fechamento é irreversível: confere antes se o contrato ainda é o que a pessoa viu na tela.
   * Reduz o risco, mas não o elimina: a garantia total exige que a API valide a versão recebida.
   */
  const finalize = async (seen: Contract) => {
    const userId = getCurrentUserId();
    if (!userId) {
      setErrors([MISSING_USER_MESSAGE]);
      return null;
    }
    return save(async () => {
      const current = await contractsApi.getContract(seen.id);
      if (current.status === 'DRAFT' && current.updatedAt !== seen.updatedAt) {
        throw new ApiError(409, [STALE_CONTRACT_MESSAGE], `/contracts/${seen.id}`);
      }
      return contractsApi.finalizeContract(seen.id, userId);
    }, 'Não foi possível formalizar o fechamento.');
  };

  const contractsWithClient = useMemo<ContractWithClient[]>(() => {
    const clientNames = new Map(leads.map((lead) => [lead.id, lead.client.name]));
    return contracts.map((contract) => ({
      ...contract,
      clientName: clientNames.get(contract.leadId) ?? 'Cliente não encontrado',
    }));
  }, [contracts, leads]);

  // Cada lead tem no máximo um contrato
  const leadsWithoutContract = useMemo(() => {
    const usedLeadIds = new Set(contracts.map((contract) => contract.leadId));
    return leads.filter((lead) => !usedLeadIds.has(lead.id));
  }, [contracts, leads]);

  return {
    contracts: contractsWithClient,
    leadsWithoutContract,
    isLoading,
    hasLoadFailed,
    isSaving,
    errors,
    reload: load,
    clearErrors: () => setErrors([]),
    create,
    update,
    finalize,
  };
}
