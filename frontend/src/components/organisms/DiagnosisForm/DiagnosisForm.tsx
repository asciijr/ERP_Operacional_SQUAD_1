import { useState } from 'react';
import type { FormEvent } from 'react';
import { REQUIRED_DIAGNOSIS_FIELDS } from '../../../types/diagnosis';
import type {
  Diagnosis,
  DiagnosisChanges,
  DiagnosisTextField,
  TechnicalFeasibility,
} from '../../../types/diagnosis';
import { Badge } from '../../atoms/Badge';
import { Button } from '../../atoms/Button';
import { ConfirmDialog } from '../../molecules/ConfirmDialog';
import { FormField } from '../../molecules/FormField';
import './DiagnosisForm.css';

interface DiagnosisFormProps {
  /** Ficha do lead, ou `null` se ainda não existir. Use `key` para trocar de lead. */
  diagnosis: Diagnosis | null;
  isSaving: boolean;
  /** Só o perfil COMERCIAL pode confirmar comercialmente. Quem decide é a página. */
  canConfirmCommercial: boolean;
  /** Recebe só os campos alterados. */
  onSave: (changes: DiagnosisChanges) => void;
  onConfirmCommercial: () => void;
}

type TextValues = Record<DiagnosisTextField, string>;

const MAX_TEXT_LENGTH = 2000; // limite da API
const MAX_AMOUNT = 9999999999.99; // limite da API

const FEASIBILITY_OPTIONS: { value: TechnicalFeasibility; label: string }[] = [
  { value: 'VIABLE', label: 'Viável' },
  { value: 'NOT_VIABLE', label: 'Inviável' },
  { value: 'NEEDS_INVESTIGATION', label: 'Precisa investigar' },
];

const SPIN_FIELDS: { field: DiagnosisTextField; label: string }[] = [
  { field: 'situation', label: 'Situação atual' },
  { field: 'problem', label: 'Problema principal' },
  { field: 'implication', label: 'Impacto no negócio' },
  { field: 'attemptedSolutions', label: 'Soluções já tentadas' },
  { field: 'needPayoff', label: 'Resultado esperado' },
  { field: 'urgency', label: 'Urgência / prazo' },
];

const isRequired = (field: keyof Diagnosis) =>
  (REQUIRED_DIAGNOSIS_FIELDS as readonly string[]).includes(field);

// Texto vazio vira null, como a API grava
const toText = (value: string) => value.trim() || null;
const toAmount = (value: string) => (value === '' ? null : Number(value));

function countMissingFields(diagnosis: Diagnosis | null): number {
  if (!diagnosis) return REQUIRED_DIAGNOSIS_FIELDS.length;
  return REQUIRED_DIAGNOSIS_FIELDS.filter((field) =>
    field === 'commercialConfirmed' ? !diagnosis.commercialConfirmed : diagnosis[field] === null,
  ).length;
}

