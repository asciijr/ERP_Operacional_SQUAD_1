import { useState } from 'react';
import type { ContractWithClient } from '../../../types/contract';
import { formatCurrency } from '../../../utils/formatCurrency';
import { Badge } from '../../atoms/Badge';
import { FormField } from '../../molecules/FormField';
import './ContractList.css';

interface ContractListProps {
  contracts: ContractWithClient[];
  selectedId: string | null;
  disabled: boolean;
  onSelect: (id: string) => void;
}

/** Ignora acentos e maiúsculas: "acao" encontra "Ação". */
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

export function ContractList({ contracts, selectedId, disabled, onSelect }: ContractListProps) {
  const [clientFilter, setClientFilter] = useState('');
  const visibleContracts = contracts.filter((contract) =>
    normalize(contract.clientName).includes(normalize(clientFilter)),
  );

  return (
    <section className="contract-list" aria-label="Lista de contratos">
      <FormField label="Filtrar por cliente">
        <input
          type="search"
          value={clientFilter}
          onChange={(event) => setClientFilter(event.target.value)}
        />
      </FormField>

      {visibleContracts.length === 0 ? (
        <p className="contract-list__empty">Nenhum contrato encontrado.</p>
      ) : (
        <ul className="contract-list__items">
          {visibleContracts.map((contract) => (
            <li key={contract.id}>
              <button
                type="button"
                className="contract-list__item"
                aria-pressed={contract.id === selectedId}
                disabled={disabled}
                onClick={() => onSelect(contract.id)}
              >
                <strong>{contract.clientName}</strong>
                <Badge
                  label={contract.status === 'FINALIZED' ? 'Finalizado' : 'Rascunho'}
                  tone={contract.status === 'FINALIZED' ? 'success' : 'warning'}
                />
                <span className="contract-list__value">{formatCurrency(contract.value)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
