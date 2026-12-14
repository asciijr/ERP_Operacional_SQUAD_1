import type { ReactNode } from 'react';
import './FormField.css';

interface FormFieldProps {
  label: string;
  /** Campo de formulário (input ou select), associado ao rótulo. */
  children: ReactNode;
}

export function FormField({ label, children }: FormFieldProps) {
  return (
    <label className="form-field">
      <span className="form-field__label">{label}</span>
      {children}
    </label>
  );
}
