import { useEffect, useId, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type KeyboardEvent, type ReactNode } from 'react';
import { Check, CircleAlert, Search, X } from 'lucide-react';
import type { Snapshot } from '../data/store';
import type { CollectionName } from '../data/schema';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary'; busy?: boolean };

/** Com `busy`, o botão transforma-se numa barra enquanto a operação decorre. */
export function Button({ variant = 'primary', className = '', type = 'button', busy, disabled, ...props }: ButtonProps) {
  return (
    <button type={type} className={`btn btn-${variant} ${busy ? 'btn-bar' : ''} ${className}`} aria-busy={busy || undefined} disabled={busy || disabled} {...props} />
  );
}

const HOLD_MS = 700;

/** Para ações sem volta: só avança se se mantiver premido. Teclado e leitores de ecrã confirmam com um toque. */
export function HoldButton({ onConfirm, children }: { onConfirm: () => void; children: ReactNode }) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hintId = useId();
  const stop = () => { clearTimeout(timer.current); setHolding(false); };
  useEffect(() => () => clearTimeout(timer.current), []);
  const start = () => {
    stop();
    setHolding(true);
    timer.current = setTimeout(() => { setHolding(false); onConfirm(); }, HOLD_MS);
  };
  return (
    <>
      <button
        type="button" className={holding ? 'btn btn-secondary btn-hold holding' : 'btn btn-secondary btn-hold'} aria-describedby={hintId}
        onPointerDown={(e) => { if (e.button === 0) start(); }} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
        onContextMenu={(e) => e.preventDefault()}
        onClick={(e) => { if (e.detail === 0) onConfirm(); }}
      >
        <span>{children}</span>
      </button>
      <small id={hintId} className="muted hold-hint">Mantém premido para confirmar.</small>
    </>
  );
}

export function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="skeleton" role="status">
      <span className="sr-only">A carregar…</span>
      {Array.from({ length: rows }, (_, i) => <i key={i} aria-hidden="true" />)}
    </div>
  );
}

/** Lupa que se expande num campo de pesquisa. */
export function SearchBox({ value, onChange, label }: { value: string; onChange: (text: string) => void; label: string }) {
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  const close = () => { onChange(''); setOpen(false); };
  const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
  return (
    <div className={open ? 'search open' : 'search'}>
      <IconButton label={open ? 'Fechar pesquisa' : label} aria-expanded={open} onClick={() => open ? close() : setOpen(true)}>
        {open ? <X aria-hidden size={20} /> : <Search aria-hidden size={20} />}
      </IconButton>
      {open && <input ref={input} type="search" aria-label={label} placeholder="Pesquisar" value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={escape} />}
    </div>
  );
}

export function IconButton({ label, className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button type="button" className={`icon-btn ${className}`} aria-label={label} title={label} {...props} />;
}

export function Check48({ checked, label, onChange }: { checked: boolean; label: string; onChange: () => void }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} className="check" onClick={onChange}>
      <span>{checked && <Check aria-hidden size={15} strokeWidth={3} />}</span>
    </button>
  );
}

/** Secção aberta, separada por uma linha fina; `panel` destaca-a numa caixa. */
export function Section({ title, action, panel, children }: { title?: ReactNode; action?: ReactNode; panel?: boolean; children: ReactNode }) {
  return (
    <section className={panel ? 'panel lit' : 'section'}>
      {(title || action) && (
        <header className="section-head">
          {title ? <h2>{title}</h2> : <span />}
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ eyebrow, title, subtitle, back }: { eyebrow?: string; title: string; subtitle?: string; back?: ReactNode }) {
  return (
    <header className="page-head">
      {back}
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
    </header>
  );
}

export const Note = ({ children }: { children: ReactNode }) => (
  <p className="note"><CircleAlert aria-hidden size={18} /><span>{children}</span></p>
);

export const Badge = ({ children, strong }: { children: ReactNode; strong?: boolean }) => (
  <span className={strong ? 'badge badge-strong' : 'badge'}>{children}</span>
);

export function Empty({ icon, children, action }: { icon?: ReactNode; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      {icon}
      <p>{children}</p>
      {action}
    </div>
  );
}

export function Progress({ value, max, label }: { value: number; max: number; label: string }) {
  const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
      <span style={{ width: `${percent}%` }} />
    </div>
  );
}

/** Mostra "a carregar", erro ou vazio; caso contrário, o conteúdo. */
export function Loaded({ of, empty, children }: { of: Snapshot<CollectionName>[]; empty?: ReactNode; children: ReactNode }) {
  if (of.some((s) => s.loading)) return <Skeleton />;
  const error = of.find((s) => s.error)?.error;
  if (error) return <Note>{error}</Note>;
  if (empty) return typeof empty === 'string' ? <Empty>{empty}</Empty> : <>{empty}</>;
  return <>{children}</>;
}

export function Tabs<T extends string | number>({ value, options, onChange, label }: {
  value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void; label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  // A pastilha desliza até à opção escolhida.
  useLayoutEffect(() => {
    const box = ref.current;
    const place = () => {
      const on = box?.querySelector<HTMLElement>('[aria-pressed="true"]');
      const el = pill.current;
      if (!on || !el) return;
      el.style.width = `${on.offsetWidth}px`;
      el.style.height = `${on.offsetHeight}px`;
      el.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`;
    };
    place();
    if (!box) return;
    const observer = new ResizeObserver(place);
    observer.observe(box);
    return () => observer.disconnect();
  }, [value, options.length]);
  return (
    <div ref={ref} className={options.length > 6 ? 'tabs tabs-grid' : 'tabs'} role="group" aria-label={label}>
      <span ref={pill} className="pill" aria-hidden="true" />
      {options.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={key === value} onClick={() => onChange(key)}>{text}</button>
      ))}
    </div>
  );
}

/** Painel modal nativo: prende o foco, fecha com Esc e devolve o foco a quem o abriu. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    // O painel cresce a partir do botão que o abriu.
    const from = document.activeElement instanceof HTMLElement && document.activeElement !== document.body
      ? document.activeElement.getBoundingClientRect() : null;
    if (dialog && !dialog.open) dialog.showModal();
    if (dialog && from) {
      const x = from.left + from.width / 2 - dialog.offsetLeft;
      const y = from.top + from.height / 2 - dialog.offsetTop;
      dialog.style.transformOrigin = `${Math.round(x)}px ${Math.round(y)}px`;
    }
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={titleId} onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <header className="sheet-head">
        <h2 id={titleId}>{title}</h2>
        <IconButton label="Fechar" onClick={onClose}><X aria-hidden /></IconButton>
      </header>
      {children}
    </dialog>
  );
}
