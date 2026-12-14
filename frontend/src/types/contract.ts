export type ContractStatus = 'DRAFT' | 'FINALIZED';

/** Recurso Contract da API (docs/api-contracts.md, seção 9). */
export interface Contract {
  id: string;
  leadId: string;
  /** Decimal serializado como string, por exemplo "15000.5". */
  value: string;
  driveUrl: string;
  status: ContractStatus;
  finalizedById: string | null;
  finalizedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateContractInput {
  leadId: string;
  value: number;
  driveUrl: string;
}

/** Só os campos alterados: reenviar os demais desfaria a edição de outra pessoa. */
export type UpdateContractInput = Partial<Omit<CreateContractInput, 'leadId'>>;

/** Contrato com o nome do cliente, que a API só informa pelo lead. */
export interface ContractWithClient extends Contract {
  clientName: string;
}