export function DiagnosisForm({
  diagnosis,
  isSaving,
  canConfirmCommercial,
  onSave,
  onConfirmCommercial,
}: DiagnosisFormProps) {
  const [texts, setTexts] = useState<TextValues>(() => ({
    situation: diagnosis?.situation ?? '',
    problem: diagnosis?.problem ?? '',
    implication: diagnosis?.implication ?? '',
    attemptedSolutions: diagnosis?.attemptedSolutions ?? '',
    needPayoff: diagnosis?.needPayoff ?? '',
    urgency: diagnosis?.urgency ?? '',
    feasibilityJustification: diagnosis?.feasibilityJustification ?? '',
  }));
  const [feasibility, setFeasibility] = useState(diagnosis?.technicalFeasibility ?? '');
  const [estimatedBudget, setEstimatedBudget] = useState(diagnosis?.estimatedBudget ?? '');
  const [investmentCeiling, setInvestmentCeiling] = useState(diagnosis?.investmentCeiling ?? '');
  const [isConfirming, setIsConfirming] = useState(false);

  const isCompleted = diagnosis?.completedAt != null;
  const isConfirmed = diagnosis?.commercialConfirmed ?? false;
  const missingFields = countMissingFields(diagnosis);

  const changes: DiagnosisChanges = {};
  (Object.keys(texts) as DiagnosisTextField[]).forEach((field) => {
    const value = toText(texts[field]);
    if (value !== (diagnosis?.[field] ?? null)) changes[field] = value;
  });
  const feasibilityValue = (feasibility || null) as TechnicalFeasibility | null;
  if (feasibilityValue !== (diagnosis?.technicalFeasibility ?? null)) {
    changes.technicalFeasibility = feasibilityValue;
  }
  // Compara como número: "12000.00" e "12000" são o mesmo valor
  const amounts = [
    ['estimatedBudget', estimatedBudget],
    ['investmentCeiling', investmentCeiling],
  ] as const;
  amounts.forEach(([field, value]) => {
    const current = diagnosis?.[field] ?? null;
    if (toAmount(value) !== (current === null ? null : Number(current))) {
      changes[field] = toAmount(value);
    }
  });
  const isDirty = Object.keys(changes).length > 0;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (isCompleted || isSaving || !isDirty) return;
    onSave(changes);
  }

  const textField = (field: DiagnosisTextField, label: string) => (
    <FormField key={field} label={label} required={isRequired(field)}>
      <textarea
        rows={3}
        maxLength={MAX_TEXT_LENGTH}
        value={texts[field]}
        aria-required={isRequired(field)}
        readOnly={isCompleted}
        disabled={isSaving}
        onChange={(event) => setTexts((current) => ({ ...current, [field]: event.target.value }))}
      />
    </FormField>
  );

  const amountField = (
    field: 'estimatedBudget' | 'investmentCeiling',
    label: string,
    value: string,
    setValue: (value: string) => void,
  ) => (
    <FormField label={label} required={isRequired(field)}>
      <input
        type="number"
        min="0.01"
        max={MAX_AMOUNT}
        step="0.01"
        value={value}
        aria-required={isRequired(field)}
        readOnly={isCompleted}
        disabled={isSaving}
        onChange={(event) => setValue(event.target.value)}
      />
    </FormField>
  );

  return (
    <form className="diagnosis-form" aria-label="Ficha de diagnóstico" onSubmit={handleSubmit}>
      <div className="diagnosis-form__header">
        <h2 className="diagnosis-form__title">Ficha de diagnóstico</h2>
        <Badge
          label={isCompleted ? 'Completa' : 'Incompleta'}
          tone={isCompleted ? 'success' : 'warning'}
        />
      </div>

      {isCompleted ? (
        <p role="status" className="diagnosis-form__hint">
          Ficha concluída. Somente leitura.
        </p>
      ) : (
        <p className="diagnosis-form__hint">
          Campos com * são obrigatórios para concluir a ficha.
          {missingFields > 0 && ` Faltam ${missingFields}.`}
        </p>
      )}

      <fieldset className="diagnosis-form__section">
        <legend>SPIN</legend>
        {SPIN_FIELDS.map(({ field, label }) => textField(field, label))}
      </fieldset>

      <fieldset className="diagnosis-form__section">
        <legend>Viabilidade</legend>
        <FormField label="Viabilidade técnica" required={isRequired('technicalFeasibility')}>
          <select
            value={feasibility}
            aria-required={isRequired('technicalFeasibility')}
            disabled={isSaving || isCompleted}
            onChange={(event) => setFeasibility(event.target.value as TechnicalFeasibility | '')}
          >
            <option value="">Selecione</option>
            {FEASIBILITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </FormField>
        {textField('feasibilityJustification', 'Justificativa da viabilidade')}
      </fieldset>

      <fieldset className="diagnosis-form__section">
        <legend>Orçamento</legend>
        {amountField(
          'estimatedBudget',
          'Orçamento estimado (R$)',
          estimatedBudget,
          setEstimatedBudget,
        )}
        {amountField(
          'investmentCeiling',
          'Teto de investimento (R$)',
          investmentCeiling,
          setInvestmentCeiling,
        )}
      </fieldset>

      <div className="diagnosis-form__confirmation">
        <span>
          Confirmação comercial
          <span aria-hidden="true"> *</span>:
        </span>
        <Badge
          label={isConfirmed ? 'Confirmada' : 'Pendente'}
          tone={isConfirmed ? 'success' : 'warning'}
        />
        {canConfirmCommercial && !isConfirmed && !isCompleted && (
          <Button
            label="Confirmar comercialmente"
            variant="secondary"
            // A confirmação grava direto na ficha: salve antes para não misturar alterações
            disabled={isSaving || isDirty}
            onClick={() => setIsConfirming(true)}
          />
        )}
      </div>

      {!isCompleted && (
        <div className="diagnosis-form__actions">
          <Button type="submit" label="Salvar ficha" disabled={isSaving || !isDirty} />
        </div>
      )}

      {isConfirming && (
        <ConfirmDialog
          title="Confirmar comercialmente?"
          confirmLabel="Confirmar"
          onCancel={() => setIsConfirming(false)}
          onConfirm={() => {
            setIsConfirming(false);
            onConfirmCommercial();
          }}
        >
          <p>A confirmação comercial fica registrada na ficha deste lead.</p>
        </ConfirmDialog>
      )}
    </form>
  );
}
