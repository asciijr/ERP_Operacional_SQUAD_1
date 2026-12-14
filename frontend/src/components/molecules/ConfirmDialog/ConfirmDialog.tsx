import { useId, useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { Button } from '../../atoms/Button';
import './ConfirmDialog.css';

interface ConfirmDialogProps {
  title: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  children: ReactNode;
}

/** Modal nativo: o navegador cuida do foco, do Esc e do bloqueio do fundo. Renderize só quando aberto. */
export function ConfirmDialog({
  title,
  confirmLabel,
  onConfirm,
  onCancel,
  children,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // Layout effect: fecha antes de sair da página, para o navegador devolver o foco a quem abriu
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <h2 id={titleId} className="confirm-dialog__title">
        {title}
      </h2>
      {children}
      <div className="confirm-dialog__actions">
        <Button label="Cancelar" variant="secondary" onClick={onCancel} />
        <Button label={confirmLabel} onClick={onConfirm} />
      </div>
    </dialog>
  );
}
