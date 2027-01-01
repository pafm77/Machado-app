import { useState } from 'react';
import { Bell, ChevronRight, Heart, Plus, ShoppingCart, Wallet, type LucideIcon } from 'lucide-react';
import { bigExpenseFields, memoryFields, reminderFields, shoppingFields } from '../data/fields';
import { create } from '../data/repo';
import { defaults, type CollectionName } from '../data/schema';
import { useFamily } from '../data/store';
import { defaultMonth2027 } from '../lib/dates';
import { EntityDialog } from '../ui/forms';
import { Dialog } from '../ui/kit';

type Kind = 'reminders' | 'shopping' | 'baby_memories' | 'big_expenses';
const KINDS: [Kind, string, LucideIcon][] = [
  ['reminders', 'Lembrete', Bell], ['shopping', 'Item de compras', ShoppingCart],
  ['baby_memories', 'Memória da bebé', Heart], ['big_expenses', 'Grande despesa', Wallet],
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
          <ul className="menu">
            {KINDS.map(([key, label, Icon]) => (
              <li key={key}><button type="button" onClick={() => setKind(key)}><Icon aria-hidden /><span>{label}</span><ChevronRight aria-hidden size={18} /></button></li>
            ))}
          </ul>
        </Dialog>
      )}
      {kind === 'reminders' && form('reminders', 'Novo lembrete', reminderFields(ownerOptions), defaults.reminders)}
      {kind === 'shopping' && form('shopping', 'Novo item de compras', shoppingFields, defaults.shopping)}
      {kind === 'baby_memories' && form('baby_memories', 'Nova memória', memoryFields, { ...defaults.baby_memories, month })}
      {kind === 'big_expenses' && form('big_expenses', 'Nova grande despesa', bigExpenseFields, { ...defaults.big_expenses, month })}
    </>
  );
}
