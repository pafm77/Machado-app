import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { CalendarDays, CircleAlert, Trash2 } from 'lucide-react';
import { validate, ValidationError, type CollectionName, type Data } from '../data/schema';
import { formatDate, parseDate } from '../lib/dates';
import { amountToInput, parseEur } from '../lib/money';
import { Button, Dialog, IconButton } from './kit';
import { useFeedback } from './feedback';

export interface FieldSpec {
  name: string;
  label: string;
  type: 'text' | 'tel' | 'textarea' | 'money' | 'date' | 'select' | 'checkbox' | 'lines';
  options?: readonly (readonly [string | number, string])[];
  placeholder?: string;
  hint?: string;
  hidden?: boolean;
}

type Draft = Record<string, unknown>;

export function Field({ label, error, hint, children }: {
  label: string; error?: string; hint?: string; children: (id: string, describedBy?: string) => ReactNode;
}) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={error ? 'field field-error' : 'field'}>
      <label htmlFor={id}>{label}</label>
      {children(id, describedBy)}
      {hint && <small id={`${id}-hint`}>{hint}</small>}
      {error && <small id={`${id}-error`} className="error" role="alert"><CircleAlert aria-hidden size={14} /> {error}</small>}
    </div>
  );
}

export function DateInput({ id, value, onChange, describedBy, invalid }: {
  id: string; value: string; onChange: (text: string) => void; describedBy?: string; invalid?: boolean;
}) {
  const picker = useRef<HTMLInputElement>(null);
  return (
    <div className="inline">
      <input id={id} aria-describedby={describedBy} aria-invalid={invalid} inputMode="numeric" placeholder="DD/MM/AAAA" value={value} onChange={(e) => onChange(e.target.value)} />
      <input
        ref={picker} type="date" tabIndex={-1} aria-hidden="true" className="date-native" value={parseDate(value) ?? ''}
        onChange={(e) => onChange(e.target.value ? formatDate(e.target.value) : '')}
      />
      <IconButton label="Abrir calendário" onClick={() => picker.current?.showPicker()}><CalendarDays aria-hidden /></IconButton>
    </div>
  );
}

const toDraft = (fields: FieldSpec[], data: Draft): Draft =>
  Object.fromEntries(fields.map((f) => {
    const value = data[f.name];
    if (f.type === 'money') return [f.name, amountToInput(value as number)];
    if (f.type === 'date') return [f.name, formatDate(value as string)];
    if (f.type === 'lines') return [f.name, (value as string[]).join('\n')];
    return [f.name, value];
  }));

function fromDraft(fields: FieldSpec[], draft: Draft, errors: Record<string, string>): Draft {
  return Object.fromEntries(fields.map((f) => {
    const value = draft[f.name];
    if (f.type === 'money') {
      const amount = parseEur(value as string);
      if (amount === null) errors[f.name] = 'Valor inválido. Exemplo: 1234,50';
      return [f.name, amount ?? 0];
    }
    if (f.type === 'date') {
      const text = (value as string).trim();
      const iso = text ? parseDate(text) : '';
      if (iso === null) errors[f.name] = 'Data inválida. Usa DD/MM/AAAA.';
      return [f.name, iso ?? ''];
    }
    if (f.type === 'lines') return [f.name, (value as string).split('\n').map((l) => l.trim()).filter(Boolean)];
    if (f.type === 'select' && f.options && typeof f.options[0]?.[0] === 'number') return [f.name, Number(value)];
    return [f.name, value];
  }));
}

/** Formulário em modal para qualquer coleção: valida com o mesmo esquema usado na escrita. */
export function EntityDialog<N extends CollectionName>({ name, title, fields, initial, onSubmit, onDelete, onClose, children }: {
  name: N;
  title: string;
  fields: FieldSpec[];
  initial: Data<N>;
  onSubmit: (data: Data<N>) => Promise<unknown>;
  onDelete?: () => Promise<unknown>;
  onClose: () => void;
  children?: ReactNode;
}) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(fields, initial as Draft));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { run, confirm, fail } = useFeedback();
  const form = useRef<HTMLFormElement>(null);
  /** Os erros ficam junto ao campo; o foco vai para o primeiro. */
  const reject = (next: Record<string, string>) => {
    setErrors(next);
    requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
  };
  const set = (key: string, value: unknown) => setDraft((d) => ({ ...d, [key]: value }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problems: Record<string, string> = {};
    const data = { ...initial, ...fromDraft(fields, draft, problems) } as Data<N>;
    if (Object.keys(problems).length) return reject(problems);
    try {
      run(onSubmit(validate(name, data)), 'Guardado.');
      onClose();
    } catch (error) {
      if (error instanceof ValidationError) reject(error.fields);
      else fail(error);
    }
  };

  const destroy = async () => {
    if (!onDelete || !(await confirm({ title: 'Eliminar', message: 'Eliminar este registo? Não é possível anular.', action: 'Eliminar' }))) return;
    run(onDelete(), 'Eliminado.');
    onClose();
  };

  return (
    <Dialog title={title} onClose={onClose}>
      <form ref={form} onSubmit={submit} noValidate>
        {fields.filter((f) => !f.hidden).map((f) => { const control = f.type === 'checkbox' ? (
          <label key={f.name} className="toggle">
            <input type="checkbox" checked={Boolean(draft[f.name])} onChange={(e) => set(f.name, e.target.checked)} />
            {f.label}
          </label>
        ) : (
          <Field key={f.name} label={f.label} error={errors[f.name]} hint={f.hint}>
            {(id, describedBy) => {
              const aria = { id, 'aria-describedby': describedBy, 'aria-invalid': Boolean(errors[f.name]) };
              const value = String(draft[f.name] ?? '');
              const onChange = (e: { target: { value: string } }) => set(f.name, e.target.value);
              if (f.type === 'textarea' || f.type === 'lines') {
                return <textarea {...aria} rows={f.type === 'lines' ? 6 : 3} value={value} placeholder={f.placeholder} onChange={onChange} />;
              }
              if (f.type === 'select') {
                return <select {...aria} value={value} onChange={onChange}>{f.options?.map(([k, text]) => <option key={k} value={k}>{text}</option>)}</select>;
              }
              if (f.type === 'date') return <DateInput id={id} describedBy={describedBy} invalid={Boolean(errors[f.name])} value={value} onChange={(text) => set(f.name, text)} />;
              return (
                <input
                  {...aria} value={value} placeholder={f.placeholder} onChange={onChange}
                  type={f.type === 'tel' ? 'tel' : 'text'} inputMode={f.type === 'money' ? 'decimal' : undefined}
                />
              );
            }}
          </Field>
        );
          // Campos de notas vazios ficam recolhidos (revelação progressiva).
          return f.name === 'notes' && !(initial as Draft)[f.name] && !errors[f.name]
            ? <details key={f.name} className="more-fields"><summary>Acrescentar notas</summary>{control}</details>
            : control;
        })}
        {errors.subtasks && <p role="alert">{errors.subtasks}</p>}
        {children}
        <div className="actions">
          {onDelete && <Button variant="secondary" className="push-left" onClick={destroy}><Trash2 aria-hidden size={18} /> Eliminar</Button>}
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit">Guardar</Button>
        </div>
      </form>
    </Dialog>
  );
}
