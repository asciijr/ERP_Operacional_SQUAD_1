import type { ReactNode } from 'react';
import './FormField.css';

interface FormFieldProps {
  label: string;
  /** Marca o rótulo com "*". O campo associado deve receber `aria-required`. */
  required?: boolean;
  /** Campo de formulário (input, select ou textarea), associado ao rótulo. */
  children: ReactNode;
}

export function FormField({ label, required = false, children }: FormFieldProps) {
  return (
    <label className="form-field">
      <span className="form-field__label">
        {label}
        {required && (
          <span className="form-field__required" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </span>
      {children}
    </label>
  );
}
