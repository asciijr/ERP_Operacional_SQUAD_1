import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type {
  ContractWithClient,
  CreateContractInput,
  UpdateContractInput,
} from '../../../types/contract';
import type { Lead } from '../../../types/lead';
import { Button } from '../../atoms/Button';
import { FormField } from '../../molecules/FormField';
import './ContractForm.css';

interface ContractFormProps {
  /** Contrato exibido, ou `null` para cadastrar um novo. Use `key` para trocar de contrato. */
  contract: ContractWithClient | null;
  /** Leads que ainda podem receber contrato (usado só no cadastro). */
  leads: Lead[];
  isSaving: boolean;
  /** Há um erro em destaque na tela: o foco deve ficar nele, e não no título. */
  hasErrors: boolean;
  onCreate: (input: CreateContractInput) => void;
  /** Recebe só os campos alterados. */
  onUpdate: (changes: UpdateContractInput) => void;
  /** Informa se há dados digitados e ainda não salvos. */
  onDirtyChange: (isDirty: boolean) => void;
  onFinalize: () => void;
  onCancel: () => void;
}

const MAX_VALUE = 9999999999.99; // limite da API

// Só vira link se for http(s): nunca um esquema que execute código, como "javascript:"
const isWebUrl = (url: string) => /^https?:\/\//i.test(url);

export function ContractForm({
  contract,
  leads,
  isSaving,
  hasErrors,
  onCreate,
  onUpdate,
  onDirtyChange,
  onFinalize,
  onCancel,
}: ContractFormProps) {
  const [leadId, setLeadId] = useState('');
  const [value, setValue] = useState(contract?.value ?? '');
  const [driveUrl, setDriveUrl] = useState(contract?.driveUrl ?? '');

  const isFinalized = contract?.status === 'FINALIZED';
  const changes: UpdateContractInput = {};
  if (contract) {
    // Compara como número: "450.00" e "450" são o mesmo valor
    if (Number(value) !== Number(contract.value)) changes.value = Number(value);
    if (driveUrl.trim() !== contract.driveUrl) changes.driveUrl = driveUrl.trim();
  }
  const isDirty = contract
    ? Object.keys(changes).length > 0
    : [leadId, value, driveUrl].some((field) => field !== '');

  useEffect(() => onDirtyChange(isDirty), [isDirty, onDirtyChange]);

  // Leva o foco (e a rolagem, em telas pequenas) ao contrato recém-aberto ou recém-salvo
  const titleRef = useRef<HTMLHeadingElement>(null);
  const shouldFocusTitle = useRef(!hasErrors);
  useEffect(() => {
    if (shouldFocusTitle.current) titleRef.current?.focus();
  }, []);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (isFinalized || isSaving) return;
    if (contract) {
      onUpdate(changes);
      return;
    }
    onCreate({ leadId, value: Number(value), driveUrl: driveUrl.trim() });
  }

  return (
    <form className="contract-form" aria-label="Dados do contrato" onSubmit={handleSubmit}>
      <h2 ref={titleRef} tabIndex={-1} className="contract-form__title">
        {contract ? contract.clientName : 'Novo contrato'}
      </h2>

      {isFinalized && (
        <p role="status" className="contract-form__notice">
          Contrato finalizado
          {contract.finalizedAt &&
            ` em ${new Date(contract.finalizedAt).toLocaleDateString('pt-BR')}`}
          . Somente leitura.
        </p>
      )}

      {!contract && (
        <FormField label="Lead">
          <select
            required
            value={leadId}
            disabled={isSaving}
            onChange={(event) => setLeadId(event.target.value)}
          >
            <option value="">Selecione o lead</option>
            {leads.map((lead) => (
              <option key={lead.id} value={lead.id}>
                {lead.client.name} · {lead.contactName}
              </option>
            ))}
          </select>
        </FormField>
      )}

      <FormField label="Valor (R$)">
        <input
          type="number"
          required
          min="0.01"
          max={MAX_VALUE}
          step="0.01"
          value={value}
          readOnly={isFinalized}
          disabled={isSaving}
          onChange={(event) => setValue(event.target.value)}
        />
      </FormField>

      <FormField label="Link do documento no Drive">
        <input
          type="url"
          required
          placeholder="https://"
          value={driveUrl}
          readOnly={isFinalized}
          disabled={isSaving}
          onChange={(event) => setDriveUrl(event.target.value)}
        />
      </FormField>

      {contract && isWebUrl(contract.driveUrl) && (
        <a href={contract.driveUrl} target="_blank" rel="noopener noreferrer">
          Abrir documento
        </a>
      )}

      {!isFinalized && (
        <>
          <div className="contract-form__actions">
            {!contract && (
              <Button label="Cancelar" variant="secondary" disabled={isSaving} onClick={onCancel} />
            )}
            <Button
              type="submit"
              label={contract ? 'Salvar alterações' : 'Cadastrar contrato'}
              variant={contract ? 'secondary' : 'primary'}
              disabled={isSaving || (contract !== null && !isDirty)}
            />
            {contract && (
              <Button
                label="Formalizar fechamento"
                disabled={isSaving || isDirty}
                onClick={onFinalize}
              />
            )}
          </div>
          {contract && isDirty && (
            <p className="contract-form__hint">Salve as alterações antes de formalizar.</p>
          )}
        </>
      )}
    </form>
  );
}
