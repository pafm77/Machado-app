import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { upsert } from '../../data/repo';
import { defaults } from '../../data/schema';
import { useCollection, useFamily } from '../../data/store';
import { EntityDialog } from '../../ui/forms';
import { IconButton, Loaded, Section } from '../../ui/kit';
import { WEEK } from './week';

export function Meals() {
  const meals = useCollection('meals');
  const { ctx } = useFamily();
  const [editing, setEditing] = useState<number | null>(null);
  const find = (index: number) => meals.items.find((m) => m.id === WEEK[index][0]);
  return (
    <Section>
      <Loaded of={[meals]}>
        <ul className="list">
          {WEEK.map(([key, label], i) => (
            <li key={key}>
              <button type="button" className="row" onClick={() => setEditing(i)}>
                <span>{label}</span>
                <small>Almoço: {find(i)?.lunch || '—'}</small>
                <small>Jantar: {find(i)?.dinner || '—'}</small>
              </button>
              <IconButton label={`Editar ${label}`} onClick={() => setEditing(i)}><Pencil aria-hidden size={18} /></IconButton>
            </li>
          ))}
        </ul>
      </Loaded>
      {editing !== null && (
        <EntityDialog name="meals" title={WEEK[editing][1]}
          fields={[{ name: 'lunch', label: 'Almoço', type: 'text' }, { name: 'dinner', label: 'Jantar', type: 'text' }]}
          initial={find(editing) ?? { ...defaults.meals, dayIndex: editing }}
          onSubmit={(data) => upsert(ctx, 'meals', WEEK[editing][0], { ...data, dayIndex: editing }, Boolean(find(editing)))}
          onClose={() => setEditing(null)} />
      )}
    </Section>
  );
}
