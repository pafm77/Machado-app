import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { upsert } from '../../data/repo';
import { defaults } from '../../data/schema';
import { useCollection, useFamily } from '../../data/store';
import { defaultMonth2027, monthName, shortMonth, yearMonth } from '../../lib/dates';
import { EntityDialog } from '../../ui/forms';
import { IconButton, Loaded, Section, Tabs } from '../../ui/kit';

export function Review() {
  const reviews = useCollection('monthly_reviews');
  const { ctx } = useFamily();
  const [month, setMonth] = useState(defaultMonth2027());
  const [editing, setEditing] = useState(false);
  const id = yearMonth(2027, month);
  const current = reviews.items.find((r) => r.id === id);
  return (
    <>
      <p className="muted">Cinco minutos por mês, a dois.</p>
      <Tabs label="Mês" value={month} onChange={setMonth} options={Array.from({ length: 12 }, (_, i) => [i + 1, shortMonth(i + 1)] as const)} />
      <Section panel title={`${monthName(month)} 2027`} action={<IconButton label="Editar revisão" onClick={() => setEditing(true)}><Pencil aria-hidden /></IconButton>}>
        <Loaded of={[reviews]}>
          <h3>O que correu bem?</h3>
          <p style={{ whiteSpace: 'pre-wrap' }}>{current?.wentWell || '—'}</p>
          <h3>O que queremos ajustar?</h3>
          <p style={{ whiteSpace: 'pre-wrap' }}>{current?.toAdjust || '—'}</p>
        </Loaded>
      </Section>
      {editing && (
        <EntityDialog name="monthly_reviews" title={`Revisão de ${monthName(month)}`}
          fields={[{ name: 'wentWell', label: 'O que correu bem?', type: 'textarea' }, { name: 'toAdjust', label: 'O que queremos ajustar?', type: 'textarea' }]}
          initial={current ?? { ...defaults.monthly_reviews, yearMonth: id }}
          onSubmit={(data) => upsert(ctx, 'monthly_reviews', id, data, Boolean(current))}
          onClose={() => setEditing(false)} />
      )}
    </>
  );
}
