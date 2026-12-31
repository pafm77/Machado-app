import { useState } from 'react';
import { Plus } from 'lucide-react';
import { bigExpenseFields, memoryFields, reminderFields, shoppingFields } from '../data/fields';
import { create } from '../data/repo';
import { defaults, type CollectionName } from '../data/schema';
import { useFamily } from '../data/store';
import { defaultMonth2027 } from '../lib/dates';
import { EntityDialog } from '../ui/forms';
import { Button, Dialog } from '../ui/kit';

type Kind = 'reminders' | 'shopping' | 'baby_memories' | 'big_expenses';
const KINDS: [Kind, string][] = [
  ['reminders', 'Lembrete'], ['shopping', 'Item de compras'], ['baby_memories', 'Memória da bebé'], ['big_expenses', 'Grande despesa'],
];

export function QuickAdd() {
  const { ctx, ownerOptions } = useFamily();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<Kind | null>(null);
  const close = () => { setOpen(false); setKind(null); };

  const form = <N extends CollectionName>(name: N, title: string, fields: Parameters<typeof EntityDialog>[0]['fields'], initial: (typeof defaults)[N]) => (
    <EntityDialog name={name} title={title} fields={fields} initial={initial} onSubmit={(data) => create(ctx, name, data)} onClose={close} />
  );
  const month = defaultMonth2027();

  return (
    <>
      <button type="button" className="fab no-print" aria-label="Adição rápida" onClick={() => setOpen(true)}><Plus aria-hidden size={28} /></button>
      {open && !kind && (
        <Dialog title="Adicionar" onClose={close}>
          <div className="menu">
            {KINDS.map(([key, label]) => <Button key={key} variant="secondary" onClick={() => setKind(key)}>{label}</Button>)}
          </div>
        </Dialog>
      )}
      {kind === 'reminders' && form('reminders', 'Novo lembrete', reminderFields(ownerOptions), defaults.reminders)}
      {kind === 'shopping' && form('shopping', 'Novo item de compras', shoppingFields, defaults.shopping)}
      {kind === 'baby_memories' && form('baby_memories', 'Nova memória', memoryFields, { ...defaults.baby_memories, month })}
      {kind === 'big_expenses' && form('big_expenses', 'Nova grande despesa', bigExpenseFields, { ...defaults.big_expenses, month })}
    </>
  );
}
