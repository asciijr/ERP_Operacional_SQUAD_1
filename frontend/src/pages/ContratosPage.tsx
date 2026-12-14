import { useEffect, useRef, useState } from 'react';
import { Button } from '../components/atoms/Button';
import { ConfirmDialog } from '../components/molecules/ConfirmDialog';
import { ContractForm } from '../components/organisms/ContractForm';
import { ContractList } from '../components/organisms/ContractList';
import { useContracts } from '../hooks/useContracts';
import type { CreateContractInput } from '../types/contract';
import { formatCurrency } from '../utils/formatCurrency';
import './ContratosPage.css';

/** Cadastro, alteração e fechamento de contratos (RF12 a RF14, RN11, RN14). */
export function ContratosPage() {
  const {
    contracts,
    leadsWithoutContract,
    isLoading,
    hasLoadFailed,
    isSaving,
    errors,
    reload,
    clearErrors,
    create,
    update,
    finalize,
  } = useContracts();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  // Ação que descartaria dados não salvos, à espera de confirmação
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  // Leva o foco ao erro, que pode estar fora da área visível
  const errorsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (errors.length > 0) errorsRef.current?.focus();
  }, [errors]);

  const selected = contracts.find((contract) => contract.id === selectedId) ?? null;

  function openContract(id: string | null) {
    clearErrors();
    setIsCreating(id === null);
    setSelectedId(id);
  }

  function runOrConfirmDiscard(action: () => void) {
    if (isDirty) {
      setPendingAction(() => action);
    } else {
      action();
    }
  }

  function closeForm() {
    clearErrors();
    setIsCreating(false);
    setIsDirty(false);
  }

  async function handleCreate(input: CreateContractInput) {
    const created = await create(input);
    if (created) openContract(created.id);
  }

  async function handleFinalize() {
    if (!selected) return;
    // Fecha antes: com o modal aberto, um erro da API não conseguiria receber o foco
    setIsConfirming(false);
    await finalize(selected);
  }

  if (isLoading) return <p role="status">Carregando contratos...</p>;

  return (
    <div className="contracts-page">
      <div className="contracts-page__toolbar">
        <Button
          label="Novo contrato"
          disabled={isSaving || hasLoadFailed || isCreating}
          onClick={() => runOrConfirmDiscard(() => openContract(null))}
        />
      </div>

      {errors.length > 0 && (
        <div ref={errorsRef} tabIndex={-1} role="alert" className="contracts-page__errors">
          {errors.map((message) => (
            <p key={message}>{message}</p>
          ))}
        </div>
      )}

      {hasLoadFailed ? (
        <Button label="Tentar novamente" onClick={reload} />
      ) : (
        <div className="contracts-page__columns">
          <ContractList
            contracts={contracts}
            selectedId={selectedId}
            disabled={isSaving}
            onSelect={(id) => {
              if (id !== selectedId) runOrConfirmDiscard(() => openContract(id));
            }}
          />

          {selected || isCreating ? (
            <ContractForm
              key={selected ? `${selected.id}-${selected.updatedAt}` : 'new'}
              contract={selected}
              leads={leadsWithoutContract}
              isSaving={isSaving}
              hasErrors={errors.length > 0}
              onCreate={handleCreate}
              onUpdate={(changes) => selected && update(selected.id, changes)}
              onDirtyChange={setIsDirty}
              onFinalize={() => setIsConfirming(true)}
              onCancel={() => runOrConfirmDiscard(closeForm)}
            />
          ) : (
            <p>Selecione um contrato na lista ou clique em Novo contrato.</p>
          )}
        </div>
      )}

      {isConfirming && selected && (
        <ConfirmDialog
          title="Formalizar fechamento"
          confirmLabel="Confirmar fechamento"
          onConfirm={handleFinalize}
          onCancel={() => setIsConfirming(false)}
        >
          <p>
            Depois de finalizado, o contrato de <strong>{selected.clientName}</strong>, no valor de{' '}
            <strong>{formatCurrency(selected.value)}</strong>, fica somente para leitura e não pode
            mais ser alterado.
          </p>
        </ConfirmDialog>
      )}

      {pendingAction && (
        <ConfirmDialog
          title="Descartar alterações?"
          confirmLabel="Descartar"
          onConfirm={() => {
            setPendingAction(null);
            pendingAction();
          }}
          onCancel={() => setPendingAction(null)}
        >
          <p>Há dados que ainda não foram salvos e serão perdidos.</p>
        </ConfirmDialog>
      )}
    </div>
  );
}
