import { useState } from 'react';
import { Pencil, RotateCcw } from 'lucide-react';
import { appointmentFields, babyExpenseFields, babyProfileFields, bagFields, memoryFields } from '../../data/fields';
import { patchMany, upsert } from '../../data/repo';
import { APPOINTMENT_KINDS, BAG, defaults, type Item } from '../../data/schema';
import { useCollection, useFamily } from '../../data/store';
import { defaultMonth2027, formatDate, monthName } from '../../lib/dates';
import { formatEur, sum } from '../../lib/money';
import { EntityDialog } from '../../ui/forms';
import { Button, IconButton, Loaded, Note, PageHeader, Section, Tabs } from '../../ui/kit';
import { useFeedback } from '../../ui/feedback';
import { byDate, meta, RecordSection } from '../../ui/records';
import { pickBabyProfile } from './profile';

type Tab = 'perfil' | 'saude' | 'memorias' | 'despesas' | 'mala';

export default function BebePage() {
  const { family } = useFamily();
  const [tab, setTab] = useState<Tab>('perfil');
  const [bag, setBag] = useState<keyof typeof BAG>('PASSEIO');

  return (
    <>
      <PageHeader eyebrow="Dos 3 aos 15 meses em 2027" title={family.babyName || 'Bebé'} />
      <Tabs label="Secções da bebé" value={tab} onChange={setTab}
        options={[['perfil', 'Perfil'], ['saude', 'Saúde'], ['memorias', 'Memórias'], ['despesas', 'Despesas'], ['mala', 'Mala']]} />
      {tab === 'perfil' && <Profile />}
      {tab === 'saude' && (
        <>
          <Note>A app não cria calendários de vacinas nem de consultas e não dá conselhos médicos. Só aparece o que registarem.</Note>
          <RecordSection
            title="Consultas e vacinas" name="baby_appointments" noun="registo" fields={appointmentFields} empty="Sem registos."
            toggle={{ field: 'completed', label: 'Marcar como realizada' }}
            sort={(a, b) => Number(a.completed) - Number(b.completed) || byDate<typeof a>((x) => x.date)(a, b)}
            render={(a) => ({ title: a.title, meta: meta(APPOINTMENT_KINDS[a.kind], a.date && formatDate(a.date), a.completed ? 'Realizada' : 'Pendente', a.notes) })}
          />
        </>
      )}
      {tab === 'memorias' && (
        <RecordSection
          title="Memórias e marcos" name="baby_memories" noun="memória" fields={memoryFields} empty="Ainda sem memórias."
          blank={{ month: defaultMonth2027() }}
          sort={(a, b) => b.year - a.year || b.month - a.month}
          render={(m) => ({ title: m.text, meta: `${monthName(m.month)} ${m.year}` })}
        />
      )}
      {tab === 'despesas' && (
        <RecordSection
          title="Despesas da bebé" name="baby_expenses" noun="despesa" fields={babyExpenseFields} empty="Sem despesas."
          blank={{ month: defaultMonth2027() }}
          toggle={{ field: 'purchased', label: 'Marcar como comprado' }}
          sort={(a, b) => a.month - b.month}
          render={(e) => ({ title: `${e.title} — ${formatEur(e.amount)}`, meta: meta(monthName(e.month), e.purchased ? 'Comprado' : 'Previsto') })}
          header={(items) => <ExpenseSummary items={items} />}
        />
      )}
      {tab === 'mala' && (
        <>
          <Tabs label="Malas" value={bag} onChange={setBag} options={Object.entries(BAG) as [keyof typeof BAG, string][]} />
          <RecordSection
            key={bag} title={`Mala · ${BAG[bag]}`} name="baby_checklist" noun="artigo" fields={bagFields} empty="Lista vazia."
            blank={{ category: bag }}
            filter={(i) => i.category === bag}
            toggle={{ field: 'packed', label: 'Pronto' }}
            render={(i) => ({ title: i.title })}
            footer={(items) => <ResetBag items={items} />}
          />
        </>
      )}
    </>
  );
}

function ExpenseSummary({ items }: { items: Item<'baby_expenses'>[] }) {
  const months = [...new Set(items.map((i) => i.month))].sort((a, b) => a - b);
  const total = (list: Item<'baby_expenses'>[]) => formatEur(sum(list, (e) => e.amount));
  return (
    <div className="stats">
      {months.map((m) => {
        const list = items.filter((i) => i.month === m);
        return (
          <div key={m} className="stat">
            <h3>{monthName(m)}</h3>
            <p>Previsto {total(list)}</p>
            <p>Comprado {total(list.filter((i) => i.purchased))}</p>
          </div>
        );
      })}
    </div>
  );
}

function ResetBag({ items }: { items: Item<'baby_checklist'>[] }) {
  const { ctx } = useFamily();
  const { run } = useFeedback();
  return (
    <Button variant="secondary" disabled={!items.some((i) => i.packed)}
      onClick={() => run(patchMany(ctx, 'baby_checklist', items.filter((i) => i.packed), { packed: false }), 'Lista reiniciada.')}>
      <RotateCcw aria-hidden size={18} /> Reiniciar lista
    </Button>
  );
}

function Profile() {
  const snapshot = useCollection('baby_profile');
  const { ctx } = useFamily();
  const [editing, setEditing] = useState(false);
  const { data, hasCurrent } = pickBabyProfile(snapshot.items);
  return (
    <>
      <Note>Este perfil não substitui o Boletim de Saúde Infantil e Juvenil.</Note>
      <Section title="Perfil" action={<IconButton label="Editar perfil" onClick={() => setEditing(true)}><Pencil aria-hidden /></IconButton>}>
        <Loaded of={[snapshot]}>
          <dl className="stats">
            {babyProfileFields.map((f) => (
              <div key={f.name} className="stat">
                <dt className="muted">{f.label}</dt>
                <dd style={{ margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{data[f.name as keyof typeof data] || '—'}</dd>
              </div>
            ))}
          </dl>
        </Loaded>
        {editing && (
          <EntityDialog name="baby_profile" title="Perfil da bebé" fields={babyProfileFields} initial={data ?? defaults.baby_profile}
            onSubmit={(next) => upsert(ctx, 'baby_profile', 'current', next, hasCurrent)} onClose={() => setEditing(false)} />
        )}
      </Section>
    </>
  );
}
