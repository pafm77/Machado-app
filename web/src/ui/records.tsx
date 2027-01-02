import { useState, type ReactNode } from 'react';
import { Inbox, Plus } from 'lucide-react';
import { defaults, type CollectionName, type Data, type Item } from '../data/schema';
import { create, patch, remove, update } from '../data/repo';
import { useCollection, useFamily } from '../data/store';
import { matches } from '../lib/search';
import { Button, Check48, Empty, Loaded, SearchBox, Section } from './kit';
import { EntityDialog, type FieldSpec } from './forms';
import { useFeedback } from './feedback';

export interface RecordConfig<N extends CollectionName> {
  name: N;
  /** Nome no singular, usado nos botões e diálogos (ex.: "lembrete"). */
  noun: string;
  fields: FieldSpec[];
  blank?: Partial<Data<N>>;
  sort?: (a: Item<N>, b: Item<N>) => number;
  filter?: (item: Item<N>) => boolean;
  render: (item: Item<N>) => { title: ReactNode; meta?: ReactNode; lead?: ReactNode };
  toggle?: { field: keyof Data<N> & string; label: string };
  extra?: (item: Item<N>) => ReactNode;
}

/** Lista com criar, editar, eliminar e (opcionalmente) marcar como feito. */
export function RecordSection<N extends CollectionName>({
  title, empty, footer, header, name, noun, fields, blank, sort, filter, render, toggle, extra,
}: RecordConfig<N> & { title: string; empty: string; header?: (items: Item<N>[]) => ReactNode; footer?: (items: Item<N>[]) => ReactNode }) {
  const snapshot = useCollection(name);
  const { ctx } = useFamily();
  const { run } = useFeedback();
  const [editing, setEditing] = useState<Item<N> | 'new' | null>(null);
  const [query, setQuery] = useState('');
  const items = snapshot.items.filter(filter ?? (() => true));
  if (sort) items.sort(sort);
  const found = !query.trim() ? items : items.filter((item) => {
    const view = render(item);
    return matches([view.title, view.meta].filter((part) => typeof part === 'string').join(' '), query);
  });
  const isEmpty = !snapshot.loading && !snapshot.error && items.length === 0;

  // Há sempre um único botão para adicionar: no cabeçalho ou, com a lista vazia, no centro.
  const add = (variant: 'primary' | 'secondary') => (
    <Button variant={variant} aria-label={`Adicionar ${noun}`} onClick={() => setEditing('new')}>
      <Plus aria-hidden size={18} /> Adicionar
    </Button>
  );

  return (
    <Section title={title} action={isEmpty ? undefined : (
      <div className="head-actions">
        {(items.length > 5 || query) && <SearchBox value={query} onChange={setQuery} label={`Pesquisar: ${title}`} />}
        {add('secondary')}
      </div>
    )}>
      <Loaded of={[snapshot]} empty={isEmpty && <Empty icon={<Inbox aria-hidden className="mark" size={32} />} action={add('primary')}>{empty}</Empty>}>
        {header?.(items)}
        <ul className="list">
          {found.map((item) => {
            const view = render(item);
            const done = toggle ? Boolean(item[toggle.field]) : false;
            return (
              <li key={item.id} className={done ? 'done' : undefined}>
                {toggle && (
                  <Check48
                    checked={done} label={`${toggle.label}: ${typeof view.title === 'string' ? view.title : noun}`}
                    onChange={() => run(patch(ctx, name, item.id, { [toggle.field]: !done } as Partial<Data<N>>))}
                  />
                )}
                {view.lead}
                <button type="button" className="row" onClick={() => setEditing(item)}>
                  <span>{view.title}</span>
                  {view.meta && <small>{view.meta}</small>}
                </button>
                {extra?.(item)}
              </li>
            );
          })}
        </ul>
        {!found.length && query && <p className="muted" role="status">Nada encontrado para “{query}”.</p>}
        {footer && <div className="row-actions">{footer(items)}</div>}
      </Loaded>
      {editing && (
        <EntityDialog
          name={name} fields={fields}
          title={editing === 'new' ? `Adicionar ${noun}` : `Editar ${noun}`}
          initial={editing === 'new' ? { ...defaults[name], ...blank } : editing}
          onSubmit={(data) => editing === 'new' ? create(ctx, name, data) : update(ctx, name, editing.id, data)}
          onDelete={editing === 'new' ? undefined : () => remove(ctx, name, editing.id)}
          onClose={() => setEditing(null)}
        />
      )}
    </Section>
  );
}

export const meta = (...parts: (string | false | undefined)[]): string => parts.filter(Boolean).join(' · ');

export const byDate = <T,>(pick: (item: T) => string) => (a: T, b: T) => (pick(a) || '9999').localeCompare(pick(b) || '9999');
