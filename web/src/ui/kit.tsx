import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Check, CircleAlert, X } from 'lucide-react';
import type { Snapshot } from '../data/store';
import type { CollectionName } from '../data/schema';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' };

export function Button({ variant = 'primary', className = '', type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={`btn btn-${variant} ${className}`} {...props} />;
}

export function IconButton({ label, className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button type="button" className={`icon-btn ${className}`} aria-label={label} title={label} {...props} />;
}

export function Check48({ checked, label, onChange }: { checked: boolean; label: string; onChange: () => void }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} className="check" onClick={onChange}>
      <span>{checked && <Check aria-hidden size={16} strokeWidth={3} />}</span>
    </button>
  );
}

export function Card({ title, action, children }: { title?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="card">
      {(title || action) && (
        <header className="card-head">
          {title ? <h2>{title}</h2> : <span />}
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ title, subtitle, back }: { title: string; subtitle?: string; back?: ReactNode }) {
  return (
    <header className="page-head">
      {back}
      <h1>{title}</h1>
      {subtitle && <p className="muted">{subtitle}</p>}
    </header>
  );
}

export const Note = ({ children }: { children: ReactNode }) => (
  <p className="note"><CircleAlert aria-hidden size={18} /><span>{children}</span></p>
);

export const Badge = ({ children, strong }: { children: ReactNode; strong?: boolean }) => (
  <span className={strong ? 'badge badge-strong' : 'badge'}>{children}</span>
);

export function Progress({ value, max, label }: { value: number; max: number; label: string }) {
  const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
      <span style={{ width: `${percent}%` }} />
    </div>
  );
}

/** Mostra "a carregar", erro ou vazio; caso contrário, o conteúdo. */
export function Loaded({ of, empty, children }: {
  of: Snapshot<CollectionName>[]; empty?: string | false; children: ReactNode;
}) {
  if (of.some((s) => s.loading)) return <p className="muted" role="status">A carregar…</p>;
  const error = of.find((s) => s.error)?.error;
  if (error) return <Note>{error}</Note>;
  if (empty) return <p className="empty">{empty}</p>;
  return <>{children}</>;
}

export function Tabs<T extends string | number>({ value, options, onChange, label }: {
  value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void; label: string;
}) {
  return (
    <div className="tabs" role="group" aria-label={label}>
      {options.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={key === value} onClick={() => onChange(key)}>{text}</button>
      ))}
    </div>
  );
}

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={titleId} onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <header className="card-head">
        <h2 id={titleId}>{title}</h2>
        <IconButton label="Fechar" onClick={onClose}><X aria-hidden /></IconButton>
      </header>
      {children}
    </dialog>
  );
}
